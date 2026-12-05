const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

function isLoopbackAddress(address: string): boolean {
  let value = address.trim().toLowerCase().replace(/^"|"$/g, '');
  // Strip brackets and ports: "[::1]:3000", "127.0.0.1:3000".
  if (value.startsWith('[')) value = value.slice(1, value.indexOf(']'));
  else if (/^[\d.]+:\d+$/.test(value)) value = value.split(':')[0];
  if (value.startsWith('::ffff:')) value = value.slice(7);
  return value === '::1' || /^127(\.\d{1,3}){3}$/.test(value);
}

function allLoopback(header: string | null, extract: (part: string) => string | null = (p) => p): boolean {
  if (header === null) return true;
  const parts = header.split(',').map(extract);
  return parts.length > 0 && parts.every((part) => part !== null && isLoopbackAddress(part));
}

/**
 * True when the request looks like it came from this machine to a loopback
 * address. Used to gate features that act with the local user's credentials
 * (browser cookies, the Claude Code CLI login).
 *
 * Route handlers can't see the socket address, so this is header-based:
 * - the Host header must be a loopback name (defeats DNS rebinding), and
 * - every client address Next.js or a proxy recorded (X-Forwarded-For, which
 *   Next fills from the socket when the client sends none, X-Real-IP,
 *   Forwarded) must be loopback.
 *
 * Headers can still be forged by a client that can reach the server, so the
 * real protection is that `npm run dev` / `npm start` listen on 127.0.0.1 only.
 * Set LOCAL_FEATURES=false (the Docker image does) to turn these features off.
 */
export function isLocalRequest(request: Request): boolean {
  if (process.env.LOCAL_FEATURES === 'false') return false;

  const host = request.headers.get('host') ?? '';
  const hostname = host.startsWith('[') ? host.slice(0, host.indexOf(']') + 1) : host.split(':')[0];
  if (!LOCAL_HOSTNAMES.has(hostname.toLowerCase())) return false;

  const headers = request.headers;
  return (
    allLoopback(headers.get('x-forwarded-for')) &&
    allLoopback(headers.get('x-real-ip')) &&
    allLoopback(headers.get('forwarded'), (part) => {
      const match = /(?:^|;)\s*for=("[^"]*"|[^;]*)/i.exec(part);
      return match ? match[1] : null;
    })
  );
}
