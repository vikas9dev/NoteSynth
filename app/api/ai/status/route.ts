import { NextResponse } from 'next/server';
import { detectClaudeCli, hasServerAnthropicKey } from '../../../utils/claudeProvider';
import { isLocalRequest } from '../../../utils/localRequest';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Which AI providers this NoteSynth server can use. Returns only booleans and the
 * CLI version, never keys.
 */
export async function GET(request: Request) {
  const cli = await detectClaudeCli();
  const local = isLocalRequest(request);

  return NextResponse.json(
    {
      claudeCli: {
        installed: cli.available,
        version: cli.version,
        // The CLI uses this machine's Claude login, so only local visitors may use it.
        usable: cli.available && local,
      },
      serverAnthropicKey: hasServerAnthropicKey(),
      groq: Boolean(process.env.GROQ_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
