/**
 * YouTube helpers: parse a video URL, look up its title, fetch its captions and
 * format them as Markdown. Uses the public oEmbed endpoint (no API key) and the
 * youtube-transcript package (no API key).
 */
import {
  YoutubeTranscript,
  YoutubeTranscriptDisabledError,
  YoutubeTranscriptNotAvailableError,
  YoutubeTranscriptNotAvailableLanguageError,
  YoutubeTranscriptTooManyRequestError,
  YoutubeTranscriptVideoUnavailableError,
  type TranscriptResponse,
} from 'youtube-transcript';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** Extract the 11-character video ID from any common YouTube URL form (or a bare ID). */
export function extractVideoId(input: string): string | null {
  const value = input.trim();
  if (VIDEO_ID.test(value)) return value;

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  let id: string | null = null;
  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1] ?? null;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v');
    if (!id) {
      const [, kind, candidate] = url.pathname.split('/');
      if (['embed', 'shorts', 'live', 'v'].includes(kind)) id = candidate ?? null;
    }
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

export function watchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export interface VideoInfo {
  title: string;
  author?: string;
}

/** Look up the video's title via YouTube's public oEmbed endpoint. */
export async function getVideoInfo(videoId: string): Promise<VideoInfo | null> {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(videoId))}`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string };
    return data.title ? { title: data.title, author: data.author_name } : null;
  } catch {
    return null;
  }
}

/** Fetch English captions, falling back to the video's default caption track. */
export async function fetchCaptions(videoId: string): Promise<TranscriptResponse[]> {
  try {
    return await YoutubeTranscript.fetchTranscript(videoId, { lang: 'en' });
  } catch (error) {
    if (error instanceof YoutubeTranscriptNotAvailableLanguageError) {
      return YoutubeTranscript.fetchTranscript(videoId);
    }
    throw error;
  }
}

/** A short, user-readable reason for a transcript failure. */
export function describeCaptionError(error: unknown): { message: string; status: number } {
  if (error instanceof YoutubeTranscriptVideoUnavailableError) return { message: 'This video is unavailable or private.', status: 404 };
  if (error instanceof YoutubeTranscriptDisabledError) return { message: 'Captions are turned off for this video.', status: 404 };
  if (error instanceof YoutubeTranscriptNotAvailableError) return { message: 'This video has no captions.', status: 404 };
  if (error instanceof YoutubeTranscriptTooManyRequestError) return { message: 'YouTube is rate-limiting requests. Please try again in a few minutes.', status: 429 };
  return { message: 'Could not fetch captions for this video.', status: 502 };
}

/** Plain transcript text, for sending to the AI. */
export function captionsToText(segments: TranscriptResponse[]): string {
  return segments.map((s) => s.text.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ');
}

/**
 * Captions as readable Markdown paragraphs. Auto-generated captions have little
 * punctuation, so paragraphs break on sentence ends when available and otherwise
 * every ~600 characters.
 */
export function captionsToMarkdown(segments: TranscriptResponse[]): string {
  const paragraphs: string[] = [];
  let current = '';
  for (const segment of segments) {
    const text = segment.text.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    current = current ? `${current} ${text}` : text;
    const endsSentence = /[.!?]["')\]]?$/.test(current);
    if ((current.length > 400 && endsSentence) || current.length > 600) {
      paragraphs.push(current);
      current = '';
    }
  }
  if (current) paragraphs.push(current);
  return paragraphs.join('\n\n');
}
