/**
 * Composer dock entry for the session journal timer.
 *
 * The pill renders only while the Host reports a pending, running, retrying
 * or failed journal for this session. The countdown is drawn locally from the
 * snapshot's remaining milliseconds; actions post to the journal timer route.
 */
import type * as React from 'react';
import { BASE } from './data.js';
import { journalTimerView, parseJournalTimerState, timerPollMs, timerRemainingMs } from './journal-timer-logic.js';
import type { CreateElement, JournalTimerState, ReactLike, Translate, UiBag } from './types.js';

/** Props injected by the conversation dock slot. */
export interface JournalTimerProps {
  sessionId: string;
  t: Translate;
}

/** Dependencies of the composer timer factory. */
export interface JournalTimerDeps {
  React: ReactLike;
  h: CreateElement;
  ui: Pick<UiBag, 'Button' | 'Menu' | 'Tooltip' | 'IconClockOutlineRegular'>;
}

/** State loaded for one session, so a session switch never shows a stale timer. */
interface TimerLoaded {
  sessionId: string;
  state: JournalTimerState | undefined;
  fetchedAt: number;
}

/** Action ids accepted by the timer menu. */
type TimerAction = 'postpone' | 'run-now' | 'cancel';

/** Build the composer journal timer component. */
export function createJournalTimer(deps: JournalTimerDeps): (props: JournalTimerProps) => React.ReactElement | null {
  const { React, h } = deps;
  const { Button, Menu, Tooltip, IconClockOutlineRegular } = deps.ui;

  /** Render the composer journal timer pill and its action menu. */
  function JournalTimer({ sessionId, t }: JournalTimerProps): React.ReactElement | null {
    const [loaded, setLoaded] = React.useState<TimerLoaded | undefined>(undefined);
    const [now, setNow] = React.useState(() => Date.now());
    const [open, setOpen] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [actionError, setActionError] = React.useState<string | undefined>(undefined);
    const snapshotRef = React.useRef<JournalTimerState | undefined>(undefined);
    const lastFetchRef = React.useRef(0);
    const sessionRef = React.useRef(sessionId);
    const refreshSeq = React.useRef(0);
    const mutationSeq = React.useRef(0);
    sessionRef.current = sessionId;

    /** Store the snapshot for the session that produced it. */
    function apply(session: string, state: JournalTimerState | undefined): void {
      snapshotRef.current = state;
      setLoaded({ sessionId: session, state, fetchedAt: Date.now() });
    }

    React.useEffect(() => {
      let cancelled = false;
      snapshotRef.current = undefined;
      lastFetchRef.current = 0;
      refreshSeq.current = 0;
      mutationSeq.current = 0;
      setLoaded(undefined);
      setActionError(undefined);
      setBusy(false);
      setOpen(false);
      setNow(Date.now());

      /** Fetch the current timer state for this session. */
      async function refresh(): Promise<void> {
        if (cancelled) return;
        lastFetchRef.current = Date.now();
        const refreshToken = ++refreshSeq.current;
        const mutationToken = mutationSeq.current;
        try {
          const response = await fetch(`${BASE}/journal/timer?session=${encodeURIComponent(sessionId)}`, {
            headers: { accept: 'application/json' },
          });
          if (cancelled || refreshToken !== refreshSeq.current || mutationToken !== mutationSeq.current) return;
          if (!response.ok) {
            apply(sessionId, undefined);
            return;
          }
          const state = parseJournalTimerState(await response.json());
          if (cancelled || refreshToken !== refreshSeq.current || mutationToken !== mutationSeq.current) return;
          apply(sessionId, state);
          setActionError(undefined);
          setNow(Date.now());
        } catch {
          if (!cancelled && refreshToken === refreshSeq.current && mutationToken === mutationSeq.current) {
            apply(sessionId, undefined);
          }
        }
      }

      void refresh();
      const timer = setInterval(() => {
        if (cancelled) return;
        const current = Date.now();
        setNow(current);
        if (current - lastFetchRef.current >= timerPollMs(snapshotRef.current)) void refresh();
      }, 1000);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    }, [sessionId]);

    /** Post one action and adopt the Host's returned state. */
    async function act(action: TimerAction): Promise<void> {
      const mutationToken = ++mutationSeq.current;
      setOpen(false);
      setBusy(true);
      try {
        const response = await fetch(`${BASE}/journal/timer`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ session: sessionId, action }),
        });
        if (!response.ok) throw new Error(`journal timer action failed: ${response.status}`);
        const state = parseJournalTimerState(await response.json());
        if (sessionRef.current !== sessionId || mutationToken !== mutationSeq.current) return;
        apply(sessionId, state);
        setActionError(undefined);
        setNow(Date.now());
        mutationSeq.current += 1;
      } catch {
        if (sessionRef.current === sessionId && mutationToken === mutationSeq.current) {
          setActionError(t('journalTimerActionFailed'));
          mutationSeq.current += 1;
        }
      } finally {
        if (sessionRef.current === sessionId) setBusy(false);
      }
    }

    const snapshot = loaded?.sessionId === sessionId ? loaded.state : undefined;
    const fetchedAt = loaded?.sessionId === sessionId ? loaded.fetchedAt : 0;
    const remaining = snapshot === undefined ? 0 : timerRemainingMs(snapshot, fetchedAt, Math.max(now, fetchedAt));
    const view = journalTimerView(snapshot, remaining, t);
    if (snapshot === undefined || view === undefined) return null;

    const tooltip = actionError ?? view.tooltip;
    const items: Array<
      { id: string; label: string; disabled?: boolean; danger?: boolean } | { type: 'separator'; id: string }
    > = [
      {
        id: 'postpone',
        label: t('journalTimerPostpone', { minutes: String(snapshot.idleMinutes) }),
        disabled: busy || !view.canPostpone,
      },
      { id: 'run-now', label: t('journalTimerRunNow'), disabled: busy || !view.canRunNow },
      { type: 'separator', id: 'journal-timer-separator' },
      { id: 'cancel', label: t('journalTimerCancel'), disabled: busy, danger: true },
    ];
    const anchor = h(
      Tooltip,
      { label: tooltip },
      h(
        Button,
        {
          variant: 'ghost',
          size: 'sm',
          'aria-label': tooltip,
          'aria-haspopup': 'menu',
          'aria-expanded': open,
          onClick: () => setOpen(!open),
          style: pillStyle,
        },
        h(IconClockOutlineRegular, { size: 14 }),
        h('span', { style: labelStyle }, view.label),
      ),
    );

    return h(
      'span',
      { 'data-journal-timer': snapshot.phase, style: rootStyle },
      h(Menu, {
        open,
        anchor,
        items,
        onSelect: (id: string) => {
          if (id === 'postpone' || id === 'run-now' || id === 'cancel') void act(id);
        },
        onClose: () => setOpen(false),
        portal: true,
        align: 'start',
        side: 'top',
      }),
    );
  }

  return JournalTimer;
}

const rootStyle: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', minWidth: 0, flex: 'none' };
const pillStyle: React.CSSProperties = {
  height: 22,
  padding: '0 8px',
  gap: 6,
  fontSize: 12,
  lineHeight: '20px',
  color: 'var(--dsw-alias-label-tertiary)',
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
  maxWidth: 260,
};
const labelStyle: React.CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 };
