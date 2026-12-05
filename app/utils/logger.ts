/**
 * Server-side logger that writes to a dedicated log file in addition to the console.
 *
 *   logs/notesynth-YYYY-MM-DD.log   (one JSON object per line)
 *
 * The directory can be changed with LOG_DIR; set LOG_TO_FILE=false to disable file
 * output. Never pass cookies, API keys or signed URLs in `meta`.
 */
import fs from 'node:fs';
import path from 'node:path';

type Level = 'info' | 'warn' | 'error';

const LOG_DIR = process.env.LOG_DIR || path.join(process.cwd(), 'logs');
const FILE_ENABLED = process.env.LOG_TO_FILE !== 'false';
let dirReady = false;

function serialize(value: unknown): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, cause: value.cause instanceof Error ? value.cause.message : value.cause };
  }
  return value;
}

function write(level: Level, scope: string, message: string, meta?: Record<string, unknown>) {
  const consoleFn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  consoleFn(`[${scope}] ${message}`, meta ?? '');

  if (!FILE_ENABLED) return;
  try {
    if (!dirReady) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
      dirReady = true;
    }
    const now = new Date();
    const entry: Record<string, unknown> = { time: now.toISOString(), level, scope, message };
    if (meta) {
      for (const [k, v] of Object.entries(meta)) entry[k] = serialize(v);
    }
    const file = path.join(LOG_DIR, `notesynth-${now.toISOString().slice(0, 10)}.log`);
    fs.appendFileSync(file, JSON.stringify(entry) + '\n');
  } catch {
    // Logging must never break a request (e.g. read-only filesystem).
  }
}

export function createLogger(scope: string) {
  return {
    info: (message: string, meta?: Record<string, unknown>) => write('info', scope, message, meta),
    warn: (message: string, meta?: Record<string, unknown>) => write('warn', scope, message, meta),
    error: (message: string, meta?: Record<string, unknown>) => write('error', scope, message, meta),
  };
}

/** Strip query string (signed tokens) from a URL before logging it. */
export function redactUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`;
  } catch {
    return '[invalid url]';
  }
}
