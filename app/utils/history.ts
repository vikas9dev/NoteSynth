import { GenerationSession, LectureProgress } from '../types/progress';
import { storageGetJson, storageRemove, storageSet } from './storage';

const HISTORY_KEY = 'notesynth_generation_history';
const MAX_HISTORY_ITEMS = 20;

export function getHistory(): GenerationSession[] {
    const history = storageGetJson<unknown>(HISTORY_KEY, []);
    return Array.isArray(history) ? (history as GenerationSession[]) : [];
}

function writeHistory(history: GenerationSession[]): void {
    if (!storageSet(HISTORY_KEY, JSON.stringify(history))) {
        console.error('Failed to save generation history (storage full or disabled)');
    }
}

export function saveSession(session: GenerationSession): void {
    const history = getHistory();
    // Add to beginning (newest first)
    history.unshift(session);
    // Limit history size
    if (history.length > MAX_HISTORY_ITEMS) {
        history.pop();
    }
    writeHistory(history);
}

export function updateSession(sessionId: string, updates: Partial<GenerationSession>): void {
    const history = getHistory();
    const index = history.findIndex(s => s.id === sessionId);
    if (index !== -1) {
        history[index] = { ...history[index], ...updates };
        writeHistory(history);
    }
}

export function updateLectureInSession(
    sessionId: string,
    lectureId: string,
    updates: Partial<LectureProgress>
): void {
    const history = getHistory();
    const session = history.find(s => s.id === sessionId);
    const lectureIndex = session?.lectures.findIndex(l => l.lectureId === lectureId) ?? -1;
    if (session && lectureIndex !== -1) {
        session.lectures[lectureIndex] = { ...session.lectures[lectureIndex], ...updates };
        writeHistory(history);
    }
}

export function toggleSessionExpanded(sessionId: string): void {
    const history = getHistory();
    const index = history.findIndex(s => s.id === sessionId);
    if (index !== -1) {
        history[index].expanded = !history[index].expanded;
        writeHistory(history);
    }
}

export function deleteSession(sessionId: string): void {
    const history = getHistory();
    const next = history.filter(s => s.id !== sessionId);
    if (next.length !== history.length) writeHistory(next);
}

export function clearHistory(): void {
    storageRemove(HISTORY_KEY);
}

/** Whether a session skipped AI. Older entries didn't record it, so infer from the statuses. */
export function isCaptionsOnlySession(session: GenerationSession): boolean {
    return session.captionsOnly
        ?? (session.lectures.length > 0 && session.lectures.every(l => l.llmStatus === 'skipped' || l.llmStatus === 'pending'));
}

/** Lectures that produced a file: captions in captions-only mode, notes (or the raw-caption fallback) otherwise. */
export function succeededLectureCount(session: GenerationSession): number {
    return isCaptionsOnlySession(session)
        ? session.lectures.filter(l => l.captionStatus === 'done').length
        : session.lectures.filter(l => l.llmStatus === 'done' || l.llmStatus === 'skipped').length;
}

export function failedLectureCount(session: GenerationSession): number {
    return isCaptionsOnlySession(session)
        ? session.lectures.filter(l => l.captionStatus === 'error').length
        : session.lectures.filter(l => l.llmStatus === 'error' || l.captionStatus === 'error').length;
}

export function createNewSession(
    courseId: string,
    courseTitle: string,
    lectureIds: string[],
    captionsOnly = false
): GenerationSession {
    return {
        id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
        timestamp: Date.now(),
        courseId,
        courseTitle,
        lectures: lectureIds.map(id => ({
            lectureId: id,
            captionStatus: 'pending',
            llmStatus: 'pending',
        })),
        status: 'in-progress',
        expanded: false,  // Hidden by default
        captionsOnly,
    };
}
