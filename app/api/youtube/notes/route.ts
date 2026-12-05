import { NextResponse } from 'next/server';
import { createLogger } from '../../../utils/logger';
import { isLocalRequest } from '../../../utils/localRequest';
import { generateStructuredNotes, readCustomPrompt, type AiOptions } from '../../../utils/llmService';
import {
  captionsToMarkdown,
  captionsToText,
  describeCaptionError,
  extractVideoId,
  fetchCaptions,
  getVideoInfo,
  watchUrl,
} from '../../../utils/youtube';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const log = createLogger('youtube');

export interface YoutubeNotesResponse {
  videoId: string;
  title: string;
  url: string;
  content: string;
  mode: 'captions-only' | 'ai-notes';
  llmStatus: 'skipped' | 'done' | 'error';
  llmProvider?: string;
  error?: string;
}

/**
 * POST { url, title?, customPrompt? } -> Markdown for one YouTube video.
 * Same headers as the Udemy flow: X-Download-Content-Type, X-AI-Provider
 * and the optional API key headers.
 */
export async function POST(request: Request) {
  let body: { url?: unknown; title?: unknown; customPrompt?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const videoId = typeof body.url === 'string' ? extractVideoId(body.url) : null;
  if (!videoId) {
    return NextResponse.json({ error: 'Please enter a valid YouTube video URL.' }, { status: 400 });
  }

  const skipAI = request.headers.get('X-Download-Content-Type') !== 'ai-notes';
  // The prompt travels in the body: as a header it can exceed the 16 KB header limit (HTTP 431).
  const { prompt: customPrompt, error: promptError } = skipAI ? {} : readCustomPrompt(body.customPrompt);
  if (promptError) {
    return NextResponse.json({ error: promptError }, { status: 400 });
  }
  const aiOptions: AiOptions = {
    signal: request.signal,
    provider: request.headers.get('X-AI-Provider') === 'groq-gemini' ? 'groq-gemini' : 'claude',
    allowClaudeCli: isLocalRequest(request),
    anthropicApiKey: request.headers.get('X-Anthropic-Api-Key')?.trim() || undefined,
    groqApiKey: request.headers.get('X-Groq-Api-Key')?.trim() || undefined,
    geminiApiKey: request.headers.get('X-Gemini-Api-Key')?.trim() || undefined,
  };

  log.info('YouTube notes requested', { videoId, mode: skipAI ? 'captions-only' : 'ai-notes' });

  // Title: user's choice, else YouTube's, else the video ID.
  const userTitle = typeof body.title === 'string' ? body.title.trim().slice(0, 200) : '';
  const info = await getVideoInfo(videoId);
  const title = userTitle || info?.title || `YouTube video ${videoId}`;
  const url = watchUrl(videoId);

  let segments;
  try {
    segments = await fetchCaptions(videoId);
  } catch (error) {
    // If YouTube doesn't know the video either, it's missing or private.
    const { message, status } = info
      ? describeCaptionError(error)
      : { message: 'This video is unavailable or private.', status: 404 };
    log.warn('Caption fetch failed', { videoId, error });
    return NextResponse.json({ error: message }, { status });
  }
  if (segments.length === 0) {
    return NextResponse.json({ error: 'This video has no captions.' }, { status: 404 });
  }

  const header = `# ${title}\n\n> Source: [${info?.author ? `${info.author} on YouTube` : 'YouTube'}](${url})\n\n`;
  const captionsMarkdown = header + captionsToMarkdown(segments);

  if (skipAI) {
    log.info('YouTube captions ready', { videoId, segments: segments.length });
    return NextResponse.json({
      videoId, title, url, content: captionsMarkdown, mode: 'captions-only', llmStatus: 'skipped',
    } satisfies YoutubeNotesResponse);
  }

  let result;
  try {
    result = await generateStructuredNotes(captionsToText(segments), title, customPrompt, aiOptions);
  } catch (error) {
    log.error('AI notes failed, returning captions', { videoId, error });
    result = { llmSuccess: false, content: '', error: error instanceof Error ? error.message : 'AI note generation failed' };
  }

  log.info('YouTube notes ready', { videoId, llmSuccess: result.llmSuccess, provider: result.provider });
  return NextResponse.json({
    videoId,
    title,
    url,
    // Never lose the captions: fall back to them if every AI provider failed.
    content: result.llmSuccess ? `${result.content}\n\n---\n\nSource: ${url}\n` : captionsMarkdown,
    mode: 'ai-notes',
    llmStatus: result.llmSuccess ? 'done' : 'error',
    llmProvider: result.provider,
    error: result.llmSuccess ? undefined : result.error,
  } satisfies YoutubeNotesResponse);
}
