/**
 * Pure formatting and parsing helpers for the composer journal timer.
 *
 * The component keeps no timer state; these helpers turn the Host snapshot
 * into the label, tooltip and enabled actions shown in the dock.
 */
import type { JournalTimerPhase, JournalTimerState, Translate } from './types.js';

/** Display model of one journal timer snapshot. */
export interface JournalTimerView {
  label: string;
  tooltip: string;
  canPostpone: boolean;
  canRunNow: boolean;
}

const PHASES: ReadonlySet<string> = new Set<JournalTimerPhase>(['idle', 'scheduled', 'running', 'retrying', 'failed']);

/** Return a finite non-negative number, or undefined. */
function nonNegative(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

/** Validate one Host timer payload, returning undefined when unusable. */
export function parseJournalTimerState(value: unknown): JournalTimerState | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record.enabled !== 'boolean') return undefined;
  if (typeof record.phase !== 'string' || !PHASES.has(record.phase)) return undefined;
  const idleMinutes = nonNegative(record.idleMinutes);
  if (idleMinutes === undefined || idleMinutes <= 0) return undefined;
  const state: JournalTimerState = {
    enabled: record.enabled,
    phase: record.phase as JournalTimerPhase,
    idleMinutes,
  };
  for (const key of ['dueAt', 'remainingMs', 'attempts'] as const) {
    const number = nonNegative(record[key]);
    if (number !== undefined) state[key] = number;
  }
  if (typeof record.lastError === 'string' && record.lastError.length > 0) state.lastError = record.lastError;
  return state;
}

/** Remaining milliseconds after the time elapsed since the snapshot was fetched. */
export function timerRemainingMs(state: JournalTimerState, fetchedAt: number, now: number): number {
  return Math.max(0, (state.remainingMs ?? 0) - Math.max(0, now - fetchedAt));
}

/** Poll interval in milliseconds for the current timer phase. */
export function timerPollMs(state: JournalTimerState | undefined): number {
  if (state?.enabled !== true) return 10_000;
  if (state.phase === 'running') return 1_000;
  return state.phase === 'idle' ? 10_000 : 5_000;
}

/** Default clock text for one epoch timestamp. */
function defaultClock(epochMs: number): string {
  try {
    return new Date(epochMs).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return new Date(epochMs).toISOString().slice(11, 16);
  }
}

/** Localized compact countdown ("27 min", "45 s"). */
function countdownText(ms: number, t: Translate): string {
  if (ms >= 60_000) return t('journalTimerMinutes', { minutes: String(Math.ceil(ms / 60_000)) });
  return t('journalTimerSeconds', { seconds: String(Math.max(1, Math.ceil(ms / 1_000))) });
}

/** Build the pill label, tooltip and action flags for one timer snapshot. */
export function journalTimerView(
  state: JournalTimerState | undefined,
  remainingMs: number,
  t: Translate,
  formatTime: (epochMs: number) => string = defaultClock,
): JournalTimerView | undefined {
  if (state === undefined || !state.enabled || state.phase === 'idle') return undefined;
  if (state.phase === 'running') {
    return {
      label: t('journalTimerRunning'),
      tooltip: t('journalTimerRunningTooltip'),
      canPostpone: false,
      canRunNow: false,
    };
  }
  if (state.phase === 'failed') {
    const label = t('journalTimerFailed');
    const tooltip =
      state.lastError !== undefined && state.lastError.length > 0
        ? t('journalTimerFailedTooltip', { error: state.lastError })
        : label;
    return { label, tooltip, canPostpone: false, canRunNow: true };
  }
  const time = remainingMs > 0 ? countdownText(remainingMs, t) : undefined;
  const clock = state.dueAt !== undefined ? formatTime(state.dueAt) : undefined;
  if (state.phase === 'retrying') {
    const label = time === undefined ? t('journalTimerRetryingNow') : t('journalTimerRetrying', { time });
    const tooltip = clock === undefined ? label : t('journalTimerRetryTooltip', { time: clock });
    return { label, tooltip, canPostpone: true, canRunNow: true };
  }
  const label = time === undefined ? t('journalTimerNow') : t('journalTimerScheduled', { time });
  const tooltip = clock === undefined ? label : t('journalTimerTooltip', { time: clock });
  return { label, tooltip, canPostpone: true, canRunNow: true };
}
