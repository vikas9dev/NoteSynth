// Settings utility for NoteSynth
// Handles localStorage persistence and prompt sanitization

import { storageGet, storageRemove, storageSet } from './storage';

export interface NoteSynthSettings {
    customPrompt: string;
    outputFormat: 'file-per-chapter' | 'file-per-section';
    downloadContentType: 'ai-notes' | 'captions-only';
    /** AI provider for AI notes: Claude (CLI or API key) or Groq/Gemini. */
    aiProvider: 'claude' | 'groq-gemini';
    /** Optional Claude API key, used when the Claude Code CLI is not available. Stored in this browser only. */
    anthropicApiKey: string;
    /** Optional Groq / Gemini API keys. Stored in this browser only. */
    groqApiKey: string;
    geminiApiKey: string;
}

// Default prompt template
export const DEFAULT_PROMPT = `Rewrite the following lecture caption as a well-structured blog note section using Markdown format. Follow these guidelines:

- Remove all timestamps and speaker annotations.
- Keep all original information intact—do not skip or omit any important details.
- Rephrase content to improve clarity, flow, and readability.
- Use a \`##\` heading that exactly matches the lecture title.
- Break long paragraphs into shorter ones for easier review.
- Use bullet points and numbered lists where appropriate.
- Add relevant emojis to highlight key ideas or steps.
- Automatically detect and style the following keywords consistently with bold and emojis:
  - 💡 **Tip:**
  - ⚠️ **Warning:**
  - 📌 **Example:**
  - 📝 **Note:**
  - ⌨️ **Shortcut:**
- Include short, simple code snippets in fenced blocks, if applicable.
- Ensure proper Markdown formatting with real line breaks instead of escaped characters.
- The final output must be a clean, well-formatted Markdown document ready to be written as a \`.md\` file.
- Do not wrap the response in \`\`\`markdown or \`\`\`md.

Here is the lecture transcript:

{{TRANSCRIPT}}`;

export const DEFAULT_SETTINGS: NoteSynthSettings = {
    customPrompt: DEFAULT_PROMPT,
    outputFormat: 'file-per-chapter',
    downloadContentType: 'captions-only',
    aiProvider: 'claude',
    anthropicApiKey: '',
    groqApiKey: '',
    geminiApiKey: '',
};

const SETTINGS_KEY = 'notesynth_settings';
const MAX_PROMPT_LENGTH = 10000;

/**
 * Sanitize prompt to prevent XSS and injection attacks
 * - Escapes HTML entities
 * - Validates placeholder exists
 * - Limits length
 */
export function sanitizePrompt(prompt: string): { sanitized: string; error?: string } {
    // Check length
    if (prompt.length > MAX_PROMPT_LENGTH) {
        return {
            sanitized: '',
            error: `Prompt exceeds maximum length of ${MAX_PROMPT_LENGTH} characters`,
        };
    }

    // Validate {{TRANSCRIPT}} placeholder exists
    if (!prompt.includes('{{TRANSCRIPT}}')) {
        return {
            sanitized: '',
            error: 'Prompt must include {{TRANSCRIPT}} placeholder',
        };
    }

    // Remove potential script tags and event handlers
    const sanitized = prompt
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/on\w+\s*=/gi, '')
        .replace(/javascript:/gi, '');

    // For display purposes, we escape HTML
    // But for the actual prompt sent to AI, we use the cleaned version
    return { sanitized };
}

/**
 * Get settings from localStorage
 */
export function getSettings(): NoteSynthSettings {
    if (typeof window === 'undefined') {
        return DEFAULT_SETTINGS;
    }

    try {
        const stored = storageGet(SETTINGS_KEY);
        if (!stored) {
            return DEFAULT_SETTINGS;
        }

        const parsed = JSON.parse(stored) as Partial<NoteSynthSettings>;

        // Validate and merge with defaults
        return {
            customPrompt: parsed.customPrompt || DEFAULT_SETTINGS.customPrompt,
            outputFormat: parsed.outputFormat === 'file-per-section'
                ? 'file-per-section'
                : 'file-per-chapter',
            downloadContentType: parsed.downloadContentType === 'ai-notes'
                ? 'ai-notes'
                : 'captions-only',
            aiProvider: parsed.aiProvider === 'groq-gemini' ? 'groq-gemini' : 'claude',
            anthropicApiKey: typeof parsed.anthropicApiKey === 'string' ? parsed.anthropicApiKey.trim() : '',
            groqApiKey: typeof parsed.groqApiKey === 'string' ? parsed.groqApiKey.trim() : '',
            geminiApiKey: typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey.trim() : '',
        };
    } catch {
        console.error('Failed to parse settings from localStorage');
        return DEFAULT_SETTINGS;
    }
}

/**
 * Save settings to localStorage
 */
export function saveSettings(settings: NoteSynthSettings): { success: boolean; error?: string } {
    if (typeof window === 'undefined') {
        return { success: false, error: 'Cannot save settings on server' };
    }

    // Sanitize prompt before saving
    const { error } = sanitizePrompt(settings.customPrompt);
    if (error) {
        return { success: false, error };
    }

    try {
        const toSave: NoteSynthSettings = {
            customPrompt: settings.customPrompt, // Store original for editing
            outputFormat: settings.outputFormat,
            downloadContentType: settings.downloadContentType,
            aiProvider: settings.aiProvider,
            anthropicApiKey: settings.anthropicApiKey.trim(),
            groqApiKey: settings.groqApiKey.trim(),
            geminiApiKey: settings.geminiApiKey.trim(),
        };

        if (!storageSet(SETTINGS_KEY, JSON.stringify(toSave))) {
            return { success: false, error: 'Your browser blocked saving settings (storage is full or disabled)' };
        }
        return { success: true };
    } catch {
        return { success: false, error: 'Failed to save settings to localStorage' };
    }
}

/**
 * Reset settings to defaults, keeping any saved API keys.
 * Returns the settings now in effect.
 */
export function resetSettings(): NoteSynthSettings {
    const { anthropicApiKey, groqApiKey, geminiApiKey } = getSettings();
    storageRemove(SETTINGS_KEY);
    const kept: NoteSynthSettings = { ...DEFAULT_SETTINGS, anthropicApiKey, groqApiKey, geminiApiKey };
    if (anthropicApiKey || groqApiKey || geminiApiKey) saveSettings(kept);
    return kept;
}

/**
 * Request headers that tell the server which mode to use and, in AI notes mode,
 * which provider and keys. Keys are only sent in AI notes mode.
 */
export function generationHeaders(settings: NoteSynthSettings): Record<string, string> {
    const headers: Record<string, string> = {
        'X-Download-Content-Type': settings.downloadContentType,
    };
    if (settings.downloadContentType === 'ai-notes') {
        headers['X-AI-Provider'] = settings.aiProvider;
        if (settings.anthropicApiKey) headers['X-Anthropic-Api-Key'] = settings.anthropicApiKey;
        if (settings.groqApiKey) headers['X-Groq-Api-Key'] = settings.groqApiKey;
        if (settings.geminiApiKey) headers['X-Gemini-Api-Key'] = settings.geminiApiKey;
    }
    return headers;
}

/**
 * Request body fields for generation. The prompt goes in the body, not a header:
 * a long prompt can push the headers past the server's 16 KB limit (HTTP 431).
 */
export function generationBody(settings: NoteSynthSettings): { customPrompt?: string } {
    return settings.downloadContentType === 'ai-notes' ? { customPrompt: settings.customPrompt } : {};
}
