import { NextResponse } from 'next/server';
import { findUdemyCookieFromBrowsers } from '../../../utils/browserCookies';
import { createLogger } from '../../../utils/logger';

const log = createLogger('browser-cookie');

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Only serve browser cookies to requests addressed to this machine via a loopback
 * hostname. This blocks access over the LAN / a public deployment and also defeats
 * DNS-rebinding (the Host header would carry the attacker's domain).
 */
function isLocalRequest(request: Request): boolean {
  const host = request.headers.get('host') ?? '';
  const hostname = host.startsWith('[') ? host.slice(0, host.indexOf(']') + 1) : host.split(':')[0];
  return LOCAL_HOSTNAMES.has(hostname.toLowerCase());
}

export async function GET(request: Request) {
  const noStore = { 'Cache-Control': 'no-store' };

  if (process.env.BROWSER_COOKIE_AUTODETECT === 'false' || !isLocalRequest(request)) {
    return NextResponse.json({ found: false }, { headers: noStore });
  }

  try {
    const result = await findUdemyCookieFromBrowsers();
    log.info('Browser cookie detection finished', result ? { found: true, browser: result.browser, profile: result.profile, cookies: result.cookieCount } : { found: false });
    if (!result) {
      return NextResponse.json({ found: false }, { headers: noStore });
    }
    return NextResponse.json(
      { found: true, cookie: result.cookie, browser: result.browser, profile: result.profile },
      { headers: noStore },
    );
  } catch (error) {
    log.error('Browser cookie detection failed', { error });
    return NextResponse.json({ found: false }, { headers: noStore });
  }
}
