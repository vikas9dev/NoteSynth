import { Progress } from '../../../types/progress';
import { getCourseInfo, getLectureInfo } from '../../../utils/udemy';
import { createLogger } from '../../../utils/logger';
import { isLocalRequest } from '../../../utils/localRequest';
import type { AiOptions } from '../../../utils/llmService';

const log = createLogger('generate');

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get('courseId');
  const lectureIds = searchParams.get('lectureIds')?.split(',');

  // Get cookie and custom prompt from headers
  const headerCookie = request.headers.get('X-Udemy-Cookie');
  // Custom prompt is Base64 encoded to handle Unicode characters in headers
  const encodedPrompt = request.headers.get('X-Custom-Prompt-Encoded');
  let customPrompt: string | undefined;
  if (encodedPrompt) {
    try {
      customPrompt = decodeURIComponent(escape(atob(encodedPrompt)));
    } catch (e) {
      log.warn('Failed to decode custom prompt', { error: e });
    }
  }

  // Get download content type - 'captions-only' skips AI processing
  const downloadContentType = request.headers.get('X-Download-Content-Type');
  const skipAI = downloadContentType === 'captions-only';

  // AI provider settings. The Claude Code CLI acts with this machine's Claude login,
  // so it is only offered to requests made from this machine.
  const aiOptions: AiOptions = {
    provider: request.headers.get('X-AI-Provider') === 'groq-gemini' ? 'groq-gemini' : 'claude',
    allowClaudeCli: isLocalRequest(request),
    anthropicApiKey: request.headers.get('X-Anthropic-Api-Key')?.trim() || undefined,
    groqApiKey: request.headers.get('X-Groq-Api-Key')?.trim() || undefined,
    geminiApiKey: request.headers.get('X-Gemini-Api-Key')?.trim() || undefined,
  };

  log.info('Generation requested', {
    courseId,
    lectures: lectureIds?.length ?? 0,
    mode: skipAI ? 'captions-only' : 'ai-notes',
    ...(skipAI ? {} : { provider: aiOptions.provider, claudeCliAllowed: aiOptions.allowClaudeCli, browserKeys: { claude: Boolean(aiOptions.anthropicApiKey), groq: Boolean(aiOptions.groqApiKey), gemini: Boolean(aiOptions.geminiApiKey) } }),
  });

  if (!courseId || !lectureIds?.length || !headerCookie) {
    return new Response('Missing required parameters', { status: 400 });
  }

  // Create SSE response headers
  const headers = {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  };

  // Create a transform stream for SSE
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  // Function to send progress updates
  const sendProgress = async (progress: Progress) => {
    try {
      await writer.write(
        new TextEncoder().encode(`data: ${JSON.stringify(progress)}\n\n`)
      );
    } catch (error) {
      log.warn('Error sending progress (client may have disconnected)', { error });
    }
  };

  // Start processing in the background
  (async () => {
    try {
      // Get course info for proper naming
      const courseInfo = await getCourseInfo(courseId, headerCookie);
      if (!courseInfo) {
        throw new Error('Failed to fetch course info');
      }

      await sendProgress({
        progress: 0,
        status: 'processing',
        message: 'Starting to process lectures...'
      });

      // Process each lecture
      for (let i = 0; i < lectureIds.length; i++) {
        const lectureId = lectureIds[i];
        try {
          // Send caption fetching status
          await sendProgress({
            progress: Math.round((i / lectureIds.length) * 100),
            status: 'processing',
            message: skipAI
              ? `Fetching captions for lecture ${i + 1} of ${lectureIds.length}`
              : `Processing lecture ${i + 1} of ${lectureIds.length}`,
            lectureId,
            captionStatus: 'fetching',
            llmStatus: skipAI ? 'skipped' : 'pending'
          });

          // Get lecture info (this fetches captions and optionally calls LLM)
          const lectureInfo = await getLectureInfo(courseId, lectureId, headerCookie, courseInfo, customPrompt, skipAI, aiOptions);
          if (!lectureInfo) {
            throw new Error(`Failed to process lecture ${lectureId}`);
          }

          // Send completion status for this lecture
          // Send completion status for this lecture with CONTENT
          await sendProgress({
            progress: Math.round(((i + 1) / lectureIds.length) * 100),
            status: 'processing',
            message: `Completed lecture ${i + 1} of ${lectureIds.length}`,
            lectureId,
            chapter: lectureInfo.chapterTitle,
            lecture: lectureInfo.lectureTitle,
            captionStatus: 'done',
            // Nothing to send to the AI when the lecture has no captions.
            llmStatus: skipAI || !lectureInfo.captionsFound ? 'skipped' : lectureInfo.llmSuccess ? 'done' : 'error',
            llmProvider: lectureInfo.llmProvider,
            error: lectureInfo.llmSuccess ? undefined : lectureInfo.llmError,
            // Stream the data back to client
            content: lectureInfo.content,
            chapterTitle: lectureInfo.chapterTitle,
            lectureTitle: lectureInfo.lectureTitle,
            objectIndex: lectureInfo.objectIndex
          });

        } catch (error) {
          log.error('Failed to process lecture', { courseId, lectureId, error });
          await sendProgress({
            progress: Math.round(((i + 1) / lectureIds.length) * 100),
            status: 'processing',
            message: `Failed to process lecture ${lectureId}`,
            lectureId,
            captionStatus: 'error',
            llmStatus: skipAI ? 'skipped' : 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      log.info('Generation finished', { courseId, lectures: lectureIds.length });

      // Send completion status
      await sendProgress({
        progress: 100,
        status: 'completed',
        message: 'All lectures have been processed successfully!'
      });

    } catch (error) {
      log.error('Generation failed', { courseId, error });
      await sendProgress({
        progress: 0,
        status: 'error',
        message: 'Failed to process lectures',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    } finally {
      await writer.close();
    }
  })();

  return new Response(stream.readable, { headers });
} 