/**
 * Configuration schema.
 *
 * The schema is the settings form: the Plugins page renders these fields, so a
 * description written here is UI copy, and every default must be good enough
 * that a bare install behaves.
 *
 * @module dsh-self-improvement/config
 */

import z from '@deepseek-ai/schemastery';

/** Phrases that usually mean the agent got something wrong. */
export const CORRECTION_PATTERNS = [
  'n[aã]o [eé] isso',
  'est[aá] errado',
  'na verdade',
  'incorreto',
  'that\'?s (not right|wrong)',
  'actually,? (it|that|the)',
  '(you\'?re|you are) wrong',
  'incorrect',
];

/** Phrases that usually mean the agent lacks a capability the user wants. */
export const CAPABILITY_PATTERNS = [
  'seria bom se',
  'voc[eê] n[aã]o consegue',
  'n[aã]o d[aá] para',
  'can you also',
  'would be nice',
  'why can\'?t you',
  'is there a way to',
];

/** Secrets that must never reach a Markdown file, whatever the model pastes. */
export const REDACT_PATTERNS = [
  '(?i)\\b(api[_-]?key|token|secret|password)\\b\\s*[:=]\\s*\\S+',
  '(?i)bearer\\s+[A-Za-z0-9._~+/=-]{8,}',
  '\\bsk-[A-Za-z0-9_-]{16,}',
  '\\bgh[pousr]_[A-Za-z0-9]{16,}',
  '\\b[A-Fa-f0-9]{40,}\\b',
];

export const Config = z.object({
  language: z
    .string()
    .default('en')
    .description(
      'Language the entries are written in: en (default), pt-BR, es, fr, de, it, ja, zh-CN, or any other code or name. The instruction reaches the model through the tool descriptions and the bundled skill, so it switches on the next turn. Pattern slugs, ids and keys stay ASCII English whatever the language.',
    )
    .volatile(),
  dataDir: z
    .string()
    .default('')
    .description('Store directory. Empty uses $DSH_HOME/self-improvement. The files are plain Markdown and can live in a synced folder or a git repository.'),
  exposeSkill: z
    .boolean()
    .default(true)
    .description('Publish the bundled skill "learning-loop" from skill/SKILL.md. Editing that file takes effect on the next catalog read. Turn this off when you keep your own copy in a skills directory.'),
  capture: z
    .object({
      enabled: z.boolean().default(true).description('Observe the session for corrections, failures and capability requests.').volatile(),
      nudge: z.boolean().default(true).description('Steer the agent at the end of a turn when a signal was seen and nothing was logged. Off keeps the capture, drops the reminder.').volatile(),
      skipPresets: z
        .array(z.string())
        .default([])
        .description('Agent presets whose sessions never get the nudge, for a chat channel where a reminder about logging a lesson is noise. Read from the session header DSH records when the session is composed. Capture and the judgment notice keep working.')
        .volatile(),
      maxPerTurn: z.number().min(0).max(5).default(1).description('Nudges allowed inside one turn.').volatile(),
      maxPerSession: z.number().min(0).max(50).default(5).description('Nudges allowed inside one session.').volatile(),
      cooldownTurns: z.number().min(0).max(50).default(1).description('Turns that must pass before another nudge in the same session.').volatile(),
      ignoreTools: z
        .array(z.string())
        .default([])
        .description('Tools whose failures are never a learning signal, for example read or glob.')
        .volatile(),
      patterns: z
        .object({
          correction: z.array(z.string()).default(CORRECTION_PATTERNS).description('Regular expressions (case-insensitive) that mark a correction.').volatile(),
          capability: z.array(z.string()).default(CAPABILITY_PATTERNS).description('Regular expressions (case-insensitive) that mark a capability request.').volatile(),
        })
        .description('What counts as a signal in the user message.'),
    })
    .description('Signal detection and the nudge.'),
  redact: z
    .object({
      enabled: z.boolean().default(true).description('Scrub secrets out of every field before it is written.'),
      patterns: z.array(z.string()).default(REDACT_PATTERNS).description('Regular expressions replaced by [redacted].'),
    })
    .description('Secret scrubbing.'),
  limits: z
    .object({
      maxEntryChars: z.number().min(200).max(100_000).default(8000).description('Characters allowed in one entry. A longer entry is refused, never truncated.'),
      maxFileBytes: z.number().min(10_000).max(50_000_000).default(2_000_000).description('Bytes allowed per store file before a write is refused.'),
    })
    .description('Size limits.'),
  promotion: z
    .object({
      mode: z
        .string()
        .default('manual')
        .description('Who settles a promotion. manual (default) keeps the proposal, the "needs you" count and the approval buttons, exactly as before. agent lets learning_promote and the judge write the rule and settle both records, and hides the approval controls. The panel has a selector for this, so it can be changed without editing the profile.')
        .volatile(),
      minCount: z.number().min(2).max(50).default(3).description('Sightings needed before a pattern becomes a promotion candidate.'),
      minTasks: z.number().min(1).max(50).default(2).description('Distinct days a pattern must be seen on.'),
      windowDays: z.number().min(1).max(365).default(30).description('Window the sightings must fall inside.'),
      reviewAfterDays: z.number().min(1).max(365).default(30).description('Days after a promotion is applied before it is due for review.'),
      autoApply: z.boolean().default(false).description('Write a promotion to the global AGENTS.md without a person approving it first. Off keeps promotion human, which is the documented default. Only the agents-global target is ever applied automatically; a skill target stays in the tool and judge path. In agent mode the tool and the judge apply regardless of this switch; it only governs the background pass.'),
      maxPerRun: z.number().min(1).max(50).default(5).description('Promotions applied automatically in one sweep. The only thing bounding how much a single sweep adds to the file.'),
      agentsFile: z.string().default('').description('Path the agents-global target writes. Empty means $DSH_HOME/AGENTS.md, resolved once and used by both automatic application and the proposal a person approves, so the two cannot name different files.'),
    })
    .description('Promotion threshold, review window and automatic application.'),
  autoResolve: z
    .object({
      enabled: z.boolean().default(false).description('Close pending entries that aged without repeating. Off keeps every entry until a person decides.'),
      afterDays: z.number().min(1).max(365).default(7).description('Days without a repeat before a single-sighting entry is closed.'),
    })
    .description('Automatic closing of entries that never repeated. A statement about elapsed time, not a verdict about the lesson.'),
  judge: z
    .object({
      enabled: z.boolean().default(true).description('Master switch for the judge. Off hides the section and refuses both the panel button and the tool.'),
      maxEntriesPerRun: z.number().min(1).max(20).default(5).description('Entries judged in one run. Each entry costs one fast call, and possibly one model call per text judge.'),
      maxOutputTokens: z.number().min(100).max(8000).default(700).description('Output cap for each text judge call.'),
      timeoutMs: z.number().min(1000).max(300000).default(30000).description('Deadline for each text judge call.'),
      maxAgentsChars: z.number().min(0).max(40000).default(4000).description('How much of AGENTS.md is sent along, so the judge can detect a rule that already exists. Zero sends none.'),
      minConfidenceToApply: z.number().min(0).max(1).default(0.7).description('Below this confidence the verdict is recorded but nothing changes in the store.'),
    })
    .description('The judge. Model choice and prompt are edited in the panel, not here.'),
  panel: z
    .object({
      refreshSeconds: z.number().min(5).max(600).default(30).description('How often the panel re-reads the store.').volatile(),
    })
    .description('Panel behaviour.'),
});

export default Config;
