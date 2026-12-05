/**
 * Best-effort detection of a logged-in Udemy session from the browsers installed
 * on the machine running the NoteSynth server.
 *
 * This only works when the server runs on the same machine (and OS user) as the
 * browser, e.g. `npm run dev` / `npm start` locally. Inside Docker or on a remote
 * host no browser profiles exist, so detection simply finds nothing and the
 * manual cookie flow is used instead.
 *
 * Supported:
 *   - Firefox (all OSes)                       – cookies stored in plain text
 *   - Chrome / Chromium / Brave / Edge (Linux)  – v10 + v11 (GNOME Keyring / KWallet via libsecret)
 *   - Chrome / Chromium / Brave / Edge (macOS)  – v10 via Keychain (macOS may show a prompt)
 * Not supported:
 *   - Chromium-based browsers on Windows (app-bound "v20" encryption)
 *
 * Every failure is swallowed: callers just get `null`.
 */
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface BrowserCookieResult {
  browser: string;
  profile: string;
  cookie: string;
  cookieCount: number;
}

interface Candidate {
  browser: string;
  profile: string;
  file: string;
  kind: 'chromium' | 'firefox';
  /** Name used to look up the Chromium safe-storage password. */
  keyName?: string;
}

interface FoundCookies {
  pairs: Array<{ name: string; value: string }>;
  lastAccess: number; // unix ms, used to pick the most recently used profile
}

// ---------------------------------------------------------------------------
// SQLite access via the built-in `node:sqlite` (Node >= 22.5). On older Node
// versions (e.g. the node:20 Docker image) this returns null and detection is skipped.
// ---------------------------------------------------------------------------

interface SqliteStatement {
  all(...params: unknown[]): Array<Record<string, unknown>>;
  get(...params: unknown[]): Record<string, unknown> | undefined;
}
interface SqliteDatabase {
  prepare(sql: string): SqliteStatement;
  close(): void;
}
type DatabaseSyncCtor = new (file: string) => SqliteDatabase;

function loadSqlite(): DatabaseSyncCtor | null {
  try {
    const getBuiltin = (process as unknown as { getBuiltinModule?: (id: string) => unknown }).getBuiltinModule;
    const mod = getBuiltin?.('node:sqlite') as { DatabaseSync?: DatabaseSyncCtor } | undefined;
    return mod?.DatabaseSync ?? null;
  } catch {
    return null;
  }
}

/** Browsers lock their cookie DB, so always work on a private temp copy. */
function withDbCopy<T>(DatabaseSync: DatabaseSyncCtor, file: string, fn: (db: SqliteDatabase) => T): T | null {
  let tmpDir: string | null = null;
  let db: SqliteDatabase | null = null;
  try {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'notesynth-ck-'));
    const copy = path.join(tmpDir, 'cookies.db');
    fs.copyFileSync(file, copy);
    for (const suffix of ['-wal', '-shm']) {
      if (fs.existsSync(file + suffix)) fs.copyFileSync(file + suffix, copy + suffix);
    }
    db = new DatabaseSync(copy);
    return fn(db);
  } catch {
    return null;
  } finally {
    try { db?.close(); } catch { /* ignore */ }
    if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// Candidate discovery
// ---------------------------------------------------------------------------

function listDirs(dir: string): string[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return [];
  }
}

function chromiumCandidates(browser: string, userDataDir: string, keyName: string): Candidate[] {
  const out: Candidate[] = [];
  for (const profile of listDirs(userDataDir)) {
    if (profile !== 'Default' && !profile.startsWith('Profile ')) continue;
    for (const rel of ['Network/Cookies', 'Cookies']) {
      // turbopackIgnore: these are browser profile paths on the user's machine,
      // not project files, so the build mustn't trace them into the output.
      const file = path.join(/*turbopackIgnore: true*/ userDataDir, profile, rel);
      if (fs.existsSync(/*turbopackIgnore: true*/ file)) {
        out.push({ browser, profile, file, kind: 'chromium', keyName });
        break;
      }
    }
  }
  return out;
}

function firefoxCandidates(profilesDir: string): Candidate[] {
  return listDirs(profilesDir)
    .map((profile) => ({ profile, file: path.join(profilesDir, profile, 'cookies.sqlite') }))
    .filter(({ file }) => fs.existsSync(file))
    .map(({ profile, file }) => ({ browser: 'Firefox', profile, file, kind: 'firefox' as const }));
}

function discoverCandidates(): Candidate[] {
  const home = os.homedir();
  const out: Candidate[] = [];

  if (process.platform === 'linux') {
    const cfg = process.env.XDG_CONFIG_HOME || path.join(home, '.config');
    out.push(
      ...chromiumCandidates('Chrome', path.join(cfg, 'google-chrome'), 'chrome'),
      ...chromiumCandidates('Chrome Beta', path.join(cfg, 'google-chrome-beta'), 'chrome'),
      ...chromiumCandidates('Chromium', path.join(cfg, 'chromium'), 'chromium'),
      ...chromiumCandidates('Chromium', path.join(home, 'snap/chromium/common/chromium'), 'chromium'),
      ...chromiumCandidates('Brave', path.join(cfg, 'BraveSoftware/Brave-Browser'), 'brave'),
      ...chromiumCandidates('Edge', path.join(cfg, 'microsoft-edge'), 'microsoft-edge'),
      ...firefoxCandidates(path.join(home, '.mozilla/firefox')),
      ...firefoxCandidates(path.join(home, 'snap/firefox/common/.mozilla/firefox')),
      ...firefoxCandidates(path.join(home, '.var/app/org.mozilla.firefox/.mozilla/firefox')),
    );
  } else if (process.platform === 'darwin') {
    const support = path.join(home, 'Library/Application Support');
    out.push(
      ...chromiumCandidates('Chrome', path.join(support, 'Google/Chrome'), 'Chrome Safe Storage'),
      ...chromiumCandidates('Chromium', path.join(support, 'Chromium'), 'Chromium Safe Storage'),
      ...chromiumCandidates('Brave', path.join(support, 'BraveSoftware/Brave-Browser'), 'Brave Safe Storage'),
      ...chromiumCandidates('Edge', path.join(support, 'Microsoft Edge'), 'Microsoft Edge Safe Storage'),
      ...firefoxCandidates(path.join(support, 'Firefox/Profiles')),
    );
  } else if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(home, 'AppData/Roaming');
    out.push(...firefoxCandidates(path.join(appData, 'Mozilla/Firefox/Profiles')));
  }

  return out;
}

// ---------------------------------------------------------------------------
// Chromium decryption
// ---------------------------------------------------------------------------

function run(cmd: string, args: string[], timeoutMs = 5000): Promise<string | null> {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: timeoutMs }, (err, stdout) => {
      if (err) return resolve(null);
      const out = stdout.replace(/\r?\n$/, '');
      resolve(out.length > 0 ? out : null);
    });
  });
}

const LIBSECRET_PY = `
import sys
import gi
gi.require_version('Secret', '1')
from gi.repository import Secret
schema = Secret.Schema.new("chrome_libsecret_os_crypt_password_v2", Secret.SchemaFlags.DONT_MATCH_NAME,
                           {"application": Secret.SchemaAttributeType.STRING})
pw = Secret.password_lookup_sync(schema, {"application": sys.argv[1]}, None)
if pw:
    sys.stdout.write(pw)
`;

const passwordCache = new Map<string, Promise<string | null>>();

/** Fetch the browser's "safe storage" password from the OS keyring. */
function getSafeStoragePassword(keyName: string): Promise<string | null> {
  if (!passwordCache.has(keyName)) {
    const lookup = (async () => {
      if (process.platform === 'darwin') {
        return run('security', ['find-generic-password', '-w', '-s', keyName], 30000);
      }
      // Linux: prefer secret-tool, fall back to python3 + libsecret GObject bindings.
      return (
        (await run('secret-tool', ['lookup', 'application', keyName])) ??
        (await run('python3', ['-c', LIBSECRET_PY, keyName]))
      );
    })();
    passwordCache.set(keyName, lookup);
    // Only remember successful lookups: a locked keyring may be unlocked later.
    lookup.then(
      (password) => { if (!password) passwordCache.delete(keyName); },
      () => passwordCache.delete(keyName),
    );
  }
  return passwordCache.get(keyName)!;
}

function deriveKey(password: string): Buffer {
  const iterations = process.platform === 'darwin' ? 1003 : 1;
  return crypto.pbkdf2Sync(password, 'saltysalt', iterations, 16, 'sha1');
}

function decryptChromium(encrypted: Buffer, keys: { v10: Buffer | null; v11: Buffer | null }, dbVersion: number): string | null {
  const prefix = encrypted.subarray(0, 3).toString('latin1');
  const key = prefix === 'v10' ? keys.v10 : prefix === 'v11' ? keys.v11 : null;
  if (!key) return null;
  try {
    const decipher = crypto.createDecipheriv('aes-128-cbc', key, Buffer.alloc(16, ' '));
    let plain = Buffer.concat([decipher.update(encrypted.subarray(3)), decipher.final()]);
    // Since cookie DB version 24, Chromium prefixes the plaintext with SHA256(host_key).
    if (dbVersion >= 24) plain = plain.subarray(32);
    return plain.toString('utf8');
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Readers
// ---------------------------------------------------------------------------

/**
 * SQL condition matching udemy.com and its subdomains only, never look-alike
 * domains such as "eviludemy.com". `col` is a fixed column name, not user input.
 */
function udemyHostCondition(col: 'host_key' | 'host'): string {
  return `(${col} IN ('udemy.com', '.udemy.com', 'www.udemy.com') OR ${col} LIKE '%.udemy.com')`;
}

async function readChromium(DatabaseSync: DatabaseSyncCtor, c: Candidate): Promise<FoundCookies | null> {
  const rows = withDbCopy(DatabaseSync, c.file, (db) => {
    const meta = db.prepare(`SELECT value FROM meta WHERE key = 'version'`).get();
    const version = Number(meta?.value ?? 0);
    const cookies = db
      .prepare(
        `SELECT name, value, encrypted_value,
                (last_access_utc / 1000) - 11644473600000 AS last_access_ms FROM cookies
         WHERE ${udemyHostCondition('host_key')} ORDER BY name`,
      )
      .all();
    return { version, cookies };
  });
  if (!rows || rows.cookies.length === 0) return null;

  const needsKeyring = rows.cookies.some((r) => {
    const enc = r.encrypted_value as Uint8Array | null;
    return enc && enc.length > 3 && Buffer.from(enc.subarray(0, 3)).toString('latin1') !== 'v10';
  });
  const keyringPassword = needsKeyring && c.keyName ? await getSafeStoragePassword(c.keyName) : null;
  const keys = {
    // On Linux v10 always uses the hard-coded password; on macOS v10 uses the Keychain password.
    v10: process.platform === 'darwin'
      ? (c.keyName ? await getSafeStoragePassword(c.keyName).then((p) => (p ? deriveKey(p) : null)) : null)
      : deriveKey('peanuts'),
    v11: keyringPassword ? deriveKey(keyringPassword) : null,
  };

  const pairs: FoundCookies['pairs'] = [];
  let lastAccess = 0;
  for (const r of rows.cookies) {
    const enc = r.encrypted_value as Uint8Array | null;
    const value = enc && enc.length > 0 ? decryptChromium(Buffer.from(enc), keys, rows.version) : String(r.value ?? '');
    if (value === null) continue;
    pairs.push({ name: String(r.name), value });
    lastAccess = Math.max(lastAccess, Number(r.last_access_ms ?? 0));
  }
  return pairs.length > 0 ? { pairs, lastAccess } : null;
}

function readFirefox(DatabaseSync: DatabaseSyncCtor, c: Candidate): FoundCookies | null {
  const rows = withDbCopy(DatabaseSync, c.file, (db) =>
    db.prepare(`SELECT name, value, lastAccessed / 1000 AS last_access_ms FROM moz_cookies WHERE ${udemyHostCondition('host')} ORDER BY name`).all(),
  );
  if (!rows || rows.length === 0) return null;
  return {
    pairs: rows.map((r) => ({ name: String(r.name), value: String(r.value) })),
    lastAccess: Math.max(...rows.map((r) => Number(r.last_access_ms ?? 0))),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Cookies without which the Udemy API treats the request as logged out. */
const SESSION_COOKIES = ['access_token', 'dj_session_id'];

export async function findUdemyCookieFromBrowsers(): Promise<BrowserCookieResult | null> {
  const DatabaseSync = loadSqlite();
  if (!DatabaseSync) return null;

  let best: (BrowserCookieResult & { lastAccess: number }) | null = null;

  for (const c of discoverCandidates()) {
    let found: FoundCookies | null = null;
    try {
      found = c.kind === 'firefox' ? readFirefox(DatabaseSync, c) : await readChromium(DatabaseSync, c);
    } catch {
      found = null;
    }
    if (!found) continue;

    // Only accept profiles that look logged in.
    if (!found.pairs.some((p) => SESSION_COOKIES.includes(p.name) && p.value)) continue;

    // De-duplicate by name (same cookie can exist on www.udemy.com and .udemy.com).
    const byName = new Map<string, string>();
    for (const p of found.pairs) if (!byName.has(p.name) || p.value) byName.set(p.name, p.value);
    const cookie = [...byName].map(([n, v]) => `${n}=${v}`).join('; ');

    if (!best || found.lastAccess > best.lastAccess) {
      best = { browser: c.browser, profile: c.profile, cookie, cookieCount: byName.size, lastAccess: found.lastAccess };
    }
  }

  if (!best) return null;
  const { lastAccess: _ignored, ...result } = best;
  void _ignored;
  return result;
}
