'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    PlayCircleIcon,
    ArrowDownTrayIcon,
    ExclamationCircleIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon,
    DocumentTextIcon,
    SparklesIcon,
} from '@heroicons/react/24/outline';
import { getSettings, generationHeaders } from '../utils/settings';
import type { YoutubeNotesResponse } from '../api/youtube/notes/route';

function looksLikeYouTubeUrl(value: string): boolean {
    return /(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(value) || /^[A-Za-z0-9_-]{11}$/.test(value.trim());
}

function toFileName(title: string): string {
    const base = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').replace(/\s+/g, '-').toLowerCase().slice(0, 80).replace(/-+$/, '');
    return `${base || 'youtube-notes'}.md`;
}

function download(content: string, fileName: string) {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

export default function YouTubePage() {
    const [url, setUrl] = useState('');
    const [title, setTitle] = useState('');
    const [captionsOnly, setCaptionsOnly] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<YoutubeNotesResponse | null>(null);

    // Read the saved mode after mount to avoid a hydration mismatch.
    useEffect(() => {
        setCaptionsOnly(getSettings().downloadContentType === 'captions-only');
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!looksLikeYouTubeUrl(url)) {
            setError('Please enter a YouTube video URL, for example https://www.youtube.com/watch?v=…');
            return;
        }

        setLoading(true);
        setError(null);
        setResult(null);
        try {
            const settings = getSettings();
            const response = await fetch('/api/youtube/notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...generationHeaders(settings) },
                body: JSON.stringify({ url: url.trim(), title: title.trim() || undefined }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');

            const res = data as YoutubeNotesResponse;
            setResult(res);
            download(res.content, toFileName(res.title));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const actionLabel = captionsOnly ? 'Download Captions' : 'Generate Notes';

    return (
        <div className="py-12">
            {/* Hero */}
            <div className="mb-8 text-center">
                <div className="flex items-center justify-center gap-2 mb-4">
                    <PlayCircleIcon className="h-9 w-9 text-red-500" aria-hidden="true" />
                    <h1 className="text-3xl md:text-4xl font-extrabold gradient-text">YouTube Notes</h1>
                </div>
                <p className="text-gray-600 dark:text-gray-400 text-lg max-w-[42rem] mx-auto">
                    Paste a YouTube video link to download its captions as Markdown, or turn them into structured study notes with AI.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 md:p-8 max-w-3xl mx-auto space-y-5">
                {/* Mode */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-medium">
                        {captionsOnly ? <DocumentTextIcon className="h-4 w-4" aria-hidden="true" /> : <SparklesIcon className="h-4 w-4" aria-hidden="true" />}
                        Mode: {captionsOnly ? 'Captions' : 'AI Notes'}
                    </span>
                    <Link href="/settings" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                        Change in Settings
                    </Link>
                </div>

                <div>
                    <label htmlFor="youtube-url" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        YouTube video URL
                    </label>
                    <input
                        id="youtube-url"
                        type="text"
                        inputMode="url"
                        value={url}
                        onChange={(e) => { setUrl(e.target.value); setError(null); }}
                        placeholder="https://www.youtube.com/watch?v=… or https://youtu.be/…"
                        required
                        className="w-full border-2 border-gray-200 dark:border-slate-700 rounded-xl p-3 text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none"
                    />
                </div>

                <div>
                    <label htmlFor="youtube-title" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Title <span className="font-normal text-gray-500 dark:text-gray-400">(optional)</span>
                    </label>
                    <input
                        id="youtube-title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Leave empty to use the video's title"
                        className="w-full border-2 border-gray-200 dark:border-slate-700 rounded-xl p-3 text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading || !url.trim()}
                    className="btn-gradient w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                    <span className="flex items-center justify-center gap-2">
                        {loading ? (
                            <>
                                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span>{captionsOnly ? 'Fetching captions…' : 'Generating notes… (this can take a minute)'}</span>
                            </>
                        ) : (
                            <>
                                {captionsOnly ? <ArrowDownTrayIcon className="h-5 w-5" aria-hidden="true" /> : <SparklesIcon className="h-5 w-5" aria-hidden="true" />}
                                <span>{actionLabel}</span>
                            </>
                        )}
                    </span>
                </button>

                {error && (
                    <div role="alert" className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 text-red-700 dark:text-red-400 p-4 rounded-lg flex items-start gap-3">
                        <ExclamationCircleIcon className="h-6 w-6 flex-shrink-0" aria-hidden="true" />
                        <p className="text-sm">{error}</p>
                    </div>
                )}

                {result && (
                    <div className="space-y-3" role="status">
                        {result.llmStatus === 'error' ? (
                            <div className="bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 text-amber-800 dark:text-amber-300 p-4 rounded-lg flex items-start gap-3">
                                <ExclamationTriangleIcon className="h-6 w-6 flex-shrink-0" aria-hidden="true" />
                                <p className="text-sm">
                                    AI notes failed{result.error ? ` (${result.error})` : ''}, so the raw captions were downloaded instead.{' '}
                                    <Link href="/settings" className="underline">Check AI settings</Link>
                                </p>
                            </div>
                        ) : (
                            <div className="bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 text-green-800 dark:text-green-300 p-4 rounded-lg flex items-start gap-3">
                                <CheckCircleIcon className="h-6 w-6 flex-shrink-0" aria-hidden="true" />
                                <p className="text-sm">
                                    <strong>{result.title}</strong>: {result.llmStatus === 'done' ? `notes generated${result.llmProvider ? ` with ${result.llmProvider}` : ''}` : 'captions'} downloaded.
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => download(result.content, toFileName(result.title))}
                            className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                            <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
                            Download again
                        </button>

                        <details className="rounded-xl border border-gray-200 dark:border-slate-700">
                            <summary className="cursor-pointer px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">Preview</summary>
                            <pre className="px-4 pb-4 max-h-96 overflow-auto whitespace-pre-wrap text-xs text-gray-700 dark:text-gray-300 font-mono">
                                {result.content}
                            </pre>
                        </details>
                    </div>
                )}
            </form>

            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6 max-w-[42rem] mx-auto">
                Works with any public video that has captions (including auto-generated ones). Uses the same mode and AI settings as Udemy downloads.
            </p>
        </div>
    );
}
