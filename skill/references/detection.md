# Signals

A signal is a moment where the session produced knowledge that the next session
would not otherwise have. Detection is lexical and local: the plugin matches
configured phrases in the user's message and looks at whether a tool result is a
failure. No model is called, so the cost of watching is zero and the cost of
missing a signal is a lesson that never gets logged.

## Three signals

| Signal | Detected from | Log as |
|---|---|---|
| Correction | the user's message matches a correction phrase | `type: correction` |
| Capability request | the user's message matches a capability phrase | `type: capability-gap` |
| Tool failure | `tool/result` carries `isError` or an error object | `kind: error` |

Default phrases (case-insensitive regular expressions, configurable in
`capture.patterns`):

Correction: `não é isso`, `está errado`, `na verdade`, `incorreto`, `that's not
right`, `that's wrong`, `actually, it`, `actually, that`, `actually, the`,
`you're wrong`, `you are wrong`, `incorrect`.

Capability: `seria bom se`, `você não consegue`, `não dá para`, `can you also`,
`would be nice`, `why can't you`, `is there a way to`.

## What is not a signal

- "No problem", "not bad", "não, obrigado": a negation is not a correction unless
  it names something wrong.
- A tool failing because the path does not exist and you retried correctly: the
  failure taught you nothing that will repeat.
- The user asking a question the documentation answers.
- Anything a test already enforces. If the build catches it, the store does not
  need to remember it.

The plugin is deliberately blunt and the nudge is cheap to ignore. A missed
signal costs one lesson; a noisy detector costs the user's attention, which is
worse.

## The nudge

When a signal was seen and no `learning_log` call followed, the plugin steers one
short message at the end of the turn:

> Learning signal: the user corrected you ("não é isso"). Call learning_log now
> with one entry, or say in one line why this is not worth keeping.

Limits, all configurable:

- `maxPerTurn`: 1 by default. One reminder per turn.
- `maxPerSession`: 5. After that the plugin stays quiet for the session.
- `cooldownTurns`: 1. No two nudges in consecutive turns.
- `ignoreTools`: tools whose failures never count, for example `read` or `glob`.
- `capture.nudge: false` keeps detection and drops the reminder.

Answer the nudge in one of two ways: log the entry, or say in one line why the
signal is noise. Do not ignore it silently; the nudge exists because silence was
the failure.

## Tuning

If the reminders feel wrong, the fix is in the settings, not in the skill:

- Too many reminders about tool failures: add the noisy tool to `ignoreTools`.
- Too many reminders about ordinary conversation: remove a phrase from
  `capture.patterns.correction`.
- Reminders arrive too late or too often: lower `maxPerSession`, or raise
  `cooldownTurns`.
- The user wants to decide by hand: `capture.nudge: false`.

The capture still happens without the nudge: you can always log what you notice.
