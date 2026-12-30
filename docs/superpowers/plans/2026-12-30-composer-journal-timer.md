# Composer Journal Timer Controls Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a composer-docked journal timer that shows when the open session's journal will run and lets the user postpone it, run it now, or cancel that pending journal.

**Architecture:** `src/journal/capture.ts` remains the owner of per-session timers and buffers, adding state read and action methods backed by a persisted `deferUntil`. `src/journal/index.ts` exposes those methods and `src/route-journal.ts` serves `GET/POST /self-improvement/journal/timer`. A new client factory registers `conversation.composer.dock`, polls the route, renders a compact pill with a native `Menu`, and posts the three actions.

**Tech Stack:** TypeScript, Node HTTP routes, DSH client slots and native atoms (`Button`, `Menu`, `Tooltip`, `IconClockOutlineRegular`), Node test runner, Playwright for the live smoke.

**Spec:** `docs/design.md`, section "Composer journal timer".

## Global Constraints

- Source and test files stay at or below 400 lines.
- Internal files, identifiers, comments, commit messages, tests and docs are English; user-visible copy exists in en, pt, es and zh with matching placeholders.
- No new tool is added; the plugin keeps its eight tools.
- The browser never stores timer state; the Host is the source of truth.
- Postpone is `deferUntil = max(current due, now + idleMinutes)` and must never move a deadline earlier.
- Cancel affects only the named session; the global journaling switch remains in Settings.
- Run the governed flow: issue first, branch from `development`, PR into `development`, release PR `development -> main`, CI green, annotated tag, GitHub release, sync PR back, then update the web profile pin.

## Review Focus

- A session with no pending journal or with journaling disabled: the pill stays hidden, `GET` returns `idle` or `enabled: false`, and actions are no-ops.
- Two open sessions at once: state, postpone, run-now and cancel stay scoped to the requested session and never touch another timer.
- A generation in flight: postpone and run-now are disabled in the menu and no-ops on the Host; cancel aborts it and discards the buffer without a late write, and new human activity still aborts it as before.
- Retry, exhausted retries and a later existing postpone: state reports `retrying` or `failed` with the error, run-now resets attempts, and postpone never shortens the deadline.
- Host restart and delayed polling: `deferUntil` survives in `journal-pending.json`, recovery schedules the persisted deadline, and the client countdown derives from `remainingMs` rather than comparing host and browser clocks.

---

### Task 0: Open the issue and feature branch

**Files:** none; this carries the planning documents onto the branch.

**Interfaces:**
- Consumes: clean `development` checkout with `docs/design.md` and this plan uncommitted.
- Produces: issue number `N`, branch `feat/composer-journal-timer` with an initial planning commit.

- [ ] **Step 1: Open the issue**

Run `gh issue create --title "Add composer journal timer feedback and controls" --body "<summary of the pill, countdown, postpone, run now, per-session cancel and the /journal/timer route>"` and record the returned issue number `N`.

- [ ] **Step 2: Create the branch**

Run `git switch -c feat/composer-journal-timer development`.

- [ ] **Step 3: Commit the planning documents**

Run `git add docs/design.md docs/superpowers/plans/2026-12-30-composer-journal-timer.md` and `git commit -m "docs: plan composer journal timer controls"`.

### Task 1: Per-session journal timer state and actions

**Files:**
- Modify: `src/journal/types.ts`
- Modify: `src/journal/capture.ts`
- Test: `test/journal-capture.test.ts`

**Interfaces:**
- Consumes: existing `createJournalCapture`, `LIMITS.journal.maxAttempts`, `configOf().journal.idleMinutes` and `PendingJournal`.
- Produces:
  - `JournalTimerPhase = 'idle' | 'scheduled' | 'running' | 'retrying' | 'failed'`
  - `JournalTimerState { enabled: boolean; phase: JournalTimerPhase; idleMinutes: number; dueAt?: number; remainingMs?: number; attempts?: number; lastError?: string }`
  - `PendingJournal.deferUntil?: number`
  - `JournalCapture.timerState(sessionId: string): JournalTimerState`
  - `JournalCapture.postpone(sessionId: string): JournalTimerState`
  - `JournalCapture.runNow(sessionId: string): JournalTimerState`
  - `JournalCapture.cancel(sessionId: string): JournalTimerState`

- [ ] **Step 1: Write failing capture tests**

Add these tests to `test/journal-capture.test.ts`:

```ts
test('timer state reports the idle window and postpone snoozes without moving earlier', async () => {
  const h = harness();
  assert.deepEqual(h.capture.timerState('s1'), { enabled: true, phase: 'idle', idleMinutes: 30 });
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  const scheduled = h.capture.timerState('s1');
  assert.equal(scheduled.phase, 'scheduled');
  assert.equal(scheduled.idleMinutes, 30);
  assert.equal(scheduled.remainingMs, 30 * 60_000);
  await h.time.advance(10 * 60_000);
  const postponed = h.capture.postpone('s1');
  assert.equal(postponed.phase, 'scheduled');
  assert.equal(postponed.remainingMs, 30 * 60_000);
  assert.equal(readPending(h.dir).sessions.s1?.deferUntil, 40 * 60_000);
  assert.equal(h.capture.timerState('other').phase, 'idle');
});

test('run now starts immediately and replaces a waiting timer', async () => {
  const h = harness();
  let finish: ((result: IdleOutcome) => void) | undefined;
  h.setBehavior(() => new Promise<IdleOutcome>((resolve) => { finish = resolve; }));
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  const state = h.capture.runNow('s1');
  assert.equal(state.phase, 'running');
  assert.equal(h.calls.length, 1);
  finish?.({ ok: true });
  await flush();
  assert.equal(h.capture.timerState('s1').phase, 'idle');
  assert.equal(h.pending(), undefined);
  await h.time.advance(60 * 60_000);
  assert.equal(h.calls.length, 1);
});

test('cancel discards the pending buffer and aborts an in-flight generation', async () => {
  const h = harness();
  h.setBehavior((_pending, signal) => new Promise<IdleOutcome>((resolve) => {
    signal.addEventListener('abort', () => resolve({ ok: false, aborted: true }));
  }));
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  await h.time.advance(30 * 60_000);
  assert.equal(h.capture.timerState('s1').phase, 'running');
  const state = h.capture.cancel('s1');
  assert.equal(state.phase, 'idle');
  assert.equal(h.calls[0]!.signal.aborted, true);
  assert.equal(h.pending(), undefined);
  assert.equal(readPending(h.dir).sessions.s1, undefined);
  await flush();
  await h.time.advance(60 * 60_000);
  assert.equal(h.calls.length, 1);
});
```

Add assertions to the retry test or a new test that a failed attempt reports `{ phase: 'retrying', attempts: 1, lastError: 'model unavailable', remainingMs: 5 * 60_000 }`, and that after the third failure it reports `phase: 'failed'` with the error; `runNow` resets attempts and returns `running`.

Add a recovery test that persists a pending session with `deferUntil` and proves a restarted capture does not fire before the postponed deadline.

Also assert that a second postpone never shortens the deadline (`remainingMs` stays at least the previous value), that postponing or running while in flight is a no-op, that two sessions keep independent timer states and actions, and that `{ journal: { enabled: false } }` returns `{ enabled: false, phase: 'idle', idleMinutes: 30 }` while postpone and run-now do nothing.

- [ ] **Step 2: Run the capture tests and verify failure**

Run `npm run build && node --test test/journal-capture.test.ts`. Expected: failure because `timerState`, `postpone`, `runNow`, `cancel` and `deferUntil` do not exist.

- [ ] **Step 3: Implement the timer state and actions**

In `src/journal/types.ts`, add `JournalTimerPhase`, `JournalTimerState` and `PendingJournal.deferUntil?: number` exactly as in Interfaces.

In `src/journal/capture.ts`:
- Store `dueAt` on each timer entry and the in-flight generation as `{ controller, run }` so cancel can remove it without letting a stale run mutate a new buffer.
- Add `idleMinutes()` returning `Math.max(1, Number(configOf()?.journal?.idleMinutes ?? 30) || 30)`; `idleMs()` uses it.
- Add `dueOf(pending)` returning `Math.max(pending.nextAttemptAt ?? pending.lastActivityAt + idleMs(), pending.deferUntil ?? 0)`.
- Use `dueOf` in `scheduleFromState`, `start` (startup delay 2000), and `fire`; remove the older remaining-time arithmetic.
- `timerState`: returns `{enabled:false, phase:'idle', idleMinutes}` when disabled; idle when no buffer; `running` when in-flight; `failed` when `attempts >= LIMITS.journal.maxAttempts`; otherwise `dueAt = timers.get(id)?.dueAt ?? dueOf(pending)`, `remainingMs = Math.max(0, dueAt - now())`, phase `retrying` when `attempts > 0 && nextAttemptAt !== undefined`, else `scheduled`, with `attempts` and `lastError` when present.
- `postpone`: no-op when disabled, idle, in flight or already `failed`; otherwise set `pending.deferUntil = Math.max(dueOf(pending), now() + idleMs())`, persist and `scheduleFromState`; return `timerState`.
- `runNow`: no-op when disabled, idle or in flight; otherwise `cancelTimer`, clear `attempts`, `nextAttemptAt`, `lastError` and `deferUntil`, persist, start `void runIdle(sessionId)` and return `timerState`.
- `cancel`: cancel the timer, abort and remove the in-flight entry, delete the session buffer and persist when one exists; return `timerState`. Allow it even when journaling is disabled.
- Keep `deferUntil` when a new human message resets attempts and activity, and keep it on disk through `writePending`.

- [ ] **Step 4: Run the capture tests and verify pass**

Run `npm run build && node --test test/journal-capture.test.ts`. Expected: all capture tests pass.

- [ ] **Step 5: Commit**

Run `git add src/journal/types.ts src/journal/capture.ts test/journal-capture.test.ts` and `git commit -m "feat: add journal timer state and actions"`.

### Task 2: Timer HTTP route and engine delegation

**Files:**
- Modify: `src/journal/index.ts`
- Modify: `src/route-journal.ts`
- Test: `test/journal-route.test.ts`

**Interfaces:**
- Consumes: `JournalCapture` timer methods from Task 1.
- Produces:
  - `JournalEngine.timerState/postpone/runNow/cancel(sessionId: string): JournalTimerState`
  - `GET /self-improvement/journal/timer?session=<id>` returning `JournalTimerState`
  - `POST /self-improvement/journal/timer` with `{ session: string, action: 'postpone' | 'run-now' | 'cancel' }` returning the updated `JournalTimerState`

- [ ] **Step 1: Write the failing route test**

Add to `test/journal-route.test.ts` a test `the journal timer route reads and controls one session`:

```ts
// after creating the engine and handler for the existing route test:
journal.capture.observe({ id: 's1', header: { agentPreset: 'web' } }, {
  type: 'user/message', data: { content: [{ type: 'text', text: 'hello' }], source: { kind: 'user' } },
});
journal.capture.observe({ id: 's1', header: { agentPreset: 'web' } }, { type: 'turn/end', data: { turn: 1 } });
const scheduled = await (await fetch(`${base}/journal/timer?session=s1`)).json();
assert.equal(scheduled.phase, 'scheduled');
assert.equal(scheduled.idleMinutes, 30);
assert.equal(scheduled.remainingMs, 30 * 60_000);
const postponed = await (await fetch(`${base}/journal/timer`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ session: 's1', action: 'postpone' }),
})).json();
assert.equal(postponed.remainingMs, 30 * 60_000);
const ran = await (await fetch(`${base}/journal/timer`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ session: 's1', action: 'run-now' }),
})).json();
assert.equal(ran.phase, 'running');
const cancelled = await (await fetch(`${base}/journal/timer`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ session: 's1', action: 'cancel' }),
})).json();
assert.equal(cancelled.phase, 'idle');
assert.equal((await fetch(`${base}/journal/timer`)).status, 400);
assert.equal((await fetch(`${base}/journal/timer?session=other`)).status, 200);
assert.equal((await fetch(`${base}/journal/timer`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ session: 's1', action: 'pause' }),
})).status, 400);
assert.equal((await fetch(`${base}/journal/timer?session=s1`, { headers: { origin: 'http://evil.example' } })).status, 403);
```

- [ ] **Step 2: Run the route test and verify failure**

Run `npm run build && node --test test/journal-route.test.ts`. Expected: 404 or 400 because `/journal/timer` is not handled yet.

- [ ] **Step 3: Implement engine delegation and route handlers**

In `src/journal/index.ts`, add the four `JournalEngine` methods delegating to `capture`.

In `src/route-journal.ts`:
- Add a `sessionParam(raw)` helper that trims and accepts only 1 to 200 characters, throwing `new StoreError('invalid', 'session must be 1 to 200 characters')` otherwise.
- Extend `journalGet` to accept `/journal/timer`, require `?session=`, and answer `deps.journal.timerState(session)`.
- Extend `journalPost` with `/journal/timer`; validate `body.action` is `postpone`, `run-now` or `cancel`, otherwise throw `new StoreError('invalid', 'action must be postpone, run-now or cancel')`; dispatch to the engine method and send its returned state.

- [ ] **Step 4: Run the route test and verify pass**

Run `npm run build && node --test test/journal-route.test.ts`. Expected: both journal route tests pass.

- [ ] **Step 5: Commit**

Run `git add src/journal/index.ts src/route-journal.ts test/journal-route.test.ts` and `git commit -m "feat: expose journal timer route"`.

### Task 3: Composer dock timer pill and menu

**Files:**
- Create: `src/client/journal-timer-logic.ts`
- Create: `src/client/journal-timer.ts`
- Modify: `src/client/payload-types.ts`
- Modify: `src/client/types.ts`
- Modify: `src/client/primitives.d.ts`
- Modify: `src/client/entry.ts`
- Modify: `src/client/locales-journal.json`
- Modify: `test/plugin-ui-standards.test.ts`
- Modify: `test/client.test.ts`
- Modify: `test/plugin-ui-journal.test.ts`
- Test: `test/journal-timer.test.ts`

**Interfaces:**
- Consumes: `GET/POST /journal/timer` from Task 2 and the DSH slot `conversation.composer.dock` with standard props `{ sessionId, t }`.
- Produces:
  - Client types `JournalTimerPhase` and `JournalTimerState` (`enabled`, `phase`, `idleMinutes`, optional `dueAt`, `remainingMs`, `attempts`, `lastError`).
  - `parseJournalTimerState(value: unknown): JournalTimerState | undefined`
  - `timerRemainingMs(state: JournalTimerState, fetchedAt: number, now: number): number`
  - `timerPollMs(state: JournalTimerState | undefined): number` returning 1000 when `running`, 5000 when another active phase, else 10000.
  - `journalTimerView(state: JournalTimerState | undefined, remainingMs: number, t: Translate, formatTime?: (epochMs: number) => string): JournalTimerView | undefined` where `JournalTimerView` is `{ label: string; tooltip: string; canPostpone: boolean; canRunNow: boolean }`.
  - `createJournalTimer(deps: { React: ReactLike; h: CreateElement; ui: Pick<UiBag, 'Button' | 'Menu' | 'Tooltip' | 'IconClockOutlineRegular'> }): (props: JournalTimerProps) => React.ReactElement | null`
  - Slot registration `{ name: 'conversation.composer.dock', id: 'journal-timer', order: 2, locale: NS }`.

- [ ] **Step 1: Write failing client logic and bundle tests**

Create `test/journal-timer.test.ts`:

```ts
test('journal timer labels cover scheduled, retrying, running and failed phases', () => {
  const t = makeT(en);
  const scheduled = journalTimerView(
    { enabled: true, phase: 'scheduled', idleMinutes: 30, dueAt: 1_000, remainingMs: 27 * 60_000 },
    27 * 60_000, t, () => '14:32',
  );
  assert.equal(scheduled?.label, 'Journal in 27 min');
  assert.equal(scheduled?.tooltip, 'Journal runs at 14:32');
  assert.equal(scheduled?.canPostpone, true);
  assert.equal(journalTimerView({ enabled: true, phase: 'scheduled', idleMinutes: 30, remainingMs: 45_000 }, 45_000, t)?.label, 'Journal in 45 s');
  assert.equal(journalTimerView({ enabled: true, phase: 'retrying', idleMinutes: 30, remainingMs: 4 * 60_000, attempts: 1 }, 4 * 60_000, t, () => '14:32')?.label, 'Journal failed, retrying in 4 min');
  assert.equal(journalTimerView({ enabled: true, phase: 'running', idleMinutes: 30 }, 0, t)?.label, 'Journaling now');
  assert.equal(journalTimerView({ enabled: true, phase: 'failed', idleMinutes: 30, lastError: 'no model' }, 0, t)?.tooltip, 'Journal failed: no model');
  assert.equal(journalTimerView({ enabled: true, phase: 'idle', idleMinutes: 30 }, 0, t), undefined);
  assert.equal(journalTimerView({ enabled: false, phase: 'idle', idleMinutes: 30 }, 0, t), undefined);
  assert.equal(journalTimerView({ enabled: true, phase: 'scheduled', idleMinutes: 30, dueAt: 1_000, remainingMs: 27 * 60_000 }, 27 * 60_000, makeT(pt), () => '14:32')?.label, 'Diário em 27 min');
});

test('timer parsing, remaining time and polling intervals are defensive', () => {
  assert.deepEqual(parseJournalTimerState({ enabled: true, phase: 'scheduled', idleMinutes: 30, remainingMs: 1 }), {
    enabled: true, phase: 'scheduled', idleMinutes: 30, remainingMs: 1,
  });
  assert.equal(parseJournalTimerState({ enabled: true, phase: 'paused', idleMinutes: 30 }), undefined);
  assert.equal(parseJournalTimerState(null), undefined);
  assert.equal(timerRemainingMs({ enabled: true, phase: 'scheduled', idleMinutes: 30, remainingMs: 10_000 }, 1_000, 4_000), 7_000);
  assert.equal(timerRemainingMs({ enabled: true, phase: 'scheduled', idleMinutes: 30, remainingMs: 1_000 }, 1_000, 4_000), 0);
  assert.equal(timerPollMs({ enabled: true, phase: 'running', idleMinutes: 30 }), 1_000);
  assert.equal(timerPollMs({ enabled: true, phase: 'scheduled', idleMinutes: 30 }), 5_000);
  assert.equal(timerPollMs(undefined), 10_000);
});
```

Also assert the built bundle and entry source contain `conversation.composer.dock`, `journal-timer`, `/journal/timer`, `journalTimerPostpone`, `journalTimerRunNow`, `journalTimerCancel`, `danger: true`, and the localized menu labels, and that no raw button is rendered.

- [ ] **Step 2: Run the timer tests and verify failure**

Run `node --test test/journal-timer.test.ts`. Expected: module not found for `src/client/journal-timer-logic.ts`.

- [ ] **Step 3: Implement the client logic, component, locale copy and slot**

In `src/client/payload-types.ts` add and re-export from `src/client/types.ts` the client timer types. In `src/client/primitives.d.ts` add `IconClockOutlineRegular`, `MenuItem.danger`, `MenuItem.disabledReason`, `MenuSeparator` and allow `MenuProps.items` to contain separators. In `src/client/types.ts` add `IconClockOutlineRegular` to `UiBag` and add `ComposerDockSlotOptions` (`name: 'conversation.composer.dock'`, `id`, `order`, `locale`) to `SlotRegistrationOptions`.

Implement `src/client/journal-timer-logic.ts`:
- `parseJournalTimerState` validates a record, one of the five phases, `enabled` boolean, finite positive `idleMinutes`, and optional finite numeric fields; returns `undefined` otherwise.
- `timerRemainingMs` subtracts elapsed time from `remainingMs` and clamps at zero.
- `journalTimerView` returns `undefined` for disabled/idle states; builds labels and tooltips as in the test; `running` disables both actions, `failed` allows run-now only, `scheduled` and `retrying` allow both; `formatTime` defaults to `new Date(ms).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })`.
- `timerPollMs` returns the intervals above.

Implement `src/client/journal-timer.ts`:
- Factory `createJournalTimer` builds `JournalTimer` with `useState`, `useEffect` and `useRef` only.
- Poll `GET ${BASE}/journal/timer?session=${encodeURIComponent(sessionId)}` on mount and whenever `now - lastFetch >= timerPollMs(snapshot)` while a one-second local clock updates the countdown; reset state when `sessionId` changes and clear the interval on cleanup.
- Render `null` until a visible state exists. Render a wrapper `span` with `data-journal-timer={phase}`, containing a native `Menu` (`portal: true`, `side: 'top'`, `align: 'start'`) whose anchor is a native `Button` (`variant: 'ghost'`, `size: 'sm'`, compact inline style matching the dock, `aria-haspopup: 'menu'`, `aria-expanded`, `aria-label` equal to the tooltip) with `IconClockOutlineRegular` and the label inside `Tooltip`.
- Menu items in order: `postpone` with label `t('journalTimerPostpone', { minutes: String(idleMinutes) })` and `disabled: !canPostpone`, `run-now` with `t('journalTimerRunNow')` and `disabled: !canRunNow`, a separator, and `cancel` with `t('journalTimerCancel')` and `danger: true`; disable every item while a request is in flight.
- On select, close the menu and post `{ session: sessionId, action }` to `${BASE}/journal/timer`; replace the snapshot with the parsed response, and on failure set a tooltip error using `journalTimerActionFailed` until the next successful poll.

In `src/client/entry.ts`, import `IconClockOutlineRegular` and `createJournalTimer`, add the icon to `ui`, build `JournalTimer` from `{ React, h, ui }`, and register:

```ts
ctx.slots.inject('conversation.composer.dock', () =>
  ctx.slots.register(
    { name: 'conversation.composer.dock', id: 'journal-timer', order: 2, locale: NS },
    JournalTimer,
  ),
);
```

Add these keys to all four sections of `src/client/locales-journal.json`:
`journalTimerScheduled` (`Journal in {time}`), `journalTimerRetrying` (`Journal failed, retrying in {time}`), `journalTimerNow` (`Journal now`), `journalTimerRetryingNow` (`Journal retrying now`), `journalTimerRunning` (`Journaling now`), `journalTimerFailed` (`Journal failed`), `journalTimerMinutes` (`{minutes} min`), `journalTimerSeconds` (`{seconds} s`), `journalTimerTooltip` (`Journal runs at {time}`), `journalTimerRetryTooltip` (`Next journal attempt at {time}`), `journalTimerRunningTooltip` (`The journal is being generated now`), `journalTimerFailedTooltip` (`Journal failed: {error}`), `journalTimerPostpone` (`Postpone {minutes} min`), `journalTimerRunNow` (`Run now`), `journalTimerCancel` (`Cancel journal`), `journalTimerActionFailed` (`Could not update the journal timer`). Use pt "Diário ...", "Adiar {minutes} min", "Executar agora", "Cancelar diário"; es "Diario ...", "Posponer {minutes} min", "Ejecutar ahora", "Cancelar diario"; zh equivalents with the same placeholders.

Update `test/plugin-ui-standards.test.ts`: add `src/client/journal-timer.ts` to `clientSources` and the `t()` key scan list; update `test/client.test.ts` and `test/plugin-ui-journal.test.ts` to include `IconClockOutlineRegular` in `primitiveNames`; in `test/client.test.ts` assert the `conversation.composer.dock` registration id `journal-timer` and order `2`.

- [ ] **Step 4: Run the full test suite and verify pass**

Run `npm test`. Expected: all tests pass, including `test/journal-timer.test.ts`, locale parity and raw-control checks.

- [ ] **Step 5: Commit**

Run `git add src/client test` and `git commit -m "feat: add composer journal timer pill"`.

### Task 4: Documentation, version and generated indexes

**Files:**
- Modify: `README.md`
- Modify: `CHANGELOG.md`
- Modify: `package.json`
- Modify: `test/plugin-ui-standards.test.ts`
- Modify: `src/client/AGENTS.md`
- Modify: `test/AGENTS.md`

**Interfaces:**
- Consumes: implemented behavior from Tasks 1 to 3.
- Produces: version `0.11.0`, changelog section, README behavior and route docs, regenerated folder indexes.

- [ ] **Step 1: Update README and changelog**

In `README.md` under **Session journaling**, add a paragraph after the retry paragraph: the composer dock shows a compact pill for the open session when a journal is scheduled, retrying, running or failed; the menu offers postpone by `idleMinutes`, run now and cancel for that session; cancel leaves global journaling enabled. Document `GET /self-improvement/journal/timer?session=<id>` and `POST /self-improvement/journal/timer` with `postpone`, `run-now` and `cancel`, and note that `deferUntil` is stored in `journal-pending.json`. Update the package description in `package.json` to mention the composer timer.

Add `## 0.11.0 - 2026-12-30` at the top of `CHANGELOG.md` with Added and Changed bullets and the test count from `npm test`, following the 0.10.0 format.

- [ ] **Step 2: Bump the version and update the version assertion**

Set `"version": "0.11.0"` in `package.json`; change `test/plugin-ui-standards.test.ts` to assert `0.11.0`.

- [ ] **Step 3: Regenerate folder indexes**

Run `node /root/.dsh/skills/coding-standards/scripts/agents-index.mjs --write --recursive src test` and update any descriptions it reports as missing.

- [ ] **Step 4: Run tests and checks**

Run `npm test`; expected all tests pass. Run `node /root/.dsh/skills/dsh-plugin-standards/scripts/check-plugin.mjs .`; expected `audit: ok`, `form-schema: ok`, `client-bundle: ok`, `scaffold: ok` and `ok: no problems found`.

- [ ] **Step 5: Commit**

Run `git add README.md CHANGELOG.md package.json test/plugin-ui-standards.test.ts src/client/AGENTS.md test/AGENTS.md` and `git commit -m "docs: document composer journal timer for 0.11.0"`.

### Task 5: Governed release and live deployment

**Files:**
- Modify outside git: `/root/.dsh/profiles/web/package.json`
- Modify outside git: `/root/.dsh/profiles/web/cordis.patch.yml`

**Interfaces:**
- Consumes: issue `N` and green branch from Tasks 0 to 4.
- Produces: merged PRs, tag and GitHub release `v0.11.0`, web profile pinned to `#v0.11.0`, live health reporting `version: "0.11.0"`.

- [ ] **Step 1: Push the branch and open the PR into `development`**

Run `git push -u origin feat/composer-journal-timer`, then `gh pr create --base development --head feat/composer-journal-timer --title "Add composer journal timer controls" --body "Closes #N. Adds the composer dock timer pill with postpone, run now and per-session cancel."`. Wait with `gh pr checks <pr> --watch --interval 10`; merge with `gh pr merge <pr> --merge` after green.

- [ ] **Step 2: Open and merge the release PR into `main`**

Run `gh pr create --base main --head development --title "Release v0.11.0" --body "Release the composer journal timer controls."`, wait for CI, merge with `gh pr merge <release-pr> --merge`, then `git switch main && git pull --ff-only origin main`.

- [ ] **Step 3: Tag and publish the release**

Write the 0.11.0 section of `CHANGELOG.md` to `/tmp/release-notes-0.11.0.md`, run `git tag -a v0.11.0 -m "Release 0.11.0"`, `git push origin v0.11.0`, and `gh release create v0.11.0 --title "v0.11.0" --notes-file /tmp/release-notes-0.11.0.md`.

- [ ] **Step 4: Sync `main` back into `development`**

Run `gh pr create --base development --head main --title "chore: sync main back into development" --body "Sync the v0.11.0 release merge commit from main back into development."`, wait for CI, merge, then `git switch development && git pull --ff-only origin development`.

- [ ] **Step 5: Deploy in the web profile**

Change the pin in `/root/.dsh/profiles/web/package.json` from `#v0.10.0` to `#v0.11.0`, run `pnpm -C /root/.dsh/profiles/web install`, and add a `# self-improvement 0.11.0 reload trigger 2026-12-30` comment line to the top of `/root/.dsh/profiles/web/cordis.patch.yml`. Wait for HMR and query live health through the newest GUI token; require `version: "0.11.0"` and `mounted: true`.

- [ ] **Step 6: Verify live UI and close the issue**

Run `DSH_SMOKE_URL=<newest login URL> npm run smoke:panel`; expected `smoke:panel ok`. Run a Playwright check in the live GUI that opens a session with a pending journal, asserts `[data-journal-timer]` shows a countdown, opens the menu and sees Adiar, Executar agora and Cancelar diário, exercises Adiar and confirms the countdown increases; do not run or cancel the real session's pending journal in that live check. Close issue `N` with a comment naming `v0.11.0`, run `node /app/data/plugin-governance/sync.mjs --check` and `node /app/data/plugin-governance/layout.mjs --check`, and confirm `npm test` on `development`.
