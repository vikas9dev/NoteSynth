'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import JSZip from 'jszip';
import { Progress, GenerationSession, LectureProgress } from '../types/progress';
import { CheckCircleIcon, XCircleIcon, ArrowDownTrayIcon, StopIcon } from '@heroicons/react/24/outline';
import { getSettings, generationHeaders, generationBody } from '../utils/settings';
import { saveSession, updateSession, updateLectureInSession, createNewSession, toggleSessionExpanded, deleteSession } from '../utils/history';
import { storageGet } from '../utils/storage';
import ProgressTable from './ProgressTable';

/** Where a lecture sits in the course, so the ZIP follows course order. Both indexes are 1-based. */
export interface LecturePosition {
  chapterIndex: number;
  lectureIndex: number;
}

interface GenerateProgressProps {
  courseId: string;
  courseTitle?: string;
  /** The lectures for this run. Mount a new instance (new `key`) for each run. */
  lectureIds: number[];
  /** Position of each lecture in the course, keyed by lecture ID. */
  lecturePositions?: Record<string, LecturePosition>;
  /** Called when the run stops being active (finished, failed or cancelled). */
  onFinished?: () => void;
  onClose: () => void;
}

interface BufferedLecture {
  content: string;
  chapterTitle: string;
  lectureTitle: string;
  objectIndex: number;
  lectureId: string;
}

type RunState = 'running' | 'cancelling' | 'zipping' | 'done' | 'error' | 'cancelled';

const EMOJI = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E6}-\u{1F1FF}]/gu;

// Sanitize names for files and folders, with a length limit.
const sanitize = (name: string, maxLen: number = 40) => {
  let s = name.replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '-').toLowerCase().trim();
  if (s.length > maxLen) {
    s = s.substring(0, maxLen).replace(/-+$/, '');
  }
  return s || 'untitled';
};
const formatIndex = (idx: number) => idx.toString().padStart(2, '0');

/** Build the ZIP in the browser. Returns its file name. */
async function buildAndDownloadZip(
  lectures: BufferedLecture[],
  positions: Record<string, LecturePosition>,
  courseId: string,
  courseTitle: string | undefined,
  outputFormat: 'file-per-chapter' | 'file-per-section',
): Promise<string> {
  const zip = new JSZip();
  const timestamp = Date.now().toString().slice(-10); // Short timestamp
  const parentFolder = `${sanitize(courseTitle || `course-${courseId}`, 35)}-${timestamp}`;
  const root = zip.folder(parentFolder);

  // Course order: chapter position, then lecture position. Fall back to Udemy's object index.
  const chapterOf = (l: BufferedLecture) => positions[l.lectureId]?.chapterIndex ?? Number.MAX_SAFE_INTEGER;
  const lectureOf = (l: BufferedLecture) => positions[l.lectureId]?.lectureIndex ?? l.objectIndex;
  const sorted = [...lectures].sort((a, b) =>
    chapterOf(a) - chapterOf(b)
    || (chapterOf(a) === Number.MAX_SAFE_INTEGER ? a.chapterTitle.localeCompare(b.chapterTitle) : 0)
    || a.objectIndex - b.objectIndex);

  // Group by chapter, keeping course order.
  const byChapter = new Map<string, BufferedLecture[]>();
  for (const l of sorted) {
    if (!byChapter.has(l.chapterTitle)) byChapter.set(l.chapterTitle, []);
    byChapter.get(l.chapterTitle)!.push(l);
  }

  let fallbackChapterNumber = 0;
  for (const [chapterTitle, chapterLectures] of byChapter) {
    fallbackChapterNumber++;
    const chapterNumber = positions[chapterLectures[0].lectureId]?.chapterIndex ?? fallbackChapterNumber;

    if (outputFormat === 'file-per-section') {
      // One combined file per section.
      const cleanChapter = chapterTitle.replace(EMOJI, '').trim();
      let md = `# ${cleanChapter}\n\n## Table of Contents\n\n`;
      for (const l of chapterLectures) {
        const cleanTitle = l.lectureTitle.replace(EMOJI, '').trim();
        const anchor = cleanTitle.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
        md += `- [${cleanTitle}](#${anchor})\n`;
      }
      md += '\n---\n\n';
      md += chapterLectures.map(l => l.content).join('\n\n---\n\n');
      root?.file(`${formatIndex(chapterNumber)}_${sanitize(chapterTitle, 30)}_combined.md`, md);
    } else {
      // One file per lecture, in a numbered folder per section.
      const chapterFolder = root?.folder(`${formatIndex(chapterNumber)}-${sanitize(chapterTitle, 30)}`);
      for (const l of chapterLectures) {
        chapterFolder?.file(`${formatIndex(lectureOf(l))}-${sanitize(l.lectureTitle, 40)}.md`, l.content);
      }
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${parentFolder}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
  return `${parentFolder}.zip`;
}

export default function GenerateProgress({ courseId, courseTitle, lectureIds, lecturePositions, onFinished, onClose }: GenerateProgressProps) {
  // Everything the run needs, read once when the panel mounts (always in the browser, after a click).
  const [setup] = useState(() => {
    const settings = getSettings();
    const cookie = storageGet('udemyCookie');
    const ids = lectureIds.map(id => id.toString());
    const captionsOnly = settings.downloadContentType === 'captions-only';
    const session = cookie ? createNewSession(courseId, courseTitle || `Course ${courseId}`, ids, captionsOnly) : null;
    return { settings, cookie, ids, captionsOnly, session };
  });
  const [progress, setProgress] = useState<Progress>(() => (setup.cookie
    ? { progress: 0, status: 'processing', message: setup.captionsOnly ? 'Starting caption download...' : 'Starting note generation...' }
    : { progress: 0, status: 'error', message: 'No Udemy cookie found. Please enter your cookie first.' }));
  const [runState, setRunState] = useState<RunState>(setup.cookie ? 'running' : 'error');
  const [currentSession, setCurrentSession] = useState<GenerationSession | null>(setup.session);

  const abortRef = useRef<AbortController | null>(null);
  // Lectures received so far, so a cancelled run can still download what finished.
  const bufferRef = useRef<Map<string, BufferedLecture>>(new Map());
  const [partialDownloaded, setPartialDownloaded] = useState(false);
  const [finishedCount, setFinishedCount] = useState(0);
  const onFinishedRef = useRef(onFinished);
  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  const handleToggleSession = useCallback((sessionId: string) => {
    toggleSessionExpanded(sessionId);
    setCurrentSession(prev => (prev && prev.id === sessionId ? { ...prev, expanded: !prev.expanded } : prev));
  }, []);

  const handleCancel = () => {
    setRunState(state => (state === 'running' ? 'cancelling' : state));
    abortRef.current?.abort();
  };

  const handleDownloadFinished = async () => {
    try {
      const downloadedFilename = await buildAndDownloadZip(
        Array.from(bufferRef.current.values()), lecturePositions ?? {}, courseId, courseTitle, setup.settings.outputFormat);
      setPartialDownloaded(true);
      if (setup.session) {
        updateSession(setup.session.id, { downloadedFilename });
        setCurrentSession(prev => (prev ? { ...prev, downloadedFilename } : prev));
      }
    } catch (error) {
      console.error('Error generating client-side ZIP:', error);
      setProgress(prev => ({ ...prev, message: 'Failed to create the ZIP file.' }));
    }
  };

  // One run per mount: the parent gives each run its own `key`, so these props don't change mid-run.
  useEffect(() => {
    const { settings, cookie, ids, captionsOnly, session } = setup;
    const positions = lecturePositions ?? {};
    const finish = () => onFinishedRef.current?.();
    if (!cookie || !session) {
      finish();
      return;
    }

    const sessionId = session.id;
    saveSession(session);

    const abortController = new AbortController();
    abortRef.current = abortController;
    const buffer = new Map<string, BufferedLecture>();
    bufferRef.current = buffer;
    const failed = new Set<string>();
    let settled = false;
    let unmounted = false;

    const markSession = (updates: Partial<GenerationSession>) => {
      updateSession(sessionId, updates);
      setCurrentSession(prev => (prev ? { ...prev, ...updates } : prev));
    };

    const fail = (message: string) => {
      settled = true;
      setProgress(prev => ({ ...prev, status: 'error', message }));
      setRunState('error');
      markSession({ status: 'error' });
      finish();
    };

    const complete = async () => {
      settled = true;
      if (buffer.size === 0) {
        fail(captionsOnly
          ? 'No captions could be downloaded. Check that your Udemy cookie is still valid and the lectures have captions.'
          : 'No notes could be generated. Check that your Udemy cookie is still valid and the lectures have captions.');
        return;
      }
      setRunState('zipping');
      setProgress(prev => ({ ...prev, message: 'Creating ZIP file...' }));
      try {
        const downloadedFilename = await buildAndDownloadZip(
          Array.from(buffer.values()), positions, courseId, courseTitle, settings.outputFormat);
        const missing = ids.length - buffer.size;
        const done = captionsOnly ? 'Captions downloaded' : 'Notes generated';
        setProgress(prev => ({
          ...prev,
          progress: 100,
          status: 'completed',
          message: missing > 0 || failed.size > 0
            ? `${done} for ${buffer.size} of ${ids.length} lectures. ${Math.max(missing, failed.size)} failed; see the table below.`
            : `${done} successfully!`,
        }));
        setRunState('done');
        markSession({ status: 'completed', downloadedFilename });
        finish();
      } catch (error) {
        console.error('Error generating client-side ZIP:', error);
        fail('Failed to create the ZIP file.');
      }
    };

    const handleEvent = async (data: Progress) => {
      if (data.lectureId) {
        const lectureUpdate: Partial<LectureProgress> = {
          chapter: data.chapter,
          lecture: data.lecture,
          captionStatus: data.captionStatus || 'pending',
          llmStatus: data.llmStatus || 'pending',
          llmProvider: data.llmProvider,
          error: data.error,
        };
        updateLectureInSession(sessionId, data.lectureId, lectureUpdate);
        setCurrentSession(prev => prev && {
          ...prev,
          lectures: prev.lectures.map(l => (l.lectureId === data.lectureId ? { ...l, ...lectureUpdate } : l)),
        });
        if (data.captionStatus === 'error' || data.llmStatus === 'error') failed.add(data.lectureId);
      }

      if (data.content && data.lectureId && data.chapterTitle && data.lectureTitle) {
        buffer.set(data.lectureId, {
          content: data.content,
          chapterTitle: data.chapterTitle,
          lectureTitle: data.lectureTitle,
          objectIndex: data.objectIndex || 0,
          lectureId: data.lectureId,
        });
        setFinishedCount(buffer.size);
      }

      if (data.status === 'completed') {
        await complete();
      } else if (data.status === 'error') {
        fail(data.error ? `${data.message}: ${data.error}` : data.message);
      } else {
        setProgress(data);
      }
    };

    async function startEventStream() {
      try {
        const response = await fetch('/api/generate-zip/progress', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'text/event-stream',
            ...generationHeaders(settings),
          },
          body: JSON.stringify({ courseId, lectureIds: ids, cookie, ...generationBody(settings) }),
          signal: abortController.signal,
        });

        if (!response.ok) {
          const detail = (await response.text().catch(() => '')).slice(0, 200);
          throw new Error(detail || `Request failed: ${response.status} ${response.statusText}`);
        }
        const reader = response.body?.getReader();
        if (!reader) throw new Error('No response body');

        const decoder = new TextDecoder();
        let pending = '';
        while (!settled) {
          const { done, value } = await reader.read();
          if (done) break;
          pending += decoder.decode(value, { stream: true });
          const lines = pending.split('\n');
          pending = lines.pop() || '';
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            let data: Progress;
            try {
              data = JSON.parse(line.slice(6));
            } catch (e) {
              console.error('Error parsing progress data:', e);
              continue;
            }
            await handleEvent(data);
            if (settled) {
              reader.cancel().catch(() => {});
              return;
            }
          }
        }
        // The stream ended without a final status: the server stopped or the connection dropped.
        if (!settled) fail('The connection to the server was lost before the run finished. Please try again.');
      } catch (error: unknown) {
        if (abortController.signal.aborted) return;
        console.error('Progress stream error:', error);
        fail(error instanceof Error ? error.message : 'Connection lost. Please try again.');
      }
    }

    // Cancel (button or unmount): stop the stream; the server stops when the connection closes.
    abortController.signal.addEventListener('abort', () => {
      if (settled) return;
      settled = true;
      const finishedCount = buffer.size;
      if (finishedCount === 0) {
        // Nothing to keep: don't leave an empty "stopped" entry in History.
        deleteSession(sessionId);
      } else {
        updateSession(sessionId, { status: 'error' });
      }
      // On unmount there is nothing left to show (and in development React mounts twice,
      // so the next mount carries on with this same run).
      if (unmounted) return;
      setCurrentSession(prev => (prev ? { ...prev, status: 'error' } : prev));
      setProgress(prev => ({ ...prev, status: 'error', message: `Cancelled after ${finishedCount} of ${ids.length} lectures.` }));
      setRunState('cancelled');
      finish();
    });

    startEventStream();

    return () => {
      unmounted = true;
      abortController.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one run per mount, see above
  }, []);

  const active = runState === 'running' || runState === 'cancelling' || runState === 'zipping';
  const heading = runState === 'done'
    ? 'Success!'
    : runState === 'cancelled'
      ? 'Cancelled'
      : runState === 'error'
        ? 'Error'
        : currentSession?.captionsOnly ? 'Downloading Captions' : 'Generating Notes';

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 animate-slide-up max-h-[70vh] overflow-y-auto bg-gradient-to-t from-white/95 via-white/90 to-transparent dark:from-slate-900/95 dark:via-slate-900/90 dark:to-transparent pt-8">
      <div className="max-w-4xl mx-auto px-4 pb-4 space-y-3">
        <div className="space-y-3">
          {/* Header with overall progress */}
          <div className="glass-card rounded-2xl p-4 shadow-2xl border border-gray-200/50 dark:border-slate-700/50">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-4">
              {/* Status Icon */}
              <div className="flex-shrink-0" aria-hidden="true">
                {runState === 'done' ? (
                  <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <CheckCircleIcon className="h-7 w-7 text-green-500" />
                  </div>
                ) : runState === 'error' || runState === 'cancelled' ? (
                  <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                    <XCircleIcon className="h-7 w-7 text-red-500" />
                  </div>
                ) : (
                  <div className="relative">
                    <div className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 opacity-20 animate-ping"></div>
                    <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold">
                      {progress.progress}%
                    </div>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex-grow min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">{heading}</h3>
                  {runState === 'zipping' && (
                    <span className="flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 font-medium">
                      <ArrowDownTrayIcon className="h-4 w-4 animate-bounce" aria-hidden="true" />
                      Creating ZIP...
                    </span>
                  )}
                </div>

                {/* Progress Bar */}
                {active && (
                  <div
                    className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden"
                    role="progressbar"
                    aria-label="Progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress.progress}
                  >
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 transition-all duration-500 ease-out"
                      style={{ width: `${progress.progress}%` }}
                    />
                  </div>
                )}

                {/* Status Message */}
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1" role="status" aria-live="polite">
                  {runState === 'cancelling' ? 'Stopping...' : progress.message}
                </p>
              </div>

              {/* Actions */}
              <div className="flex-shrink-0">
                {runState === 'cancelled' && finishedCount > 0 && !partialDownloaded && (
                  <button
                    type="button"
                    onClick={handleDownloadFinished}
                    className="mr-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-300 text-sm font-medium hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors"
                  >
                    <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
                    Download finished ({finishedCount})
                  </button>
                )}
                {active ? (
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={runState !== 'running'}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <StopIcon className="h-4 w-4" aria-hidden="true" />
                    {runState === 'cancelling' ? 'Stopping...' : 'Cancel'}
                  </button>
                ) : (
                  <button type="button" onClick={onClose} className="btn-gradient px-4 py-2 text-sm">
                    Close
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Current Session Table */}
          {currentSession && (
            <ProgressTable
              session={currentSession}
              onToggle={handleToggleSession}
              isActive={active}
            />
          )}
        </div>
      </div>
    </div>
  );
}
