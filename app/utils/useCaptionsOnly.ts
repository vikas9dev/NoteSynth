'use client';

import { useSyncExternalStore } from 'react';
import { getSettings } from './settings';

// Settings saved in another tab fire a 'storage' event here.
function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}

const readCaptionsOnly = () => getSettings().downloadContentType === 'captions-only';

/**
 * Whether the saved mode is captions-only. The server render (and hydration) uses the
 * default, captions-only; React then switches to the browser's saved value.
 */
export function useCaptionsOnly(): boolean {
  return useSyncExternalStore(subscribe, readCaptionsOnly, () => true);
}
