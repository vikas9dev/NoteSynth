import { NextResponse } from 'next/server';
import { createLogger } from '../../../utils/logger';
import { extractPlaylistId, fetchPlaylist, PlaylistError, type PlaylistInfo } from '../../../utils/youtube';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const log = createLogger('youtube');

export type YoutubePlaylistResponse = PlaylistInfo;

/** POST { url } -> the playlist's title and videos, for the user to pick from. */
export async function POST(request: Request) {
  let body: { url?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const playlistId = typeof body.url === 'string' ? extractPlaylistId(body.url) : null;
  if (!playlistId) {
    return NextResponse.json({ error: 'Please enter a valid YouTube playlist URL.' }, { status: 400 });
  }

  try {
    const playlist = await fetchPlaylist(playlistId);
    log.info('Playlist listed', { playlistId, videos: playlist.videos.length, truncated: playlist.truncated });
    return NextResponse.json(playlist satisfies YoutubePlaylistResponse);
  } catch (error) {
    log.warn('Playlist listing failed', { playlistId, error });
    if (error instanceof PlaylistError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: 'Could not load this playlist.' }, { status: 502 });
  }
}
