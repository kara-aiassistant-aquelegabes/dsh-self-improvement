# Entry format

One block per entry, in `LEARNINGS.md` or `ERRORS.md`. The parser is forgiving:
an unknown field is kept, a line it cannot read is kept, and a block that is
rewritten keeps every other byte of the file intact. What it cannot survive is a
missing block heading or a field folded onto two lines.

## The block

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
- Count: 3
- Tasks: 2
- First: 2026-12-01
- Last: 2026-12-04
- See also: LRN-20261128-002
- Source: user_feedback
- Quote: the runner printed FAILED and exited 1
- Session: 4f8c2a
- Related: tests/runner.test.mjs
- Tags: exit-code, ci

### Summary
Reported a passing test run while the command exited 1.

### Details
The runner prints FAILED and exits 1. I read the counts and ignored the status.

### Action
Read the exit code of the test command before saying anything passed.

### Resolution
-
```

## Fields

| Field | Meaning | Values |
|---|---|---|
| `Logged` | when the entry was written | ISO 8601 with offset |
| `Type` | what kind of lesson | `correction`, `knowledge-gap`, `best-practice`, `capability-gap`, `environment`, `tool-error` |
| `Memory` | how to use it | `lesson` (default), `directive`, `failure`, `profile`; `profile` is context and never becomes a rule |
| `Status` | where it stands | `pending`, `approved`, `resolved`, `promoted`, `wont-fix` |
| `Priority` | how much it hurt | `low`, `medium`, `high`, `critical` |
| `Area` | where it applies | free slug: `tests`, `build`, `docs`, `cli`, `deploy`, `general` |
| `Scope` | how far it reaches | `global`, or `workspace:<path>` |
| `Pattern` | recurrence key | stable slug; the same slug updates the same entry |
| `Count` | sightings | maintained by the store, not by hand |
| `Tasks` | distinct days seen | maintained by the store |
| `First`, `Last` | first and last sighting | `YYYY-MM-DD` |
| `See also` | related ids | comma separated, or empty |
| `Supersedes` | ids absorbed by a consolidation | comma separated; written by `learning_merge` |
| `Source` | where it came from | `user_feedback`, `tool_error`, `self_observation`, `threshold` |
| `Quote` | short literal evidence | one line, optional |
| `Session` | session that produced it | the host fills it; optional |
| `Related` | files | comma separated |
| `Tags` | free labels | comma separated |

Promotion blocks in `PROMOTIONS.md` carry the entry fields plus `State`,
`Target`, `Decided`, `Review` and `Verdict`. `State` runs `pending` → `proposed`
→ `approved` → `applied` → `verified`, or `rejected` at any point. A promotion for
the `agents-scoped` target also carries `Paths`, the comma-separated globs. A
promotion can also carry `Check`, one JSON dsh-ruleset bind.

Transient `<file>.lock` files may appear beside a file while it is being written. They are removed automatically; do not edit a file while its lock is present.

`Decided by` records who moved the record: the fast classifier, a model name, or
`auto-resolve` when a maintenance pass closed it by elapsed time. A closure with
`decided-by: auto-resolve` is not a judgement on the lesson.

## Identifiers

`TYPE-YYYYMMDD-NNN`: `LRN` for a learning, `ERR` for an error, `PMO` for a
promotion. The day is the local day the entry was first seen. The sequence is
allocated from the entries already on disk, so an id is never reused.

## Editing by hand

- Keep the `## [ID] type` line at the start of the block.
- Keep every field on one line. A newline inside a value breaks the block.
- Leave the file header alone. It says entries are appended below it.
- Write your own notes *below* the `<!-- end of entries -->` marker at the end of
  the file. Everything there is ignored by the parser and preserved by every
  write. A note placed between two entries is also preserved, but a note at the
  end of the last entry is not, because it looks like part of that entry's prose.
- Do not renumber `Count` or `Tasks` by hand unless you are repairing a file; the
  store recomputes them from the next sighting.

## Size

One entry is capped by `limits.maxEntryChars` (default 8000) and a file by
`limits.maxFileBytes` (default 2 MB). Both refuse the write; neither truncates.
When a file gets close to the cap, resolve or delete stale entries instead of
raising the limit.
