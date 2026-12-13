# Changelog

## 0.5.0 — 2026-12-12

The decision is the agent's now. This removes the human approval gate instead of
leaving it off by default: the tools, the judge, the panel, the skill and the
design notes change together.

- `learning_promote` applies the rule in the same call. It builds the snippet,
  writes `agents-global`, `agents-project` or `skill`, backs the file up,
  deduplicates and records the promotion as `applied` and the entry as
  `promoted`. The output no longer carries `requiresApproval`, and the new
  `apply: false` stages without writing.
- A skill target is written by `learning_promote`, and by the judge for the
  promotion it proposed. The plugin never overwrites an existing skill: an
  existing file with another rule is refused and the promotion stays staged.
- `promotion.autoApply` defaults to `true`, and `autoResolve.enabled` defaults to
  `true`. An explicit `false` keeps the old staged flow. The unattended sweep
  still writes only `agents-global`.
- The judge applies its own `promote` verdict through the same writer. A verdict
  it cannot settle (below the threshold, a refused rule, application off) comes
  back to the agent in one line, never to the user.
- The panel loses the `Needs you` meter, the approved banner and the
  approve/reject/verify buttons. `GET /summary` drops `awaiting` and `approved`,
  and `POST /promotion` is gone, because nothing in the browser decides a
  promotion anymore.
- Documentation and the bundled skill match the new flow: "Promotion is your
  decision", `skill/references/promotion.md` describes the applied result instead
  of a proposal to show the user, and `docs/design.md` records the reversal and
  the trade it makes.
- A rule that lands in `AGENTS.md` is inserted under the file's learned-rules
  heading (`## Regras aprendidas` or `## Learned rules`) instead of the very end
  of the file, so it does not end up under whatever section happens to be last. A
  file without that heading gets one created.
- A skill description is the rule itself, without an English "Use when" prefix
  that reads wrong in a Portuguese rule, and double quotes in the rule are
  escaped so the frontmatter stays valid.
- A truncated slug no longer ends in a hyphen, which produced skill directory
  names like `verify-dsh-client-plugin-change-in-live-`.
- Tests: 163, including the shared writer for a skill, the learned-rules
  insertion, the default-on paths and the staged path when a switch is off.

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
