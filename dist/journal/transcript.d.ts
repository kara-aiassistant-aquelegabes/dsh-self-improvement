/**
 * Transcript trimming shared by the capture buffer.
 *
 * @module dsh-self-improvement/journal/transcript
 */
import type { PendingJournal } from './types.js';
/** Clip one string to a maximum length. */
export declare function clip(value: unknown, max: number): string;
/** Keep the first human event and recent events within the transcript cap. */
export declare function trimPending(pending: PendingJournal): void;
