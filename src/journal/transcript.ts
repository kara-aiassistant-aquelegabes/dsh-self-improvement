/**
 * Transcript trimming shared by the capture buffer.
 *
 * @module dsh-self-improvement/journal/transcript
 */

import { LIMITS } from '../config-loader.js';
import type { PendingJournal, PendingJournalEvent } from './types.js';

/** Clip one string to a maximum length. */
export function clip(value: unknown, max: number): string {
  const text = typeof value === 'string' ? value : '';
  return text.length > max ? `${text.slice(0, Math.max(0, max - 1))}…` : text;
}

/** Approximate serialized size of one pending event. */
function eventSize(event: PendingJournalEvent): number {
  return JSON.stringify(event).length;
}

/** Keep the first human event and recent events within the transcript cap. */
export function trimPending(pending: PendingJournal): void {
  const budget = LIMITS.journal.maxTranscriptChars;
  let size = pending.events.reduce((total, event) => total + eventSize(event), 0);
  if (size <= budget) return;
  pending.truncated = true;
  while (pending.events.length > 2 && size > budget) {
    const removed = pending.events[1];
    if (removed === undefined) break;
    pending.events.splice(1, 1);
    size -= eventSize(removed);
  }
  if (size <= budget) return;
  const share = Math.max(160, Math.floor((budget - 120) / Math.max(1, pending.events.length)));
  for (const event of pending.events) {
    if (event.text !== undefined) event.text = clip(event.text, share);
    if (event.arguments !== undefined) event.arguments = clip(event.arguments, Math.min(share, 600));
  }
}
