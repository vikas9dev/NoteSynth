const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * True when the request was addressed to this machine via a loopback hostname.
 * Used to gate features that act with the local user's credentials (browser
 * cookies, the Claude Code CLI login). Blocks access over the LAN / a public
 * deployment and defeats DNS rebinding (the Host header would carry the
 * attacker's domain).
 */
export function isLocalRequest(request: Request): boolean {
  const host = request.headers.get('host') ?? '';
  const hostname = host.startsWith('[') ? host.slice(0, host.indexOf(']') + 1) : host.split(':')[0];
  return LOCAL_HOSTNAMES.has(hostname.toLowerCase());
}
