import pLimit from 'p-limit';
import { createLogger } from './logger';
import { detectClaudeCli, describeClaudeApiError, generateWithClaudeApi, generateWithClaudeCli, hasServerAnthropicKey } from './claudeProvider';

const log = createLogger('llm');

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Gemini model for AI notes; override with GEMINI_MODEL. */
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';

/** Placeholder a prompt must contain; the lecture transcript replaces it. */
export const TRANSCRIPT_PLACEHOLDER = '{{TRANSCRIPT}}';

/**
 * Put the transcript into the prompt. A replacer function keeps `$&`, `$'` and friends
 * in the transcript literal instead of being read as replacement patterns.
 */
const MAX_CUSTOM_PROMPT_LENGTH = 20000;

/**
 * Read an optional custom prompt from a request body.
 * Returns an error message when it can't be used, so the route can answer 400.
 */
export function readCustomPrompt(value: unknown): { prompt?: string; error?: string } {
  if (value === undefined || value === null || value === '') return {};
  if (typeof value !== 'string') return { error: 'customPrompt must be a string' };
  if (value.length > MAX_CUSTOM_PROMPT_LENGTH) {
    return { error: `Custom prompt is longer than ${MAX_CUSTOM_PROMPT_LENGTH} characters` };
  }
  if (!value.includes(TRANSCRIPT_PLACEHOLDER)) {
    return { error: `Custom prompt must include the ${TRANSCRIPT_PLACEHOLDER} placeholder` };
  }
  return { prompt: value };
}

export function fillPrompt(template: string, transcript: string): string {
  return template.replace(TRANSCRIPT_PLACEHOLDER, () => transcript);
}

// Per-provider rate limiters for better parallelism
// Groq: 30 RPM free tier - increased interval to avoid rate limiting
// Gemini: 60 RPM free tier, so ~1 second between requests
const providerState = {
  groq: {
    lastRequestTime: 0,
    minInterval: 4000,  // 4 seconds between Groq requests (conservative for free tier)
    concurrencyLimit: pLimit(2), // Reduced to 2 concurrent Groq requests
  },
  gemini: {
    lastRequestTime: 0,
    minInterval: 1000,  // 1 second between Gemini requests
    concurrencyLimit: pLimit(5), // Allow 5 concurrent Gemini requests
  }
};

// Mutex-like lock for coordinating request timing per provider
const providerLocks: { [key: string]: Promise<void> } = {
  groq: Promise.resolve(),
  gemini: Promise.resolve(),
};

async function waitForProviderSlot(provider: 'groq' | 'gemini'): Promise<void> {
  const state = providerState[provider];

  // Chain onto the existing lock to ensure sequential timing checks
  const currentLock = providerLocks[provider];
  let releaseLock: () => void;

  providerLocks[provider] = new Promise((resolve) => {
    releaseLock = resolve;
  });

  await currentLock;

  const now = Date.now();
  const timeSinceLastRequest = now - state.lastRequestTime;

  if (timeSinceLastRequest < state.minInterval) {
    await sleep(state.minInterval - timeSinceLastRequest);
  }

  state.lastRequestTime = Date.now();
  releaseLock!();
}

async function callProviderWithRateLimit(
  provider: 'groq' | 'gemini',
  prompt: string,
  keys: { gemini?: string; groq?: string },
  signal?: AbortSignal
): Promise<string> {
  const state = providerState[provider];

  // Use concurrency limiter to control parallel requests
  return state.concurrencyLimit(async () => {
    signal?.throwIfAborted();
    // Wait for rate limit slot
    await waitForProviderSlot(provider);
    signal?.throwIfAborted();

    return callProviderInternal(provider, prompt, keys, signal);
  });
}

async function callProviderInternal(
  provider: 'groq' | 'gemini',
  prompt: string,
  keys: { gemini?: string; groq?: string },
  signal?: AbortSignal
): Promise<string> {
  if (provider === 'groq') {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: {
        'Authorization': `Bearer ${keys.groq}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that converts lecture transcripts into well-structured Markdown notes.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 4096,
      })
    });

    if (response.status === 429) throw new Error('429');
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Groq error: ${response.statusText} ${JSON.stringify(errorData)}`);
    }
    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  } else {
    // Key in a header, not the URL, so proxies and access logs never see it.
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`,
      {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': keys.gemini ?? '',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.3,
            topK: 40,
            topP: 0.8,
            maxOutputTokens: 2048,
          }
        })
      }
    );

    if (response.status === 429) throw new Error('429');
    if (!response.ok) throw new Error(`Gemini error: ${response.statusText}`);
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }
}

export interface GenerateNotesResult {
  content: string;
  llmSuccess: boolean;
  provider?: string;
  /** Why AI generation failed (when llmSuccess is false). Safe to show to the user. */
  error?: string;
}

export type AiProviderPreference = 'claude' | 'groq-gemini';

export interface AiOptions {
  /** Which provider family to try first. Defaults to Claude. */
  provider?: AiProviderPreference;
  /** Whether the Claude Code CLI may be used (only for requests from this machine). */
  allowClaudeCli?: boolean;
  /** API keys entered by the user in Settings; each falls back to the server's env var. */
  anthropicApiKey?: string;
  groqApiKey?: string;
  geminiApiKey?: string;
  /** Aborts provider calls when the user cancels or disconnects. */
  signal?: AbortSignal;
}

type ProviderName = 'claude-cli' | 'claude-api' | 'groq' | 'gemini';

async function buildProviderList(options: AiOptions): Promise<ProviderName[]> {
  const claude: ProviderName[] = [];
  if (options.allowClaudeCli && (await detectClaudeCli()).available) claude.push('claude-cli');
  if (options.anthropicApiKey || hasServerAnthropicKey()) claude.push('claude-api');

  const others: ProviderName[] = [];
  if (options.groqApiKey || process.env.GROQ_API_KEY) others.push('groq');
  if (options.geminiApiKey || process.env.GEMINI_API_KEY) others.push('gemini');

  return options.provider === 'groq-gemini' ? [...others, ...claude] : [...claude, ...others];
}

async function callGroqOrGemini(provider: 'groq' | 'gemini', prompt: string, options: AiOptions): Promise<string> {
  const keys = {
    gemini: options.geminiApiKey || process.env.GEMINI_API_KEY,
    groq: options.groqApiKey || process.env.GROQ_API_KEY,
  };
  const maxRetries = 3;
  let backoffMs = 4000;

  for (let attempt = 0; ; attempt++) {
    try {
      const text = await callProviderWithRateLimit(provider, prompt, keys, options.signal);
      if (!text) throw new Error('No content generated');
      return text;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const rateLimited = message === '429' || message.includes('Too Many Requests');
      if (rateLimited && attempt < maxRetries && !options.signal?.aborted) {
        log.warn('Rate limited, retrying', { provider, backoffMs, attempt: attempt + 1, maxRetries });
        await sleep(backoffMs);
        backoffMs *= 1.5;
        continue;
      }
      throw rateLimited ? new Error(`${provider} rate limit reached`) : error;
    }
  }
}

export async function generateStructuredNotes(
  vttContent: string,
  lectureTitle: string,
  customPrompt?: string,
  options: AiOptions = {}
): Promise<GenerateNotesResult> {
  let template = customPrompt;
  if (!template) {
    // Load default prompt template from external file
    const fs = await import('fs/promises');
    const path = await import('path');
    const promptPath = path.join(process.cwd(), 'app/prompts/noteGeneration.txt');
    template = await fs.readFile(promptPath, 'utf-8');
  }
  const prompt = fillPrompt(template, vttContent);

  const fallback = (error: string): GenerateNotesResult => ({
    content: `# ${lectureTitle}\n\n${vttContent}`,
    llmSuccess: false,
    error,
  });

  const providers = await buildProviderList(options);
  if (providers.length === 0) {
    log.warn('No AI provider available, returning raw transcript');
    return fallback('No AI provider available: install the Claude Code CLI or add an API key in Settings');
  }

  let lastError = '';
  for (const provider of providers) {
    try {
      let text: string;
      if (provider === 'claude-cli') {
        text = await generateWithClaudeCli(prompt, options.signal);
      } else if (provider === 'claude-api') {
        text = await generateWithClaudeApi(prompt, options.anthropicApiKey, options.signal);
      } else {
        text = await callGroqOrGemini(provider, prompt, options);
      }
      log.info('Generated notes', { provider });
      return { content: text, llmSuccess: true, provider };
    } catch (error) {
      // Cancelled: don't fall through to the next provider.
      if (options.signal?.aborted) throw error;
      lastError = provider === 'claude-api'
        ? describeClaudeApiError(error)
        : error instanceof Error ? error.message : String(error);
      log.error('Provider failed, trying next', { provider, error: lastError });
    }
  }

  // All providers failed - return raw transcript as fallback but mark as failure
  log.warn('All LLM providers failed, returning raw transcript', { providers });
  return fallback(lastError || 'All AI providers failed');
}
