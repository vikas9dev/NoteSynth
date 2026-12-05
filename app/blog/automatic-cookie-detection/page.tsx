import { postMetadata } from '../posts';
import Link from 'next/link';
import {
    ArrowLeftIcon,
    ClockIcon,
    CalendarIcon,
    MagnifyingGlassIcon,
    ShieldCheckIcon,
    ComputerDesktopIcon,
    WrenchScrewdriverIcon,
    CheckCircleIcon,
    XCircleIcon,
    LockClosedIcon,
    SparklesIcon,
} from '@heroicons/react/24/outline';

const steps = [
    {
        title: 'You open NoteSynth',
        text: 'If no Udemy cookie is saved yet, the page asks the NoteSynth server whether it can find a Udemy login on this computer.',
    },
    {
        title: 'The server checks your browsers',
        text: 'It looks at the cookie stores of the browsers installed for your user account, working on a temporary copy so your browser is never disturbed.',
    },
    {
        title: 'Encrypted cookies are unlocked locally',
        text: 'Chromium-based browsers encrypt cookies. NoteSynth uses the key your operating system keeps for the browser (GNOME Keyring / KWallet on Linux, Keychain on macOS). Firefox stores them unencrypted.',
    },
    {
        title: 'The best match is chosen',
        text: 'Only profiles that are actually logged in to Udemy count. If several are, the most recently used one wins.',
    },
    {
        title: 'The cookie box is filled in',
        text: 'You see "Cookie auto-filled from Chrome (Default)". Click Save & Load Courses and you are done. Nothing is saved until you click.',
    },
];

const supported = [
    { browser: 'Firefox', linux: true, mac: true, windows: true },
    { browser: 'Google Chrome', linux: true, mac: true, windows: false },
    { browser: 'Chromium', linux: true, mac: true, windows: false },
    { browser: 'Brave', linux: true, mac: true, windows: false },
    { browser: 'Microsoft Edge', linux: true, mac: true, windows: false },
];

function Support({ ok, label }: { ok: boolean; label: string }) {
    return ok ? (
        <CheckCircleIcon className="h-5 w-5 text-green-500 mx-auto" aria-label={`${label}: supported`} />
    ) : (
        <XCircleIcon className="h-5 w-5 text-red-500 mx-auto" aria-label={`${label}: not supported`} />
    );
}

export const metadata = postMetadata('automatic-cookie-detection');

export default function AutomaticCookieDetection() {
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
                        No More Copy-Pasting: <span className="gradient-text">Automatic Cookie Detection</span>
                    </h1>

                    <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                            <CalendarIcon className="h-4 w-4" aria-hidden="true" />
                            December 2026
                        </span>
                        <span className="flex items-center gap-1">
                            <ClockIcon className="h-4 w-4" aria-hidden="true" />
                            5 min read
                        </span>
                    </div>
                </header>

                {/* Intro */}
                <div className="glass-card rounded-2xl p-8 mb-12">
                    <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
                        Getting started with NoteSynth used to mean opening Developer Tools, digging through the Network tab
                        and copying a long <code className="px-1.5 py-0.5 bg-gray-200 dark:bg-slate-700 rounded text-sm font-mono">cookie</code> header.
                        If you run NoteSynth on your own computer, you can now skip all of that: NoteSynth finds your Udemy
                        login in the browser you already use and fills in the cookie for you.
                    </p>
                </div>

                {/* Why it is needed */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
                            <LockClosedIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Why the Web Page Can&apos;t Just Read It</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6 space-y-4 text-gray-600 dark:text-gray-300">
                        <p>
                            Your Udemy cookies are already in your browser, so why ask for them at all? Because browsers
                            deliberately keep each website&apos;s cookies away from every other website. A page served from{' '}
                            <code className="px-1.5 py-0.5 bg-gray-200 dark:bg-slate-700 rounded text-sm font-mono">localhost:3000</code>{' '}
                            can never read cookies that belong to <code className="px-1.5 py-0.5 bg-gray-200 dark:bg-slate-700 rounded text-sm font-mono">udemy.com</code>.
                            Some of Udemy&apos;s session cookies are also marked <em>HttpOnly</em>, which hides them even from Udemy&apos;s own scripts.
                        </p>
                        <p>
                            This protection is a good thing: it is what stops a random website from stealing your logins.
                            So instead of the web page, it is the <strong>NoteSynth server</strong> (the program you started with{' '}
                            <code className="px-1.5 py-0.5 bg-gray-200 dark:bg-slate-700 rounded text-sm font-mono">npm run dev</code> or{' '}
                            <code className="px-1.5 py-0.5 bg-gray-200 dark:bg-slate-700 rounded text-sm font-mono">npm start</code>)
                            that looks, because it runs on your machine under your user account, just like your browser does.
                        </p>
                    </div>
                </section>

                {/* How it works */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                            <MagnifyingGlassIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">How It Works</h2>
                    </div>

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

                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
                        If nothing is found, nothing changes: the cookie box stays empty and the usual manual steps work exactly as before.
                        Anything you type yourself is never overwritten.
                    </p>
                </section>

                {/* Supported browsers */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                            <ComputerDesktopIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Where It Works</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <caption className="sr-only">Browser and operating system support for automatic cookie detection</caption>
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-slate-700">
                                        <th scope="col" className="py-3 pr-4 text-left font-semibold text-gray-700 dark:text-gray-300">Browser</th>
                                        <th scope="col" className="py-3 px-4 text-center font-semibold text-gray-700 dark:text-gray-300">Linux</th>
                                        <th scope="col" className="py-3 px-4 text-center font-semibold text-gray-700 dark:text-gray-300">macOS</th>
                                        <th scope="col" className="py-3 pl-4 text-center font-semibold text-gray-700 dark:text-gray-300">Windows</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                    {supported.map((row) => (
                                        <tr key={row.browser}>
                                            <th scope="row" className="py-3 pr-4 text-left font-medium text-gray-900 dark:text-white">{row.browser}</th>
                                            <td className="py-3 px-4"><Support ok={row.linux} label={`${row.browser} on Linux`} /></td>
                                            <td className="py-3 px-4"><Support ok={row.mac} label={`${row.browser} on macOS`} /></td>
                                            <td className="py-3 pl-4"><Support ok={row.windows} label={`${row.browser} on Windows`} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-6 grid md:grid-cols-2 gap-4">
                            <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl">
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">🐳 Docker &amp; hosted setups</h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    A container or remote server has no browser profiles to look at, so detection simply finds
                                    nothing and you paste the cookie manually.
                                </p>
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl">
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">🪟 Chrome-based browsers on Windows</h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Recent versions lock cookies to the browser itself, so they can&apos;t be read by other programs.
                                    Firefox on Windows works.
                                </p>
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl">
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">🍎 macOS</h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    The first time, macOS may ask whether NoteSynth may use the browser&apos;s &quot;Safe Storage&quot; key.
                                    Choose Allow to continue, or Deny to keep using the manual steps.
                                </p>
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl">
                                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">⚙️ Node.js 22.5 or newer</h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Detection uses the SQLite reader built into recent Node.js versions. On older versions it is
                                    skipped automatically.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Privacy & security */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center">
                            <ShieldCheckIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Privacy &amp; Security</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6 space-y-4">
                        <div className="flex items-start gap-3">
                            <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">Only Udemy cookies</h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    NoteSynth only reads cookies for <code className="font-mono">udemy.com</code>. Your other logins are never touched.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">Only answers your own computer</h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    The detection endpoint responds only to requests addressed to{' '}
                                    <code className="font-mono">localhost</code>. Other devices on your network get nothing,
                                    and so do websites trying DNS-rebinding tricks.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">Never logged, never sent elsewhere</h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    The cookie is only used to talk to Udemy. It is never written to the NoteSynth log file,
                                    and it is saved in your browser only when you click Save &amp; Load Courses.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">Easy to turn off</h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Start NoteSynth with{' '}
                                    <code className="px-1.5 py-0.5 bg-gray-200 dark:bg-slate-700 rounded font-mono">BROWSER_COOKIE_AUTODETECT=false</code>{' '}
                                    and the feature is disabled completely.
                                </p>
                            </div>
                        </div>

                        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-sm text-amber-800 dark:text-amber-300">
                            ⚠️ Your Udemy cookie works like a password for your account. Only run NoteSynth with detection
                            enabled on a computer you trust, and don&apos;t share the cookie with anyone.
                        </div>
                    </div>
                </section>

                {/* Troubleshooting */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                            <WrenchScrewdriverIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Cookie Not Filled In?</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6">
                        <ul className="space-y-3 text-sm text-gray-600 dark:text-gray-400 list-disc list-inside">
                            <li>
                                <strong className="text-gray-900 dark:text-white">Already have a saved cookie?</strong>{' '}
                                Detection only runs when the cookie box would otherwise be empty.
                            </li>
                            <li>
                                <strong className="text-gray-900 dark:text-white">Not logged in to Udemy?</strong>{' '}
                                Log in on udemy.com in your browser, then reload NoteSynth.
                            </li>
                            <li>
                                <strong className="text-gray-900 dark:text-white">Opening NoteSynth by IP address?</strong>{' '}
                                Use <code className="font-mono">http://localhost:3000</code>. Other addresses are refused on purpose.
                            </li>
                            <li>
                                <strong className="text-gray-900 dark:text-white">Running in Docker?</strong>{' '}
                                Detection isn&apos;t available there. Use the manual steps on the home page.
                            </li>
                            <li>
                                <strong className="text-gray-900 dark:text-white">Still stuck?</strong>{' '}
                                Check <code className="font-mono">logs/notesynth-YYYY-MM-DD.log</code> in the NoteSynth folder for a{' '}
                                <code className="font-mono">browser-cookie</code> entry.
                            </li>
                        </ul>
                    </div>
                </section>

                {/* CTA */}
                <section className="glass-card rounded-2xl p-8 text-center bg-gradient-to-br from-indigo-500/10 to-purple-500/10">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                        Try It Now
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Log in to Udemy in your browser, open NoteSynth, and watch the cookie fill itself in.
                    </p>
                    <Link href="/" className="btn-gradient inline-flex items-center justify-center gap-2">
                        <SparklesIcon className="h-5 w-5" aria-hidden="true" />
                        Get Started
                    </Link>
                </section>
            </article>
        </div>
    );
}
