import { postMetadata } from '../posts';
import Link from 'next/link';
import BlogFigure from '../../components/BlogFigure';
import {
    ArrowLeftIcon,
    ClockIcon,
    CalendarIcon,
    CommandLineIcon,
    KeyIcon,
    ShieldCheckIcon,
    ArrowsRightLeftIcon,
    WrenchScrewdriverIcon,
    Cog6ToothIcon,
    CheckCircleIcon,
    XCircleIcon,
} from '@heroicons/react/24/outline';

const setupSteps = [
    { title: 'Open Settings', text: 'Go to Settings → Download Content.' },
    { title: 'Choose AI Transformed Notes', text: 'The AI Provider panel appears, with Claude selected by default.' },
    { title: 'Let NoteSynth check for Claude Code', text: 'If the Claude Code CLI is installed, you see "Claude Code CLI detected" and you are done: no key needed. Otherwise a Claude API key field appears; paste your key there.' },
    { title: 'Save and generate', text: 'Click Save Settings, pick your lectures and press Generate Notes.' },
];

const comparison = [
    { label: 'Setup', cli: 'Install Claude Code and log in once', api: 'Paste a key from the Claude Console' },
    { label: 'API key needed', cli: false, api: true },
    { label: 'Billing', cli: 'Your Claude Code account', api: 'Pay-per-use on your Console account' },
    { label: 'Works in Docker / on a server', cli: false, api: true },
    { label: 'Works from other devices', cli: false, api: true },
    { label: 'Model', cli: "Your Claude Code default", api: 'claude-opus-5-5 (configurable)' },
];

function Cell({ value, label }: { value: string | boolean; label: string }) {
    if (typeof value === 'string') return <>{value}</>;
    return value ? (
        <CheckCircleIcon className="h-5 w-5 text-green-500" aria-label={`${label}: yes`} />
    ) : (
        <XCircleIcon className="h-5 w-5 text-red-500" aria-label={`${label}: no`} />
    );
}

const code = 'px-1.5 py-0.5 bg-gray-200 dark:bg-slate-700 rounded text-sm font-mono';

export const metadata = postMetadata('claude-integration');

export default function ClaudeIntegration() {
    return (
        <div className="min-h-screen py-12 px-4">
            <article className="max-w-4xl mx-auto">
                {/* Back Link */}
                <Link
                    href="/blog"
                    className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors mb-8"
                >
                    <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
                    Back to Blog
                </Link>

                {/* Header */}
                <header className="mb-12">
                    <span className="inline-block px-3 py-1 text-xs font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-full mb-4">
                        New Feature
                    </span>
                    <h1 className="text-3xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
                        AI Notes with <span className="gradient-text">Claude</span>: Claude Code CLI or API Key
                    </h1>

                    <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                            <CalendarIcon className="h-4 w-4" aria-hidden="true" />
                            December 2026
                        </span>
                        <span className="flex items-center gap-1">
                            <ClockIcon className="h-4 w-4" aria-hidden="true" />
                            6 min read
                        </span>
                    </div>
                </header>

                {/* Intro */}
                <div className="glass-card rounded-2xl p-8 mb-12">
                    <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed mb-4">
                        NoteSynth downloads your Udemy captions as Markdown by default. When you want those captions rewritten
                        into structured study notes, <strong>Claude</strong> is now the default AI, and there are two ways to use it.
                    </p>
                    <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
                        If you already use <strong>Claude Code</strong>, NoteSynth detects it and uses your existing login, so there is
                        nothing to configure. If not, paste a <strong>Claude API key</strong> in Settings. No config files either way.
                    </p>
                </div>

                {/* Option 1: CLI */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
                            <CommandLineIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Option 1: Claude Code CLI (zero setup)</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6 space-y-4 text-gray-600 dark:text-gray-300">
                        <p>
                            When the <code className={code}>claude</code> command is installed and logged in on the machine running NoteSynth,
                            NoteSynth finds it automatically. Settings shows <strong>&quot;Claude Code CLI detected&quot;</strong> and doesn&apos;t
                            ask for a key at all.
                        </p>
                        <p>
                            For each lecture, NoteSynth runs Claude Code in headless mode (<code className={code}>claude -p</code>), sends it
                            your prompt with the lecture transcript, and saves the Markdown it returns.
                        </p>
                        <BlogFigure
                            src="/img/settings-ai-provider-claude.png"
                            alt="NoteSynth Settings page with AI Transformed Notes selected and the AI Provider panel showing Claude as the default, with the message 'Claude Code CLI detected (v2.1.337). Notes are generated with your Claude Code login. No API key needed.'"
                            width={924}
                            height={1174}
                            caption="Settings detects the Claude Code CLI automatically, so no API key field is shown."
                        />
                        <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl text-sm">
                            <p className="font-semibold text-gray-900 dark:text-white mb-1">Good to know</p>
                            <ul className="list-disc list-inside space-y-1">
                                <li>Usage counts against your own Claude Code account.</li>
                                <li>It works only when NoteSynth runs on your computer (for example <code className="font-mono">npm run dev</code>) and you open it at <code className="font-mono">localhost</code>.</li>
                                <li>The Docker image doesn&apos;t include Claude Code, so Docker uses Option 2.</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Option 2: API key */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                            <KeyIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Option 2: Claude API Key</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6 space-y-4 text-gray-600 dark:text-gray-300">
                        <p>
                            Create a key in the{' '}
                            <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline">Claude Console</a>{' '}
                            and paste it into the <strong>Claude API key</strong> field in Settings. The field appears automatically whenever
                            the Claude Code CLI isn&apos;t available.
                        </p>
                        <p>
                            NoteSynth then calls the Claude API with <code className={code}>claude-opus-5-5</code>. If the model declines a
                            request, the API automatically retries it on a suitable fallback model, so a lecture isn&apos;t lost.
                        </p>
                        <p className="text-sm">
                            Running a shared server? An admin can set <code className={code}>ANTHROPIC_API_KEY</code> once for everyone,
                            and <code className={code}>CLAUDE_MODEL</code> to pick a different model. A key entered in Settings always takes priority.
                        </p>
                    </div>
                </section>

                {/* Comparison */}
                <section className="mb-12">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Which One Should I Use?</h2>
                    <div className="glass-card rounded-2xl p-6 overflow-x-auto">
                        <table className="w-full text-sm">
                            <caption className="sr-only">Comparison of the Claude Code CLI and a Claude API key</caption>
                            <thead>
                                <tr className="border-b border-gray-200 dark:border-slate-700">
                                    <th scope="col" className="py-3 pr-4 text-left font-semibold text-gray-700 dark:text-gray-300"><span className="sr-only">Aspect</span></th>
                                    <th scope="col" className="py-3 px-4 text-left font-semibold text-gray-700 dark:text-gray-300">Claude Code CLI</th>
                                    <th scope="col" className="py-3 pl-4 text-left font-semibold text-gray-700 dark:text-gray-300">Claude API key</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-700 text-gray-600 dark:text-gray-400">
                                {comparison.map((row) => (
                                    <tr key={row.label}>
                                        <th scope="row" className="py-3 pr-4 text-left font-medium text-gray-900 dark:text-white">{row.label}</th>
                                        <td className="py-3 px-4"><Cell value={row.cli} label={`Claude Code CLI, ${row.label}`} /></td>
                                        <td className="py-3 pl-4"><Cell value={row.api} label={`Claude API key, ${row.label}`} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
                            Running locally with Claude Code? Use the CLI. Using Docker, a server, or another device? Use an API key.
                        </p>
                    </div>
                </section>

                {/* Setup steps */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                            <Cog6ToothIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Turning It On</h2>
                    </div>

                    <ol className="glass-card rounded-2xl p-6 space-y-5">
                        {setupSteps.map((step, i) => (
                            <li key={step.title} className="flex items-start gap-4">
                                <span className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold flex items-center justify-center text-sm">
                                    {i + 1}
                                </span>
                                <div>
                                    <h3 className="font-semibold text-gray-900 dark:text-white">{step.title}</h3>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{step.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>

                {/* Fallback order */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                            <ArrowsRightLeftIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">What If Something Fails?</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6">
                        <p className="text-gray-600 dark:text-gray-300 mb-4">For every lecture, NoteSynth tries each provider you have set up, in this order:</p>
                        <ol className="flex flex-wrap items-center gap-2 text-sm font-medium" aria-label="Provider order">
                            {['Claude Code CLI', 'Claude API key', 'Groq', 'Gemini', 'Raw captions'].map((p, i, arr) => (
                                <li key={p} className="flex items-center gap-2">
                                    <span className={`px-3 py-1.5 rounded-lg ${i === arr.length - 1 ? 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-300' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300'}`}>{p}</span>
                                    {i < arr.length - 1 && <span aria-hidden="true" className="text-gray-400">→</span>}
                                </li>
                            ))}
                        </ol>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-4">
                            Providers you haven&apos;t set up are skipped. Choosing <strong>Groq / Gemini</strong> in Settings moves those to the front.
                            If every AI fails, you still get the lecture&apos;s raw captions, and the progress table shows the reason, such as
                            &quot;Claude API key is invalid&quot;.
                        </p>
                    </div>
                </section>

                {/* Security */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center">
                            <ShieldCheckIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Safety &amp; Privacy</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6 space-y-4">
                        {[
                            {
                                title: 'Claude Code runs with no tools',
                                text: 'NoteSynth starts it without file, shell, web or MCP tools, inside an empty temporary folder. Lecture text can only ever produce text; it can\'t make Claude Code touch your computer.',
                            },
                            {
                                title: 'Your Claude Code login stays yours',
                                text: 'The CLI is only used for requests made on the same machine via localhost. Anyone reaching NoteSynth from another device can\'t use your Claude account.',
                            },
                            {
                                title: 'Keys stay in your browser',
                                text: 'API keys are saved in your browser\'s local storage, sent to your NoteSynth server only while generating notes, and never written to logs. Use Clear next to a key to remove it.',
                            },
                        ].map((item) => (
                            <div key={item.title} className="flex items-start gap-3">
                                <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                                <div>
                                    <h3 className="font-semibold text-gray-900 dark:text-white">{item.title}</h3>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">{item.text}</p>
                                </div>
                            </div>
                        ))}
                        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-sm text-amber-800 dark:text-amber-300">
                            ⚠️ An API key lets anyone who has it spend on your account. Only enter it on a NoteSynth server you trust.
                        </div>
                    </div>
                </section>

                {/* Troubleshooting */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center">
                            <WrenchScrewdriverIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Troubleshooting</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6">
                        <dl className="space-y-4 text-sm">
                            <div>
                                <dt className="font-semibold text-gray-900 dark:text-white">&quot;Claude Code CLI not found on the server&quot;</dt>
                                <dd className="text-gray-600 dark:text-gray-400 mt-1">
                                    Check that <code className={code}>claude --version</code> works in the terminal that starts NoteSynth. If it lives
                                    outside your <code className="font-mono">PATH</code>, set <code className={code}>CLAUDE_CLI_PATH</code>. Then reload Settings
                                    (the check is cached for up to a minute).
                                </dd>
                            </div>
                            <div>
                                <dt className="font-semibold text-gray-900 dark:text-white">&quot;Claude Code is installed, but can only be used … at localhost&quot;</dt>
                                <dd className="text-gray-600 dark:text-gray-400 mt-1">
                                    Open NoteSynth at <code className="font-mono">http://localhost:3000</code> on the same machine, or add an API key.
                                </dd>
                            </div>
                            <div>
                                <dt className="font-semibold text-gray-900 dark:text-white">&quot;Claude API key is invalid&quot;</dt>
                                <dd className="text-gray-600 dark:text-gray-400 mt-1">
                                    Paste the key again from the Claude Console, with no extra spaces, and click Save Settings.
                                </dd>
                            </div>
                            <div>
                                <dt className="font-semibold text-gray-900 dark:text-white">Notes came back as raw captions</dt>
                                <dd className="text-gray-600 dark:text-gray-400 mt-1">
                                    Every provider failed for that lecture. The reason appears under the lecture in the progress table, and in{' '}
                                    <code className="font-mono">logs/notesynth-YYYY-MM-DD.log</code>.
                                </dd>
                            </div>
                            <div>
                                <dt className="font-semibold text-gray-900 dark:text-white">I don&apos;t want NoteSynth to use Claude Code</dt>
                                <dd className="text-gray-600 dark:text-gray-400 mt-1">
                                    Start NoteSynth with <code className={code}>CLAUDE_CLI_ENABLED=false</code>, or choose Groq / Gemini in Settings.
                                </dd>
                            </div>
                        </dl>
                    </div>
                </section>

                {/* CTA */}
                <section className="glass-card rounded-2xl p-8 text-center bg-gradient-to-br from-indigo-500/10 to-purple-500/10">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                        Try It Now
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Open Settings, switch to AI Transformed Notes, and see whether Claude Code is already detected.
                    </p>
                    <Link href="/settings" className="btn-gradient inline-flex items-center justify-center gap-2">
                        <Cog6ToothIcon className="h-5 w-5" aria-hidden="true" />
                        Open Settings
                    </Link>
                </section>
            </article>
        </div>
    );
}
