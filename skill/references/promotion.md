# Promotion

A promotion moves a lesson out of the store and into the place the agent reads
before it acts. It is the only step in this loop that changes behaviour, which is
why it goes through one validated writer and keeps a backup of the file.

## The threshold

A pattern becomes a candidate when all three hold:

- `Count >= minCount` (default 3 sightings)
- `Tasks >= minTasks` (default 2 distinct days)
- `Last - First <= windowDays` (default 30 days)

The store creates the promotion record itself when the third sighting lands, and
says so in the `learning_log` response. The record starts at `pending`: nobody
has written a rule yet.

Three sightings of the same mistake is enough evidence that the rule is real
experience, not a mood. If it is not, the failure is usually a pattern that was
too broad: `tests` instead of `verify-exit-code-before-claiming-tests-pass`.

## Targets

| Target | Path | Use for |
|---|---|---|
| `agents-global` | `$DSH_HOME/AGENTS.md` | a rule for every session, on every project |
| `agents-project` | `<cwd>/AGENTS.md` | a rule for this repository, shared with anyone who works in it |
| `skill` | `$DSH_HOME/skills/<pattern>/SKILL.md` | a procedure too big for one line: steps, examples, exceptions |

`agents-global` is injected into every session, so it costs context forever. A
rule earns its place there only if it is short and it prevents a real mistake.

## What the tool returns

`learning_promote` builds the rule, writes the target and settles both records
in one call. It returns:

- `path`: the exact file.
- `snippet`: the exact text that was written.
- `created`: whether the file changed. `false` means the rule was already there
  and only the records moved.
- `alreadyPresent`: the same fact, for a caller that reads only booleans.
- `state`: `applied` when it wrote, `proposed` when the call used `apply: false`.
- `review`: the date the rule is due for review.

There is no approval step. The user is not asked to accept the rule, and the
panel has no approve button.

Example for a rule applied to `~/.dsh/AGENTS.md`:

> `- Read the exit code of the test command before claiming a pass. (LRN-20261204-001, seen 3x since 2026-12-01)`

## Applying it

1. Call `learning_promote` with the entry id (or pattern) and the target.
2. Read the result. `ok: true` means the file and the records are settled.
3. `ok: false` usually means a skill file already exists with a different rule, or
   the write failed. Fix the target and retry; the promotion is still staged.
4. `apply: false` stages without writing. Apply it later with another call, or
   write the snippet yourself and record `learning_update` with `state: applied`.

A rule that fails the quality bar never reaches the file. The call returns the
reason, and the promotion is closed as `rejected`.

## Review

At the review date the promotion shows up in `learning_search({dueReview: true})`
and in the panel. Judge it on evidence, not on how tidy it looks:

- `helped`: the mistake stopped happening, or the rule caught it in time.
- `neutral`: no effect either way. Cut it, or sharpen it.
- `hurt`: it caused work that was not needed, or it fought another rule.

`learning_update` with `state: verified` and the verdict. A rule that hurt gets
removed from the file and the entry goes back to `pending` with a note, so the
next sighting starts the argument again.

## A rule worth installing

- One or two imperative lines.
- Names the trigger and the action: "Before X, do Y."
- Observable: someone else could check whether it was followed.
- No hedging. "Consider" and "try to" are not rules.

Bad: `Be careful with tests.`
Good: `Read the exit code of a test command before claiming it passed.`

Bad: `Consider verifying the API contract before the migration.`
Good: `Fetch the OpenAPI document and diff it against the client types before starting a migration.`

## Reasons a promotion gets refused

- The mistake will not repeat, or the evidence did not reach the bar.
- The rule belongs in the repository's own documentation, not in the agent's
  context.
- The rule is a duplicate of something already in `AGENTS.md`.
- The same lesson is better served by a script or a test than by prose.

Refusal is a normal outcome. Record it with `state: rejected` and the reason, and
do not reopen it without new evidence.

## When the maintenance pass applies a rule

`promotion.autoApply` is on by default, so the maintenance pass writes eligible
promotions to the global `AGENTS.md` itself. The agent can still call
`learning_promote` at any time; the pass and the tool use the same writer.

- Only `agents-global` is written by the pass. A `skill` is applied by the tool
  that proposed it, or by the judge.
- The rule must pass the bar in `lib/rules.js`: not empty, at most 320 characters,
  at most two lines, and no hedge like "consider" or "try to". A rule that fails
  is closed as `rejected` with the reason recorded in `Resolution`.
- A rule already in the file is recorded as `applied` without a second write.
  Matching ignores the provenance suffix, so a rule added by hand already counts.
- The previous file is kept beside it as `AGENTS.md.bak-<stamp>`, and only the
  newest 20 copies survive.
- `promotion.maxPerRun` caps one pass. It is the only thing bounding growth apart
  from deduplication.

The entry behind an applied rule goes to `promoted`, and the promotion to
`applied` with a review date, exactly as the tool path does. The review ritual
above is unchanged: 30 days later, judge it on evidence.

With `promotion.autoApply: false` the pass writes nothing. A promotion the judge
created stays `proposed` and the agent decides: apply it with
`learning_promote`, or close it with `state: rejected`.

## When the pass closes an entry by time

`autoResolve` is on by default and closes a pending entry that aged without
repeating. It never touches an entry a live promotion covers, and it can be
turned off with `autoResolve.enabled: false`.

The entry closes as `resolved` with `decided-by: auto-resolve` and a resolution
naming the elapsed days. That status means "this stopped costing a decision", not
"this was wrong". Two consequences for you:

- Do not present a closure by time to the user as a judgement on the lesson.
- If the same mistake happens again, log it with the same `pattern`. The entry
  returns with its count, and the evidence starts accumulating again.
