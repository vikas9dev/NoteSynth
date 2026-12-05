import { NextResponse } from 'next/server';
import { findUdemyCookieFromBrowsers } from '../../../utils/browserCookies';
import { createLogger } from '../../../utils/logger';
import { isLocalRequest } from '../../../utils/localRequest';

const log = createLogger('browser-cookie');

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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
