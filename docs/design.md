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
  written by a model that has no evidence they help, injected forever.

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

**Automatic application trades the diff for the bar, and it is off.** A person who
turns on `promotion.autoApply` gives up reading the diff; that is the whole point
of the switch, and leaving it off keeps the paragraph above exactly true. What
replaces the reader is code: `rules.js` refuses an empty rule, a paragraph, more
than two lines, or a hedge, and closes the promotion as rejected rather than
leaving it pending. The write is idempotent (a rule already in the file is not
written twice), auditable (the previous file is kept beside it), and traceable
(the bullet carries the entry id and its evidence count). Only `agents-global`
qualifies; a `skill` target means a second file this module cannot validate, so it
stays manual. The switch exists because a threshold that nominates and then waits
forever is the failure mode the `pending` list actually suffers from, not because
the original argument stopped holding.

**Closing is not deciding.** `autoResolve` retires an entry that aged without
repeating, which is a statement about time, not a verdict about the lesson. It is
also off by default, and it never touches an entry a live promotion covers.

**Approval and application are separate states.** `approved` means a person said
yes; `applied` means the file changed. Collapsing them would let the panel claim a
rule exists when it does not. The gap is visible in the panel and the skill closes
it at the start of the next session.

**Detection is lexical and local.** A model call to decide whether the user was
annoyed would cost more than the lesson is worth, twice: in money and in latency
at the exact moment the user is already frustrated. The phrase lists are
configurable, the nudge is capped, and a missed signal costs one lesson.

**No automatic activation, no telemetry, no network.** Three separate rules, all
of them about keeping the loop auditable and local.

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
  expensive thing this plugin can do, which is why they need approval. With
  `autoApply` on, nothing bounds the file's growth except `maxPerRun` per sweep
  and the fact that a duplicate is never written, so the switch is worth turning on
  only for a store that is already curated.

## What would come next

- A weekly digest tool that surfaces stale entries and promotions due.
- Bucket the store by workspace when the same machine hosts unrelated projects.
- A "why is this rule here" trace from an `AGENTS.md` line back to its entries.
