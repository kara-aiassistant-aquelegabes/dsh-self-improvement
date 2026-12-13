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
reader is code: `lib/rules.js` refuses an empty rule, a paragraph, more than two
lines, or a hedge, and closes the promotion as `rejected` rather than leaving it
pending. The write is idempotent, auditable (the previous file is kept beside it,
capped at 20 copies) and traceable (the bullet carries the entry id and its
evidence count). Only `agents-global` qualifies. The switch exists because a
threshold that nominates and then waits forever is the failure this store
actually suffers from; it does not mean the original argument stopped holding.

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

**Detection is lexical and local.** A model call to decide whether the user was
annoyed would cost more than the lesson is worth, twice: in money and in latency
at the exact moment the user is already frustrated. The phrase lists are
configurable, the nudge is capped, and a missed signal costs one lesson.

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

## What would come next

- A weekly digest tool that surfaces stale entries and promotions due.
- Bucket the store by workspace when the same machine hosts unrelated projects.
- A "why is this rule here" trace from an `AGENTS.md` line back to its entries.
