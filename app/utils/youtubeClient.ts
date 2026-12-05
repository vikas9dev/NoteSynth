/** Browser-side helpers shared by the YouTube video and playlist views. */

export function safeFileName(title: string, fallback: string): string {
  const base = title
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 80)
    .replace(/-+$/, '');
  return base || fallback;
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** What the URL box holds: a single video, a playlist, or a video opened inside a playlist. */
export function classifyYouTubeInput(value: string): { kind: 'video' | 'playlist' | 'invalid'; hasPlaylist: boolean } {
  const v = value.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(v)) return { kind: 'video', hasPlaylist: false };
  if (/^(PL|UU|OL|FL|LL)[A-Za-z0-9_-]{8,62}$/.test(v)) return { kind: 'playlist', hasPlaylist: true };
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  } catch {
    return { kind: 'invalid', hasPlaylist: false };
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  if (!['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) return { kind: 'invalid', hasPlaylist: false };
  const list = url.searchParams.get('list');
  const hasPlaylist = Boolean(list && !list.startsWith('RD'));
  const isVideo = host === 'youtu.be' || url.searchParams.has('v') || /^\/(embed|shorts|live|v)\//.test(url.pathname);
  if (isVideo) return { kind: 'video', hasPlaylist };
  return { kind: hasPlaylist ? 'playlist' : 'invalid', hasPlaylist };
}
