'use client';

import { useEffect, useState } from 'react';
import { CheckCircleIcon, ExclamationTriangleIcon, InformationCircleIcon, EyeIcon, EyeSlashIcon, CpuChipIcon } from '@heroicons/react/24/outline';
import { NoteSynthSettings } from '../utils/settings';

interface AiStatus {
    claudeCli: { installed: boolean; version?: string; usable: boolean };
    serverAnthropicKey: boolean;
    groq: boolean;
    gemini: boolean;
}

interface Props {
    settings: NoteSynthSettings;
    onChange: (settings: NoteSynthSettings) => void;
}

const optionClass = (selected: boolean) =>
    `flex items-start gap-4 p-4 rounded-xl border-2 transition-all ${selected
        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
        : 'border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600'
    }`;

function Note({ tone, children }: { tone: 'ok' | 'warn' | 'info'; children: React.ReactNode }) {
    const styles = {
        ok: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-300',
        warn: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300',
        info: 'bg-gray-50 dark:bg-slate-700/50 border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-300',
    }[tone];
    const Icon = tone === 'ok' ? CheckCircleIcon : tone === 'warn' ? ExclamationTriangleIcon : InformationCircleIcon;
    return (
        <div className={`mt-3 p-3 border rounded-lg text-sm flex items-start gap-2 ${styles}`} role="status">
            <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
            <div>{children}</div>
        </div>
    );
}

interface KeyInputProps {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    getKeyUrl: string;
    getKeyLabel: string;
    /** The server already has this key configured (env var), so the field is optional. */
    serverHasKey: boolean;
}

function KeyInput({ id, label, value, onChange, placeholder, getKeyUrl, getKeyLabel, serverHasKey }: KeyInputProps) {
    const [visible, setVisible] = useState(false);
    const saved = value.trim().length > 0;

    return (
        <div className="mt-4">
            <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {label}
                {serverHasKey && !saved && <span className="font-normal text-gray-500 dark:text-gray-400">(optional, server key in use)</span>}
                {saved && (
                    <span className="inline-flex items-center gap-1 font-normal text-green-700 dark:text-green-400">
                        <CheckCircleIcon className="h-4 w-4" aria-hidden="true" /> set
                    </span>
                )}
            </label>
            <div className="relative">
                <input
                    id={id}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full pr-20 border-2 border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm font-mono bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none"
                    aria-describedby={`${id}-help`}
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {saved && (
                        <button
                            type="button"
                            onClick={() => onChange('')}
                            className="px-1.5 text-xs text-gray-500 hover:text-red-600 dark:hover:text-red-400"
                            aria-label={`Clear ${label}`}
                        >
                            Clear
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setVisible((v) => !v)}
                        className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                        aria-label={visible ? `Hide ${label}` : `Show ${label}`}
                    >
                        {visible ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    </button>
                </div>
            </div>
            <p id={`${id}-help`} className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                Get a key from{' '}
                <a href={getKeyUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline">{getKeyLabel}</a>.
            </p>
        </div>
    );
}

export default function AiProviderSettings({ settings, onChange }: Props) {
    const [status, setStatus] = useState<AiStatus | null>(null);
    const [statusError, setStatusError] = useState(false);

    useEffect(() => {
        let cancelled = false;
        fetch('/api/ai/status', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
            .then((data: AiStatus) => { if (!cancelled) setStatus(data); })
            .catch(() => { if (!cancelled) setStatusError(true); });
        return () => { cancelled = true; };
    }, []);

    const update = (patch: Partial<NoteSynthSettings>) => onChange({ ...settings, ...patch });

    const isClaude = settings.aiProvider === 'claude';
    const cliUsable = status?.claudeCli.usable ?? false;
    const hasAnyClaude = cliUsable || Boolean(settings.anthropicApiKey.trim()) || Boolean(status?.serverAnthropicKey);
    const hasGroq = Boolean(settings.groqApiKey.trim()) || Boolean(status?.groq);
    const hasGemini = Boolean(settings.geminiApiKey.trim()) || Boolean(status?.gemini);

    return (
        <div className="mt-8">
            <div className="flex items-center gap-3 mb-2">
                <CpuChipIcon className="h-6 w-6 text-indigo-500" aria-hidden="true" />
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">AI Provider</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">
                Which AI writes your notes. If it fails, NoteSynth tries the other providers you have keys for, and you always get the raw captions as a last resort.
            </p>
            <p className="text-gray-500 dark:text-gray-400 text-xs mb-4">
                🔒 Keys you enter here are saved in this browser (not in a file) and sent to your NoteSynth server only when generating notes. They are never logged. Click <strong>Save Settings</strong> to keep them.
            </p>

            {statusError && <Note tone="warn">Couldn&apos;t check which AI providers the server supports.</Note>}

            <div className="space-y-3" role="radiogroup" aria-label="AI provider">
                {/* Claude */}
                <div className={optionClass(isClaude)}>
                    <input
                        id="ai-provider-claude"
                        type="radio"
                        name="aiProvider"
                        value="claude"
                        checked={isClaude}
                        onChange={() => update({ aiProvider: 'claude' })}
                        className="mt-1 w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="flex-1 min-w-0">
                        <label htmlFor="ai-provider-claude" className="block cursor-pointer">
                            <span className="flex items-center gap-2">
                                <span className="font-semibold text-gray-900 dark:text-white">Claude</span>
                                <span className="px-2 py-0.5 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded">Default</span>
                            </span>
                            <span className="block text-sm text-gray-600 dark:text-gray-400 mt-1">
                                Uses the Claude Code CLI when it is installed on the NoteSynth server, otherwise a Claude API key.
                            </span>
                        </label>

                        {isClaude && (
                            <>
                                {!status && !statusError && <Note tone="info">Checking for Claude Code…</Note>}

                                {status && cliUsable && (
                                    <Note tone="ok">
                                        <strong>Claude Code CLI detected</strong>{status.claudeCli.version ? ` (v${status.claudeCli.version})` : ''}.
                                        Notes are generated with your Claude Code login. No API key needed.
                                    </Note>
                                )}
                                {status && status.claudeCli.installed && !cliUsable && (
                                    <Note tone="info">
                                        Claude Code is installed on the server, but it can only be used when you open NoteSynth on that machine at <code className="font-mono">localhost</code>. Add a Claude API key below instead.
                                    </Note>
                                )}
                                {status && !status.claudeCli.installed && (
                                    <Note tone="info">Claude Code CLI not found on the server. Add a Claude API key below instead.</Note>
                                )}

                                {(statusError || (status && !cliUsable)) && (
                                    <KeyInput
                                        id="anthropic-api-key"
                                        label="Claude API key"
                                        value={settings.anthropicApiKey}
                                        onChange={(v) => update({ anthropicApiKey: v })}
                                        placeholder="sk-ant-..."
                                        getKeyUrl="https://platform.claude.com/settings/keys"
                                        getKeyLabel="the Claude Console"
                                        serverHasKey={Boolean(status?.serverAnthropicKey)}
                                    />
                                )}

                                {status && !hasAnyClaude && (
                                    <Note tone="warn">
                                        Add a Claude API key to use Claude. Until then, NoteSynth uses Groq/Gemini if a key is available, or downloads raw captions.
                                    </Note>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* Groq / Gemini */}
                <div className={optionClass(!isClaude)}>
                    <input
                        id="ai-provider-groq-gemini"
                        type="radio"
                        name="aiProvider"
                        value="groq-gemini"
                        checked={!isClaude}
                        onChange={() => update({ aiProvider: 'groq-gemini' })}
                        className="mt-1 w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="flex-1 min-w-0">
                        <label htmlFor="ai-provider-groq-gemini" className="block cursor-pointer">
                            <span className="block font-semibold text-gray-900 dark:text-white">Groq / Gemini</span>
                            <span className="block text-sm text-gray-600 dark:text-gray-400 mt-1">
                                Free-tier friendly. Groq is tried first, Gemini second.
                            </span>
                        </label>

                        {!isClaude && (
                            <>
                                <KeyInput
                                    id="groq-api-key"
                                    label="Groq API key"
                                    value={settings.groqApiKey}
                                    onChange={(v) => update({ groqApiKey: v })}
                                    placeholder="gsk_..."
                                    getKeyUrl="https://console.groq.com/keys"
                                    getKeyLabel="the Groq Console"
                                    serverHasKey={Boolean(status?.groq)}
                                />
                                <KeyInput
                                    id="gemini-api-key"
                                    label="Gemini API key"
                                    value={settings.geminiApiKey}
                                    onChange={(v) => update({ geminiApiKey: v })}
                                    placeholder="AIza..."
                                    getKeyUrl="https://aistudio.google.com/apikey"
                                    getKeyLabel="Google AI Studio"
                                    serverHasKey={Boolean(status?.gemini)}
                                />
                                {status && !hasGroq && !hasGemini && (
                                    <Note tone="warn">Add a Groq or Gemini key to use this option.</Note>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
