---
name: learning-loop
description: "Use when a user corrects you, a tool or command fails in a way that will repeat, you discover an undocumented convention, a document you trusted turns out to be outdated, or the user asks for a capability that does not exist. Also use it before starting work in an area with past lessons, when a pattern crosses the promotion threshold, and when a promotion a person approved still needs applying. Captures one entry per lesson in the self-improvement store, deduplicates by pattern, and turns a recurring pattern into a rule only with human approval."
---

# Learning loop

A session ends and everything you worked out is gone, unless you wrote it down
somewhere the next session reads. This skill is the writing down: what counts as
a lesson, where it goes, how it becomes a rule, and who is allowed to make it
one.

The store is Markdown in `$DSH_HOME/self-improvement/` (or wherever `dataDir`
points): `LEARNINGS.md`, `ERRORS.md`, `PROMOTIONS.md`. Four tools read and write
it. The files are the source of truth; the plugin is a validated convenience on
top.

## The loop

| What happened | What you do |
|---|---|
| The user corrected you | `learning_log` with `type: correction`, one entry, immediately |
| A tool or command failed in a way that could repeat | `learning_log` with `kind: error`, the exact failure text, the fix once you have it |
| You found out how this project really works | `learning_log` with `type: best-practice` or `environment` |
| A document you trusted was stale | `learning_log` with `type: knowledge-gap` |
| The user wanted something you cannot do | `learning_log` with `type: capability-gap` |
| You start work in an area you have been burned in | `learning_search` with the area or a keyword, read the top five, then work |
| A pattern crossed the threshold | `learning_promote`, show the proposal, wait for a person |
| The user asks whether the pending entries are worth keeping | `learning_judge` once for the batch, then report the verdicts; do not walk entries by hand |
| A promotion was approved and not applied | write the snippet to the path, then `learning_update` with `state: applied` |
| A promotion is due for review | `learning_search` with `dueReview`, judge it, record `helped`, `neutral` or `hurt` |

Two calls cover most of it. Do not narrate the logging; one line in the reply at
most, and only when the entry matters to the user.

## One example

The user asks you to run the test suite. The command prints a failure and exits
1, but you report "tests pass" because you read the summary line and not the exit
code. The user says: "Não é isso, olha o exit code."

Wrong response: apologize, fix the claim, move on.

Right response: fix the claim, then

```
learning_log({
  type: "correction",
  summary: "Reported a passing test run from the summary line while the command exited 1.",
  details: "The runner prints FAILED at the end and exits 1. I read the counts and ignored the exit status.",
  action: "Read the exit code of the test command before saying anything passed.",
  pattern: "verify-exit-code-before-claiming-tests-pass",
  area: "tests",
  priority: "high",
  source: "user_feedback"
})
```

That returns an id, a count and possibly a promotion. Same mistake a week later,
same `pattern`, and the count goes to 2 instead of a second near-identical entry.
Third sighting within 30 days on a second day: the store creates a promotion and
tells you so. That is the whole mechanism.

## Pattern is the whole game

An entry without `pattern` can never recur, and a lesson that never recurs never
earns a rule. Write the pattern as the behaviour that was wrong, not the topic:

- Good: `verify-exit-code-before-claiming-tests-pass`
- Useless: `tests`, `bug`, `user-feedback`

Two entries with the same pattern but different `scope` are counted separately,
because a rule for one project is not a rule for all of them.

Search with the exact slug, not a description of the topic:
`learning_search({ pattern: "verify-exit-code-before-claiming-tests-pass" })`.
Searching `"tests"` or `"verification"` finds nothing, you conclude the lesson is
new, and you write a second entry under a slug that will never match the first.
That single mistake disables promotion for the lesson.

## Fields that exist

The tools validate. Values outside the schema are refused or dropped, and a
refused log means the lesson is lost, so use the documented ones:

- `type`: `correction`, `knowledge-gap`, `best-practice`, `capability-gap`,
  `environment`. Anything else (`mistake`, `bug`, `lesson`) is rejected. For a
  failure use `kind: "error"` instead, which writes to `ERRORS.md` as
  `tool-error`.
- Entry updates take `status`, `priority`, `area`, `tags`, `summary`, `details`,
  `action`, `resolution`. There is no `note` on an entry: the reason a change was
  made goes in `resolution`.
- Promotion updates take `promotionId`, `state`, `target`, `verdict`, `note`.

## Language

Write every entry in English, the same language `AGENTS.md` and the skills use.
The store is read months later, next to those files, and a mix of languages
makes it unsearchable with one query. Pattern slugs, ids, keys and tags are
ASCII English regardless of the conversation language.

The plugin setting `language` changes this when a deployment wants another
language: the plugin appends the configured instruction to the tool
descriptions and to this skill. The conversation language never decides it, so a
Portuguese session still writes English entries by default.

## Promotion is a person's decision

The store flags a pattern after `minCount` sightings on `minTasks` days inside
`windowDays` (defaults: 3, 2, 30). It never edits `AGENTS.md` or creates a skill
by itself. The sequence is fixed:

1. `learning_promote` with the entry id and a target: `agents-global`,
   `agents-project` or `skill`.
2. Show the user the rule, the path and the snippet. One short block, not a
   lecture.
3. On yes, write the snippet with your ordinary file tools, then
   `learning_update` with `promotionId` and `state: applied`.
4. On no, `learning_update` with `state: rejected` and the reason. The entry stays
   in the store; a later sighting can bring it back.
5. After the review date, judge whether the rule helped and record the verdict.

A rule is one or two imperative lines. "Read the exit code before claiming a
test passed." If it needs a paragraph, it belongs in a skill, not in
`AGENTS.md`.

## When the deployment applies rules on its own

An install can turn on `promotion.autoApply`, which lets a maintenance pass write
an eligible promotion into `AGENTS.md` without you showing it to anyone. You do
not need to detect this: the `learning_log` response says whether the promotion it
just created is still waiting for a person.

What changes for you when it is on:

- Do not present a promotion for approval. Report it in one line and move on; the
  pass writes it, and the bullet carries its entry id.
- The rules in `AGENTS.md` that were applied this way are still reviewable. The
  provenance suffix `(LRN-…, seen 3x since …)` is the link back to the evidence.
- `skill` targets are never applied automatically. A promotion whose rule is too
  big for a line still needs the manual sequence above.
- A rule that fails the quality bar is closed as `rejected` with the reason. Do
  not reopen it without new evidence; rewrite the action instead.

An install can also turn on `autoResolve`, which closes entries that aged without
repeating. Those show up as `resolved` with `decided-by: auto-resolve`. That is
not a judgement on the lesson: if the mistake happens again, log it with the same
`pattern` and the entry comes back with its count.

## The judge

The store can be reviewed by a judge the user configures in the panel. It is not
your opinion of yourself, and it is not a free pass:

- **Every new entry is judged automatically.** `learning_log` queues it and
  returns; the verdict lands in the store a moment later. You do not have to call
  the judge to keep the store clean.
- `learning_judge` runs the same engine the panel button runs, for a batch or a
  single entry. A cheap classifier settles the obvious cases first; a text model
  writes the reason and the rule when the case is close or worth promoting.
- Verdicts: `promote` (approved, plus a promotion proposal), `keep` (approved,
  nothing else), `deny` (wont-fix), `needs-evidence` (unchanged).
- An entry the judge denied is not resurrected by logging it again in the same
  session. New evidence is a new sighting with the same pattern, and the count
  has to move.
- The judge sends the entry text to a model. Entries matching a privacy marker
  are never sent; if the panel shows one as skipped, take the decision to the
  user instead of rephrasing the entry to slip past the marker.

## Tell the user when a lesson needs them

The judge settles most of the store on its own. What it cannot settle is a
person's call, and silence about it is the failure this section exists to
prevent.

A judgment needs the user when:

- the verdict is `needs-evidence`, or was recorded below the apply threshold, so
  the entry is still `pending`;
- a promotion proposal was created and waits for approval;
- the judge could not run at all: no model, no credential, a privacy marker, an
  error.

When one of these happens, say it in the chat, in one line, with the id and the
decision that is missing. The plugin also injects this notice at the end of the
turn that produced the entry, so the common case needs no lookup.

> `LRN-20261205-014` ficou para você: o juiz não decidiu (needs-evidence, 0.40).
> Mantém como está, reescreve a ação ou descarta?

Rules for that line:

- One entry, one line. Five entries are five short lines or one list, never a
  paragraph each.
- Name the decision the user has to make, not what the model thought. "Aprovar
  'Read the exit code before claiming a pass' como regra em `AGENTS.md`?" beats
  "the judge returned promote at 0.72".
- Do not ask again in the same session after the user answered, and do not
  repeat an entry the user already dismissed.
- If nothing needs them, say nothing. A store that mostly runs itself is the
  point.

## What not to log

- Secrets, tokens, credentials, private data. The store scrubs the obvious
  patterns; do not rely on it.
- A one-off typo, a mistyped path, a transient network blip with no lesson
  behind it.
- What the repository already documents. Log the pointer, not the content.
- Your own apology or feelings. Facts and rules only.
- The same lesson twice. Search first; if it is there, log it again with the same
  pattern so the count moves.

## When the store is not there

`learning_log` fails with a message naming the directory. Do not silently drop
the lesson and do not invent another location: append the entry by hand to
`$DSH_HOME/self-improvement/LEARNINGS.md` in the same format, or tell the user
the store is unwritable and why. Losing a lesson silently is the only real
failure mode here.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| The count never grows | a different `pattern` each time | one stable slug per behaviour |
| The store is noise | logging every small thing | log what repeats or cost something real |
| A promotion was approved and nothing changed | nobody applied it | apply the snippet, then mark `applied` |
| A rule in `AGENTS.md` is ignored | it is a paragraph, or it hedges | cut it to one imperative line |
| The user is annoyed by reminders | the nudge fires on weak signals | turn `capture.nudge` off, keep the capture |
| Reminders arrive in a chat channel | the nudge follows the surface | add that session's agent preset to `capture.skipPresets` |

## Red flags

| Thought | Reality |
|---|---|
| "I will remember this for the session" | The next session will not. That is the whole problem. |
| "This is too small to log" | Small and repeating is exactly what promotion is for. |
| "I will batch the entries at the end" | You will not, and the details will be gone. |
| "The user will find logging annoying" | One call, no narration. Losing the lesson is what annoys them. |
| "The pattern crossed the threshold, so I will just add the rule" | The threshold nominates. A person decides. |
| "I will log the whole tool output as details" | Log the failure signature and the fix; the store is not a transcript. |

## References

- `references/entry-format.md`: every field, status and the exact block format for
  hand edits.
- `references/promotion.md`: threshold maths, proposal templates per target, the
  review ritual.
- `references/detection.md`: what counts as a signal, with the phrases, and what
  does not.
