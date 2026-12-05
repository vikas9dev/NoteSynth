import { postMetadata } from '../posts';
import Link from 'next/link';
import {
    ArrowLeftIcon,
    ClockIcon,
    CalendarIcon,
    PlayCircleIcon,
    QueueListIcon,
    DocumentTextIcon,
    SparklesIcon,
    InformationCircleIcon,
    WrenchScrewdriverIcon,
    CheckCircleIcon,
    ShieldCheckIcon,
} from '@heroicons/react/24/outline';

const code = 'px-1.5 py-0.5 bg-gray-200 dark:bg-slate-700 rounded text-sm font-mono';

const linkForms = [
    { form: 'youtube.com/watch?v=…', note: 'A regular video page' },
    { form: 'youtu.be/…', note: 'Short share links' },
    { form: 'youtube.com/shorts/…', note: 'Shorts' },
    { form: 'youtube.com/embed/… and /live/…', note: 'Embedded players and live streams (once captions exist)' },
    { form: 'youtube.com/playlist?list=…', note: 'A whole playlist' },
    { form: 'watch?v=…&list=…', note: 'A video opened from a playlist: download just the video, or load the playlist' },
];

const playlistSteps = [
    {
        title: 'Paste the playlist link',
        text: 'Copy the link from the playlist page (it contains list=…) and paste it into the box on the YouTube page.',
    },
    {
        title: 'Click Load Playlist',
        text: 'NoteSynth lists every video in the playlist, numbered, with its title and duration. All of them are ticked.',
    },
    {
        title: 'Pick the videos you want',
        text: 'Untick anything you don’t need, or use Select none and tick just a few.',
    },
    {
        title: 'Click Download Captions',
        text: 'Videos are fetched one at a time. Each row shows a tick when it’s done, and you can press Stop at any point.',
    },
    {
        title: 'Get one ZIP',
        text: 'The ZIP is named after the playlist and has one Markdown file per video, numbered in playlist order, so the files sort the way the course runs.',
    },
];

const troubleshooting = [
    {
        q: '“This video has no captions” or “Captions are turned off”',
        a: 'NoteSynth reads the captions YouTube already has. It doesn’t transcribe audio itself, so videos without any captions (not even auto-generated ones) can’t be used.',
    },
    {
        q: '“This video is unavailable or private”',
        a: 'Private, deleted and members-only videos can’t be read. Unlisted videos work if you have the link.',
    },
    {
        q: '“The playlist does not exist, or it is private”',
        a: 'Check the link, and make sure the playlist is set to Public or Unlisted. Auto-generated mixes (links with list=RD…) aren’t real playlists and can’t be loaded.',
    },
    {
        q: '“YouTube is rate-limiting requests”',
        a: 'YouTube slows down clients that ask for too much at once. In a playlist NoteSynth waits and retries once automatically. If it keeps happening, wait a few minutes and download the remaining videos.',
    },
    {
        q: 'A video shows a yellow warning in AI notes mode',
        a: 'The AI step failed for that video (for example a missing key or a very long transcript), so its raw captions were saved instead. The message under the video says why.',
    },
];

export const metadata = postMetadata('youtube-videos-and-playlists');

export default function YoutubeVideosAndPlaylists() {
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
                    <span className="inline-block px-3 py-1 text-xs font-semibold bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-full mb-4">
                        New Feature
                    </span>
                    <h1 className="text-3xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
                        Notes from <span className="gradient-text">YouTube Videos and Playlists</span>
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
                        A lot of great learning material lives on YouTube: conference talks, university lectures, whole
                        courses split into playlists. NoteSynth now works with it too. Paste a video link to get its
                        captions as a clean Markdown file, or paste a playlist link, pick the videos you want and get them
                        all in one ZIP. No YouTube account, no API key and no Udemy cookie needed.
                    </p>
                </div>

                {/* Single video */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center">
                            <PlayCircleIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">One Video</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6 space-y-4 text-gray-600 dark:text-gray-300">
                        <p>
                            Open <Link href="/youtube" className="text-indigo-600 dark:text-indigo-400 hover:underline">YouTube</Link> in
                            the header, paste a link and click <strong>Download Captions</strong>. A Markdown file named after
                            the video downloads straight away, usually in about a second. You can also type your own title if
                            you&apos;d like a different file name.
                        </p>
                        <p>These link forms all work:</p>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <caption className="sr-only">YouTube link forms NoteSynth accepts</caption>
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-slate-700">
                                        <th scope="col" className="py-2 pr-4 text-left font-semibold text-gray-700 dark:text-gray-300">Link</th>
                                        <th scope="col" className="py-2 text-left font-semibold text-gray-700 dark:text-gray-300">What it is</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                    {linkForms.map((row) => (
                                        <tr key={row.form}>
                                            <td className="py-2 pr-4"><code className={code}>{row.form}</code></td>
                                            <td className="py-2 text-gray-600 dark:text-gray-400">{row.note}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* Playlists */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
                            <QueueListIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">A Whole Playlist</h2>
                    </div>

                    <ol className="glass-card rounded-2xl p-6 space-y-5">
                        {playlistSteps.map((step, i) => (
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
                        Pasted a video you opened from inside a playlist? NoteSynth notices the playlist in the link and offers
                        &quot;Choose videos from the playlist instead&quot;, so you don&apos;t have to go and find the playlist page.
                    </p>
                </section>

                {/* Captions or AI notes */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                            <DocumentTextIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Captions or AI Notes</h2>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="glass-card rounded-2xl p-6">
                            <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-2">
                                <DocumentTextIcon className="h-5 w-5 text-blue-500" aria-hidden="true" />
                                Captions (default)
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                The video&apos;s captions as readable paragraphs, under a heading with the video title and a link
                                back to it on YouTube. English captions are used when available, otherwise the video&apos;s
                                default caption track. Fast, free, and nothing leaves your NoteSynth server except the request
                                to YouTube.
                            </p>
                        </div>
                        <div className="glass-card rounded-2xl p-6">
                            <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-2">
                                <SparklesIcon className="h-5 w-5 text-purple-500" aria-hidden="true" />
                                AI notes
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                Choose <strong>AI Transformed Notes</strong> in{' '}
                                <Link href="/settings" className="text-indigo-600 dark:text-indigo-400 hover:underline">Settings</Link>{' '}
                                and the captions are turned into structured study notes, using the same AI setup as Udemy:
                                your Claude Code CLI, a Claude API key, or Groq/Gemini, plus your custom prompt. Expect about
                                20–60 seconds per video. If the AI step fails, you still get the raw captions.
                            </p>
                        </div>
                    </div>

                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
                        New to AI notes? <Link href="/blog/claude-integration" className="text-indigo-600 dark:text-indigo-400 hover:underline">AI Notes with Claude</Link>{' '}
                        explains the options and which to pick.
                    </p>
                </section>

                {/* Good to know */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                            <InformationCircleIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Good to Know</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6 grid md:grid-cols-2 gap-4">
                        <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">💬 Captions are required</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                NoteSynth uses the captions YouTube already shows, including auto-generated ones. It doesn&apos;t
                                transcribe audio, so videos with no captions at all are skipped with a clear message.
                            </p>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">🐢 One video at a time</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                Playlists are processed one video after another with a short pause between them. That keeps
                                YouTube from rate-limiting you. A 100-video playlist takes a few minutes in captions mode.
                            </p>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">📋 Up to 500 videos</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                Playlists are listed up to 500 videos. Longer ones show the first 500 with a note.
                            </p>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-xl">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">🔓 Public and unlisted only</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                NoteSynth doesn&apos;t sign in to YouTube, so private videos, private playlists and members-only
                                content can&apos;t be read.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Privacy */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center">
                            <ShieldCheckIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Privacy</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6 space-y-4">
                        <div className="flex items-start gap-3">
                            <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                <strong className="text-gray-900 dark:text-white">No account needed.</strong> NoteSynth reads the same
                                public pages and captions anyone can see, without signing in to YouTube.
                            </p>
                        </div>
                        <div className="flex items-start gap-3">
                            <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                <strong className="text-gray-900 dark:text-white">Run it locally and nothing is shared.</strong> The
                                NoteSynth server on your computer talks to YouTube directly, and to your chosen AI provider only
                                in AI notes mode. The files are built in your browser and saved straight to your Downloads.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Troubleshooting */}
                <section className="mb-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                            <WrenchScrewdriverIcon className="h-5 w-5 text-white" aria-hidden="true" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">If Something Goes Wrong</h2>
                    </div>

                    <div className="glass-card rounded-2xl p-6">
                        <dl className="space-y-4 text-sm">
                            {troubleshooting.map((item) => (
                                <div key={item.q}>
                                    <dt className="font-semibold text-gray-900 dark:text-white">{item.q}</dt>
                                    <dd className="text-gray-600 dark:text-gray-400 mt-1">{item.a}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>

                {/* CTA */}
                <section className="glass-card rounded-2xl p-8 text-center bg-gradient-to-br from-red-500/10 to-purple-500/10">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                        Try It Now
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Paste your favourite lecture or playlist and get it as Markdown in seconds.
                    </p>
                    <Link href="/youtube" className="btn-gradient inline-flex items-center justify-center gap-2">
                        <PlayCircleIcon className="h-5 w-5" aria-hidden="true" />
                        Open YouTube Notes
                    </Link>
                </section>
            </article>
        </div>
    );
}
