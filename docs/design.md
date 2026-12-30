# Design notes

Why the artifact looks like this. Useful if you are about to change it.

## What problem it solves

An agent that repeats a mistake across sessions is not learning. The cheap fixes
fail in ways worth naming:

- **A longer system prompt.** Nobody maintains it. Rules accumulate, contradict
  and go stale, and the person paying for the context cannot see which of them
  ever prevented anything.
- **A vector store.** Good retrieval, terrible auditability: you cannot `grep` it,
  you cannot review a diff, and the agent cannot hand you the three rules it
  thinks it knows.
- **Automatic self-editing.** The failure mode is invisible: plausible rules
  written by a model that has no evidence they help, injected forever. This is
  what `promotion.autoApply` trades against, and why it is off by default and
  gated by a bar in code rather than by a paragraph of advice.

## The three approaches considered

| Approach | Trade-off |
|---|---|
| Skill plus loose files | What most self-improvement skills do. Works everywhere, shows nothing: no counters, no proposal queue, no place to see what was captured. |
| Plugin owning a JSONL store | Easy aggregation and a clean panel, but the store becomes opaque to the person and the skill stops working without the plugin. |
| **Markdown store, plugin as a validated reader and writer** | Chosen. `grep` and `git` work, the panel aggregates fields the files already carry, and the skill degrades to hand editing when the plugin is absent. Cost: a forgiving parser, mitigated by surgical block edits and tests that compare the untouched bytes. |

## Decisions worth defending

**The file is the source of truth; the cache is disposable.** `index.json` can be
deleted at any time. This keeps the store usable outside the plugin and means a
plugin bug cannot destroy learnings: it can only mis-render them.

**Edits are surgical, never a re-serialization.** `replaceBlock` finds the block's
exact text and swaps only that. A panel edit cannot reformat, reorder or drop
another entry. The trailer marker (`<!-- end of entries -->`) exists because a
note at the end of the file would otherwise be indistinguishable from the last
entry's prose, and deleting that entry would take the note with it.

**Pattern is the unit of recurrence, not the entry.** One entry per pattern with a
counter beats three near-identical entries. It also gives the promotion threshold
something stable to count.

**Tasks counts distinct days.** There is no task id available to the plugin at log
time, and inventing one from the session would count a single long debugging
session as many tasks. Days are a conservative proxy: they under-count, which
biases towards not promoting, which is the safer error.

**Promotion is human.** The threshold nominates; a person decides. Applying the
edit is the agent's job with ordinary file tools, so the diff is visible in the
session and reviewable like any other change. The panel writes only to the store.

**Agent mode is the opt-in alternative.** `promotion.mode: agent` lets the agent
write the rule instead of handing it to a person: `learning_promote` and the
judge call the same writer the sweep uses, with the same bar, deduplication,
backup and provenance. The panel hides the approval controls, the tool returns
`requiresApproval: false` and `applied`, and the entry becomes `promoted`. The
manual decision above remains the default, and the whole manual path (proposal,
`approved`, buttons, `/promotion`) stays in the code and is reachable with
`mode: manual`. The trade is the reader: in manual mode a person sees the diff; in
agent mode the code and the evidence do, as with `autoApply`, but for every target
the tool supports, including `skill`.

**Automatic application is off, and turning it on is a trade.** A person who sets
`promotion.autoApply` gives up reading the diff; that is what the switch is for,
and leaving it off keeps the paragraph above literally true. What replaces the
reader is code: `src/rules.js` refuses an empty rule, a paragraph, more than two
lines, or a hedge, and closes the promotion as `rejected` rather than leaving it
pending. The write is idempotent, auditable (the previous file is kept beside it,
capped at 20 copies) and traceable (the bullet carries the entry id and its
evidence count). Only `agents-global` qualifies. The switch exists because a
threshold that nominates and then waits forever is the failure this store
actually suffers from; it does not mean the original argument stopped holding.

**A rule goes in one place, whoever wrote it.** The agents file has a section for
learned rules, and the writer inserts there rather than at the end of the file,
which would bury the rule under whatever section happens to be last. The heading
is matched with an optional parenthetical, because a maintained file dates its
section, and matching the bare form only would append a second copy of the
section to a file the person keeps organized by hand. The sweep, the tool and the
judge all take this path; a placement that depended on which one applied the rule
would make the file impossible to read.

**The panel route is a control surface, not a boundary between people.**
`trusted()` rejects a cross-site request and a mismatched Origin, and accepts one
with no Origin at all. That stops a hostile page in the browser; it does not stop
a local process, and the agent is one. So the route can change `promotion.mode`,
the recall switch or the capture rules. That is coherent with what the plugin is:
it runs inside the same process that owns the store. The honest consequence is
that the guards are policy, not isolation, and the documentation says so instead
of implying an authentication that does not exist.

**Closing is not deciding.** `autoResolve` retires an entry that aged without
repeating, which is a statement about time. The entry closes as `resolved` with
`decided-by: auto-resolve`, so nothing claims it was judged wrong, and a live
promotion protects it from the clock.

**Approval and application are separate states.** `approved` means a person said
yes; `applied` means the file changed. Collapsing them would let the panel claim a
rule exists when it does not. The gap is visible in the panel and the skill closes
it at the start of the next session. In agent mode there is no approval state:
`applied` is the settled state and `proposed` is a staged write. The manual
`approved` state remains for manual mode.

**Settings are the profile, not a second store.** The settings page is a view of
the same profile patch the panel and the plugin already read. It is a
`plugins.bundle.config` slot keyed by the package name, so the Plugins page can
place it without the panel owning the form. A partial patch goes to
`POST /settings`, which merges it into the current value and lets the settings
schema validate the result; the store files are untouched. The button opens the
bundle page instead of duplicating a second modal with a second copy of the
state. The page groups the fields in General, Memory, Review and Rules tabs
built with the native `SegmentedTabs`, and the gear shortcut in the panel header
uses the standard settings helper to open it and scroll to `data-plugin-settings`.
The interface follows the host locale; `language` stays the content language of
the entries and is edited on the General tab.

**A memory role is explicit, not inferred from the wording.** `type` records the
signal; `memory` records how the entry may be used. A directive is a required
method, a failure is a path to avoid, a lesson is a heuristic and a profile entry
is a durable fact. The store does not guess the role from a sentence, because the
same sentence can be a preference or an instruction. The agent declares it, the
panel can correct it, and the recall and the promotion bar read it. A profile
entry is context: the promoter refuses it and the judge converts a model's
`promote` into `keep`, because a fact cannot be obeyed as a rule.

**A quote is evidence, and the session is provenance.** The entry keeps an
optional literal quote and the host fills the session id. It makes the review and
the judge point at something, without turning the store into a transcript. The
quote is optional because a lesson can be useful before a good quote exists, and
redacted because the store is still a file a person may copy.

**A write lock, not a database.** The store is Markdown and stays Markdown. The
lock is a sibling `.lock` file around the read-modify-write, with a stale timeout
and a short wait. It covers the store and the target-file writers. It does not
make the store and `AGENTS.md` one transaction; it stops two writers from
silently overwriting each other's read.

**A skill is a procedure, not a longer rule.** The generated skill has a when,
the rule, why, a check and an example. The rule still has to fit the one-line bar;
the skill is where the procedure and the evidence live. That keeps the promotion
rule small and gives the skill a reason to exist beyond a copy of the line.

**Consolidation suggests, it does not sweep.** The store already deduplicates by
slug; meaning-level duplicates are a different problem. The cluster pass is
lexical, read-only and explicit: a group has to be merged by a person or by the
agent, and the canonical entry is named in that action. Counts are summed, dates
are preserved at their extremes, tags and files are united, and `Supersedes`
records the ids. The merged entries become resolved with a pointer, never
deleted. An entry with a live promotion is excluded, because merging the source
of a rule would leave the rule pointing at a resolved duplicate. The same reason
the entry judge is not automatic applies here: a wrong merge is not a log line,
it is a lost history.

**A path rule is a file with a scope, not a prompt trick.** The rule lives in
`$DSH_HOME/rules/<pattern>.md` with its globs in the frontmatter. The plugin
watches `tool/call` for read, write and edit, matches the path, and remembers the
rule for that session; the system prompt section lists only the rules that were
activated. The rule arrives one step later than the file read, which is the only
honest option without a pre-tool hook. The section is per session, so one tab
cannot leak a rule into another. A rule that needs to change the very first call
cannot be path-scoped; it stays global or in a skill.

**The auditor is another plugin.** A compliance verdict needs a predicate, a
window of native events and a baseline. That is `dsh-ruleset`'s job, and building a
second one here would produce a second, weaker answer. This plugin reads the
ruleset's last `report.json` and, when asked, exports the applied rules as a
policy it understands. The export is conservative: it creates a policy when there
is none, merges only a JSON policy with a backup, and writes a sidecar when the
user's policy is YAML, because a parser that loses comments is worse than an
extra file. By default only rules with a `check` are exported; the semantic rules
stay in the store, where the panel and the prompt use them. A managed rule edited
in the ruleset panel is preserved and reported as a conflict. The promotion is the
source of truth for `si-*` rules; the export never silently overwrites a local
edit.

**Automation runs the auditor; it does not replace it.** The cycle has three
safe moves. The policy is exported when a rule is applied, so the ruleset is not
stale by construction. The panel compares the policy mtime with the report time
and offers **Re-audit**, which calls the ruleset's own authenticated route from
the browser. At the end of a turn, a stale report produces one notice telling the
agent to call `ruleset_audit`; the audit is local, the notice costs one turn and
is bounded per session. The host never imports the ruleset's `runAudit` and never
reads the launch token: both would couple two plugins or an environment detail.
A YAML policy is still a sidecar case; automation says so instead of pretending
the new rules were audited.

**The panel is a workspace, not one long table.** Entries and promotions are
different objects with different columns and different actions, so they get
different tabs. The counters are the navigation: a card sets the tab and the
filter that explains its number, instead of leaving the person to reconstruct the
query by hand. Pagination is server-side because the store can grow past the 100
rows the old panel fetched in one request. The **Entries** count excludes
promotions; the old total mixed the two and made the label lie.

**Detection is lexical and local.** A model call to decide whether the user was
annoyed would cost more than the lesson is worth, twice: in money and in latency
at the exact moment the user is already frustrated. The phrase lists are
configurable, the nudge is capped, and a missed signal costs one lesson.

**Instruction updates are not corrections.** The host delivers a reloaded
`AGENTS.md` or skill as a `user/message` with `source.kind: "agent-instructions"`.
Scanning it for phrases is how "não dá para" inside an instruction file became a
false nudge. The capture now drops that source before classification, and the
setting that controls it is on by default. A repeated tool failure needs a
signature and a threshold before it nudges once; one transient failure is not a
lesson.

**Recall has to be small and boring.** The store is useful only when the agent
sees it, but a large memory block in every request is a context tax and a cache
invalidator. Recall is a lexical score over the workspace and the latest message,
capped at two lessons and 700 characters, with a high floor. It skips a rule that
already became a file line, another workspace, a closed entry and a privacy
marker. A miss is cheaper than a wrong rule, so the section renders nothing when
the bar is not cleared.

**A rule is a hypothesis, not a receipt.** Applying a rule does not prove it
helps. The review lists every accepted rule and re-runs the current bar, the
duplicate check, the path check, the review date, the source staleness and the
verdict history. A person can keep, retire or revise it; the agent path asks the
current judge prompt for the same decision. The button exists because the plugin
will keep improving, and a rule accepted by an older version should not be
grandfathered forever. Retiring or revising writes through the same backup and
atomic path, and a rule whose file cannot be resolved is left alone.

**No telemetry, no network.** Two rules, both about keeping the loop auditable
and local.

**Nothing activates by itself unless it was switched on.** Activation is human by
default, and the three switches that change that (`promotion.mode`,
`promotion.autoApply` and `autoResolve`) are documented as a trade, use the bar,
and refuse a rule that fails it. A future feature that writes an agent file on its
own arrives with the same conditions or it does not arrive.

## What the skill had to fix

The skill was written after watching an agent without it handle a session where
the user corrects a wrong claim and then asks whether it should become a rule.
The baseline did log something, and got four things wrong that the skill now
states outright:

1. It invented `type: "mistake"`, which the tool refuses, so the lesson is lost
   unless the agent retries with a valid type.
2. It searched for the lesson by topic (`"verification"`, `"exit code"`) instead
   of the pattern slug it was about to write, and concluded the lesson was new.
3. It then searched for a pattern name it never used
   (`verification-before-completion`), which finds nothing by construction.
4. It tried to record the reason for not promoting in a `note` field that entry
   updates do not have.

With the skill, the same session logged one entry with a stable slug, searched by
that slug, and refused to promote on a single sighting without being asked to.
That is the whole delta: the loop is easy to understand and easy to get subtly
wrong.

## Known limits

- A wrong `pattern` slug silently disables promotion for that lesson.
- Concurrent writers across processes: last write wins per file.
- The panel is not the only writer; a hand edit while the panel is open is picked
  up on the next refresh, but an in-flight save uses the file it just read.
- Detection misses corrections phrased as a question ("is that really what the
  exit code says?").
- `AGENTS.md` has a context budget; promotions to `agents-global` are the most
  expensive thing this plugin can do, which is why manual mode needs approval. With
  `autoApply` on, nothing bounds the file's growth except `maxPerRun` per sweep
  and the fact that a duplicate is never written, so the switch pays off only on a
  store that is already curated.
- In agent mode a rule reaches `AGENTS.md` without a person reading it first. The
  bar, deduplication, backup and provenance are the whole guard, and the file's
  growth is bounded only by the number of rules the tool promotes. Set `mode:
  manual` for a store that still needs a reader.
- Closing by time can retire a lesson that would have repeated later. The entry
  keeps its history, and a later sighting brings it back with the count it had.
- Recall is lexical. A synonym or a paraphrase can miss; the failure mode is a
  lesson not shown, not a wrong rule injected.
- The repeated-failure signature is the tool name plus the first line of the
  error. Two different causes that print the same first line share a count.
- The review's legacy path inference cannot know an `agents-project` file when the
  promotion predates the stored `path` and its scope is global. It reports the
  target as unresolved instead of guessing.
- The memory role is declared by the agent. A wrong `profile` blocks a promotion
  until someone changes the role; that is safer than guessing, but it costs one
  extra call when the agent gets it wrong.
- A quote can still contain a secret the redactor does not recognize. The
  privacy markers and the redactor are the guard; the quote is optional.
- Consolidation clusters by token overlap. A paraphrase with different words can
  miss; a wrong canonical choice is reversible only by the history in the
  resolved entries. Entries with a live promotion are excluded.
- The panel's cards are shortcuts, not saved views. A filter set by hand can be
  cleared with the select; the card highlight only reflects the exact filter it
  set. The manual **Needs you** tab is a cross-cut: it lists two separate queries,
  not a new store filter.
- A path rule is matched lexically against the file path. A glob that is too
  broad can inject the rule where it does not belong; the review and the file
  make it visible. A rule that needs the file content, not the path, stays a
  normal rule.
- Path rules arrive on the step after the file was touched. A tool that is not
  read, write or edit does not activate one in this version.
- The dsh-ruleset report is a snapshot. If the ruleset has not run since the last
  policy change, the panel shows **stale** and the timestamp; Re-audit is the
  one-click fix. The turn-end notice is best effort and bounded per session.
- The scheduled daily task is not in this version. It would need the DSH schedule
  service and a target session; the plan keeps it for a second change.
- The export only covers applied or verified promotions. A proposed rule has no
  verdict to audit yet. A rule without a check stays unknown by design.
- The lock is per file. A writer that holds the store lock and then waits for a
  target lock can still be delayed; the timeouts are short and the writes are
  small, but this is not a distributed transaction.
- The agent review costs one generation per rule. `review.maxPerRun` is the cap,
  and a model failure leaves the rule untouched.
- Retiring a rule edits `AGENTS.md` or moves a skill file. The backup is the
  recovery path; the panel shows the write result but does not diff it inline.

## What would come next

- A consolidation tool that finds near-duplicate entries and conflicting rules,
  shows the groups and only merges with confirmation and a backup.
- Memory kinds: directive, lesson, failure and user fact, with precedence.
- A per-rule compliance audit, in the style of the market's lesson counters.
- Bucket the store by workspace when the same machine hosts unrelated projects.
- A "why is this rule here" trace from an `AGENTS.md` line back to its entries.

## Composer journal timer

The journal timer was invisible: a pending journal only showed up in the
Journal tab after it had already run. The composer now shows a timer for the
open session and lets the user postpone it, run it now or cancel that pending
journal.

Three placements were considered:

| Placement | Trade-off |
|---|---|
| Compact pill in `conversation.composer.dock` with a menu | Uses the composer's ambient row beside the activity and usage indicators, keeps composer height and editor behavior, and holds the three actions in the native Menu. Chosen. |
| Countdown with inline action buttons in the dock | More discoverable, but adds three controls to a compact row and collides with the shipped indicators on narrow panels. |
| Dedicated bar above the composer | More room for status and error text, but costs vertical space in every session and departs from the composer pattern. |

Decisions worth defending:

- **The Host owns the timer.** `GET /self-improvement/journal/timer?session=<id>`
  returns `{enabled, phase, idleMinutes, dueAt, remainingMs, attempts,
  lastError}`; `POST /self-improvement/journal/timer` with `{session, action}`
  accepts `postpone`, `run-now` and `cancel`. The browser draws the countdown
  from `remainingMs` and polls the route, so it never stores timer state.
- **Postpone is a snooze with a floor.** It sets
  `deferUntil = max(current due, now + idleMinutes)` and persists it with the
  pending buffer. New activity keeps that value as a floor: the next deadline
  is `max(lastActivityAt + idleMinutes, deferUntil, nextAttemptAt)`, so a
  postpone can never move a journal earlier.
- **Run now overrides waiting.** It clears attempts, retry and postpone state,
  cancels the timer and starts generation immediately. While generation is in
  flight it is a no-op.
- **Cancel is per session.** It discards the pending buffer for the open
  session and aborts an in-flight generation. Journaling stays enabled, and the
  next human turn starts a new window. Turning journaling off remains in
  Settings.
- **New human activity still wins.** It aborts an in-flight generation and
  resets the idle window; the timer pill reflects the retry and failure states
  as well as the normal countdown.
