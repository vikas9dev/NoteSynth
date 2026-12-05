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

// ---------------------------------------------------------------------------
// Playlists
// ---------------------------------------------------------------------------

const PLAYLIST_ID = /^[A-Za-z0-9_-]{10,64}$/;

/**
 * Extract a playlist ID from a YouTube URL (`playlist?list=…`, or a video URL
 * that also carries `&list=…`) or a bare playlist ID. Auto-generated mixes
 * (`RD…`) aren't real playlists and are ignored.
 */
export function extractPlaylistId(input: string): string | null {
  const value = input.trim();
  if (/^(PL|UU|OL|FL|LL)[A-Za-z0-9_-]{8,62}$/.test(value)) return value;

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  if (!['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) return null;
  const list = url.searchParams.get('list');
  return list && PLAYLIST_ID.test(list) && !list.startsWith('RD') ? list : null;
}

export function playlistUrl(playlistId: string): string {
  return `https://www.youtube.com/playlist?list=${playlistId}`;
}

export interface PlaylistVideo {
  videoId: string;
  title: string;
  duration?: string;
}

export interface PlaylistInfo {
  playlistId: string;
  title: string;
  author?: string;
  videos: PlaylistVideo[];
  /** True when the playlist had more videos than MAX_PLAYLIST_VIDEOS. */
  truncated: boolean;
}

export class PlaylistError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = 'PlaylistError';
  }
}

export const MAX_PLAYLIST_VIDEOS = 500;
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

type Json = Record<string, unknown>;

/** Collect every value stored under `key`, anywhere in a nested object. */
function findAll(node: unknown, key: string, out: unknown[] = []): unknown[] {
  if (Array.isArray(node)) {
    for (const item of node) findAll(item, key, out);
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push(v);
      findAll(v, key, out);
    }
  }
  return out;
}

function textOf(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return typeof value === 'string' ? value : undefined;
  const v = value as Json;
  if (typeof v.content === 'string') return v.content;
  if (typeof v.simpleText === 'string') return v.simpleText;
  if (Array.isArray(v.runs)) return v.runs.map((r) => (r as Json).text ?? '').join('');
  return undefined;
}

/** Video entries in a page of playlist data (current and older page layouts). */
function parseVideos(data: unknown): PlaylistVideo[] {
  const videos: PlaylistVideo[] = [];
  for (const raw of findAll(data, 'lockupViewModel')) {
    const lockup = raw as Json;
    if (lockup.contentType !== 'LOCKUP_CONTENT_TYPE_VIDEO' || typeof lockup.contentId !== 'string') continue;
    const title = textOf(((lockup.metadata as Json)?.lockupMetadataViewModel as Json)?.title);
    const badge = findAll(lockup.contentImage, 'thumbnailBadgeViewModel')[0] as Json | undefined;
    videos.push({ videoId: lockup.contentId, title: title || lockup.contentId, duration: typeof badge?.text === 'string' ? badge.text : undefined });
  }
  for (const raw of findAll(data, 'playlistVideoRenderer')) {
    const r = raw as Json;
    if (typeof r.videoId !== 'string' || r.isPlayable === false) continue;
    videos.push({ videoId: r.videoId, title: textOf(r.title) || r.videoId, duration: textOf(r.lengthText) });
  }
  return videos;
}

/** The token for the next page of videos, if there is one. */
function nextPageToken(data: unknown): string | null {
  const holders = [...findAll(data, 'continuationItemViewModel'), ...findAll(data, 'continuationItemRenderer')];
  for (const holder of holders) {
    const token = findAll(holder, 'token').find((t) => typeof t === 'string');
    if (typeof token === 'string') return token;
  }
  return null;
}

function readJsonAssignment(html: string, marker: string): unknown {
  const start = html.indexOf(marker);
  if (start === -1) return null;
  let i = html.indexOf('{', start);
  if (i === -1) return null;
  // Find the end of the JSON object by matching braces outside strings.
  const begin = i;
  let depth = 0;
  let inString = false;
  for (; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (ch === '\\') i++;
      else if (ch === '"') inString = false;
    } else if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return JSON.parse(html.slice(begin, i + 1));
  }
  return null;
}

/**
 * List the videos in a public or unlisted playlist. Reads YouTube's own playlist
 * page (no API key), then follows its "load more" pages up to MAX_PLAYLIST_VIDEOS.
 */
export async function fetchPlaylist(playlistId: string): Promise<PlaylistInfo> {
  let html: string;
  try {
    const res = await fetch(playlistUrl(playlistId), { headers: BROWSER_HEADERS, signal: AbortSignal.timeout(15000) });
    if (res.status === 429) throw new PlaylistError('YouTube is rate-limiting requests. Please try again in a few minutes.', 429);
    if (!res.ok) throw new PlaylistError('Could not load the playlist from YouTube.', 502);
    html = await res.text();
  } catch (error) {
    if (error instanceof PlaylistError) throw error;
    throw new PlaylistError('Could not reach YouTube. Please try again.', 502);
  }

  const data = readJsonAssignment(html, 'var ytInitialData') as Json | null;
  if (!data) throw new PlaylistError('Could not read the playlist page. YouTube may have changed its layout.', 502);
  if (!data.contents) {
    const alert = textOf((findAll(data, 'alertRenderer')[0] as Json | undefined)?.text);
    throw new PlaylistError(alert ? `${alert.replace(/\.$/, '')}, or it is private.` : 'This playlist is unavailable or private.', 404);
  }

  const meta = (data.metadata as Json | undefined)?.playlistMetadataRenderer as Json | undefined;
  const title = (typeof meta?.title === 'string' && meta.title) || `YouTube playlist ${playlistId}`;
  const ownerRun = textOf(findAll(data.header, 'ownerText')[0]);
  const byline = findAll(data.header, 'content').find((c): c is string => typeof c === 'string' && c.startsWith('by '));
  const author = ownerRun || byline?.slice(3);

  const seen = new Set<string>();
  const videos: PlaylistVideo[] = [];
  const add = (list: PlaylistVideo[]) => {
    for (const v of list) {
      if (!seen.has(v.videoId) && videos.length < MAX_PLAYLIST_VIDEOS) {
        seen.add(v.videoId);
        videos.push(v);
      }
    }
  };
  const tabs = (data.contents as Json).twoColumnBrowseResultsRenderer ?? data.contents;
  add(parseVideos(tabs));

  // Follow "load more" pages (YouTube shows 100 videos per page).
  let token = nextPageToken(tabs);
  const apiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1];
  const clientVersion = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] ?? '2.20250101.00.00';
  let truncated = false;
  for (let page = 0; token && page < 20; page++) {
    if (videos.length >= MAX_PLAYLIST_VIDEOS) {
      truncated = true;
      break;
    }
    const res = await fetch(`https://www.youtube.com/youtubei/v1/browse?prettyPrint=false${apiKey ? `&key=${apiKey}` : ''}`, {
      method: 'POST',
      headers: { ...BROWSER_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion, hl: 'en' } }, continuation: token }),
      signal: AbortSignal.timeout(15000),
    }).catch(() => null);
    if (!res?.ok) {
      truncated = true; // Keep what we have rather than failing the whole list.
      break;
    }
    const more = await res.json().catch(() => null);
    if (!more) {
      truncated = true;
      break;
    }
    add(parseVideos(more));
    token = nextPageToken(more);
  }

  if (videos.length === 0) throw new PlaylistError('This playlist has no videos that can be listed.', 404);
  return { playlistId, title, author, videos, truncated: truncated || Boolean(token && videos.length >= MAX_PLAYLIST_VIDEOS) };
}
