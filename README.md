# dsh-self-improvement

A self-improvement loop for an agent running on the DeepSeek Harness: the agent
writes down what a session taught it, the store notices when a lesson repeats,
and a repeating lesson becomes a rule only after a person approves it.

Two artifacts in one package:

- **Skill `learning-loop`**: when to capture, how to deduplicate, how a pattern is
  promoted, and what not to log.
- **Plugin `dsh-self-improvement`**: the store, four tools, a local signal
  detector, a promotion ledger and a panel in the Web UI.

Nothing leaves the machine. There is no telemetry, no network call and no second
model: the only cost is the tool call the agent makes to log something.

## Why this shape

An agent that cannot remember repeats itself. The usual answers are a vector
store (unreadable, unauditable, invisible to the person paying for the tokens) or
a longer system prompt (which nobody maintains). This one is a directory of
Markdown files:

- readable by a person with `cat`, editable with any editor, diffable in git;
- greppable by the agent when it needs a specific lesson;
- small enough that a human can audit every rule that reached `AGENTS.md`.

The loop is the one that shows up in every serious write-up of self-improving
agents, cut to what a local harness can actually verify:

1. **Evidence**: something happened and was wrong.
2. **Reflection**: what is the rule that prevents it.
3. **Verification**: does the pattern repeat, across more than one day, inside a
   window.
4. **Activation**: a person approves the rule before it enters the context.

Steps 1 and 2 are the agent's job. Step 3 is arithmetic in the plugin. Step 4 is
deliberately human, because the failure mode of automatic activation is a
`AGENTS.md` full of plausible-sounding rules nobody checked.

## Install

The package is both an npm-style bundle and a skill. Installing the bundle gives
you both.

### From the Web UI

Sidebar **Plugins**, install from a GitHub repository:

```
github:kara-aiassistant-aquelegabes/dsh-self-improvement
```

### With the plugin manager tool

```jsonc
plugin_manager({ action: "install_bundle", target: "github:kara-aiassistant-aquelegabes/dsh-self-improvement" })
```

### Manually, into a profile

```sh
dsh plugin --profile web add github:kara-aiassistant-aquelegabes/dsh-self-improvement
```

then add `"dsh-self-improvement"` to `dsh.profile.bundles` in that profile's
`package.json` and restart DSH. A new bundle is read at boot; the profile patch
alone does not mount it.

### The skill without the plugin

Copy `skill/` into your skills directory:

```sh
cp -r skill ~/.dsh/skills/learning-loop
```

The skill then works with no plugin, and the store is whatever you keep by hand.
Some of the tool references will not resolve; the format and the promotion rules
still apply.

## What you get

### The panel

A sidebar entry (**Learnings**) with counters, filters, in-place editing, delete,
approve, reject and review. It reads the store files on every refresh, so a hand
edit shows up there too, and every write goes through the store, which keeps a
backup of the previous file.

### The tools

| Tool | Use it when |
|---|---|
| `learning_log` | something was learned: a correction, a failure, a missing capability, a discovered convention |
| `learning_search` | before working in an area with past lessons, or when the user asks what was learned |
| `learning_update` | an entry needs fixing or resolving, or a promotion changes state |
| `learning_promote` | a pattern crossed the threshold, or the user asks to make something a rule |

### The nudge

The plugin watches the session for three signals: the user correcting the agent,
the user asking for a capability that does not exist, and a tool call failing. It
does this lexically, in-process, with no model call. When a signal was seen and
nothing was logged, it steers one short message at the end of the turn.

Defaults: one nudge per turn, five per session, no two in consecutive turns. All
configurable, and `capture.nudge: false` turns the reminder off without losing
the detection.

The nudge is a user message, not a string: `agent.steer` writes it straight into
the durable inbox log, and the log reader refuses anything in a splice that is
not a message object. A string there does not fail loudly, it makes the session
unreadable on its next load. Version 0.1.2 shipped that mistake; 0.1.3 fixes it
and `scripts/repair-session-log.mjs` repairs the sessions it already wrote.

### Repairing a session written by 0.1.2

If the Web UI answers `Failed to load history: stored session ... is corrupt` for
a session that ran with 0.1.2, the log holds one or more string nudges. Repair it
in place, with a backup of the original:

```sh
node scripts/repair-session-log.mjs "$DSH_HOME/sessions/<workspace>/session-<id>/session.v4.jsonl.zstd" --write
```

Without `--write` it only reports. The script keeps every event and every `seq`,
replaces each string with the message the plugin meant to send, and validates the
result with the harness's own reader when it can find it (`--dsh-root`).

### Language

Entries are written in English by default, the same language `AGENTS.md` and the
skills use, whatever language the conversation is in. The store outlives the
session and lands next to those files; a store with two languages cannot be
searched with one query.

The setting is `language` (`en` by default, then `pt-BR`, `es`, `fr`, `de`, `it`,
`ja`, `zh-CN`, or any other code or plain name). The plugin appends the
instruction to the descriptions of `learning_log`, `learning_update` and
`learning_promote`, and to the body of the bundled skill. A tool description is
fixed when the tool is registered, so a change swaps the four registrations on
the next turn boundary. Pattern slugs, ids, keys and tags stay ASCII English in
every language.

The panel does not translate entries; the language decides what the model writes
from now on, not what is already in the files.

### The skill

`learning-loop` is published as a skill provider, reading `skill/SKILL.md` from
disk on every catalog read. Edit that file and the next turn uses the new
version. A project copy of the same name still wins.

## The loop in practice

```
user corrects you
  → learning_log({type: "correction", pattern: "verify-exit-code-before-claiming-tests-pass", ...})
  → same pattern next week: count 2, same entry, no duplicate
  → third sighting on a second day: the store creates a PMO- proposal
  → learning_promote → a snippet, a path, a hash
  → you show it, the user approves
  → you write the snippet into AGENTS.md, then mark the promotion applied
  → 30 days later it is due for review: helped, neutral or hurt
```

## The store

```
$DSH_HOME/self-improvement/
├── LEARNINGS.md      # LRN- entries: corrections, gaps, conventions, capabilities
├── ERRORS.md         # ERR- entries: tool and command failures
├── PROMOTIONS.md     # PMO- ledger: what was promoted, where, and how it went
├── index.json        # plugin cache, safe to delete
└── backups/          # previous file versions, last 20 per file
```

Entries are blocks:

```markdown
## [LRN-20261204-001] correction

- Logged: 2026-12-04T13:20:00-03:00
- Type: correction
- Status: pending
- Priority: high
- Area: tests
- Scope: global
- Pattern: verify-exit-code-before-claiming-tests-pass
- Count: 1
- Tasks: 1
- First: 2026-12-04
- Last: 2026-12-04

### Summary
Reported a passing test run while the command exited 1.

### Details
The runner prints FAILED and exits 1.

### Action
Read the exit code of the test command before saying anything passed.
```

Full field list: [`skill/references/entry-format.md`](skill/references/entry-format.md).

Anything you write below the `<!-- end of entries -->` marker at the bottom of
each file is preserved and ignored, which is the safe place for your own notes.

## Configuration

All defaults are in `lib/config.js`. The language has a picker in this plugin's
own panel, because the Plugins page never opens a configuration surface for this
bundle: the plugin manager makes a component row clickable only when the bundle
registers a `plugins.row.config` slot, and hands the form model to that slot.

The rest of the live fields (`capture`, `panel.refreshSeconds`) are volatile in
the schema, so the settings service knows about them, but they have no control in
the UI yet. Everything the plugin reads when it mounts belongs in the profile
patch (`config:` under the `self-improvement` entry) and applies on the next
reload: `dataDir`, `exposeSkill`, `redact`, `limits` and `promotion`.

| Field | Default | Meaning |
|---|---|---|
| `language` | `en` | language every entry is written in |
| `dataDir` | `$DSH_HOME/self-improvement` | where the Markdown lives |
| `exposeSkill` | `true` | publish `skill/SKILL.md` as the `learning-loop` skill |
| `capture.enabled` | `true` | watch the session for signals |
| `capture.nudge` | `true` | steer the agent when a signal went unlogged |
| `capture.maxPerTurn` | `1` | nudges in one turn |
| `capture.maxPerSession` | `5` | nudges in one session |
| `capture.cooldownTurns` | `1` | turns between nudges |
| `capture.ignoreTools` | `[]` | tools whose failures never count |
| `capture.patterns` | PT/EN phrase lists | what counts as a correction or a capability request |
| `redact.enabled` | `true` | scrub secrets before writing |
| `redact.patterns` | key/token/Bearer/`sk-`/`ghp_`/long hex | what gets replaced with `[redacted]` |
| `limits.maxEntryChars` | `8000` | one entry, refused above this, never truncated |
| `limits.maxFileBytes` | `2000000` | one file |
| `promotion.minCount` | `3` | sightings needed |
| `promotion.minTasks` | `2` | distinct days needed |
| `promotion.windowDays` | `30` | window the sightings must fall inside |
| `promotion.reviewAfterDays` | `30` | when an applied rule is due for review |
| `panel.refreshSeconds` | `30` | panel rescan interval |

## Privacy

- The store is local Markdown. Nothing is uploaded, and the plugin has no network
  code.
- Obvious secrets are replaced with `[redacted]` before text reaches a file, but
  the scrubber is a net, not a guarantee: the agent is also told not to log
  secrets.
- The panel route is same-origin only, accepts no file path from the browser, and
  caps request bodies at 64 KB.
- The store may contain private context from your sessions. If you copy it
  somewhere, treat it like a log file, not like documentation.

## Limits

- The recurrence counters are only as good as the `pattern` slug. A different
  slug each time means no promotion, ever.
- `Tasks` counts distinct days, which is a proxy for distinct occasions. Three
  sightings in one afternoon count as one day.
- Two harness instances writing the same store at once can lose one write; the
  write is atomic per file, the read-modify-write is not locked across processes.
- Approving in the panel marks the promotion `approved`; the snippet is applied by
  the agent on the next session. The panel does not edit `AGENTS.md` itself.
- The bundled skill is a suggestion, not a cage: a project-level skill with the
  same name takes precedence.

## Development

```sh
npm test        # node --test, no dependencies to install beyond the peer packages
```

Layout:

```
lib/index.js      Config, apply, signal listener, nudge
lib/store.js      parse/serialize, recurrence, atomic writes, backups, limits
lib/parse.js      block grammar, surgical edits
lib/promote.js    target resolution, rule validation, snippets
lib/tools.js      the four model-callable tools
lib/route.js      panel HTTP surface
lib/provider.js   the skill, read from disk
client.js         the panel
skill/            the skill and its references
scripts/          repair-session-log.mjs: fix logs written by 0.1.2
```

## Releases

Every release is an annotated tag `v<version>` plus a GitHub Release whose notes
come from `CHANGELOG.md`. A profile pins `github:owner/repo#v<version>`, so the
code that runs is a named release rather than whatever the branch held at install
time.

```sh
git tag -a v0.1.7 -m "v0.1.7"
git push origin v0.1.7
```

## License

MIT. See [LICENSE](LICENSE).
