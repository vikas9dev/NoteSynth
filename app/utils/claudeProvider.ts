/**
 * Claude integration for AI notes.
 *
 *  1. Claude Code CLI  – used when the `claude` command is installed on the machine
 *     running NoteSynth. It runs headless with NO tools and NO MCP servers, in an
 *     empty temp directory, so caption text can only ever produce text output.
 *     It acts with the local user's Claude login, so callers must only use it for
 *     requests from this machine (see isLocalRequest).
 *  2. Claude API       – used with an API key (server ANTHROPIC_API_KEY, or one the
 *     user entered in Settings).
 *
 * Environment:
 *   CLAUDE_CLI_ENABLED=false   never use the CLI
 *   CLAUDE_CLI_PATH            path to the claude binary (default: "claude" on PATH)
 *   CLAUDE_MODEL               model for API calls (default: claude-opus-5-5)
 */
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { createLogger } from './logger';

const log = createLogger('claude');

const CLI_PATH = process.env.CLAUDE_CLI_PATH || 'claude';
const CLI_TIMEOUT_MS = 5 * 60 * 1000;
const API_MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';

export interface ClaudeCliStatus {
  available: boolean;
  version?: string;
}

let cliCache: { status: ClaudeCliStatus; at: number } | null = null;
const CLI_CACHE_MS = 60 * 1000;

/** Check whether the Claude Code CLI is installed (cached for a minute). */
export function detectClaudeCli(): Promise<ClaudeCliStatus> {
  if (process.env.CLAUDE_CLI_ENABLED === 'false') return Promise.resolve({ available: false });
  if (cliCache && Date.now() - cliCache.at < CLI_CACHE_MS) return Promise.resolve(cliCache.status);

  return new Promise((resolve) => {
    execFile(/*turbopackIgnore: true*/ CLI_PATH, ['--version'], { timeout: 10000 }, (err, stdout) => {
      const status: ClaudeCliStatus = err
        ? { available: false }
        : { available: true, version: stdout.trim().split(/\s+/)[0] || undefined };
      cliCache = { status, at: Date.now() };
      resolve(status);
    });
  });
}

/** True when an API key is configured on the server. */
export function hasServerAnthropicKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

interface CliJsonResult {
  is_error?: boolean;
  subtype?: string;
  stop_reason?: string;
  result?: string;
}

/** Generate notes with the local Claude Code CLI (no tools, no MCP, empty cwd). */
export async function generateWithClaudeCli(prompt: string): Promise<string> {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'notesynth-claude-'));
  try {
    const stdout = await new Promise<string>((resolve, reject) => {
      const child = spawn(
        /*turbopackIgnore: true*/ CLI_PATH,
        ['-p', '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--no-session-persistence'],
        { cwd: workDir, stdio: ['pipe', 'pipe', 'pipe'] },
      );

      let out = '';
      let err = '';
      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`Claude CLI timed out after ${CLI_TIMEOUT_MS / 1000}s`));
      }, CLI_TIMEOUT_MS);

      child.stdout.on('data', (d) => (out += d));
      child.stderr.on('data', (d) => (err += d));
      child.on('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code === 0 || out.trim().startsWith('{')) resolve(out);
        else reject(new Error(`Claude CLI exited with code ${code}: ${err.trim().slice(0, 300)}`));
      });

      child.stdin.end(prompt);
    });

    let parsed: CliJsonResult;
    try {
      parsed = JSON.parse(stdout) as CliJsonResult;
    } catch {
      throw new Error('Claude CLI returned output that is not JSON');
    }
    if (parsed.is_error || parsed.stop_reason === 'refusal') {
      throw new Error(`Claude CLI failed: ${parsed.subtype ?? parsed.stop_reason ?? 'unknown error'}: ${String(parsed.result ?? '').slice(0, 300)}`);
    }
    const text = (parsed.result ?? '').trim();
    if (!text) throw new Error('Claude CLI returned an empty result');
    return text;
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

/** Generate notes with the Claude API. */
export async function generateWithClaudeApi(prompt: string, apiKey?: string): Promise<string> {
  const client = new Anthropic(apiKey ? { apiKey } : {});

  const stream = client.beta.messages.stream({
    model: API_MODEL,
    max_tokens: 64000,
    output_config: { effort: 'medium' },
    // Server-side fallback: if the model declines, the API retries on a suitable model.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    messages: [{ role: 'user', content: prompt }],
  });
  const message = await stream.finalMessage();

  if (message.stop_reason === 'refusal') {
    throw new Error(`Claude API declined the request (${message.stop_details?.category ?? 'no category'})`);
  }
  if (message.stop_reason === 'max_tokens') {
    log.warn('Claude API response hit max_tokens; notes may be truncated', { model: message.model });
  }

  const text = message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();
  if (!text) throw new Error('Claude API returned no text');
  return text;
}

/** Turn SDK errors into short, user-readable messages (never includes the key). */
export function describeClaudeApiError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return 'Claude API key is invalid';
  if (error instanceof Anthropic.PermissionDeniedError) return 'Claude API key lacks permission for this model';
  if (error instanceof Anthropic.RateLimitError) return 'Claude API rate limit reached';
  if (error instanceof Anthropic.APIError) return `Claude API error ${error.status ?? ''}`.trim();
  return error instanceof Error ? error.message : String(error);
}
