# Changelog

## 0.11.1 - 2026-12-30

### Fixed

- The composer journal timer no longer overlaps the context meter on narrow
  viewports. Its dock entry now keeps its width, so the native statistics pills
  shrink first. 360 tests in 0.11.0; 361 after this release.

## 0.11.0 - 2026-12-30

Composer journal timer (issue #46): a countdown pill in the composer dock with
postpone, run now and per-session cancel controls. 346 tests in 0.10.0; 360
after this release.

### Added

- **Composer timer pill.** The client registers `conversation.composer.dock` as
  `journal-timer` with order 2. The pill appears for a session with journaling
  enabled while a journal is scheduled, retrying, running or failed, shows the
  countdown (or the retry/failure state), and carries the exact run time in its
  tooltip.
- **Timer actions.** The pill menu postpones by one idle window (30 minutes by
  default), runs the pending journal now or cancels that session's pending
  journal. Run-now and postpone are disabled while generation is in flight;
  cancel aborts an in-flight generation and discards only that session's
  buffer, leaving global journaling on and new turns free to schedule again.
- **Timer state and route.** `GET /self-improvement/journal/timer?session=<id>`
  returns `{ enabled, phase, idleMinutes, dueAt, remainingMs, attempts,
  lastError }`, and `POST /self-improvement/journal/timer` accepts
  `{ session, action }` with `postpone`, `run-now` or `cancel`. Postpone stores
  `deferUntil` in `journal-pending.json`; recovery honors it and new activity
  keeps it as a floor.
- **Timer copy.** Labels, tooltips and action names exist in English, Portuguese,
  Spanish and Chinese.

### Changed

- The event observer is extracted to `src/journal/capture-observer.ts` so
  `capture.ts` stays within the file-size ceiling while owning the timer state
  and actions.
- README and design notes document the composer timer, route and postpone
  semantics.

## 0.10.0 - 2026-12-30

Session journaling (issue #42): automatic entries for idle interaction windows,
configurable categories and indicators, and consolidation into learnings and
optional rules. 311 tests in 0.9.2; 346 after this release.

### Added

- **One journal per idle window.** After a completed turn the plugin waits
  `journal.idleMinutes` (default 30); new human activity resets the timer and
  aborts an in-flight call. Capture keeps human prompts, assistant text, tool
  calls and failed tool results, ignores synthetic messages and child/side/
  rewind sessions, and persists a scrubbed pending buffer for recovery after a
  restart. Failed calls retry after five minutes, up to three attempts.
- **One-shot journal generation.** The transcript and configured categories go
  to the judge model selection. The answer is strict JSON with a title, an ASCII
  slug, category paragraphs within `journal.maxParagraphs` (default 7) and an
  answer to every indicator. A privacy marker skips the model and stores a
  `skipped-private` entry with no content.
- **Category and indicator editor.** `journal-categories.json` holds the categories,
  defaulting to Tool calling and Interaction summary with the three requested
  indicators. The Settings **Journal** tab and the `journal_config` tool read,
  replace or reset the list; entries snapshot the category names and questions
  they were written with. Suggested categories with extra indicators are
  available in the editor.
- **Automatic consolidation.** When `journal.consolidateEvery` (default 10)
  journals are waiting, the oldest batch goes to one model call. Learnings are
  written with `source: journal`; rules follow `promotion.mode` (manual leaves a
  proposal, agent applies an `agents-global` rule through the validated
  writer). Profile facts, hedged rules, hostile instructions and live
  promotions are refused. Runs are recorded in `journal-consolidations.ndjson`;
  failed runs leave journals `journaled` for retry.
- **Journal UI.** The Learnings panel has a read-only **Journal** tab with
  pagination and expandable category paragraphs and indicator answers. The
  summary reports the journal count, waiting count, last consolidation time and
  last error. The settings page now has five tabs, and `FIELDS` covers 46
  volatile fields.
- **Local files and audit.** Journals live in `journal/JRN-*.json`; pending
  work in `journal-pending.json`; configuration backups in `backups/`; run
  records bounded to the newest 100. Journaling never opens an issue or a pull
  request and never changes categories during generation.

### Changed

- The plugin now registers eight tools, including `journal_config`.
- README, skill and locale metadata document session journaling, consolidation
  and the model cost; the panel privacy line now states that journaling and the
  judge use the configured model.

## 0.9.2 - 2026-12-22

Refresh the sidebar icon (issue #38): a brain and a lightbulb on opposite
diagonals, split by a short bar, in the existing monochrome stroke. 310 tests
before this release; 311 after.

### Changed

- **New sidebar icon.** The Learnings entry now shows a brain in the top left
  and a lightbulb in the bottom right, separated by a short diagonal bar. The
  bulb keeps three rays on the free side; the two left rays would cross the bar.
  `icon.svg` carries the same drawing, and a test keeps both copies in sync.

## 0.9.1 - 2026-12-20

Fix the judge provider catalogue broken by the TypeScript port (issue #34) and
align the sidebar refresh action with the plugin standards. 307 tests before
this release; 310 after.

### Fixed

- **Judge settings list every provider as a problem.** `listJudgeModels`
  detached the host method (`const listModels = llm.listModels`) before calling
  it, so `this` was undefined inside `LlmRuntime.listModels` and every provider
  failed with `Cannot read properties of undefined (reading 'registration')`.
  The method is now called on the service object again; a missing method still
  reports a clear per-provider problem. The test suite now has receiver-aware
  doubles (`test/judge-models.test.ts`) so an unbound call fails in CI.

### Changed

- **Sidebar refresh action is icon-only.** The panel header now renders the
  refresh action as a ghost `Button` with `IconRefreshOutlineRegular` at 18 px,
  a localized tooltip and accessible name, in one non-wrapping action group
  with the settings gear, per the plugin standards.

## 0.9.0 - 2026-12-20

TypeScript migration, plugin-standards alignment and the ruleset bridge fix
(issue #30). 289 tests before this release; 307 after.

### TypeScript and layout

- **Strict TypeScript everywhere.** Host, browser client and tests are
  TypeScript under `src/`; `dist/` carries the generated build output and the
  lazy-CJS client bundle, committed so a tag install needs no build step.
  Node 24 is now required (`engines.node >=24`), verified by CI with
  `npm ci`, a lockfile-link guard and a dist-freshness check. The old Node
  20/22 matrix is gone.
- **Standards alignment.** Minimal `PluginContext` with one typed
  `readService` accessor, no `any`, per-folder `AGENTS.md` function indexes,
  every hand-written file at or below 400 lines (the store, judge, tools,
  routes, panel and other large modules were split by responsibility behind
  facades that preserve their public exports). Immutable internal limits
  moved to `config.json` behind one typed loader; user settings stay in the
  Host Config schema. The client now exports `FIELDS` metadata covering all
  42 volatile schema fields, and `scripts/check-plugin.mjs` passes clean:
  audit, form-schema, client-bundle and scaffold.
- **One schema tightening to know about.** Volatile number fields declare
  `.step()` now, which schemastery also enforces when resolving config, so
  an off-step hand-edited value (a fractional count, a `minScore` with more
  than two decimals) is rejected where it previously loaded. Values written
  through the settings page are on-step by construction.

### Ruleset bridge (issue #30)

- **Safe ownership.** Only rules marked `meta.managedBy: dsh-self-improvement`
  count as plugin-owned; a hand-written `si-*` rule is never touched.
- **No silent deletion.** A managed rule whose promotion record is missing
  from the store is preserved and reported as a conflict; removal happens
  only when the record exists and is no longer exported (for example a
  rejected promotion).
- **Idempotent exports.** The merged policy is compared canonically before
  writing: an unchanged export writes nothing, creates no backup and leaves
  the mtime alone, for the JSON policy and the YAML sidecar alike.
- **Paging.** Export, coverage and candidates page past the store's
  200-entry search cap instead of truncating.
- **Mount reconciliation.** With `ruleset.autoExport` on, `apply()` exports
  once on mount, restoring checked promotions into an empty policy without
  waiting for the next application.
- **Coverage and candidates.** `GET /ruleset` reports
  `{ applied, checked, unchecked }`; new `GET /ruleset/candidates` lists
  applied promotions without a check.
- **Attach a check from the panel.** Each candidate can generate a suggestion
  through `/api/dsh-ruleset/parse`, shown with type, explanation and origin.
  Saving through `POST /ruleset/check` updates the promotion, exports the
  policy and re-audits; an audit failure still reports that the check was
  saved. A semantic suggestion stays without a check, and no generation
  happens in bulk. `learning_promote`, `learning_update`, the README and the
  bundled skill now guide mechanically checkable rules to `ruleset_parse`.

### Fixes along the way

- `investigateEnabled()` was called but never defined; the handler catch
  swallowed the ReferenceError, so tool calls were never remembered for
  investigation prompts. It now returns the configured switch, as
  `maybeInvestigate` already assumed.

## 0.8.1 - 2026-12-18

- **Judge session id.** Every text-judge call in `lib/judge/llm.js` now passes a
  non-empty `sessionId` to `llm.stream()`. The id is the originating DSH session
  for `learning_judge`, the automatic queue and failure investigations, and a
  fresh UUID for panel-triggered batches and rule reviews. Providers that
  require a session id, such as OpenCode Go and Command Code, no longer reject
  the judge with `400 MissingSessionID` or `400 session_id_required` (issue #27).
- **Lossless judge result.** `judge()` returns `configProblem: null` instead of
  `undefined`, so `learning_judge` no longer fails with
  `value is not lossless JSON` when the judge produces a result.

## 0.8.0 - 2026-12-16

UI alignment with the DSH plugin standards. The panel, the settings page and
the controls follow the host interface locale and the native atoms; the server
routes, fetch payloads and store behaviour are unchanged. 271 tests before this
release; 283 after, with 12 new.

### Panel header and settings shortcut

- **Gear button.** The text Settings button in the header is replaced by an
  icon button as the last control in the action group: native `Button`,
  `Tooltip`, `IconSettingsOutlineRegular`, a localized `aria-label` and
  `data-plugin-settings-shortcut`. It calls the standard `openPluginSettings`
  helper adapted in `client/src/open-plugin-settings.js`.
- **Settings marker.** The settings page root carries `data-plugin-settings`;
  the custom `openBundleSettings` helper and the old
  `data-self-improvement-settings` marker are gone. When the navigation service
  is missing the panel shows the localized `settingsUnavailable` message.

### Host locale and content language

- **All UI copy comes from the host `t`.** Panel and settings strings are read
  from the plugin dictionaries registered under the exact DSH ids `en`, `pt`,
  `es` and `zh`. The UI language picker and the localized panel override based
  on `config.language` are removed; the sidebar label follows the host locale.
- **Content language.** `config.language` remains the language entries are
  written in, labelled **Content language** in the settings General tab and
  persisted through the existing `/settings` route. The missing
  `languageFallback` key was added to all four dictionaries.
- **Complete dictionaries.** Spanish and Chinese UI dictionaries cover every
  key with placeholder parity, and the package metadata ships `locale/en.json`,
  `locale/pt.json`, `locale/es.json` and `locale/zh.json` (the old `pt-BR`
  metadata file was renamed to `pt`).
- **Localized results.** Hardcoded result suffixes such as `(not applied)`,
  `skipped`, error suffixes, the audit timeout message and the running-judgment
  notice now come from dictionary keys.

### Settings page

- **Four tabs.** The settings page is split into General (content language,
  decision mode, store and version), Memory (recall, capture, path rules,
  consolidation), Review (review, promotion, judge) and Rules (dsh-ruleset) with
  native `SegmentedTabs`, localized labels, stable ids and tabpanel semantics.
  Draft state stays in the parent, so switching tabs keeps unsaved edits.
- **Native controls.** Content language and decision mode use the searchable
  single select, every boolean uses `Switch`, numeric fields use native `Input`
  and actions use native `Button`. The settings route and payloads are unchanged.
- **Mode out of the header.** The header no longer has the decision mode or
  content language quick controls; both live in the General tab.

### Panel controls

- **View tabs.** The custom entries/promotions/awaiting tab strip is replaced by
  native `SegmentedTabs` with tabpanel semantics; the awaiting tab stays
  dynamic (manual mode and a non-zero awaiting count).
- **Searchable selects.** Every select uses `SearchableSelect`: entries and
  promotion filters, page size, inline entry edits (status, priority, memory),
  review verdict and mode, and the judge protocol.
- **Switches and multi-select.** The due-only filter, judge default-model choice,
  fast judge and automatic judge are native `Switch` controls. The judge model
  list is a `SearchableMultiSelect` with a three-model cap and a default-model
  switch. Single-line inputs use native `Input`; textareas for entry and prompt
  editing stay textareas, and all raw buttons are native `Button`.

### Tests and build

- **Offline UI standards tests.** The new `test/plugin-ui-standards.test.mjs`
  covers locale ids and parity, metadata files, `t()` key coverage, the gear and
  settings marker, the helper behaviour, the four settings tabs, the panel tabs,
  the searchable controls, `Switch` usage, absence of raw controls and the
  generated bundle markers.
- **Bundle.** `client.js` is rebuilt from `client/src`; the module loader still
  resolves React and now requires `@deepseek-ai/dsh-client-ui-primitives/client`
  as a shared external, with no extra install dependency.

## 0.7.0 - 2026-12-15

A judge that could not answer used to write `needs-evidence` onto the entry,
and the judge log kept none of the material needed to tell a broken answer
from a real one. This release separates infrastructure failure from verdict,
records the missing diagnostics, and makes the output budget fit a reasoning
model. 266 tests before this release; 271 after, with 5 new.

### Judge failures are not verdicts

- **`aggregate` reports a failure instead of a verdict.** When no model
  returned a valid verdict, or fewer than half answered, the result carries
  `failed: true`. `applyVerdict` leaves the entry untouched for such a result:
  no `judgement`, `judge`, `confidence`, `judgeReason` or `judged` is written,
  and the entry stays pending for the next run. `errors` carries the
  text-stage problem and `learning_judge` reports `failed` on the judged item.
- **The chat notice tells the truth.** A failed judgment is announced as
  unavailable, and never as "needs-evidence at 0, below the apply threshold".

### Judge log

- **Text and investigation lines carry `finish`, `attempts`, `textChars` and,
  on a parse failure, a 500-character `raw` snippet.** The snippet goes through
  the same secret scrubber as the store before it is appended.
- **Truncation has its own problem text.** An answer cut by the token budget is
  reported as `answer truncated at N tokens (finish=length)`. The single retry
  doubles the output budget, up to 8000 tokens, and carries the previous
  problem in its prompt.

### Judge budget and fast state

- **`judge.maxOutputTokens` default rises from 700 to 2000**, and the default
  model's `reasoningEffort` is no longer inherited by the judge call; a judge
  model only receives an effort declared for the judge itself.
- **`buildFastState` includes the entry's `memory` role**, and the durability
  criterion says a directive the user asked for counts as a lesson when it
  names a trigger and an action.

## 0.6.0 — 2026-12-14

The same tool failure repeating is the one signal where reading the workspace
pays off. This release adds one opt-in feature on top of the existing capture:
a child agent investigates the failure, the text judge classifies the finding,
and the main agent or the user gets the verdict at the end of the turn. Every
existing behaviour is unchanged: the nudge keeps its own `repeatThreshold`, the
judge keeps its prompt and its models, and the store format is untouched. The
new block ships with `enabled: false`, so an upgrade behaves exactly like 0.5.0
until someone turns it on. 233 tests before this release; 266 after, with 33 new.

### Failure investigation

- **New `investigate` config block.** `enabled` (off), `threshold` (3), `maxPerSession`
  (2), `timeoutMs` (120000), `provider` and `model` (empty means the parent's route for
  the child and the judge's own selection for the verdict). Every field carries the
  description the Plugins form renders, and every field is volatile, so a change applies
  without a remount.
- **Trigger.** The existing failure signature counter is reused: when a signature
  reaches `investigate.threshold`, one case starts per session and signature, in
  the background, never awaiting and never throwing into the session event
  handler.
- **The child.** Started through the optional `subagents` service
  (`provider: "spawn"`, `label: "failure-investigation"`, `delivery: "caller"`),
  under the exact live parent from `agents`, with `agentOptions` carrying the configured
  provider and model when the block names them. The prompt carries the tool, the
  signature, the failure text, the last user message, the working directory, the
  last tool calls and the store path, forbids writes, destructive commands and
  the network, and asks for one JSON object
  `{cause, evidence, fix, needs_user, question}`. The activation is disposed in
  every path, including the timeout.
- **The judge.** A new question kind, `failure_investigation`, on the existing
  text judge and the existing model selection, answering
  `{verdict: "fix_now" | "needs_user" | "ignore", confidence, reason, question}`.
  `needs_user` requires the question. The investigation block wins over the
  judge's provider and model when it names one. A failed or malformed answer is
  not fatal.
- **Delivery.** The verdict joins the notice queue that already drives
  `agent.steer` at `agent/turn-stopping`: `fix_now` tells the agent to fix it
  without asking for permission, `needs_user` hands it the question to put to the
  user, `ignore` says nothing. A timeout or a judge failure falls back to the
  existing repeated-failure nudge, once.
- **Records.** `investigations.ndjson` in the store keeps one line per case (id,
  time, session, tool, signature, count, finding, verdict, confidence, reason),
  capped at the last 200, scrubbed with the store's redactor. A write failure is
  logged and dropped.
- **Guards.** The child's session id is marked as soon as the activation is
  published, so the detector skips it and an investigation cannot investigate
  itself. One case per signature per session, `maxPerSession` as the ceiling,
  `capture.enabled: false` and `capture.ignoreTools` respected, and no case
  started when the judge is off. The per-session maps (tool calls, investigated
  signatures, child ids) are bounded.
- **No new dependency, no new tool, no client change.** The panel is the same.

## 0.5.0 — 2026-12-13

Twelve steps from one contributor land together. The manual flow, the store format
and every existing option keep working; new behaviour is opt-in or additive unless
a bullet says otherwise. The steps appear newest first, the same order as the rest
of this file. Each one was verified on its own before it landed: 167, 189, 199,
204, 213, 219, 221, 223, 228 and 231 tests, in that order. The release ships with
233.

### Client source split

- **Client source split.** `client.js` is now generated by esbuild from
  `client/src`: dictionaries/styles, shared controls, panel, settings and the
  entry point are separate modules. React stays external to the DSH loader.
- **Pure panel logic.** Page count, page clamp, offsets, card filters and active
  card rules live in `client/src/logic.js` and have Node tests.
- **Browser smoke test.** `npm run smoke:panel` drives the live authenticated
  panel through Playwright: sidebar, panel, tabs, cards and pagination. It is
  opt-in because it needs a DSH URL.
- **Build gate.** CI rebuilds `client.js` and fails if the committed bundle is
  stale.
- This closes the client architecture and test finding from the audit. A browser
  job in CI still needs a composed DSH host; the smoke script is the harness.

### Code audit fixes

- **Ruleset source of truth.** Only checked rules are exported by default, a
  managed rule edited in the ruleset is preserved as a conflict, old unbound
  `si-*` rules are removed, and policy backups keep the last 20 files.
- **Panel cancellation.** The 30-second load aborts the previous request and
  discards stale generations; Re-audit has a 60-second timeout.
- **Scoped review paths.** Stored and inferred targets are validated against the
  registered workspace roots and the expected DSH roots.
- **Shorter lock and atomic apply.** The lock waits 250 ms, and a ledger failure
  restores the target file and the two store blocks.
- **Judge guard.** An entry asking the judge to ignore earlier instructions is
  not promoted.
- **Quality and UI.** Syntax check, coverage report and Node 20/22 matrix; the
  language picker no longer promises missing dictionaries; tab/filter
  accessibility and the seven-tool documentation are fixed.
- **Audit document.** `docs/audit-2026-12-13.md` records the findings, the fixes
  and the client refactor left for the next PR.

### Panel tabs and pagination

- **Clickable counters.** Entries, accepted, pending, promotions, due review and
  rule health now set the matching tab and filter. The active card is highlighted
  and clicking it again clears the filter.
- **Tabs.** Entries and promotions are separate lists; in manual mode a **Needs
  you** tab lists pending entries and promotions waiting for a decision.
- **Pagination.** Server-side pages of 25, 50 or 100 entries; filters, cards and
  tabs reset to page 1; an empty page falls back one page.
- **Correct Entries count.** The card counts entries without promotions (76 in
  the current store, not 96). `stats.entriesTotal` is new; `stats.total` keeps its
  old meaning.
- **Promotion filters.** State, rule verdict and due review, and the due filter
  now matches `applied` and `verified`, the same rule the counter uses.

### Audit automation

- **Auto-export.** Applying or reviewing a rule exports the dsh-ruleset policy,
  unless `ruleset.autoExport` is off. A failed export is reported and never
  undoes the rule application.
- **Freshness.** `GET /ruleset` reports the policy mtime, report time and a
  `stale` flag. The panel shows **stale** or **up to date**, plus a sidecar
  warning when a YAML policy forced the export aside.
- **Re-audit.** The audit card calls the ruleset's authenticated
  `/api/dsh-ruleset/audit` route and refreshes the counts, with busy and error
  states.
- **Turn-end notice.** When the policy is newer than the report and a report
  exists, the agent gets one notice to call `ruleset_audit`, once per session for
  that policy version. `ruleset.remindAfterChange` turns it off.

### dsh-ruleset audit bridge

- **dsh-ruleset audit.** The panel reads the ruleset's last report from
  `$DSH_HOME/workspace/.ruleset/report.json` and shows pass, violation, warn,
  stat and unknown counts, the audit time and the per-rule detail. A missing
  report is shown as missing, never as a clean result.
- **Policy export.** Applied and verified promotions can be exported as a
  dsh-ruleset policy. It creates a JSON policy when none exists, merges a JSON
  policy with a backup, and writes a sidecar when the user's policy is YAML. The
  user's YAML file is never rewritten.
- **Optional check.** A promotion can carry a `check`, one dsh-ruleset bind; the
  export uses it. A rule without a check is exported unbound and reads `unknown`
  in the audit.

### Rules that apply only to matching files

- **Rules by path.** The new `agents-scoped` target writes
  `$DSH_HOME/rules/<pattern>.md` with a `paths` list in the frontmatter. When the
  agent reads, writes or edits a matching file, the rule is added to that session
  and the next request carries a path rules section. It is shown once per
  session and never in a session that does not touch a matching file.
- **Promotion and review.** `learning_promote` requires `paths` for a scoped
  target; the file is created once and never overwritten by a promotion. The
  review can keep, retire or revise the file as a whole.
- **Settings.** The settings page has **Path rules**: enabled, rules per
  injection and character budget.

### Consolidation

- **Consolidation.** `learning_consolidate` groups active entries by token
  overlap and returns a suggested canonical entry, plus read-only conflict hints.
  Nothing is written until `learning_merge` is called with an explicit canonical
  and ids.
- **Merge semantics.** The canonical sums `Count`, keeps the largest `Tasks`,
  the earliest `First`, the latest `Last`, unites `Tags` and `Related`, and records
  the absorbed ids in `Supersedes`. The other entries become `resolved` with a
  pointer; every write keeps a backup and takes the store lock.
- **Live rules stay out.** Entries with a live promotion are excluded from the
  groups and refused by the merge, so a rule never points at a resolved duplicate.
- **Panel and settings.** A **Consolidate** button shows the groups and merges one
  at a time; the settings page exposes the similarity threshold and the group
  limit.

### Memory roles, evidence and write locks

- **Memory roles.** Entries gain `memory`: `lesson` (default), `directive`,
  `failure` or `profile`. The role is stored, shown and filterable, and the
  recall puts directives and failures ahead of a plain lesson. A profile entry is
  context: `learning_promote` refuses it and the judge records `keep` even when a
  model answers `promote`. Existing entries are read as `lesson` with no file
  rewrite.
- **Evidence.** `learning_log` accepts `evidence` and stores it as `Quote`; the
  host fills `Session` from the agent session. `learning_update` can correct
  either. The judge and the accepted-rule review see the quote.
- **Write lock.** The store and the `AGENTS.md`/skill writers take a sibling
  `.lock`. A stale lock is removed after 30 s; a live one makes the second writer
  wait up to 5 s and fail with a clear error instead of overwriting.
- **Skill template.** A generated skill has `When to use`, `Rule`, `Why`,
  `How to check`, `Example` and `Evidence`, including the quote and session.

### Plugin settings page

- **Plugin settings button.** The panel header has a Settings button, like the
  dsh-flashcards panel. It opens this bundle's page in the Plugins panel through
  `pluginNavigation.openBundle` and scrolls to the settings section.
- **Settings section.** The bundle page registers `plugins.bundle.config` keyed by
  `dsh-self-improvement` and shows the live options: language, decision mode,
  recall, review and its automatic adoption, capture, promotion application,
  auto-resolve and judge batch. Each change is saved in the profile patch.
- **`POST /settings`.** A partial configuration is merged into the current
  settings value, schema-validated and written; `GET /summary` now also exposes
  `autoResolve`.

### Judge in the background

- **Judge runs in the background.** The Judge button now gets an immediate
  `started` response and the panel polls the run status. A slow model call no
  longer holds the HTTP request open, so the browser stops showing "failed to
  fetch" and the next click no longer races a still-running judgment.
- The button judges one batch of up to `judge.maxEntriesPerRun` (5 by default),
  and the cost line shows the batch rather than every pending entry. Click again
  after the batch finishes for the next one.
- The judge status exposes `running`, `startedAt`, `finishedAt` and `lastResult`
  in `GET /judge`. A page reloaded during a run keeps the button disabled and
  says "Judging…"; the result is available when the run ends.
- Individual entry errors are included in the result line.

### Panel language and phone layout

- The panel now follows the plugin's own `language` setting instead of the host
  UI locale. With `pt-BR` selected, the panel strings, type labels, status,
  verdict and the judge/review controls are Portuguese; the tool descriptions and
  the skill keep using the same setting for the next turn.
- The panel is usable at phone widths. The header and the judge card stack, the
  filters take the full width, the entries table keeps Type, Summary and Pattern
  with seen/last/status inline, the promotions table keeps State and the
  prevention rule with the verdict and manual buttons inline, and the review
  mode selector takes the full width.
- No horizontal overflow at 412 or 360 CSS pixels. Verified in a headless
  Chromium with the panel rendered at both widths.
- Fixed a client initialization order that hid the sidebar entry after the
  language-label change: the label was read before the English dictionary was
  declared.

### Automatic recall and review of accepted rules

Adds automatic recall and a review of the rules that were already accepted. The
store, the tools, the manual flow and the agent mode from 0.5.0 are unchanged.

- **Recall.** A small dynamic system-prompt section shows up to two lessons that
  match the workspace and the latest message. It is lexical, local and budgeted
  (700 characters), skips rules that already became AGENTS.md lines, other
  workspaces, resolved entries and entries with a privacy marker. `recall.enabled`
  defaults to true; `learning_search` still exists for a deliberate lookup.
- **Capture hygiene.** A reloaded AGENTS.md or skill arrives as a user message
  with `source.kind: "agent-instructions"`; the capture now ignores it. That
  removes the false nudge caused by a phrase inside an instruction file. The same
  tool failure must repeat `capture.repeatThreshold` times (default 2) before it
  nudges once with the exact signature, and the signal is cleared after the nudge.
- **Review accepted.** A **Review accepted** button lists the promotions in
  `approved`, `applied` or `verified`. It re-runs the current quality bar, the
  duplicate check, the path check, the review date, the source-entry staleness and
  the verdict history. Manual actions keep, retire (remove with a backup) or
  revise a rule; an accepted rule can be applied. The agent mode runs the current
  judge prompt over the batch, one generation per rule up to `review.maxPerRun`
  (default 5), and applies the decisions in agent mode or stages them in manual.
  New promotions store the exact `path`; older ones infer it from the target.
- **Rule health.** `stats.promotions` now has `byVerdict` and counts applied and
  verified rules as due. The panel has a Rule health meter, and a due-review
  notice is sent once per session in the same queue as the judge and capture
  notices.
- **Config.** New `recall` and `review` groups; new `capture.skipAgentInstructions`
  and `capture.repeatThreshold`. `review.enabled`, `review.maxPerRun`,
  `review.includeSkill`, `review.autoApply`, `review.staleDays` and
  `review.notifyDue` all have conservative defaults.

### Agent decision mode

- New `promotion.mode` (`manual` by default, `agent` opt-in). The panel gained a
  **Decision** selector and `POST /self-improvement/mode`; the choice is written
  through the settings service and survives a reload.
- In agent mode `learning_promote` writes the rule for `agents-global`,
  `agents-project` or `skill`, backs the target up, deduplicates, and records the
  promotion as `applied` and the entry as `promoted`. `apply: false` stages. The
  judge applies its own `promote` verdict; a rule it cannot write comes back to the
  agent.
- In manual mode every existing path stays: the tool returns
  `requiresApproval: true`, the judge waits, the panel shows `Needs you`, the
  approve/reject/verify buttons and `POST /promotion`, and `/summary` still
  returns `awaiting` and `approved`. No option, route, string or button was
  removed.
- `autoApply` and `autoResolve` keep their meanings and defaults; they are the
  background pass, separate from the mode.
- Rules go under the learned-rules heading instead of the end of the file.
  Supporting fixes: one shared writer for the tool, the judge and the sweep; a
  skill that is never overwritten; a slug that does not end in a hyphen; and a
  skill description that no longer gets an English "Use when" prefix in a
  Portuguese rule.

### Fixed in this release by the maintainer

The twelve steps above were reviewed before they landed, and five defects were
fixed in the release itself:

- **A dated learned-rules heading was missed.** The writer matched `## Learned
  rules` exactly, so a file whose section carries a date, `## Learned rules
  (applied 2026-12-12)`, got a second, duplicate section appended at the end
  instead of the rule going into the existing one. The heading now accepts an
  optional parenthetical, in both languages, and a test covers it.
- **One placement, not two.** The background sweep appended at the end of the file
  while the tool and the judge inserted under the heading, so where a rule lived
  depended on which path wrote it. Every path now inserts under the heading.
- **Four ruleset messages were Portuguese** in a plugin whose default language is
  English. They now match the rest of the code and reach the agent in English.
- **The panel duplicated the page clamp.** `clampPage` was covered by tests,
  imported by the panel and never called; the panel recomputed the same clamp
  inline. It now calls the shared function, so the tested logic is the logic in
  use.
- **The route comment was stale** (`four reads and two writes` for 18 routes) and
  said nothing about what the same-origin check does and does not stop. Rewritten.

The suite is 233 tests, and `node scripts/check.mjs` is clean over 38 files.

## 0.4.1 — 2026-12-12

- New `capture.skipPresets`: agent presets whose sessions never get the capture
  nudge, for a surface where the agent's own bookkeeping is noise, such as a chat
  channel. The preset is read from `agent.session.header.agentPreset`, the durable
  field DSH records when the session is composed, so a resumed session keeps the
  same behaviour. Detection and the judgment notice keep working; only the reminder
  is skipped.
- 154 tests, including the skip in a fake context and the list left alone.

## 0.4.0 — 2026-12-08

Feature from issue #1, opt-in automatic application and closing of promotions by
`markus-aiassistant-gustassou`, ported with the review fixes below rather than
merged as proposed.

- `promotion.autoApply` (off by default) lets a maintenance pass write an eligible
  promotion to the global `AGENTS.md` without a person approving it first. Off
  keeps the documented behaviour, so an existing install changes nothing. Only
  `agents-global` is eligible; a `skill` target keeps the manual flow.
- The quality bar lives in `lib/rules.js`, and both paths use it: the pass that
  applies a rule and the proposal a person approves. A rule that is empty, over 320
  characters, more than two lines or that hedges is refused, and the promotion
  closes as `rejected` with the reason.
- Writes are idempotent and auditable: a rule already in the file is recorded as
  applied without a second write, the file is replaced through a temp file and a
  rename, and the previous content is kept as `AGENTS.md.bak-<stamp>`.
- `autoResolve.enabled` (off by default) closes pending entries that aged without
  repeating. It never touches an entry a live promotion covers.
- The pass runs on mount and again when a sighting crosses the threshold, so the
  loop does not wait for the next restart.
- `lib/sweep.js` holds the pass and goes through the store's public API, so a
  background write follows the same validation a tool call does.

Review fixes over the proposed branch:

- Removed the second copy of the rule vocabulary. The branch added `ruleProblem`
  and `agentsSnippet` in `lib/rules.js` with a comment claiming `promote.js`
  shared them, while `promote.js` kept its own. The module is now the single
  source and `promote.js` re-exports it.
- Fixed `ruleLine` writing `code , always`: replacing a dash left the space before
  the comma. The branch's own test asserted the broken output.
- `rulePresent` no longer strips any trailing parenthesis. It matches the
  provenance shape (`(LRN-…, seen Nx…)`), so a rule that legitimately ends in
  parentheses is not treated as an existing duplicate and silently skipped.
- Backups are capped at the newest 20, matching what the store already does for
  its own files. The branch grew one snapshot per application, forever.
- One resolver answers where `AGENTS.md` is, so the sweep and `buildProposal`
  cannot name different files. `promotion.agentsFile` reaches both.
- `docs/design.md` no longer contradicts itself: the "No automatic activation"
  decision and the rejected "Automatic self-editing" row now say what the switches
  trade, instead of leaving an invariant the code violates.
- A `promote` verdict whose rule fails the bar is handed back to the chat. The
  branch swallowed the error, left the entry `approved` and reported nothing, so
  the case read as settled with no rule anywhere.
- Closing by time records `decided-by: auto-resolve`, so a closure by the clock is
  distinguishable from a person deciding the lesson was wrong.
- The skill (`SKILL.md` and `references/promotion.md`) documents both switches.
  The branch left the agent-facing documentation untouched.

Tests: 152 pass. `test/sweep.test.mjs` covers the default-off behaviour,
idempotency, deduplication, the quality bar, the skill-target exclusion,
`maxPerRun`, the backup cap, both closing rules, and the dash and provenance
defects above. `test/sweep-mount.test.mjs` covers the wiring: the pass runs on
mount, and a failing write is reported without keeping the plugin from loading.
`test/judge-auto.test.mjs` covers the refused-rule path.

## 0.3.3 — 2026-12-06

- Fix, the 0.1.3 defect again at a different call site: the automatic judge's
  "needs a person" notice reached `agent.steer` as a plain string. The steer
  writes its argument straight into the durable inbox log, so the log got an
  `agent/inbox/spliced` row whose `inserted` held text, and the whole session
  stopped loading with `agent/inbox/spliced requires message objects`. The
  notice now goes through `noticeMessage()`, like the capture nudge already did.
- `noticeMessage(text, summary)` is the one builder for a steering message;
  `nudgeMessage(signal, matched)` is a thin wrapper over it, so a new notice has
  nothing left to get wrong.
- Test: the judge path asserts the steered value is a message object, and
  `test/steer-shape.test.mjs` scans `lib/` so a bare string passed to `steer` or
  `followup` fails the suite instead of corrupting a session. A session log
  written by 0.3.2 is repaired by `scripts/repair-session-log.mjs`, unchanged.

## 0.3.2 — 2026-12-05

- Fix: a `status` filter swept promotions in, because a promotion block also
  carries a `status` field from creation. `search({status})` now skips promotion
  blocks, matching what `stats()` already counted, so the pending list and the
  panel's status filter show entries only. Promotions are filtered by `state`.

## 0.3.1 — 2026-12-05

- `learning_log` reports `queued: false` with the reason when automatic judgment
  is on but no judge is usable (no fast judge and no resolvable text model),
  instead of queueing an entry that would never be judged.

## 0.3.0 — 2026-12-05

- The judge runs on every new entry by default (`judge.json` `auto.enabled`,
  on). `learning_log` queues the entry and returns immediately; the verdict
  lands a moment later. A model call inside the capture path would add seconds to
  every logged lesson, so the queue drains in the background, one entry at a
  time, and steps aside while a person judges by hand.
- `auto.maxPerHour` (default 20) caps the automatic work; when the budget is spent
  the tool says so in its result instead of dropping the entry silently.
- `learning_log` reports `judge: {queued: true}` so the model knows a verdict is
  coming without waiting for it.
- A verdict that needs a person is announced in the chat: at the end of the turn,
  the plugin steers one line with the entry id and the decision that is missing.
  That covers `needs-evidence`, a verdict below the apply threshold, a promotion
  waiting for approval, and a judgment that could not run. The notice outranks
  the capture nudge.
- The panel gains a `Needs you` meter: pending entries plus promotions awaiting
  approval. Everything the judge settled stops showing up there.
- The skill gains "Tell the user when a lesson needs them": one line, the id, the
  decision, no repetition after the answer.

## 0.2.1 — 2026-12-05

- Fix: the fast judge only looked for `apiKeyEnv` in the process environment, so
  a key already saved in the harness credential store (`.credentials.yaml`) was
  invisible unless it was also exported. Both key fields are now reference names:
  the credential store is asked first, which resolves a name through its own
  layers and then the ambient environment, and the direct environment read stays
  as the last resort.
- `probe-fast` reports which source supplied the key (`credential:NAME`,
  `env:NAME`) or that none did, and the panel shows it next to the Test result.
- Labels: "Key env var or credential name" and "Credential name (takes priority)".

## 0.2.0 — 2026-12-05

The judge.

- Two stages. A **fast judge** asks a classifier four typed questions (`durabilidade`,
  `duplicata`, `acionabilidade`, `promocao`) and settles noise, duplicates and
  clean-but-premature lessons without generating a token. A **text judge** runs
  only when the first stage cannot close the case, or when the verdict is
  `promote`, and writes the reason and the rule.
- The fast judge is provider-agnostic: `systemone` speaks the decision-endpoint
  contract with probabilities, `openai` speaks any OpenAI-compatible chat API and
  normalizes the answer. Endpoint, path, model, key environment variable,
  credential name, auth header and scheme are all configuration. Two empty key
  fields mean no auth header, which is what a local endpoint needs. It ships
  disabled and unconfigured.
- The text judge uses the model the user already set as default in DSH
  (`agentDefaultModel.currentSelection()`), resolved on every run, and accepts up
  to three explicit models with a majority vote. An empty list means "follow the
  DSH default".
- Verdicts apply what is cheap and reversible: `deny` becomes `wont-fix`,
  `keep` and `promote` become the new status `approved`, and `promote` also
  creates a promotion proposal. `AGENTS.md` is never written by the judge.
- New status `approved` and new entry fields `judged`, `judgement`,
  `confidence`, `judge`, `decided-by`, plus a `### Judge` section with the reason.
- New `judge.json` and `judge-log.jsonl` in the store directory; the plugin
  settings carry only the switch and the numeric limits, because the model list
  is dynamic and the prompt is a textarea.
- Editable default prompt (`lib/judge/prompt.js`), restored by writing `null`.
  The prompt treats the entry as data and tells the model what to do when the
  entry tries to give it orders.
- Privacy guard: entries matching a configured marker are never sent to any
  model and show up as skipped, pending a human decision.
- `learning_judge` tool, the `Judge` panel section (model picker, fast-judge
  form with a reachability test, prompt editor, escalation bands, privacy
  markers, run button with a cost estimate), a verdict column and a verdict
  filter.
- Tests: 121, including the fast-judge adapters against a fake transport, the
  stage-1 composer, the escalation policy, the aggregation of several judges, the
  store mapping and the new routes.

## 0.1.7 — 2026-12-04

- The language switch lives in this plugin's own panel. The Plugins page never
  opens a configuration surface for this bundle: the plugin manager makes a
  component row clickable only when the bundle registers a `plugins.row.config`
  slot (`configure.has(row)` reads `ledger.rows`, filled from that slot), and it
  hands the form model to that slot instead of rendering one itself.
- New `POST /self-improvement/language` writes the setting through the settings
  service, the same write the Plugins form would perform, and clears the live
  cache. `language` is volatile, so cordis applies it in place with no remount.
- `/self-improvement/summary` returns the current language and the known codes,
  which the picker renders.
- Tests: the route writes through the settings service with the entry revision,
  refuses an empty value, and fails cleanly when no settings service is mounted.

## 0.1.6 — 2026-12-04

- `/self-improvement/health` reports the `settings` namespace the Plugins page
  would render: whether the service is there, which namespaces it lists, and
  whether this plugin's entry carries a schema. A missing field and a missing
  namespace look identical in the browser, and this tells them apart.
- Note for whoever reads the UI: the form is not on the package page. The plugin
  manager renders it in the detail of a component row (`RowDetail` receives
  `form: formFor(rowId)`; `PackageDetail` receives none).

## 0.1.5 — 2026-12-04

- Fix: no setting appeared on the Plugins page, not even `dataDir`. The harness
  renders only fields whose schema is marked volatile (`volatileForm` in
  `dsh-settings` returns nothing for a plain schema), and this bundle marked
  none. `language`, every `capture` field and `panel.refreshSeconds` are now
  `.volatile()`, which is exactly the set the plugin reads on each use. The
  mount-time fields (`dataDir`, `exposeSkill`, `redact`, `limits`, `promotion`)
  stay out of the form on purpose and are read from the profile patch.
- Fix: a volatile field parses to a live reference read with `.get()`, not a
  plain value. `liveConfig` now unwraps the whole configuration before returning
  it, and caches the unwrapped value; before that, a cache hit handed references
  back and `Number(ref)` produced `NaN`.
- README: the configuration table says which fields the page renders and which
  belong in the patch.
- Tests: every live field is asserted volatile, a parsed configuration is
  unwrapped before use, and the nudge budget proves the numbers arrive as numbers.

## 0.1.4 — 2026-12-04

- Entries are written in English by default, like `AGENTS.md` and the skills. A
  store that mixes two languages cannot be searched with one query, and the
  conversation language no longer decides what lands in the file.
- New setting `language` (`en` by default; `pt-BR`, `es`, `fr`, `de`, `it`, `ja`,
  `zh-CN`, or any other code or name). The directive is appended to the
  descriptions of `learning_log`, `learning_update` and `learning_promote`, and to
  the body of the bundled skill. `registerTools` now returns a `sync` that swaps
  the four registrations when the setting changed, called on `turn/start`.
- The bundled skill gained a `Language` section documenting the default and the
  setting.
- Tests: the default, the code-to-name mapping, the directive in each writing
  tool, the re-registration on a turn boundary, and the skill body.

## 0.1.3 — 2026-12-04

- Fix, breaking for anyone who ran 0.1.2: the nudge called `agent.steer(text)`
  with a plain string. `agent.steer` takes a user message and writes it straight
  into the durable inbox log, so the log got an `agent/inbox/spliced` row whose
  `inserted` array held a string, and the harness reader refuses that row
  (`agent/inbox/spliced requires message objects`). The whole session then fails
  to load with `Failed to load history ... stored log is corrupt`. The nudge is
  now `nudgeMessage(...)`: `{id, role: 'user', content, source: {kind:
  'self-improvement', form: 'notice', summary}}`.
- The panel scrolls. `main` panels sit in a `.centerCol{overflow:hidden}` track,
  and the page sized itself with `minHeight: 100%` and no scroll container, so
  anything taller than the viewport was unreachable, including the entry editor
  opened from a pending row.
- `scripts/repair-session-log.mjs` repairs logs already written by 0.1.2: same
  events, same `seq`, each string nudge replaced by the message it should have
  been, original copied to `.bak-<timestamp>`, and the result checked with the
  harness reader when it is reachable.
- Tests: the steer payload is asserted to be a message object, and the repair
  tool is covered against a synthetic corrupt log.

## 0.1.2 — 2026-12-04

- Test only: the redaction test carried a token-shaped literal in
  `test/store.test.mjs`, the kind of string secret scanners flag even when the
  value is fabricated. The token is now assembled at runtime. No runtime change.

## 0.1.1 — 2026-12-04

- Fix: the skill provider was registered through `ctx.skills`, which throws in
  cordis unless `skills` is declared for injection. The whole plugin entry failed
  to activate with `cannot get property "skills" without inject`. The service is
  now read with `ctx.get('skills')`, so the skill stays optional and the entry
  mounts.
- `/self-improvement/health` reports the published skill name, so a mount can be
  verified without a session.

## 0.1.0 — 2026-12-04

First release.

- Learning store in plain Markdown under `$DSH_HOME/self-improvement`:
  `LEARNINGS.md`, `ERRORS.md`, `PROMOTIONS.md`, with an `index.json` cache that
  can be deleted at any time.
- Four model-callable tools: `learning_log`, `learning_search`, `learning_update`,
  `learning_promote`.
- Recurrence by pattern slug: logging the same pattern updates the entry and
  raises its counters instead of adding a near duplicate.
- Promotion ledger: a pattern that crosses three sightings on two days inside
  30 days becomes a proposal. The plugin never edits `AGENTS.md` or a skill by
  itself.
- Local signal detection (corrections, capability requests, tool failures) with a
  capped, configurable nudge at the end of a turn.
- Panel in the Web UI: counters, filters, in-place editing, delete, approve,
  reject and review.
- Bundled skill `learning-loop`, published as a skill provider so edits to
  `skill/SKILL.md` take effect on the next catalog read.
- Secret scrubbing and size limits before anything reaches a file.
