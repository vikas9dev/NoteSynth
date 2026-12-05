'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import JSZip from 'jszip';
import {
    ArrowDownTrayIcon,
    CheckCircleIcon,
    ExclamationCircleIcon,
    ExclamationTriangleIcon,
    SparklesIcon,
    StopIcon,
    QueueListIcon,
} from '@heroicons/react/24/outline';
import { getSettings, generationBody, generationHeaders } from '../utils/settings';
import { downloadBlob, safeFileName } from '../utils/youtubeClient';
import type { YoutubePlaylistResponse } from '../api/youtube/playlist/route';
import type { YoutubeNotesResponse } from '../api/youtube/notes/route';

type Status = 'pending' | 'working' | 'done' | 'fallback' | 'error' | 'cancelled';

interface RowState {
    status: Status;
    message?: string;
}

const PAUSE_BETWEEN_VIDEOS_MS = 1500;
const RATE_LIMIT_WAIT_MS = 15000;

/** Wait, but stop early (rejecting) when the signal aborts. */
function sleep(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        if (signal.aborted) return reject(signal.reason);
        const timer = setTimeout(() => {
            signal.removeEventListener('abort', onAbort);
            resolve();
        }, ms);
        const onAbort = () => {
            clearTimeout(timer);
            reject(signal.reason);
        };
        signal.addEventListener('abort', onAbort, { once: true });
    });
}

interface Props {
    playlist: YoutubePlaylistResponse;
    captionsOnly: boolean;
    /** Told when a run starts and ends, so the page can lock the URL box meanwhile. */
    onRunningChange?: (running: boolean) => void;
}

export default function PlaylistPicker({ playlist, captionsOnly, onRunningChange }: Props) {
    const [selected, setSelected] = useState<Set<string>>(() => new Set(playlist.videos.map((v) => v.videoId)));
    const [rows, setRows] = useState<Record<string, RowState>>({});
    const [running, setRunning] = useState(false);
    const [stopping, setStopping] = useState(false);
    const [summary, setSummary] = useState<string | null>(null);
    // Aborts the current request and any wait when Stop is pressed or the picker goes away.
    const abortRef = useRef<AbortController | null>(null);
    const unmountedRef = useRef(false);
    const onRunningChangeRef = useRef(onRunningChange);
    useEffect(() => {
        onRunningChangeRef.current = onRunningChange;
    }, [onRunningChange]);

    useEffect(() => {
        unmountedRef.current = false;
        return () => {
            unmountedRef.current = true;
            abortRef.current?.abort();
            onRunningChangeRef.current?.(false);
        };
    }, []);

    const padWidth = String(playlist.videos.length).length;
    const allSelected = selected.size === playlist.videos.length;
    const doneCount = useMemo(() => Object.values(rows).filter((r) => r.status === 'done' || r.status === 'fallback').length, [rows]);
    const processedCount = useMemo(() => Object.values(rows).filter((r) => !['pending', 'working'].includes(r.status)).length, [rows]);

    const toggle = (id: string) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const setRow = (id: string, state: RowState) => setRows((prev) => ({ ...prev, [id]: state }));

    async function fetchOne(videoId: string, title: string, signal: AbortSignal): Promise<YoutubeNotesResponse> {
        const settings = getSettings();
        for (let attempt = 0; ; attempt++) {
            const response = await fetch('/api/youtube/notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...generationHeaders(settings) },
                body: JSON.stringify({ url: videoId, title, ...generationBody(settings) }),
                signal,
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok) return data as YoutubeNotesResponse;
            // One retry after a pause if YouTube is rate-limiting. The pause ends early on Stop.
            if (response.status === 429 && attempt === 0) {
                setRow(videoId, { status: 'working', message: 'Rate-limited by YouTube, retrying shortly…' });
                await sleep(RATE_LIMIT_WAIT_MS, signal);
                continue;
            }
            throw new Error(data.error || `Request failed (${response.status})`);
        }
    }

    const stop = () => {
        setStopping(true);
        abortRef.current?.abort();
    };

    const start = async () => {
        const queue = playlist.videos
            .map((v, i) => ({ ...v, position: i + 1 }))
            .filter((v) => selected.has(v.videoId));
        if (queue.length === 0) return;

        const controller = new AbortController();
        abortRef.current = controller;
        const { signal } = controller;
        setRunning(true);
        setStopping(false);
        onRunningChangeRef.current?.(true);
        setSummary(null);
        setRows(Object.fromEntries(queue.map((v) => [v.videoId, { status: 'pending' as Status }])));

        const zip = new JSZip();
        let ok = 0;
        let failed = 0;
        let fellBack = 0;
        for (let i = 0; i < queue.length; i++) {
            const video = queue[i];
            if (signal.aborted) {
                setRow(video.videoId, { status: 'cancelled' });
                continue;
            }
            setRow(video.videoId, { status: 'working' });
            try {
                const result = await fetchOne(video.videoId, video.title, signal);
                const name = `${String(video.position).padStart(padWidth, '0')}-${safeFileName(result.title, video.videoId)}.md`;
                zip.file(name, result.content);
                ok++;
                if (result.llmStatus === 'error') {
                    fellBack++;
                    setRow(video.videoId, { status: 'fallback', message: `AI notes failed${result.error ? ` (${result.error})` : ''}; captions saved instead` });
                } else {
                    setRow(video.videoId, { status: 'done', message: result.llmProvider ? `Notes by ${result.llmProvider}` : undefined });
                }
            } catch (error) {
                if (signal.aborted) {
                    setRow(video.videoId, { status: 'cancelled' });
                    continue;
                }
                failed++;
                setRow(video.videoId, { status: 'error', message: error instanceof Error ? error.message : 'Failed' });
            }
            if (i < queue.length - 1) await sleep(PAUSE_BETWEEN_VIDEOS_MS, signal).catch(() => {});
        }

        // The picker was removed mid-run (URL changed or page left): don't pop up a download.
        if (unmountedRef.current) return;

        if (ok > 0) {
            const blob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(blob, `${safeFileName(playlist.title, 'youtube-playlist')}.zip`);
        }
        const parts = [`${ok} of ${queue.length} video${queue.length === 1 ? '' : 's'} downloaded`];
        if (fellBack) parts.push(`${fellBack} as raw captions because AI notes failed`);
        if (failed) parts.push(`${failed} failed`);
        if (signal.aborted) parts.push('stopped early');
        setSummary(ok > 0 ? `${parts.join(', ')}.` : `Nothing was downloaded: ${parts.slice(1).join(', ') || 'no videos processed'}.`);
        abortRef.current = null;
        setRunning(false);
        setStopping(false);
        onRunningChangeRef.current?.(false);
    };

    const actionLabel = captionsOnly
        ? `Download Captions (${selected.size})`
        : `Generate Notes (${selected.size})`;

    return (
        <div className="glass-card rounded-2xl p-6 md:p-8 max-w-3xl mx-auto mt-6 space-y-4">
            <div className="flex items-start gap-3">
                <QueueListIcon className="h-6 w-6 text-red-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white break-words">{playlist.title}</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        {playlist.author ? `${playlist.author} · ` : ''}{playlist.videos.length} videos
                        {playlist.truncated && ' (only the first ones could be listed)'}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-gray-700 dark:text-gray-300">{selected.size} selected</span>
                <button
                    type="button"
                    disabled={running}
                    onClick={() => setSelected(allSelected ? new Set() : new Set(playlist.videos.map((v) => v.videoId)))}
                    className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
                >
                    {allSelected ? 'Select none' : 'Select all'}
                </button>
            </div>

            <ul className="max-h-[28rem] overflow-y-auto rounded-xl border border-gray-200 dark:border-slate-700 divide-y divide-gray-100 dark:divide-slate-700">
                {playlist.videos.map((video, i) => {
                    const row = rows[video.videoId];
                    const id = `pl-video-${video.videoId}`;
                    return (
                        <li key={video.videoId} className="flex items-start gap-3 px-3 py-2.5">
                            <input
                                id={id}
                                type="checkbox"
                                checked={selected.has(video.videoId)}
                                onChange={() => toggle(video.videoId)}
                                disabled={running}
                                className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <label htmlFor={id} className="flex-1 min-w-0 cursor-pointer">
                                <span className="block text-sm text-gray-900 dark:text-gray-100">
                                    <span className="text-gray-500 dark:text-gray-400 tabular-nums mr-2">{i + 1}.</span>
                                    {video.title}
                                </span>
                                {row?.message && (
                                    <span className={`block text-xs mt-0.5 ${row.status === 'error' ? 'text-red-600 dark:text-red-400' : row.status === 'fallback' ? 'text-amber-700 dark:text-amber-300' : 'text-gray-500 dark:text-gray-400'}`}>
                                        {row.message}
                                    </span>
                                )}
                            </label>
                            <span className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 tabular-nums flex-shrink-0">
                                {video.duration}
                                <RowIcon status={row?.status} />
                            </span>
                        </li>
                    );
                })}
            </ul>

            <div className="flex flex-wrap items-center gap-3">
                {running ? (
                    <>
                        <span className="text-sm text-gray-700 dark:text-gray-300" role="status" aria-live="polite">
                            {stopping ? 'Stopping…' : `${processedCount} of ${Object.keys(rows).length} processed…`}
                        </span>
                        <button
                            type="button"
                            onClick={stop}
                            disabled={stopping}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border-2 border-gray-300 dark:border-slate-600 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            <StopIcon className="h-4 w-4" aria-hidden="true" />
                            {stopping ? 'Stopping…' : 'Stop'}
                        </button>
                    </>
                ) : (
                    <button
                        type="button"
                        onClick={start}
                        disabled={selected.size === 0}
                        className="btn-gradient w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                        <span className="flex items-center justify-center gap-2">
                            {captionsOnly ? <ArrowDownTrayIcon className="h-5 w-5" aria-hidden="true" /> : <SparklesIcon className="h-5 w-5" aria-hidden="true" />}
                            <span>{actionLabel}</span>
                        </span>
                    </button>
                )}
            </div>

            {summary && (
                <div role="status" className={`p-4 rounded-lg border-l-4 text-sm ${doneCount > 0 ? 'bg-green-50 dark:bg-green-900/20 border-green-500 text-green-800 dark:text-green-300' : 'bg-red-50 dark:bg-red-900/20 border-red-500 text-red-700 dark:text-red-400'}`}>
                    {summary}
                    {doneCount > 0 && ' The ZIP has one Markdown file per video, numbered in playlist order.'}
                    {Object.values(rows).some((r) => r.status === 'fallback') && (
                        <> <Link href="/settings" className="underline">Check AI settings</Link></>
                    )}
                </div>
            )}

            {!captionsOnly && !running && !summary && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    AI notes take about 20–60 seconds per video, so large playlists take a while. Videos are processed one at a time.
                </p>
            )}
        </div>
    );
}

function RowIcon({ status }: { status?: Status }) {
    switch (status) {
        case 'working':
            return (
                <svg className="animate-spin h-4 w-4 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" role="img" aria-label="Working">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
            );
        case 'done':
            return <CheckCircleIcon className="h-4 w-4 text-green-500" role="img" aria-label="Done" />;
        case 'fallback':
            return <ExclamationTriangleIcon className="h-4 w-4 text-amber-500" role="img" aria-label="Captions only" />;
        case 'error':
            return <ExclamationCircleIcon className="h-4 w-4 text-red-500" role="img" aria-label="Failed" />;
        case 'cancelled':
            return <span className="sr-only">Not processed</span>;
        default:
            return <span className="inline-block w-4" aria-hidden="true" />;
    }
}
