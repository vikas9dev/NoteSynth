import type { Metadata } from 'next';
import Link from 'next/link';
import {
    InformationCircleIcon,
    DocumentTextIcon,
    SparklesIcon,
    ListBulletIcon,
    RocketLaunchIcon,
    CpuChipIcon,
    ShieldCheckIcon,
    Cog6ToothIcon,
    LinkIcon,
    CheckCircleIcon,
} from '@heroicons/react/24/outline';

export const metadata: Metadata = {
    title: 'About',
    description: 'What NoteSynth is, how to set it up, and how its Captions and AI Notes modes work.',
    alternates: { canonical: '/about' },
    openGraph: {
        title: 'About NoteSynth',
        description: 'What NoteSynth is, how to set it up, and how its Captions and AI Notes modes work.',
        url: '/about',
    },
};

const code = 'px-1.5 py-0.5 bg-gray-200 dark:bg-slate-700 rounded text-sm font-mono';

function SectionTitle({ icon: Icon, gradient, children }: { icon: React.ElementType; gradient: string; children: React.ReactNode }) {
    return (
        <div className="flex items-center gap-3 mb-6">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center flex-shrink-0`}>
                <Icon className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{children}</h2>
        </div>
    );
}

const steps = [
    {
        title: 'Get your Udemy cookie',
        text: 'Running NoteSynth on your own computer? It finds your Udemy login in Chrome, Brave, Edge, Chromium or Firefox and fills it in. Otherwise copy the cookie header from your browser\'s Developer Tools (instructions are on the home page).',
    },
    { title: 'Load your courses', text: 'Click "Save & Load Courses" to see every course you\'re enrolled in.' },
    { title: 'Pick lectures', text: 'Open a course and select whole chapters or individual lectures.' },
    { title: 'Download', text: 'Click "Download Captions" (or "Generate Notes" in AI mode). Watch live progress, and the ZIP downloads automatically.' },
];

const providers = [
    { name: 'Claude Code CLI', badge: 'Default', setup: 'Install Claude Code and log in on the machine running NoteSynth', note: 'Detected automatically, no API key. Local runs only.' },
    { name: 'Claude API', setup: 'Paste a key from the Claude Console in Settings', note: 'Works in Docker and on servers.' },
    { name: 'Groq', setup: 'Paste a key from the Groq Console in Settings', note: 'Free tier available.' },
    { name: 'Gemini', setup: 'Paste a key from Google AI Studio in Settings', note: 'Free tier available.' },
];

const envVars = [
    ['BROWSER_COOKIE_AUTODETECT', 'Set to false to disable automatic cookie detection'],
    ['ANTHROPIC_API_KEY', 'Server-wide default Claude API key'],
    ['GROQ_API_KEY', 'Server-wide default Groq key'],
    ['GEMINI_API_KEY', 'Server-wide default Gemini key'],
    ['GEMINI_MODEL', 'Model for Gemini calls (default: gemini-2.5-flash)'],
    ['CLAUDE_MODEL', 'Model for Claude API calls (default: claude-opus-5-5)'],
    ['CLAUDE_CLI_ENABLED', 'Set to false to never use the Claude Code CLI'],
    ['CLAUDE_CLI_PATH', 'Path to the claude binary (default: claude on PATH)'],
    ['LOCAL_FEATURES', 'Set to false to turn off cookie detection and the Claude Code CLI (the Docker image does)'],
    ['LOG_DIR', 'Folder for server log files (default: logs/)'],
    ['LOG_TO_FILE', 'Set to false to log to the console only'],
];

const links = [
    { label: 'Source code on GitHub', href: 'https://github.com/vikas9dev/NoteSynth', external: true },
    { label: 'Docker image on Docker Hub', href: 'https://hub.docker.com/r/vikas9dev/notesynth', external: true },
    { label: 'Example: AWS SAA-C03 notes made with NoteSynth', href: 'https://github.com/vikas9dev/AWS_SAA-C03', external: true },
    { label: 'Blog: AI Notes with Claude', href: '/blog/claude-integration', external: false },
    { label: 'Blog: Automatic Cookie Detection', href: '/blog/automatic-cookie-detection', external: false },
    { label: 'Blog: How NoteSynth Works', href: '/blog/how-notesynth-works', external: false },
];

export default function AboutPage() {
    return (
        <div className="min-h-screen py-12 px-4">
            <article className="max-w-4xl mx-auto">
                {/* Header */}
                <header className="mb-12 text-center">
                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-sm font-medium mb-4">
                        <InformationCircleIcon className="h-4 w-4" aria-hidden="true" />
                        About
                    </span>
                    <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
                        About <span className="gradient-text">NoteSynth</span>
                    </h1>
                    <p className="text-lg text-gray-600 dark:text-gray-400 max-w-[42rem] mx-auto">
                        NoteSynth downloads captions from Udemy courses and YouTube videos as clean, organized Markdown files, and can optionally
                        turn them into structured study notes with AI. It&apos;s free and open source.
                    </p>
                </header>

                {/* Two modes */}
                <section className="mb-12" aria-labelledby="modes-heading">
                    <h2 id="modes-heading" className="sr-only">Modes</h2>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="glass-card rounded-2xl p-6 border-2 border-indigo-500/30">
                            <div className="flex items-center gap-3 mb-3">
                                <DocumentTextIcon className="h-7 w-7 text-indigo-500" aria-hidden="true" />
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Captions</h3>
                                <span className="px-2 py-0.5 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded">Default</span>
                            </div>
                            <p className="text-gray-600 dark:text-gray-300 text-sm mb-3">
                                Raw lecture captions as Markdown, one ZIP organized by chapter and lecture.
                            </p>
                            <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-400">
                                {['Nearly instant', 'No API key or AI credits', 'Bring the captions to any AI tool you like'].map((t) => (
                                    <li key={t} className="flex items-center gap-2"><CheckCircleIcon className="h-4 w-4 text-green-500 flex-shrink-0" aria-hidden="true" />{t}</li>
                                ))}
                            </ul>
                        </div>
                        <div className="glass-card rounded-2xl p-6">
                            <div className="flex items-center gap-3 mb-3">
                                <SparklesIcon className="h-7 w-7 text-purple-500" aria-hidden="true" />
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white">AI Notes</h3>
                                <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 rounded">Optional</span>
                            </div>
                            <p className="text-gray-600 dark:text-gray-300 text-sm mb-3">
                                Captions rewritten into structured notes, with tips, warnings and examples highlighted.
                            </p>
                            <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-400">
                                {['Claude by default (Claude Code CLI or API key)', 'Groq and Gemini also supported', 'Your own custom prompt'].map((t) => (
                                    <li key={t} className="flex items-center gap-2"><CheckCircleIcon className="h-4 w-4 text-green-500 flex-shrink-0" aria-hidden="true" />{t}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Sources */}
                <section className="mb-12" aria-labelledby="sources-heading">
                    <h2 id="sources-heading" className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Sources</h2>
                    <ul className="grid sm:grid-cols-2 gap-4">
                        {[
                            { name: 'Udemy courses', href: '/', text: 'Whole courses, chapters or single lectures, as one organized ZIP.' },
                            { name: 'YouTube videos & playlists', href: '/youtube', text: 'Paste a video link for one Markdown file, or a playlist link to pick videos and get one ZIP.' },
                        ].map((src) => (
                            <li key={src.name}>
                                <Link href={src.href} className="block h-full glass-card rounded-2xl p-5 hover:shadow-lg transition-shadow">
                                    <span className="block font-semibold text-gray-900 dark:text-white">{src.name}</span>
                                    <span className="block text-sm text-gray-600 dark:text-gray-400 mt-1">{src.text}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* How to use */}
                <section className="mb-12">
                    <SectionTitle icon={ListBulletIcon} gradient="from-blue-500 to-cyan-500">How to Use with Udemy</SectionTitle>
                    <ol className="glass-card rounded-2xl p-6 space-y-5">
                        {steps.map((step, i) => (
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
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-4">
                        For YouTube, open <Link href="/youtube" className="text-indigo-600 dark:text-indigo-400 hover:underline">YouTube</Link> in the header,
                        paste a video link and click Download Captions, or a playlist link and click Load Playlist to pick videos. No cookie or account is needed.
                    </p>
                </section>

                {/* Getting started */}
                <section className="mb-12">
                    <SectionTitle icon={RocketLaunchIcon} gradient="from-emerald-500 to-teal-500">Run It Yourself</SectionTitle>
                    <div className="glass-card rounded-2xl p-6 space-y-6">
                        <p className="text-gray-600 dark:text-gray-300">
                            All you need is a <strong>Udemy account</strong> enrolled in the courses you want. Nothing else is required for captions.
                        </p>
                        <div className="grid md:grid-cols-2 gap-6">
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">🐳 Docker (recommended)</h3>
                                <pre className="bg-gray-900 rounded-xl p-4 text-sm font-mono text-green-400 overflow-x-auto">docker run -p 3000:3000 vikas9dev/notesynth</pre>
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">💻 Run locally</h3>
                                <pre className="bg-gray-900 rounded-xl p-4 text-sm font-mono text-green-400 overflow-x-auto">{`npm install\nnpm run dev`}</pre>
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            Then open <code className={code}>http://localhost:3000</code>. Running locally (Node.js 22.5 or newer) also enables
                            automatic cookie detection and the Claude Code CLI.
                        </p>
                        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-sm text-amber-800 dark:text-amber-300">
                            <strong>Live site:</strong>{' '}
                            <a href="https://clever-liger-2e7c60.netlify.app/" target="_blank" rel="noopener noreferrer" className="underline">clever-liger-2e7c60.netlify.app</a>{' '}
                            runs on a free tier with limited memory, so download <strong>one lecture at a time</strong> there, and AI quotas may run out.
                            For multiple lectures, use Docker or run it locally.
                        </div>
                    </div>
                </section>

                {/* AI providers */}
                <section className="mb-12">
                    <SectionTitle icon={CpuChipIcon} gradient="from-indigo-500 to-purple-500">AI Notes Providers</SectionTitle>
                    <div className="glass-card rounded-2xl p-6">
                        <p className="text-gray-600 dark:text-gray-300 mb-4">
                            Turn on AI notes in <Link href="/settings" className="text-indigo-600 dark:text-indigo-400 hover:underline">Settings</Link> → Download Content → AI Transformed Notes.
                            No config file is needed; keys are entered right there.
                        </p>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <caption className="sr-only">Supported AI providers and how to set them up</caption>
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-slate-700">
                                        <th scope="col" className="py-3 pr-4 text-left font-semibold text-gray-700 dark:text-gray-300">Provider</th>
                                        <th scope="col" className="py-3 px-4 text-left font-semibold text-gray-700 dark:text-gray-300">Setup</th>
                                        <th scope="col" className="py-3 pl-4 text-left font-semibold text-gray-700 dark:text-gray-300">Notes</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-slate-700 text-gray-600 dark:text-gray-400">
                                    {providers.map((p) => (
                                        <tr key={p.name}>
                                            <th scope="row" className="py-3 pr-4 text-left font-medium text-gray-900 dark:text-white whitespace-nowrap">
                                                {p.name}
                                                {p.badge && <span className="ml-2 px-2 py-0.5 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded">{p.badge}</span>}
                                            </th>
                                            <td className="py-3 px-4">{p.setup}</td>
                                            <td className="py-3 pl-4">{p.note}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-4">
                            NoteSynth tries Claude Code CLI → Claude API → Groq → Gemini, skipping any you haven&apos;t set up. If they all fail,
                            you still get the raw captions, and the progress table shows why.
                        </p>
                    </div>
                </section>

                {/* Privacy */}
                <section id="privacy" className="mb-12 scroll-mt-24">
                    <SectionTitle icon={ShieldCheckIcon} gradient="from-pink-500 to-rose-500">Privacy &amp; Security</SectionTitle>
                    <ul className="glass-card rounded-2xl p-6 space-y-3 text-sm text-gray-600 dark:text-gray-400">
                        {[
                            'Your Udemy cookie, API keys, course list and history are stored in your browser, not on a server.',
                            'Running NoteSynth locally? The server is your own computer, so nothing leaves it except what has to: your cookie goes to Udemy to fetch your captions, and in AI Notes mode the transcript goes to the AI provider you chose.',
                            'On Docker or a hosted site, your data also passes through that server, which uses it only to talk to Udemy and the AI provider.',
                            'Cookie detection and the Claude Code CLI only work for requests from the same machine (localhost), so other devices can\'t use your logins.',
                            'Claude Code runs with no tools and no MCP servers, so lecture text can only produce text.',
                            'Server logs record progress only. Cookies, API keys and signed caption URLs are never logged.',
                        ].map((t) => (
                            <li key={t} className="flex items-start gap-2">
                                <CheckCircleIcon className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                                <span>{t}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Configuration reference */}
                <section className="mb-12">
                    <SectionTitle icon={Cog6ToothIcon} gradient="from-slate-600 to-slate-800">For Server Operators</SectionTitle>
                    <details className="glass-card rounded-2xl p-6 group">
                        <summary className="cursor-pointer font-semibold text-gray-900 dark:text-white">
                            Optional environment variables
                            <span className="block text-sm font-normal text-gray-500 dark:text-gray-400 mt-1">
                                Everything works without these. Set them with <code className="font-mono">-e</code> in Docker or in <code className="font-mono">.env.local</code>.
                            </span>
                        </summary>
                        <div className="overflow-x-auto mt-4">
                            <table className="w-full text-sm">
                                <caption className="sr-only">Optional environment variables</caption>
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-slate-700">
                                        <th scope="col" className="py-2 pr-4 text-left font-semibold text-gray-700 dark:text-gray-300">Variable</th>
                                        <th scope="col" className="py-2 pl-4 text-left font-semibold text-gray-700 dark:text-gray-300">What it does</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-slate-700 text-gray-600 dark:text-gray-400">
                                    {envVars.map(([name, desc]) => (
                                        <tr key={name}>
                                            <td className="py-2 pr-4 font-mono text-xs text-gray-900 dark:text-white whitespace-nowrap">{name}</td>
                                            <td className="py-2 pl-4">{desc}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-4">
                            A key entered in Settings always takes priority over the matching server variable. Logs are written to{' '}
                            <code className="font-mono">logs/notesynth-YYYY-MM-DD.log</code>.
                        </p>
                    </details>
                </section>

                {/* Links */}
                <section className="mb-12">
                    <SectionTitle icon={LinkIcon} gradient="from-amber-500 to-orange-500">Learn More</SectionTitle>
                    <ul className="glass-card rounded-2xl p-6 grid sm:grid-cols-2 gap-3 text-sm">
                        {links.map((l) => (
                            <li key={l.href}>
                                {l.external ? (
                                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                                        {l.label} ↗
                                    </a>
                                ) : (
                                    <Link href={l.href} className="text-indigo-600 dark:text-indigo-400 hover:underline">{l.label}</Link>
                                )}
                            </li>
                        ))}
                    </ul>
                    <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6">
                        Made by <a href="https://github.com/vikas9dev" target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline">vikas9dev</a>.
                        Issues and contributions are welcome on GitHub.
                    </p>
                </section>
            </article>
        </div>
    );
}
