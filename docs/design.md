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
  written by a model that has no evidence they help, injected forever. The default
  is still agent-owned activation, so this is the risk the design accepts.
  `lib/rules.js` and the provenance suffix are the mitigations, and
  `promotion.autoApply: false` is the escape hatch.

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

**A rule lands in the section that names it.** The writer inserts under an
existing `## Regras aprendidas` or `## Learned rules` heading, not at the end of
the file, so a learned rule is not read as part of whatever section the file
happens to end with. A file without the heading gets one.

**Pattern is the unit of recurrence, not the entry.** One entry per pattern with a
counter beats three near-identical entries. It also gives the promotion threshold
something stable to count.

**Tasks counts distinct days.** There is no task id available to the plugin at log
time, and inventing one from the session would count a single long debugging
session as many tasks. Days are a conservative proxy: they under-count, which
biases towards not promoting, which is the safer error.

**Promotion is the agent's decision.** The threshold nominates; the agent decides,
and `learning_promote` writes the rule through one validated writer. The diff is
still visible: the bullet carries the entry id and its evidence count, the target
file is backed up before every write, and the panel shows the record. The guard
moved from a person to `lib/rules.js`, which refuses an empty rule, a paragraph,
more than two lines, or a hedge. This reverses the original rule on purpose: the
deployment this fork serves asked for agent-owned decisions, so the human gate is
gone and the code gate has to carry the whole argument.

**Automatic application is on, and the bar replaces the reader.**
`promotion.autoApply` defaults on, so a sweep applies an eligible promotion to
`agents-global`, and the judge applies the one it proposed. Setting it to `false`
stages the proposal and keeps the old flow for a deployment that wants a session
to look at every rule. What replaces the reader is code: `lib/rules.js` refuses an
empty rule, a paragraph, more than two lines, or a hedge, and closes the promotion
as `rejected` rather than leaving it pending. The write is idempotent, auditable
(the previous file is kept beside it, capped at 20 copies) and traceable (the
bullet carries the entry id and its evidence count). Only `agents-global`
qualifies for the unattended sweep; a skill is applied by the tool or the judge
that proposed it, and an existing skill is never overwritten. The switch exists
because a threshold that nominates and then waits forever is the failure this
store actually suffers from.

**Closing is not deciding.** `autoResolve` retires an entry that aged without
repeating, which is a statement about time. It defaults on, can be turned off, and
the entry closes as `resolved` with `decided-by: auto-resolve`, so nothing claims
it was judged wrong. A live promotion protects it from the clock.

**Application is the settled state.** `applied` means the file changed; `proposed`
means the rule was staged with `apply: false` or because automatic application is
off. There is no `approved` step for new records: `approved` is legacy from the
version that asked a person first. The store still accepts it so an old file
opens, and the writer never produces it.

**Detection is lexical and local.** A model call to decide whether the user was
annoyed would cost more than the lesson is worth, twice: in money and in latency
at the exact moment the user is already frustrated. The phrase lists are
configurable, the nudge is capped, and a missed signal costs one lesson.

**No telemetry, no network.** Two rules, both about keeping the loop auditable
and local.

**Activation is the default; turning it off is the switch.** The agent activates
its own rules, and the two switches (`promotion.autoApply` and
`autoResolve.enabled`) exist to opt out, not to opt in. Every write still arrives
with the same conditions: a documented trade, a bar in code that refuses the rule
when it fails, and a backup before the file changes.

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
  expensive thing this plugin can do. Activation is the agent's call now, and the
  only things bounding the file's growth are `maxPerRun` per sweep and the fact
  that a duplicate is never written. The bar, the provenance and the backup
  replace a human reader, and a bad rule reaches every session until it is
  removed, so the review date matters.
- Closing by time can retire a lesson that would have repeated later. The entry
  keeps its history, and a later sighting brings it back with the count it had.

## What would come next

- A weekly digest tool that surfaces stale entries and promotions due.
- Bucket the store by workspace when the same machine hosts unrelated projects.
- A "why is this rule here" trace from an `AGENTS.md` line back to its entries.
