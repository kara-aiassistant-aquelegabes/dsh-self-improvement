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
        .description('Content language: the language the entries are written in: en (default), pt-BR, es, fr, de, it, ja, zh-CN, or any other code or name. It does not change the panel interface, which follows the DSH locale. The instruction reaches the model through the tool descriptions and the bundled skill, so it switches on the next turn. Pattern slugs, ids and keys stay ASCII English whatever the language.')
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
        maxPerTurn: z.number().min(0).max(5).step(1).default(1).description('Nudges allowed inside one turn.').volatile(),
        maxPerSession: z.number().min(0).max(50).step(1).default(5).description('Nudges allowed inside one session.').volatile(),
        cooldownTurns: z.number().min(0).max(50).step(1).default(1).description('Turns that must pass before another nudge in the same session.').volatile(),
        ignoreTools: z
            .array(z.string())
            .default([])
            .description('Tools whose failures are never a learning signal, for example read or glob.')
            .volatile(),
        skipAgentInstructions: z
            .boolean()
            .default(true)
            .description('Never treat a reloaded AGENTS.md, skill or other instruction update as a user correction. The host marks those messages with source.kind "agent-instructions"; without this filter a phrase like "não dá para" inside an instruction file fires a false nudge.')
            .volatile(),
        repeatThreshold: z
            .number()
            .min(2)
            .max(10)
            .step(1).default(2)
            .description('How many times the same tool failure signature must repeat before the plugin nudges once with the evidence, instead of treating every failure as a new lesson.')
            .volatile(),
        patterns: z
            .object({
            correction: z.array(z.string()).default(CORRECTION_PATTERNS).description('Regular expressions (case-insensitive) that mark a correction.').volatile(),
            capability: z.array(z.string()).default(CAPABILITY_PATTERNS).description('Regular expressions (case-insensitive) that mark a capability request.').volatile(),
        })
            .description('What counts as a signal in the user message.'),
    })
        .description('Signal detection and the nudge.'),
    investigate: z
        .object({
        enabled: z
            .boolean()
            .default(false)
            .description('Start a parallel investigation agent when the same tool failure repeats, then have the judge classify the finding as fix now, needs user, or ignore. Off by default: one case costs one child agent and one judge call.')
            .volatile(),
        threshold: z
            .number()
            .min(2)
            .max(20)
            .step(1).default(3)
            .description('Failures of the same signature before one investigation starts. The capture nudge keeps its own repeatThreshold, so the two can differ.')
            .volatile(),
        maxPerSession: z
            .number()
            .min(0)
            .max(10)
            .step(1).default(2)
            .description('Investigations allowed in one session. Zero stops the investigation and keeps the nudge, without losing the rest of the block.')
            .volatile(),
        timeoutMs: z
            .number()
            .min(10000)
            .max(600000)
            .step(1).default(120000)
            .description('Deadline for one investigation, from spawn to answer. A timeout falls back to the repeated-failure nudge and is recorded as such.')
            .volatile(),
        provider: z
            .string()
            .default('')
            .description('Model provider for the investigation: the child agent runs on it and the verdict call asks it. Empty keeps the parent model for the child and the judge selection for the verdict.')
            .volatile(),
        model: z
            .string()
            .default('')
            .description('Model id for the investigation, child agent and verdict call. Empty keeps the parent model for the child and the judge selection for the verdict.')
            .volatile(),
    })
        .description('Parallel investigation of a repeated tool failure. Off by default; one child agent and one judge call per case.'),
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
            .description('Who settles a promotion. manual (default) keeps the proposal, the "needs you" count and the approval buttons, exactly as before. agent lets learning_promote and the judge write the rule and settle both records, and hides the approval controls. The settings page has a selector for this, so it can be changed without editing the profile.')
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
    recall: z
        .object({
        enabled: z.boolean().default(true).description('Add a small dynamic section to the system prompt with the lessons that match the current workspace and message. Off leaves the store available through learning_search only.').volatile(),
        maxItems: z.number().min(1).max(5).step(1).default(2).description('Lessons shown at once. Each one is one line.').volatile(),
        maxChars: z.number().min(200).max(2000).step(1).default(700).description('Character budget for the whole recall section. It is a hard cap; the section shrinks or disappears to stay under it.').volatile(),
        minScore: z.number().min(0).max(1).step(0.01).default(0.45).description('Minimum lexical match. Higher means fewer, safer suggestions; lower means more noise.').volatile(),
        skipPromoted: z.boolean().default(true).description('Do not surface a lesson that already became a rule, because AGENTS.md or the skill already carries it.').volatile(),
        maxSessionChars: z.number().min(1000).max(20000).step(1).default(4000).description('How much of the latest user message is kept for matching. The section never stores the message itself.').volatile(),
    })
        .description('Automatic recall of lessons in the system prompt.'),
    consolidate: z
        .object({
        threshold: z.number().min(0.3).max(0.95).step(0.01).default(0.55).description('Token overlap needed before two entries are shown as a duplicate group. Higher is stricter.').volatile(),
        maxClusters: z.number().min(1).max(50).step(1).default(20).description('Groups shown in one consolidation pass.').volatile(),
    })
        .description('Near-duplicate detection for the consolidation pass.'),
    scoped: z
        .object({
        enabled: z.boolean().default(true).description('Inject a rule for the files it names when the agent reads or edits one of them. Off keeps the rules on disk and stops the section.').volatile(),
        maxRules: z.number().min(1).max(5).step(1).default(3).description('Rules injected at once for a session.').volatile(),
        maxChars: z.number().min(200).max(3000).step(1).default(1200).description('Character budget for the path-scoped section.').volatile(),
    })
        .description('Rules that apply only to the files they name.'),
    ruleset: z
        .object({
        enabled: z.boolean().default(true).description('Show the last dsh-ruleset audit in the panel and allow exporting the applied rules as a policy. Off hides both; the ruleset itself is untouched.').volatile(),
        autoExport: z.boolean().default(true).description('Export the policy after a promotion is applied, so the ruleset always has the latest rules. A failure is reported, never applied as a rule change.').volatile(),
        exportOnlyChecked: z.boolean().default(true).description('Export only rules that carry a dsh-ruleset check. Semantic rules stay in the self-improvement store and prompt, out of the audit.').volatile(),
        remindAfterChange: z.boolean().default(true).description('At the end of a turn, tell the agent to run ruleset_audit when the policy is newer than the last report. Once per session; costs one turn, the audit itself is local.').volatile(),
        auditWindowHours: z.number().min(1).max(8760).step(1).default(720).description('Window used by the Re-audit button and the reminder, in hours.').volatile(),
    })
        .description('Integration with the dsh-ruleset plugin: read its report, export a policy.'),
    review: z
        .object({
        enabled: z.boolean().default(true).description('Enable the Review accepted action: manual review and the rule-review pass of the agent judge.').volatile(),
        maxPerRun: z.number().min(1).max(20).step(1).default(5).description('Rules reviewed in one agent pass. Each rule costs one model generation.').volatile(),
        includeSkill: z.boolean().default(true).description('Include promotions whose target is a skill. Off limits the review to AGENTS.md rules.').volatile(),
        autoApply: z.boolean().default(true).description('In agent mode, apply the judge decisions automatically. Off stages every recommendation for a person, even in agent mode.').volatile(),
        staleDays: z.number().min(1).max(365).step(1).default(90).description('Days without a new sighting of the source entry before the review flags a rule as stale.').volatile(),
        notifyDue: z.boolean().default(true).description('Announce rules whose review date passed, once per session, in the same notice queue as the judge and capture notices.').volatile(),
    })
        .description('Review of promotions that were already accepted or applied.'),
    autoResolve: z
        .object({
        enabled: z.boolean().default(false).description('Close pending entries that aged without repeating. Off keeps every entry until a person decides.'),
        afterDays: z.number().min(1).max(365).default(7).description('Days without a repeat before a single-sighting entry is closed.'),
    })
        .description('Automatic closing of entries that never repeated. A statement about elapsed time, not a verdict about the lesson.'),
    journal: z
        .object({
        enabled: z.boolean().default(true).description('Write a session journal after each idle interaction window. Off stops capture, timers and consolidation.').volatile(),
        idleMinutes: z.number().min(1).max(1440).step(1).default(30).description('Minutes of session inactivity after a completed turn before the journal is generated. Default 30.').volatile(),
        maxParagraphs: z.number().min(1).max(7).step(1).default(7).description('Paragraph cap across every category of one journal. Default 7.').volatile(),
        consolidateEvery: z.number().min(0).max(100).step(1).default(10).description('Unconsolidated journals needed before one consolidation run. Zero disables automatic consolidation.').volatile(),
    })
        .description('Session journaling: one small entry per idle interaction window, consolidated every N entries.'),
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
        refreshSeconds: z.number().min(5).max(600).step(1).default(30).description('How often the panel re-reads the store.').volatile(),
    })
        .description('Panel behaviour.'),
});
export default Config;
