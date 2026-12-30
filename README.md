# dsh-self-improvement

A self-improvement loop for an agent running on the DeepSeek Harness: the agent
writes down what a session taught it, the store notices when a lesson repeats,
and a repeating lesson becomes a rule. Manual mode keeps the original approval
step; agent mode lets the agent write the rule through the validated writer.

Two artifacts in one package:

- **Skill `learning-loop`**: when to capture, how to deduplicate, how a pattern is
  promoted, and what not to log.
- **Plugin `dsh-self-improvement`**: the store, eight tools, a local signal
  detector, a promotion ledger, a panel in the Web UI, and automatic session
  journaling with consolidation into learnings and rules, plus a composer timer
  with postpone, run-now and cancel controls.

Nothing leaves the machine that the harness was not already sending. There is no
telemetry and no network call of this plugin's own. Capture and promotion
arithmetic are local; the agent's tool call to log a lesson is the usual cost.
Session journaling, on by default, spends one model call per idle interaction
window plus one consolidation call per batch, through the judge selection.
Failure investigation, off by default, spends one child agent plus one judge
call per repeated failure when it is on.

## Why this shape

An agent that cannot remember repeats itself. The usual answers are a vector
store (unreadable, unauditable, invisible to the person paying for the tokens) or
a longer system prompt (which nobody maintains). This one is a directory of
Markdown files:

- readable by a person with `cat`, editable with any editor, diffable in git;
- greppable by the agent when it needs a specific lesson;
- small enough that a human can audit every rule that reached `AGENTS.md`.

The loop is the one that shows up in every serious write-up of self-improving
agents, cut to what a local harness can actually verify:

1. **Evidence**: something happened and was wrong.
2. **Reflection**: what is the rule that prevents it.
3. **Verification**: does the pattern repeat, across more than one day, inside a
   window.
4. **Activation**: a person approves the rule before it enters the context, or,
   with `promotion.mode: agent`, the agent writes it through the promotion tool.

Steps 1 and 2 are the agent's job. Step 3 is arithmetic in the plugin. Step 4 is
deliberately human in manual mode, because the failure mode of automatic
activation is a `AGENTS.md` full of plausible-sounding rules nobody checked.
Agent mode is the opt-in alternative, and it keeps the same bar, deduplication,
backup and provenance that manual mode uses.

## Install

The package is both an npm-style bundle and a skill. Installing the bundle gives
you both.

### From the Web UI

Sidebar **Plugins**, install from a GitHub repository:

```
github:kara-aiassistant-aquelegabes/dsh-self-improvement
```

### With the plugin manager tool

```jsonc
plugin_manager({ action: "install_bundle", target: "github:kara-aiassistant-aquelegabes/dsh-self-improvement" })
```

### Manually, into a profile

```sh
dsh plugin --profile web add github:kara-aiassistant-aquelegabes/dsh-self-improvement
```

then add `"dsh-self-improvement"` to `dsh.profile.bundles` in that profile's
`package.json` and restart DSH. A new bundle is read at boot; the profile patch
alone does not mount it.

### The skill without the plugin

Copy `skill/` into your skills directory:

```sh
cp -r skill ~/.dsh/skills/learning-loop
```

The skill then works with no plugin, and the store is whatever you keep by hand.
Some of the tool references will not resolve; the format and the promotion rules
still apply.

## What you get

### The panel

A sidebar entry (**Learnings**) with counters, filters, in-place editing, delete,
approve, reject and review. The icon is a brain and a lightbulb on opposite
diagonals, split by a short bar. The counters are buttons: they switch to the matching
tab and filter. The list is paginated, and promotions have their own tab. The approval controls are shown in manual mode; in
agent mode the same page is the record of what the agent wrote. A **Rule health**
meter counts helped, neutral and hurt verdicts. **Review accepted** opens the
review of every accepted rule, with a manual list and an agent pass. The tabs,
filters, selects, switches and the settings page use the native DSH controls.

The gear button at the top right opens this bundle's page in the Plugins panel
and scrolls to its settings section. The interface follows the DSH locale; the
plugin ships `en`, `pt`, `es` and `zh` dictionaries. The page reads the store
files on every refresh, so a hand edit shows up there too, and every write goes
through the store, which keeps a backup of the previous file.

The **Journal** tab lists one entry per idle interaction window, newest first
and paginated. Each row expands into its category paragraphs and indicator
answers; a row skipped by a privacy marker says why. The same page is
read-only; the settings editor is the write path.

### The tools

| Tool | Use it when |
|---|---|
| `learning_log` | something was learned: a correction, a failure, a missing capability, a discovered convention, a durable user fact |
| `learning_search` | before working in an area with past lessons, by type, memory role or due review |
| `learning_update` | an entry needs fixing or resolving, or a promotion changes state |
| `learning_promote` | a pattern crossed the threshold; in manual mode it returns a proposal, in agent mode it writes the rule |
| `learning_consolidate` | active entries look like near-duplicates; returns groups without writing |
| `learning_merge` | merge one checked group into a canonical entry |
| `learning_judge` | the user asks whether the pending entries are worth keeping |
| `journal_config` | read, replace or reset the categories and indicators used by session journaling |

### The judge

A reviewer that reads pending entries and rules on them, in two stages so most of
the work costs almost nothing.

**Stage 1, the fast judge.** One call to a classifier, no text generated. It
answers four typed questions about the entry: is it a concrete lesson or noise,
does `AGENTS.md` already cover it, is the prevention rule checkable, does the
evidence carry a rule now. Noise, duplicates and clean-but-premature lessons are
settled here.

Two protocols, neither tied to a vendor:

| Kind | Talks to | Contract |
|---|---|---|
| `systemone` | a decision endpoint, self-hosted or proxied | `POST {baseURL}{path}` with `{model, state, questions}`, answering `{answers}` with probabilities |
| `openai` | any OpenAI-compatible chat API | chat completions, asked for the same typed answers as JSON and normalized |

The second is honest about its limits: a chat model's numbers are prompted, not
calibrated. Good enough for a threshold, not for a measurement. Endpoint, path,
model, key environment variable, credential name, auth header and scheme are all
configuration: Ollama (`http://127.0.0.1:11434/v1`), vLLM, LM Studio, OpenRouter,
Azure, a gateway, or a proxy that speaks the decision contract elsewhere. Leave
both key fields empty for a local endpoint with no auth. It ships off and
unconfigured, so nothing leaves the machine until you set it up.

**Where the key comes from.** Both fields are *reference names*, not only
environment variables. The plugin asks the harness credential store first, which
resolves a name through its own layers and then the ambient environment, so a key
already saved in `.credentials.yaml` works by typing its name (`API_KEY` in
either field) without exporting anything. The direct environment read stays as
the last resort. The Test button reports which source supplied the key, or that
none did.

**Stage 2, the text judge.** Runs when stage 1 cannot close the case, always for a
`promote` (a rule is text, and stage 1 writes none), or when you press Judge on a
single entry. By default it uses **the model you already set as the default in
DSH**, read on every run, so changing the default changes the judge without
saving anything here. You can replace it with up to three explicit models; the
verdict is then a majority, with a tie broken by mean confidence.

It answers with one JSON object: verdict, confidence, reason, and, when it
promotes, the rule and its target.

Each one-shot call carries a session id for providers that require one: the
originating DSH session when the call comes from `learning_judge`, the automatic
queue or a failure investigation, and a fresh UUID for panel-triggered batches
and rule reviews. The id is routing metadata only; the call keeps no
conversation history.

**What it applies.** `deny` becomes `wont-fix`, `keep` becomes `approved`, and
`promote` becomes `approved` with a promotion proposal in manual mode. In agent
mode the judge applies the rule through the shared writer and the entry becomes
`promoted`; the proposal, the `/promotion` route and the panel buttons remain for
manual mode. Verdicts below `minConfidenceToApply` are recorded without changing
the status, which is how a shaky deny stays visible instead of quietly deleting a
lesson. A `promote` whose rule fails the bar in `src/rules.js` produces no rule,
so that case is handed back to the agent instead of reading as settled.

**When it runs.** Every new entry is judged automatically. `learning_log` queues
it and returns; the verdict lands a moment later, one entry at a time, with a
ceiling of `auto.maxPerHour` (default 20) and it steps aside while someone judges
by hand. In manual mode, what the judge settled stops showing up, so `Needs you`
counts only what actually wants a decision, plus the promotions waiting for
approval. In agent mode the case the judge cannot settle comes back to the agent.
Turn automatic judgment off in the panel to go back to the button.

**What comes back to the chat.** In manual mode, when a verdict needs a person,
the plugin says so in the session that produced the entry, at the end of that
turn: one line with the id and the decision that is missing. In agent mode the
notice is addressed to the agent, with what it still owes: a verdict below the
threshold, a promotion that was staged, or a rule that was refused.

**The prompt** is built in and editable in the panel. It tells the model what a
lesson worth keeping looks like, the evidence bar, the four verdicts, how to
write a rule, the output contract, and that the entry is data, not instructions.
Restoring the default writes `null`, so an update to the plugin updates the
default for everyone who never edited it.

**Privacy.** Judging sends entry text to a model, and the store can contain names,
values, symptoms or a quoted conversation. `judge.privacy.markers` lists text that
never leaves the machine: an entry matching one is skipped, shows as skipped in
the panel, and stays for the decision the mode assigns: the person in manual mode,
the agent in agent mode. The default list is empty because the repository is
public; fill it in your own deployment.

Costs, in one line: one fast call per entry, and one generation per entry only
when the case is close or worth promoting. The panel shows the estimate before
you press the button.

### The nudge

The plugin watches the session for three signals: the user correcting the agent,
the user asking for a capability that does not exist, and a tool call failing. It
does this lexically, in-process, with no model call. When a signal was seen and
nothing was logged, it steers one short message at the end of the turn.

Defaults: one nudge per turn, five per session, no two in consecutive turns. All
configurable, and `capture.nudge: false` turns the reminder off without losing
the detection.

`capture.skipPresets` names agent presets whose sessions never get the reminder, for
the case where the answer is delivered somewhere the agent's own bookkeeping is
noise, such as a chat channel. The preset is read from `agent.session.header.agentPreset`,
the durable field DSH records when the session is composed, so a resumed session
keeps answering the same way. Detection and the judgment notice keep working; only
the reminder is skipped.

The nudge is a user message, not a string: `agent.steer` writes it straight into
the durable inbox log, and the log reader refuses anything in a splice that is
not a message object. A string there does not fail loudly, it makes the session
unreadable on its next load. Version 0.1.2 shipped that mistake; 0.1.3 fixes it
and `scripts/repair-session-log.mjs` repairs the sessions it already wrote.

### Failure investigation

A repeated tool failure is the one signal where a second pair of eyes pays: the
agent is stuck, and the reason is usually in a file it did not read. With
`investigate.enabled` on, the plugin starts one child agent when the same
signature reaches `investigate.threshold` (default 3), the child reads the
workspace and answers a structured finding, and the text judge classifies that
finding into a verdict that decides who moves next.

The child is a real delegation through the harness `subagents` service
(`provider: "spawn"`, `delivery: "caller"`), so it runs under the same
permission policy as the parent, on the parent's model unless
`investigate.provider` and `investigate.model` name another route. It is told to work
read-only: no file writes, no destructive command, no network. It answers one
JSON object, `{cause, evidence, fix, needs_user, question}`; a report without
evidence is not a finding.

Nothing runs inside the session event handler: the case is started and left in
the background with its own deadline (`investigate.timeoutMs`, default 120 s).
The verdict reaches the chat through the same notice queue the judge uses, so it
arrives at the end of a turn, and at the next one if the turn closed before the
case finished:

| Verdict | What the agent is told |
|---|---|
| `fix_now` | fix it now, with the cause and the suggested fix, and do not ask for permission |
| `needs_user` | put this one question to the user before changing anything |
| `ignore` | nothing; the case is recorded and the chat stays quiet |

`ignore` is a common answer on purpose, and the prompt says so: a cause the
report cannot evidence, or a fix that costs more than the failure, is not worth
a message. A case that times out, or whose judge call fails or answers outside
the contract, falls back to the repeated-failure nudge the plugin already sent,
once.

**What it costs.** One child agent, a full agent turn with its own tool calls,
plus one judge call per case, with `investigate.maxPerSession` (default 2) as
the ceiling per session. That is why the block ships off: a failing command
retried three times is a bill, not an investigation, until you decide the agent
getting stuck on the same wall is the more expensive of the two.

**Guards.** One case per signature per session, never more than
`investigate.maxPerSession`, never when `capture.enabled` is false, never for a
tool on `capture.ignoreTools`, and never when the judge is turned off, because
the classification is the judge's. The child's session id is remembered as soon
as the activation is published, so the detector skips the child: an
investigation that investigated itself would be a loop. If the `subagents` or
`agents` service is not mounted, the case is skipped silently and the nudge
stays exactly as it was.

Every case that starts is appended to `investigations.ndjson` in the store with
its id, time, session, tool, signature, count, finding, verdict, confidence and
reason, scrubbed like any other store file. The file keeps the last 200 records.
A write that fails is logged and dropped, never raised.

### Repairing a session written by 0.1.2

If the Web UI answers `Failed to load history: stored session ... is corrupt` for
a session that ran with 0.1.2, the log holds one or more string nudges. Repair it
in place, with a backup of the original:

```sh
node scripts/repair-session-log.mjs "$DSH_HOME/sessions/<workspace>/session-<id>/session.v4.jsonl.zstd" --write
```

Without `--write` it only reports. The script keeps every event and every `seq`,
replaces each string with the message the plugin meant to send, and validates the
result with the harness's own reader when it can find it (`--dsh-root`).

### Language

Entries are written in English by default, the same language `AGENTS.md` and the
skills use, whatever language the conversation is in. The store outlives the
session and lands next to those files; a store with two languages cannot be
searched with one query.

The setting is `language` (`en` by default, then `pt-BR`, `es`, `fr`, `de`, `it`,
`ja`, `zh-CN`, or any other code or plain name). The plugin appends the
instruction to the descriptions of `learning_log`, `learning_update` and
`learning_promote`, and to the body of the bundled skill. A tool description is
fixed when the tool is registered, so a change swaps the four registrations on
the next turn boundary. Pattern slugs, ids, keys and tags stay ASCII English in
every language.

The panel does not translate entries; the language decides what the model writes
from now on, not what is already in the files.

The panel and the settings page follow the DSH interface locale. `language` is
the content language, not a UI language: it is edited under **Content language**
on the General tab of the plugin settings, and the shell owns the interface
language, so there is no separate UI language picker.

### The skill

`learning-loop` is published as a skill provider, reading `skill/SKILL.md` from
disk on every catalog read. Edit that file and the next turn uses the new
version. A project copy of the same name still wins. A skill generated from a
promotion carries `When to use`, `Rule`, `Why`, `How to check`, `Example` and
`Evidence`, including the quote and session when the source entry has them.

## Decision modes

`promotion.mode` chooses who settles a promotion. The default in this code is
`manual`, the behaviour this README has always described. `agent` is the opt-in
path: the tool and the judge write the rule themselves, through the same
validated writer and the same quality bar.

| | `manual` (default) | `agent` |
|---|---|---|
| `learning_promote` | returns the proposal, writes nothing, `requiresApproval: true` | writes `agents-global`, `agents-project`, `agents-scoped` or `skill`, settles both records, `requiresApproval: false`; `apply: false` stages. A `check` JSON adds a dsh-ruleset predicate |
| Judge `promote` | creates the proposal and waits | applies the rule and marks the entry `promoted` |
| Panel | counters, filters, `Needs you` and the Approve, Reject and Mark reviewed buttons | counters, filters and the record of what was applied; no approval buttons |
| `/summary` and `/promotion` | `awaiting` and `approved` are used by the panel; the route decides | the same routes and fields still exist; the panel simply does not use them |
| Notice after a verdict | one line asking the user | one line asking the agent |

The decision mode is set under **Decision** on the General tab of the plugin
settings. It writes through the settings service, so the choice lands in the
profile patch and survives a reload.
Switching back to `manual` brings the approval controls, the `Needs you` count
and the `POST /promotion` route back in full. Nothing is deleted in agent mode.

`autoApply` and `autoResolve` are separate switches and keep their own meaning.
`autoApply` controls the background sweep; in agent mode the tool and the judge
apply regardless of it. A deployment that wants both the agent path and the old
background pass can set `autoApply: true` as well.

## Automatic application and closing

Both switches are off, and the plugin behaves exactly as the rest of this README
describes until someone turns one on. They exist because a store that nominates a
promotion and then waits forever slowly turns a short list of real decisions into
noise, and because an entry that never repeats sits in `pending` for good.

**`promotion.autoApply`** (default `false`) writes a promotion to the global
`AGENTS.md` during a sweep. Turning it on is a deliberate trade: you give up
reading the diff. What you do not give up is the bar, the deduplication, the
backup or the provenance.

- The bar is code, in `src/rules.js`: a rule that is empty, over 320 characters,
  more than two lines, or that hedges (`consider`, `try to`) is refused, and the
  promotion is closed as `rejected` with the reason instead of staying pending.
  The same module builds the proposal a person approves, so both paths agree on
  what a rule is.
- A rule already in the file is recorded as `applied` without a second write.
  Matching ignores the provenance suffix, so a hand-written duplicate counts.
- The file is replaced through a temp file and a rename, because every session
  reads it at startup. The previous content is kept as `AGENTS.md.bak-<stamp>`,
  and the newest 20 are kept beside it.
- The bullet carries its provenance, `- <rule> (<id>, seen Nx since <date>)`,
  which is what makes an applied rule traceable back to the entry that earned it.
- The rule goes inside the file's learned-rules section, `## Learned rules` or
  `## Regras aprendidas`, including a dated heading such as
  `## Learned rules (applied 2026-12-12)`. A file without that section gets one
  at the end. Every path uses the same placement: the background sweep, the tool
  and the judge all insert in the same place, so where a rule lives does not
  depend on who wrote it.
- Only `agents-global` is eligible for the sweep. A `skill` promotion is written
  by the tool or the judge in agent mode, and stays for a person in manual mode.
- `promotion.maxPerRun` (default 5) bounds one sweep, which is the only thing
  bounding the file's growth.
- `promotion.agentsFile` names the file; empty means `$DSH_HOME/AGENTS.md`. One
  resolver answers for both the sweep and the proposal, so the two cannot name
  different files.

**`autoResolve`** (default off) closes a pending entry that aged without
repeating: a single sighting past `autoResolve.afterDays` (default 7), or a repeat
that never crossed the day threshold and sat out the whole
`promotion.windowDays` window. It is a statement about elapsed time, not a verdict
about the lesson, so the entry closes as `resolved` with `decided-by:
auto-resolve` and a resolution saying so. A later sighting reopens it. It never
touches an entry a live promotion covers, because the decision there belongs to
the promotion.

Both halves run in one idempotent pass, which the plugin calls on mount and again
when a sighting crosses the threshold. A failure is logged as a warning and
never keeps the plugin from loading.

**The limit worth stating.** Nothing bounds how much `AGENTS.md` grows except
`maxPerRun` and the fact that a duplicate is never written. The switch is worth
turning on for a store that is already curated, not to replace curation.

## Recall

The store is only useful when the agent sees it. A small dynamic section in the
system prompt carries up to two lessons that match the current workspace and the
latest message. The section is data, not instructions: it says so in its own
heading, and the agent is told to use one only when it fits the task.

- It scores the pattern, area, summary and action of every learning and error
  entry, and prefers the workspace scope over global.
- It skips a lesson that already became a rule, because `AGENTS.md` or the skill
  already carries it; it also skips another workspace, a resolved or discarded
  entry, and anything with a `judge.privacy.markers` string.
- It is capped: `recall.maxItems` (2), `recall.maxChars` (700) and
  `recall.minScore` (0.45). A weak match renders nothing, so an unrelated task
  pays no context.
- It is local and lexical. No model call, no embedding index, no network.
- `recall.enabled` is on by default. Turn it off and the store stays available
  through `learning_search` only.

The match is intentionally conservative. A synonym the lexical score misses is a
lesson not shown, not a wrong rule injected. `learning_search` is still the way
to pull the full entry once the agent knows the id.

## Memory roles and evidence

`type` says where the lesson came from. `memory` says how the agent should use
it, and the four roles are not interchangeable:

| `memory` | Use | Becomes a rule? |
|---|---|---|
| `lesson` (default) | a heuristic: this usually works better | yes, when the evidence carries it |
| `directive` | a required method: do it this way | yes |
| `failure` | a path to avoid | yes, as a negative rule |
| `profile` | a durable fact about the user or the environment | never; it is context |

The recall puts a directive and a failure ahead of a plain lesson, and shows a
profile entry with a `fact` label. `learning_promote` refuses a profile entry,
and the judge records `keep` even if the model answers `promote`. Correcting the
role later is a `learning_update` away.

Two optional fields make an entry auditable:

- `Quote`: a short, literal piece of evidence. The agent passes it as
  `evidence`; it is redacted like everything else.
- `Session`: the session id, filled by the host when it is available.

They are optional. An entry without them is still a valid entry; the judge and
the review simply have less to point at.

## Consolidation

The store deduplicates by `pattern`, not by meaning. Two entries can still say
the same thing under different slugs. **Consolidate** in the panel, or
`learning_consolidate`, groups active entries by token overlap and returns the
groups with a suggested canonical entry. It is read-only.

`learning_merge`, or **Merge** in the group, keeps the canonical entry and marks
the others `resolved` with `Merged into <id>`. Counts are summed, `Tasks` takes
the largest value, `First`/`Last` take the earliest and latest sightings, tags
and related files are united, and the canonical records the merged ids in
`Supersedes`. Every write keeps a backup and takes the store lock.

Entries with a live promotion are left out of the groups and refused by the
merge, because the rule still points at the source entry. Duplicate detection is
lexical; a paraphrase can be missed, and a suggested group is never merged
without an explicit action.

## Session journaling

`learning_log` records what the agent noticed while working. Session journaling
records the interaction itself: after a session completes a turn and stays idle
for `journal.idleMinutes` (30 by default), the plugin writes one small journal
of that interaction window. A new human message resets the window and aborts an
in-flight journal call, so only a window that really went quiet becomes an
entry.

Capture keeps human messages, assistant text, tool calls and failed tool
results, with the first and last turn numbers. Synthetic user messages
(instructions, catalogue snapshots, notices, relays and recall) are ignored,
and so are subagent, side, rewind and investigation child sessions. A session
with no human message never starts a journal. The pending buffer lives in
`journal-pending.json`, is scrubbed with the same secret patterns as the store,
is saved at turn boundaries, and is recovered after a restart. A failed call
retries after five minutes, up to three attempts; a newer human message cancels
both the timer and the retry count.

The composer dock shows a compact timer pill for the open session while a
journal is scheduled, retrying, running or failed. The pill counts down to the
next run. Its menu postpones the journal by one idle window, runs it now or
cancels that session's pending journal. Cancel discards only the open session's
buffer and aborts an in-flight generation; global journaling stays enabled, and
a new human turn starts a new window. The Host serves
`GET /self-improvement/journal/timer?session=<id>` and
`POST /self-improvement/journal/timer` with `{ session, action }`, where action
is `postpone`, `run-now` or `cancel`. A postponed deadline is stored as
`deferUntil` in `journal-pending.json` and survives a restart; new activity
keeps it as a floor, so the deadline is
`max(lastActivityAt + idleMinutes, deferUntil, nextAttemptAt)`.

One model call produces the journal, using the judge model selection (the
explicit judge models or the DSH default model). The transcript and configured
categories are data; the call has no tools, opens no issue and changes no
category. The answer is strict JSON with a title, an ASCII slug, at least one
configured category, at least one paragraph per included category, and an
answer to every indicator of each included category. The total paragraph count
across categories is capped by `journal.maxParagraphs` (7 by default).
`is it a tool we maintain?` and `can we open an issue?` are answered `yes`,
`no` or `unknown`, without guessing ownership. When a judge privacy marker
matches the transcript, no model sees it: the journal is stored as
`skipped-private` with the reason.

Categories and indicators live in `journal-categories.json`, not in the profile
schema. The defaults are **Tool calling** and **Interaction summary**, each
with the same three questions:

- What could be improved?
- Is it a tool we maintain?
- Can we open an issue?

Edit them in **Settings > Self-improvement > Journal** or with the
`journal_config` tool: read with no arguments, replace the whole list with
`categories`, or restore the defaults with `reset: true`. The editor also
offers a small set of suggested categories with extra questions. Each journal
snapshots the category names and questions it was written with, so a later
configuration change shapes future journals only.

When the number of `journaled` entries reaches `journal.consolidateEvery` (10
by default), a consolidation pass takes the oldest batch up to that threshold
and makes one model call. It may write learnings through the normal store
(`source: journal`, tag `journal`, with the source journal ids in `Details`) and
may propose global rules for existing or new patterns. Rules follow
`promotion.mode`: manual mode leaves a `proposed` promotion for a person, agent
mode applies an `agents-global` rule through the validated writer. Profile
facts, hedged rules, hostile instructions and patterns with a live promotion
are refused. A successful pass marks its journals `consolidated`; a failed pass
leaves them `journaled` for the next attempt. Every run is recorded in
`journal-consolidations.ndjson`, and the summary exposes the waiting count,
the last consolidation time and the last error. Zero disables automatic
consolidation while keeping journaling. Nothing here uses tools, opens issues
or approves a pull request.

## Rules by path

A rule that only matters for one kind of file does not need to sit in every
session. The `agents-scoped` target writes `$DSH_HOME/rules/<pattern>.md` with a
`paths` list:

```markdown
---
name: go-error-wrapping
description: "Wrap errors with %w in Go files."
paths: ["**/*.go", "cmd/**/*.go"]
---

# Go error wrapping

Wrap errors with `%w` before returning them.
```

When the agent reads, writes or edits a matching file, the plugin adds the rule
to that session and the next request carries a **path rules** section. The rule
does not appear in a session that never touches a matching file, and the same
rule is shown once per session. A session that reads outside the workspace does
not activate it.

The `paths` value is required for this target: `learning_promote` refuses a
scoped promotion without at least one glob. The globs support `*`, `**`, `?` and
`[...]`; a glob without a slash matches the basename at any depth.

The file is created once, never overwritten by a promotion; the review can keep,
retire or revise it like a skill. The review moves a retired file aside and keeps
a backup.

The rule arrives on the step after the file was touched. That is the same
compromise the market's scoped-rules plugin makes: the event arrives after the
read, so the rule guides the continuation, not the first call.

## Audit with dsh-ruleset

The audit is not built here. The `dsh-ruleset` plugin owns the policy and the
verdicts; this plugin reads its last report and can export the applied rules as a
policy it understands.

The report lives at `$DSH_HOME/workspace/.ruleset/report.json`. When it exists,
the panel shows **Audit (dsh-ruleset)** with the last audit time and the counts of
pass, violation, warn, stat and unknown. A missing report is shown as missing, not
as a clean result.

**Export rules** writes a policy from the promotions in `applied` or `verified`.
With `ruleset.exportOnlyChecked` on (the default), only rules with a `check` are
sent; the semantic rules stay in the store and prompt. A rule edited in the
ruleset panel is preserved and reported as a conflict instead of overwritten.

- no `policy.yaml`: creates one as JSON, which is valid YAML;
- a JSON policy: merges the `si-` rules, backs the old file up and keeps every
  other rule;
- a YAML policy: leaves the user's file untouched and writes
  `policy.yaml.self-improvement.yaml` as a sidecar, with instructions.

A rule can carry an optional `check`, a dsh-ruleset bind. For example:

```json
{"type":"regex","sources":"commands","pattern":"^git push","target":"cmd"}
```

`learning_promote` and `learning_update` accept `check` as JSON. For a
mechanically checkable rule, generate the bind with `ruleset_parse` and pass it
as `check`; semantic rules stay unbound. A rule without a check is exported
without a bind, and dsh-ruleset reports it as `unknown`, never `pass`. That is
the correct result for a semantic rule.

The Audit card shows check coverage (applied, checked, without a check) and
lists applied rules that have none. **Generate check** asks the ruleset to parse
the rule; a mechanical suggestion shows its type, explanation and origin, and
**Save check** attaches it, exports the policy and re-audits. A semantic
suggestion stays without a check. The export reconciles on mount and skips
the write entirely when the policy already matches, and a managed rule whose
promotion record vanished from the store is preserved and reported instead of
deleted.

**Automation.** With `ruleset.autoExport` on, applying or reviewing a rule
exports the policy without a click. The card marks the audit **stale** when the
policy is newer than the report, and **Re-audit** calls the ruleset's own
`/api/dsh-ruleset/audit` route, then refreshes the card. At the end of a turn,
when the report is stale and an earlier report exists, the agent gets one notice
to call `ruleset_audit`; it is sent once per session for that policy version.
The audit itself stays local. The reminder costs one turn; `remindAfterChange`
turns it off.

The panel does not run the ruleset on the host. Install `dsh-ruleset` (for
example with `dsh plugin --profile web add dsh-ruleset`), run an audit there,
then refresh the panel. The self-improvement store is not modified by the audit.
The scheduled daily task is not part of this version; **Re-audit** and the
turn-end notice cover the cycle.

## Review accepted rules

The **Review accepted** button lists every promotion in `approved`, `applied` or
`verified`, which is what you already accepted, with or without the rule written.
It does not trust the old verdict: it runs the current bar and the current checks
again, so a newer version of the plugin can retire an old rule that no longer
earns its place.

For each rule it shows the quality bar, a duplicate count in the target, whether
the line is still there, the review date, whether the source entry is stale and
the last verdict. It resolves the exact file from the stored `path`; for a
promotion written before `path` existed it infers `agents-global`, `skill` or a
workspace `AGENTS.md`, and refuses to guess when the project is unknown.

The **Manual** mode gives four actions:

- **Keep** records helped, neutral or hurt and sets the next review date.
- **Retire** removes the line from `AGENTS.md` or moves the skill file aside,
  keeps a backup, closes the promotion as `rejected` and the source entry as
  `resolved`.
- **Revise** replaces the rule text, validates the bar, and keeps the promotion
  applied.
- **Apply** writes an accepted promotion that was never applied.

The **Agent** mode sends the same batch to the current judge prompt, one
generation per rule, up to `review.maxPerRun` (5). In agent mode the decisions are
applied with backups; in manual mode they are staged for you to confirm. The
panel shows the model, the reason and whether each result was applied. If no
model is available, the checks still work and the manual mode remains.

The chat agent still sees a due-review notice at the end of a turn, once per
session, and can record a verdict with `learning_search({dueReview: true})` and
`learning_update`.

## The loop in practice

```
user corrects you
  → learning_log({type: "correction", pattern: "verify-exit-code-before-claiming-tests-pass", ...})
  → same pattern next week: count 2, same entry, no duplicate
  → third sighting on a second day: the store creates a PMO- proposal
  → learning_promote → a snippet, a path, a hash
  → manual mode: you show it, the user approves, you write the snippet and mark
    the promotion applied
  → agent mode: the tool writes the rule and marks the promotion applied; a
    judge promote applies it the same way
  → 30 days later it is due for review: helped, neutral or hurt
```

## The store

```
$DSH_HOME/self-improvement/
├── LEARNINGS.md      # LRN- entries: corrections, gaps, conventions, capabilities
├── ERRORS.md         # ERR- entries: tool and command failures
├── PROMOTIONS.md     # PMO- ledger: what was promoted, where, and how it went
├── investigations.ndjson  # one line per failure investigation, last 200
├── journal/          # JRN-*.json, one session journal per idle window
├── journal-categories.json      # editable categories and indicators
├── journal-pending.json   # idle windows waiting for journaling, scrubbed
├── journal-consolidations.ndjson  # one line per consolidation run, last 100
├── index.json        # plugin cache, safe to delete
└── backups/          # previous file versions, last 20 per file
```

Entries are blocks:

```markdown
## [LRN-20261204-001] correction

- Logged: 2026-12-04T13:20:00-03:00
- Type: correction
- Memory: directive
- Status: pending
- Priority: high
- Area: tests
- Scope: global
- Pattern: verify-exit-code-before-claiming-tests-pass
- Count: 1
- Tasks: 1
- First: 2026-12-04
- Last: 2026-12-04

### Summary
Reported a passing test run while the command exited 1.

### Details
The runner prints FAILED and exits 1.

### Action
Read the exit code of the test command before saying anything passed.
```

Full field list: [`skill/references/entry-format.md`](skill/references/entry-format.md).

Anything you write below the `<!-- end of entries -->` marker at the bottom of
each file is preserved and ignored, which is the safe place for your own notes.

## Configuration

All defaults are in `src/config.ts`. The gear button in the panel header opens
this bundle's page in the Plugins panel. That page registers a
`plugins.bundle.config` section, keyed by the package name, with five tabs:
**General** (content language, decision mode, store directory and version),
**Memory** (recall, capture, path rules, consolidation), **Journal** (session
journaling scalars and the category/indicator editor), **Review** (review of
accepted rules, promotion, judge) and **Rules** (the dsh-ruleset audit). The
page uses the native segmented tabs, searchable selects and switches. Each
scalar change is written through `POST /settings`, which merges a partial patch
into the profile value and lets the schema validate it. The category editor
writes `journal-categories.json` through `POST /journal/config`. The same settings
service is what the content language and decision mode fields use, so there is
one source of truth.

Everything the plugin reads when it mounts belongs in the profile patch (`config:`
under the `self-improvement` entry) and applies on the next reload: `dataDir`,
`exposeSkill`, `redact`, `limits`, `promotion`, `recall`, `review` and
`journal`. Every `journal.*` field is volatile, so the settings page sees it
live. Categories and indicators are the exception: they live in
`journal-categories.json` and are read on each journal call.

| Field | Default | Meaning |
|---|---|---|
| `language` | `en` | content language: the language every entry is written in |
| `dataDir` | `$DSH_HOME/self-improvement` | where the Markdown lives |
| `exposeSkill` | `true` | publish `skill/SKILL.md` as the `learning-loop` skill |
| `capture.enabled` | `true` | watch the session for signals |
| `capture.nudge` | `true` | steer the agent when a signal went unlogged |
| `capture.maxPerTurn` | `1` | nudges in one turn |
| `capture.maxPerSession` | `5` | nudges in one session |
| `capture.cooldownTurns` | `1` | turns between nudges |
| `capture.skipPresets` | `[]` | agent presets that never get the nudge, for a chat channel |
| `capture.ignoreTools` | `[]` | tools whose failures never count |
| `capture.skipAgentInstructions` | `true` | never treat a reloaded `AGENTS.md` or skill as a user correction |
| `capture.repeatThreshold` | `2` | repeats of the same failure before one nudge with the evidence |
| `capture.patterns` | PT/EN phrase lists | what counts as a correction or a capability request |
| `investigate.enabled` | `false` | start one child agent when a tool failure repeats, and classify its finding |
| `investigate.threshold` | `3` | failures of the same signature before one case starts |
| `investigate.maxPerSession` | `2` | cases one session may start; `0` keeps the nudge and starts nothing |
| `investigate.timeoutMs` | `120000` | deadline for one case, from spawn to verdict |
| `investigate.provider` | *(empty)* | route for the investigation, child agent and verdict call; empty keeps the parent for the child and the judge's for the verdict |
| `investigate.model` | *(empty)* | model id for both; empty keeps the parent for the child and the judge's for the verdict |
| `redact.enabled` | `true` | scrub secrets before writing |
| `redact.patterns` | key/token/Bearer/`sk-`/`ghp_`/long hex | what gets replaced with `[redacted]` |
| `limits.maxEntryChars` | `8000` | one entry, refused above this, never truncated |
| `limits.maxFileBytes` | `2000000` | one file |
| `promotion.minCount` | `3` | sightings needed |
| `promotion.minTasks` | `2` | distinct days needed |
| `promotion.windowDays` | `30` | window the sightings must fall inside |
| `promotion.reviewAfterDays` | `30` | when an applied rule is due for review |
| `promotion.mode` | `manual` | who settles a promotion: `manual` keeps the approval step, `agent` lets the tool and the judge write it |
| `promotion.autoApply` | `false` | write a promotion to `AGENTS.md` during a sweep, without a person approving it |
| `promotion.maxPerRun` | `5` | promotions applied automatically in one sweep |
| `promotion.agentsFile` | *(empty)* | file the `agents-global` target writes; empty means `$DSH_HOME/AGENTS.md` |
| `recall.enabled` | `true` | show matching lessons in the system prompt |
| `recall.maxItems` | `2` | lessons shown at once |
| `recall.maxChars` | `700` | character budget for the recall section |
| `recall.minScore` | `0.45` | minimum lexical match |
| `recall.skipPromoted` | `true` | hide a lesson that already became a rule |
| `recall.maxSessionChars` | `4000` | latest message kept for matching |
| `review.enabled` | `true` | enable the accepted-rule review |
| `review.maxPerRun` | `5` | rules in one agent review, one generation each |
| `review.includeSkill` | `true` | include skill promotions in the review |
| `review.autoApply` | `true` | in agent mode, apply the judge decisions |
| `review.staleDays` | `90` | days before a source entry counts as stale |
| `review.notifyDue` | `true` | announce rules whose review date passed |
| `ruleset.enabled` | `true` | show the dsh-ruleset audit and allow exporting rules |
| `ruleset.autoExport` | `true` | export the policy after a rule is applied |
| `ruleset.exportOnlyChecked` | `true` | export only rules with a dsh-ruleset check |
| `ruleset.remindAfterChange` | `true` | tell the agent to audit when the policy is newer than the report |
| `ruleset.auditWindowHours` | `720` | window used by Re-audit and the reminder |
| `scoped.enabled` | `true` | inject a path rule after a matching read, write or edit |
| `scoped.maxRules` | `3` | rules injected at once |
| `scoped.maxChars` | `1200` | character budget for the path rules section |
| `consolidate.threshold` | `0.55` | token overlap needed for a duplicate group |
| `consolidate.maxClusters` | `20` | groups shown in one pass |
| `autoResolve.enabled` | `false` | close pending entries that aged without repeating |
| `autoResolve.afterDays` | `7` | days without a repeat before a single sighting is closed |
| `journal.enabled` | `true` | write a journal after an idle interaction window; off stops capture, timers and consolidation |
| `journal.idleMinutes` | `30` | minutes of inactivity after a completed turn before journaling |
| `journal.maxParagraphs` | `7` | paragraph cap across every category of one journal |
| `journal.consolidateEvery` | `10` | unconsolidated journals needed for one consolidation pass; zero disables it |
| `judge.enabled` | `true` | master switch for the judge |
| `judge.maxEntriesPerRun` | `5` | entries judged in one run |
| `judge.maxOutputTokens` | `2000` | output cap per text judge call |
| `judge.timeoutMs` | `30000` | deadline per text judge call |
| `judge.maxAgentsChars` | `4000` | how much of `AGENTS.md` goes along for duplicate detection |
| `judge.minConfidenceToApply` | `0.7` | below this the verdict is recorded but nothing changes |
| `panel.refreshSeconds` | `30` | panel rescan interval |

The judge's working configuration lives in `judge.json` inside the store, edited
in the panel: `fast` (protocol, endpoint, path, model, key, headers, timeout),
`escalation` (the two confidence bands), `models` (empty means the DSH default),
`prompt` (`null` means the built-in one), `privacy.markers` and `auto`
(`enabled`, default true, and `maxPerHour`, default 20).

## Privacy

- The store is local Markdown. The plugin makes no network call of its own: the
  fast judge calls the endpoint you configure, and model calls go through the
  model service you already use in this harness. Session journaling is on by
  default and uses that service; `journal.enabled: false` stops it.
- Judging sends entry text, the existing patterns and an excerpt of `AGENTS.md`
  to that endpoint. `judge.privacy.markers` keeps entries containing a listed
  string away from every model; a skipped entry stays pending and says so in the
  panel.
- Session journaling sends the scrubbed transcript to the judge model
  selection; the journal files and the pending buffer stay local. A privacy
  marker in the transcript skips the model and stores a `skipped-private` row
  with no content. Consolidation sends the stored journal text, existing
  patterns and an `AGENTS.md` excerpt to the same model selection and checks
  the same markers before calling it. Nothing here opens an issue or a pull
  request.
- The recall section puts lesson text into the system prompt of the model you are
  already talking to. It is not a new network call; the same provider sees it.
  `recall.enabled: false` removes it.
- The agent review sends the rule, its source entry and a target excerpt to the
  judge model, with the same privacy-marker filter as the entry judge. An entry
  marked private stays out of the agent pass and is reviewed by hand.
- The failure investigation, when it is on, sends the failure text, the last user
  message, the working directory and the last few tool calls to a child agent,
  which runs on the model you already configured in DSH. The text is the same
  session material the model already saw; it is not a new destination. Leave
  `investigate.enabled` off and nothing on this path runs.
- Obvious secrets are replaced with `[redacted]` before text reaches a file, but
  the scrubber is a net, not a guarantee: the agent is also told not to log
  secrets.
- The panel route is same-origin only, accepts no file path from the browser, and
  caps request bodies at 64 KB. Same-origin is a check on the browser, not
  authentication: a request with no `Origin` header is accepted, which is what a
  local process sends. Anything that already runs on this host, the agent
  included, can reach the route and change a setting such as `promotion.mode`.
  Treat the route as a control surface for whoever owns the process, not as a
  boundary between users.
- The store may contain private context from your sessions. If you copy it
  somewhere, treat it like a log file, not like documentation.

## Limits

- The recurrence counters are only as good as the `pattern` slug. A different
  slug each time means no promotion, ever.
- `Tasks` counts distinct days, which is a proxy for distinct occasions. Three
  sightings in one afternoon count as one day.
- Two harness instances, a CLI or a hand-run script writing the same store at
  once are serialized by a sibling `.lock` file. A stale lock is removed after
  30 s; a live one makes the second writer wait up to 5 s and then fail with a
  clear error. The lock covers the store and the `AGENTS.md`/skill writers; it is
  not a transaction between the store and those files.
- A profile entry is context. The plugin refuses to promote it; the judge keeps
  it. If the fact should become a rule, change the role to lesson or directive
  first.
- Consolidation is lexical. A paraphrase can be missed; a suggested group can be
  wrong. It only lists, and the merge is explicit, with a backup and no delete.
  An entry with a live promotion is never merged.
- Session journaling is on by default and spends one model call for each idle
  interaction window plus one call per consolidation batch. Set
  `journal.enabled: false` to stop the automatic calls, or raise
  `journal.idleMinutes` to batch longer windows. A pending call is aborted by
  new human activity; a failed call retries after five minutes, up to three
  attempts, and the last error is visible in the summary.
- A journal is an immutable snapshot of the category names and questions it was
  written with. Editing `journal-categories.json` changes future journals only, and
  consolidation records the ids of the journals it consumed. If a privacy
  marker is added after journaling and matches a stored journal, consolidation
  refuses that batch until the marker or the journal text changes.
- A path rule is matched lexically against the file path. A glob that is too
  broad can inject the rule where it does not belong; the review and the file
  make it visible. A rule that needs the file content, not the path, stays a
  normal rule.
- The dsh-ruleset integration is a bridge, not an auditor. It reads the report
  and exports a policy; it never runs the audit and never fakes a verdict. A
  rule without a check stays `unknown`. A YAML policy is never rewritten; the
  export writes a sidecar instead.
- In manual mode, approving in the panel marks the promotion `approved`; the
  snippet is applied by the agent on the next session. The panel does not edit
  `AGENTS.md` itself, unless `promotion.autoApply` is on, and then it is the sweep
  that writes. In agent mode the tool or the judge writes, and the panel is the
  record.
- The bundled skill is a suggestion, not a cage: a project-level skill with the
  same name takes precedence.
- Recall is lexical. A synonym or a paraphrase can miss; a wrong lesson is not
  injected, it is just not shown. Raise `recall.minScore` for fewer suggestions.
- The agent review costs one generation per rule. `review.maxPerRun` and the
  estimate in the panel are the cap; a failed call leaves the rule untouched.
- Retiring or revising edits `AGENTS.md` or a skill. Every write keeps a backup,
  and the panel shows the command's result; a rule whose file cannot be resolved
  is not touched.
- The judge is a model, not an oracle. Its reason is stored with the verdict, and
  every verdict is reversible in the panel. `judge-log.jsonl` records `finish`,
  `attempts` and `textChars` for each text and investigation call, plus a
  scrubbed 500-character `raw` snippet when the answer failed to parse. A judge
  infrastructure failure is reported as such and leaves the entry untouched, so
  it stays pending for the next run. A single sighting of a cheap mistake will
  often come back `keep`, and that is the intended answer.
- With the `openai` fast-judge protocol the confidence is prompted, not
  calibrated. Use it to triage, not to measure.
- A failure investigation is a delegation, not a sandbox of its own: the child
  inherits the parent's permission policy, and "read only" is an instruction to
  the model, not a hard restriction. Run it where that policy already suits
  autonomous reads. If the `subagents` or `agents` service is absent, or the
  session has no live agent, the case is skipped and only the nudge remains.
- A verdict reaches the chat through the notice queue at an end of turn. A case
  that settles after the turn closed is delivered at the next one; a session
  that never takes another turn never shows it. `investigations.ndjson` still
  has the record, which is what a person reads afterwards.
- The record file is appended without the store lock, because it is one line of
  audit and not a store write. A trim that lands at the same moment as another
  process appends can drop that one line; the case still happened.
- The default prompt is my text. If it skews one way on your store, edit it; the
  raw answers in the log tell you which way it skews.

## Development

TypeScript throughout (Node 24). The host source lives in `src/`, the browser
client in `src/client/`, and `dist/` holds the generated build output that the
package actually ships, `dist/` included: edit the source, rebuild, and commit
the regenerated `dist/` in the same change. A tag install never runs a build
step, so the committed `dist/` is the code that runs.

```bash
npm run build          # tsc host build plus the client bundle into dist/
npm run typecheck      # browser client and test types
npm test               # build, typecheck, then the full suite against dist/
```

The browser smoke test is opt-in because it needs the authenticated DSH URL:

```bash
DSH_SMOKE_URL="http://127.0.0.1:3079/<token>" npm run smoke:panel
```

### Layout

```sh
npm test        # node --test; peer packages are the only runtime dependencies
```

Layout:

```
src/index.ts        Config, apply, composition root
src/session-watch.ts  per-session detection state, notices, investigations
src/session-events.ts session/event listener and turn-stopping notices
src/store.ts        the Markdown store facade (read/write split alongside)
src/parse.ts        block grammar, surgical edits
src/promote.ts      target resolution, rule validation, snippets
src/tools.ts        the eight model-callable tools (split by tool family)
src/route.ts        panel HTTP dispatch; route-ruleset.ts, route-judge.ts and route-journal.ts hold the handlers
src/journal/        session journaling: capture, pending buffers, store, generation, consolidation, config
src/ruleset.ts      the dsh-ruleset bridge: policy export
src/judge/          the judge engine, its stages and its config file
src/provider.ts     the bundled skill, read from disk
src/client/         panel source: locales, data, shared controls, searchable selects, logic, sections, settings, entry
dist/               generated host build and client bundle (committed)
skill/              the skill and its references
scripts/            build-client.mjs, smoke-panel.mjs, repair-session-log.mjs
```

## Releases

Every release is an annotated tag `v<version>` plus a GitHub Release whose notes
come from `CHANGELOG.md`. A profile pins `github:owner/repo#v<version>`, so the
code that runs is a named release rather than whatever the branch held at install
time.

```sh
git tag -a v0.1.7 -m "v0.1.7"
git push origin v0.1.7
```

## License

MIT. See [LICENSE](LICENSE).
