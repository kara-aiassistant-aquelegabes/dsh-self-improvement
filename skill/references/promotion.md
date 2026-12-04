# Promotion

A promotion moves a lesson out of the store and into the place the agent reads
before it acts. It is the only step in this loop that changes behaviour, which is
why it needs a person.

## The threshold

A pattern becomes a candidate when all three hold:

- `Count >= minCount` (default 3 sightings)
- `Tasks >= minTasks` (default 2 distinct days)
- `Last - First <= windowDays` (default 30 days)

The store creates the promotion record itself when the third sighting lands, and
says so in the `learning_log` response. The record starts at `pending`: nobody
has proposed a rule yet.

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

## The proposal

`learning_promote` returns:

- `path`: the exact file.
- `snippet`: the exact text to write.
- `currentHash`: what the target held when the proposal was built.
- `alreadyPresent`: whether the rule is already there, so you do not add it twice.
- `requiresApproval`: always true.

Show the user this, in one block:

> I want to add a rule to `~/.dsh/AGENTS.md`:
>
> `- Read the exit code of the test command before claiming a pass. (LRN-20261204-001, seen 3x since 2026-12-01)`
>
> It fires the next time a test run fails and I am about to call it green.

Then stop. The edit happens after they answer, not before.

## Applying it

1. Re-read the target file. If its hash changed since the proposal, the file moved
   under you: rebuild the proposal instead of forcing the write.
2. Append the snippet where it belongs: under the section of `AGENTS.md` that
   covers the area, or under a `## Learned rules` heading at the end.
3. `learning_update` with `promotionId`, `state: applied`, and a note naming the
   file.
4. That sets the review date, `reviewAfterDays` (default 30) later.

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

- The user does not agree the mistake will repeat.
- The rule belongs in the repository's own documentation, not in the agent's
  context.
- The rule is a duplicate of something already in `AGENTS.md`.
- The same lesson is better served by a script or a test than by prose.

Refusal is a normal outcome. Record it with `state: rejected` and the reason, and
do not reopen it without new evidence.
