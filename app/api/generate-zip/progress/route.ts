import { Progress } from '../../../types/progress';
import { getCourseInfo, getLectureInfo } from '../../../utils/udemy';
import { createLogger } from '../../../utils/logger';
import { isLocalRequest } from '../../../utils/localRequest';
import { readCustomPrompt, type AiOptions } from '../../../utils/llmService';

const log = createLogger('generate');

/** Most lectures one run may ask for. */
const MAX_LECTURES = 1000;

/**
 * POST { courseId, lectureIds, cookie, customPrompt? } -> Server-Sent Events with progress.
 * The cookie and prompt travel in the body: as headers they can exceed Node's 16 KB
 * header limit and fail with HTTP 431. Mode and AI settings stay in headers
 * (X-Download-Content-Type, X-AI-Provider and the optional API key headers).
 */
export async function POST(request: Request) {
  let body: { courseId?: unknown; lectureIds?: unknown; cookie?: unknown; customPrompt?: unknown };
  try {
    body = await request.json();
  } catch {
    return new Response('Invalid request body', { status: 400 });
  }

  const courseId = typeof body.courseId === 'string' || typeof body.courseId === 'number' ? String(body.courseId) : '';
  const lectureIds = Array.isArray(body.lectureIds)
    ? body.lectureIds.map(String).filter((id) => /^\d+$/.test(id))
    : [];
  const cookie = typeof body.cookie === 'string' ? body.cookie : '';

  // 'captions-only' skips AI processing
  const skipAI = request.headers.get('X-Download-Content-Type') === 'captions-only';
  const { prompt: customPrompt, error: promptError } = skipAI ? {} : readCustomPrompt(body.customPrompt);

  // Aborted when the browser disconnects (tab closed, Cancel pressed).
  const signal = request.signal;

  // AI provider settings. The Claude Code CLI acts with this machine's Claude login,
  // so it is only offered to requests made from this machine.
  const aiOptions: AiOptions = {
    provider: request.headers.get('X-AI-Provider') === 'groq-gemini' ? 'groq-gemini' : 'claude',
    allowClaudeCli: isLocalRequest(request),
    anthropicApiKey: request.headers.get('X-Anthropic-Api-Key')?.trim() || undefined,
    groqApiKey: request.headers.get('X-Groq-Api-Key')?.trim() || undefined,
    geminiApiKey: request.headers.get('X-Gemini-Api-Key')?.trim() || undefined,
    signal,
  };

  log.info('Generation requested', {
    courseId,
    lectures: lectureIds.length,
    mode: skipAI ? 'captions-only' : 'ai-notes',
    ...(skipAI ? {} : { provider: aiOptions.provider, claudeCliAllowed: aiOptions.allowClaudeCli, browserKeys: { claude: Boolean(aiOptions.anthropicApiKey), groq: Boolean(aiOptions.groqApiKey), gemini: Boolean(aiOptions.geminiApiKey) } }),
  });

  if (!courseId || lectureIds.length === 0 || !cookie) {
    return new Response('Missing required parameters', { status: 400 });
  }
  if (lectureIds.length > MAX_LECTURES) {
    return new Response(`Too many lectures in one run (maximum ${MAX_LECTURES})`, { status: 400 });
  }
  if (promptError) {
    return new Response(promptError, { status: 400 });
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
  const encoder = new TextEncoder();

  // Function to send progress updates
  const sendProgress = async (progress: Progress) => {
    if (signal.aborted) return;
    try {
      await writer.write(encoder.encode(`data: ${JSON.stringify(progress)}\n\n`));
    } catch (error) {
      log.warn('Error sending progress (client may have disconnected)', { error });
    }
  };

  // Process in the background while the response streams.
  const run = async () => {
    try {
      // Get course info for proper naming
      const courseInfo = await getCourseInfo(courseId, cookie);
      if (!courseInfo) {
        throw new Error('Failed to fetch course info');
      }

      await sendProgress({
        progress: 0,
        status: 'processing',
        message: 'Starting to process lectures...'
      });

      for (let i = 0; i < lectureIds.length; i++) {
        if (signal.aborted) {
          log.info('Generation cancelled by the client', { courseId, done: i, lectures: lectureIds.length });
          return;
        }
        const lectureId = lectureIds[i];
        try {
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

          // Fetches captions and, in AI notes mode, calls the AI provider.
          const lectureInfo = await getLectureInfo(courseId, lectureId, cookie, courseInfo, customPrompt, skipAI, aiOptions);
          if (!lectureInfo) {
            throw new Error(`Failed to process lecture ${lectureId}`);
          }

          // Completion status for this lecture, with its content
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
            content: lectureInfo.content,
            chapterTitle: lectureInfo.chapterTitle,
            lectureTitle: lectureInfo.lectureTitle,
            objectIndex: lectureInfo.objectIndex
          });

        } catch (error) {
          if (signal.aborted) return;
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

      await sendProgress({
        progress: 100,
        status: 'completed',
        message: 'All lectures have been processed.'
      });

    } catch (error) {
      if (signal.aborted) return;
      log.error('Generation failed', { courseId, error });
      await sendProgress({
        progress: 0,
        status: 'error',
        message: 'Failed to process lectures',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    } finally {
      // Closing fails when the client already disconnected; nothing is left to do then.
      await writer.close().catch(() => {});
    }
  };
  run().catch((error) => log.error('Generation stream crashed', { courseId, error }));

  return new Response(stream.readable, { headers });
}
