# Promotion

A promotion moves a lesson out of the store and into the place the agent reads
before it acts. It is the only step in this loop that changes behaviour, which is
why in manual mode it needs a person, and in agent mode it goes through the same
validated writer with the quality bar, the backup and the provenance.

## Memory roles

`lesson` can become a rule when the evidence carries it. `directive` is already a
required method and `failure` is a path to avoid, so both can be promoted when
the wording is concrete. `profile` is a durable fact about the user or the
environment: it is context, never a rule. `learning_promote` refuses it, and the
judge records `keep` even when the model says `promote`. Correct the role with
`learning_update` if a fact should become a lesson or a directive.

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
| `agents-scoped` | `$DSH_HOME/rules/<pattern>.md` | a rule that only applies to files matching its `paths` globs |
| `skill` | `$DSH_HOME/skills/<pattern>/SKILL.md` | a procedure too big for one line: steps, examples, exceptions |

`agents-global` is injected into every session, so it costs context forever. A
rule earns its place there only if it is short and it prevents a real mistake.

`agents-scoped` takes a `paths` list and is injected only after the agent touches
a matching file. It still has to pass the one-line bar; the file carries the
frontmatter and the rule.

A promotion can carry an optional `check`, a dsh-ruleset bind. It is what makes
the rule mechanically judgeable by that plugin; without it the rule stays
semantic and the audit reports `unknown`, never `pass`. The self-improvement
exports the applied rules to a policy only when asked, and never rewrites a YAML
policy it cannot parse.

## The proposal

In manual mode, `learning_promote` returns:

- `path`: the exact file.
- `snippet`: the exact text to write.
- `currentHash`: what the target held when the proposal was built.
- `alreadyPresent`: whether the rule is already there, so you do not add it twice.
- `requiresApproval`: true.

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
   covers the area, or under the `## Learned rules` heading the plugin itself
   uses. That heading may carry a date, `## Learned rules (applied 2026-12-12)`;
   it is still the same section, and a second heading with the same name is a
   defect, not a fresh section.
3. `learning_update` with `promotionId`, `state: applied`, and a note naming the
   file.
4. That sets the review date, `reviewAfterDays` (default 30) later.

## Agent mode

With `promotion.mode: agent`, the same `learning_promote` call writes the rule
and settles both records; there is no round trip to a person. The judge applies
the `promote` verdict it produces, and the panel hides the approval controls. The
manual code, the `/promotion` route and the approval state remain available; the
deployment is simply in the other mode.

What the tool returns in agent mode:

- `applied`: whether the file changed.
- `created`: the same fact, so a caller can tell a new rule from one already in
  the file.
- `state`: `applied`, or `proposed` when `apply: false` staged it.
- `review`: the review date.
- `requiresApproval`: false.
- `ok` and `problem`: `ok: false` means the rule could not be written; the
  promotion is still staged so the agent can retry or choose another target.

`apply: false` stages without writing, for a rule the agent wants to revisit. A
skill is written by this path and by the judge, never overwritten; an existing
skill with a different rule is refused.

In manual mode, `learning_promote` returns `requiresApproval: true` and the
sequence in "The proposal" above applies. The two modes are chosen by the
deployment, not by the agent; the panel selector writes the setting.

## Review

At the review date the promotion shows up in `learning_search({dueReview: true})`
and in the panel. Judge it on evidence, not on how tidy it looks:

- `helped`: the mistake stopped happening, or the rule caught it in time.
- `neutral`: no effect either way. Cut it, or sharpen it.
- `hurt`: it caused work that was not needed, or it fought another rule.

`learning_update` with `state: verified` and the verdict. A rule that hurt gets
removed from the file and the entry goes back to `pending` with a note, so the
next sighting starts the argument again.

The skill document generated from a promotion has `When to use`, `Rule`, `Why`,
`How to check`, `Example` and `Evidence` sections, including the quote and the
session when the source entry carries them.

The panel's **Review accepted** button is the batch version: it lists every rule
in `approved`, `applied` or `verified`, not only the due ones, and re-runs the
current bar, the duplicate check, the path check and the source-entry staleness.
Manual actions are keep, retire, revise and apply. Retire removes the line from
`AGENTS.md` or moves the skill file aside, with a backup; revise replaces the rule
and validates the bar; apply writes an approved promotion that was never written.
The agent mode runs the current judge prompt over the batch, one generation per
rule up to `review.maxPerRun`, and applies the decisions in agent mode or stages
them in manual mode. A promotion written before the `path` field existed gets its
file inferred from the target, and an unresolved project file is never guessed.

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

In agent mode the agent makes that judgement itself. Refusal is a normal outcome
in both modes. Record it with `state: rejected` and the reason, and do not reopen
it without new evidence.

## When the pass applies a rule instead of a person

With `promotion.autoApply` on, a maintenance pass writes an eligible promotion to
the global `AGENTS.md` and marks both records itself. The manual sequence above
stops applying to those promotions; the ones it does not cover are unchanged.

What the pass does, so you can explain it:

- Only `agents-global` qualifies for the background pass. A `skill` promotion is
  written by the tool or the judge in agent mode, and waits for a person in manual
  mode.
- The rule must pass the bar in `lib/rules.js`: not empty, at most 320 characters,
  at most two lines, and no hedge like "consider" or "try to". A rule that fails
  is closed as `rejected` with the reason recorded in `Resolution`.
- A rule already in the file is recorded as `applied` without a second write.
  Matching ignores the provenance suffix, so a rule you added by hand already
  counts.
- The previous file is kept beside it as `AGENTS.md.bak-<stamp>`, and only the
  newest 20 copies survive.
- `promotion.maxPerRun` caps one pass. It is the only thing bounding growth apart
  from deduplication.

The entry behind an applied rule goes to `promoted`, and the promotion to
`applied` with a review date, exactly as the manual path does. The review ritual
above is unchanged: 30 days later, judge it on evidence.

## When the pass closes an entry instead of a person

`autoResolve` closes a pending entry that aged without repeating. It is off by
default, and it never touches an entry a live promotion covers.

The entry closes as `resolved` with `decided-by: auto-resolve` and a resolution
naming the elapsed days. That status means "this stopped costing a decision", not
"this was wrong". Two consequences for you:

- Do not present a closure by time to the user as a judgement on the lesson.
- If the same mistake happens again, log it with the same `pattern`. The entry
  returns with its count, and the evidence starts accumulating again.
