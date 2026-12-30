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
export declare const CORRECTION_PATTERNS: string[];
/** Phrases that usually mean the agent lacks a capability the user wants. */
export declare const CAPABILITY_PATTERNS: string[];
/** Secrets that must never reach a Markdown file, whatever the model pastes. */
export declare const REDACT_PATTERNS: string[];
export declare const Config: z<Schemastery.ObjectS<NoInfer<{
    language: z<string, string, "volatile-defined">;
    dataDir: z<string, string, "defined">;
    exposeSkill: z<boolean, boolean, "defined">;
    capture: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        nudge: z<boolean, boolean, "volatile-defined">;
        skipPresets: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        maxPerTurn: z<number, number, "volatile-defined">;
        maxPerSession: z<number, number, "volatile-defined">;
        cooldownTurns: z<number, number, "volatile-defined">;
        ignoreTools: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        skipAgentInstructions: z<boolean, boolean, "volatile-defined">;
        repeatThreshold: z<number, number, "volatile-defined">;
        patterns: z<Schemastery.ObjectS<NoInfer<{
            correction: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
            capability: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            correction: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
            capability: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        }>>, "plain">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        nudge: z<boolean, boolean, "volatile-defined">;
        skipPresets: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        maxPerTurn: z<number, number, "volatile-defined">;
        maxPerSession: z<number, number, "volatile-defined">;
        cooldownTurns: z<number, number, "volatile-defined">;
        ignoreTools: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        skipAgentInstructions: z<boolean, boolean, "volatile-defined">;
        repeatThreshold: z<number, number, "volatile-defined">;
        patterns: z<Schemastery.ObjectS<NoInfer<{
            correction: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
            capability: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            correction: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
            capability: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        }>>, "plain">;
    }>>, "plain">;
    investigate: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        threshold: z<number, number, "volatile-defined">;
        maxPerSession: z<number, number, "volatile-defined">;
        timeoutMs: z<number, number, "volatile-defined">;
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        threshold: z<number, number, "volatile-defined">;
        maxPerSession: z<number, number, "volatile-defined">;
        timeoutMs: z<number, number, "volatile-defined">;
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
    }>>, "plain">;
    redact: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        patterns: z<string[], string[], "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        patterns: z<string[], string[], "defined">;
    }>>, "plain">;
    limits: z<Schemastery.ObjectS<NoInfer<{
        maxEntryChars: z<number, number, "defined">;
        maxFileBytes: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        maxEntryChars: z<number, number, "defined">;
        maxFileBytes: z<number, number, "defined">;
    }>>, "plain">;
    promotion: z<Schemastery.ObjectS<NoInfer<{
        mode: z<string, string, "volatile-defined">;
        minCount: z<number, number, "defined">;
        minTasks: z<number, number, "defined">;
        windowDays: z<number, number, "defined">;
        reviewAfterDays: z<number, number, "defined">;
        autoApply: z<boolean, boolean, "defined">;
        maxPerRun: z<number, number, "defined">;
        agentsFile: z<string, string, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        mode: z<string, string, "volatile-defined">;
        minCount: z<number, number, "defined">;
        minTasks: z<number, number, "defined">;
        windowDays: z<number, number, "defined">;
        reviewAfterDays: z<number, number, "defined">;
        autoApply: z<boolean, boolean, "defined">;
        maxPerRun: z<number, number, "defined">;
        agentsFile: z<string, string, "defined">;
    }>>, "plain">;
    recall: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxItems: z<number, number, "volatile-defined">;
        maxChars: z<number, number, "volatile-defined">;
        minScore: z<number, number, "volatile-defined">;
        skipPromoted: z<boolean, boolean, "volatile-defined">;
        maxSessionChars: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxItems: z<number, number, "volatile-defined">;
        maxChars: z<number, number, "volatile-defined">;
        minScore: z<number, number, "volatile-defined">;
        skipPromoted: z<boolean, boolean, "volatile-defined">;
        maxSessionChars: z<number, number, "volatile-defined">;
    }>>, "plain">;
    consolidate: z<Schemastery.ObjectS<NoInfer<{
        threshold: z<number, number, "volatile-defined">;
        maxClusters: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        threshold: z<number, number, "volatile-defined">;
        maxClusters: z<number, number, "volatile-defined">;
    }>>, "plain">;
    scoped: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxRules: z<number, number, "volatile-defined">;
        maxChars: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxRules: z<number, number, "volatile-defined">;
        maxChars: z<number, number, "volatile-defined">;
    }>>, "plain">;
    ruleset: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        autoExport: z<boolean, boolean, "volatile-defined">;
        exportOnlyChecked: z<boolean, boolean, "volatile-defined">;
        remindAfterChange: z<boolean, boolean, "volatile-defined">;
        auditWindowHours: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        autoExport: z<boolean, boolean, "volatile-defined">;
        exportOnlyChecked: z<boolean, boolean, "volatile-defined">;
        remindAfterChange: z<boolean, boolean, "volatile-defined">;
        auditWindowHours: z<number, number, "volatile-defined">;
    }>>, "plain">;
    review: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxPerRun: z<number, number, "volatile-defined">;
        includeSkill: z<boolean, boolean, "volatile-defined">;
        autoApply: z<boolean, boolean, "volatile-defined">;
        staleDays: z<number, number, "volatile-defined">;
        notifyDue: z<boolean, boolean, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxPerRun: z<number, number, "volatile-defined">;
        includeSkill: z<boolean, boolean, "volatile-defined">;
        autoApply: z<boolean, boolean, "volatile-defined">;
        staleDays: z<number, number, "volatile-defined">;
        notifyDue: z<boolean, boolean, "volatile-defined">;
    }>>, "plain">;
    autoResolve: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        afterDays: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        afterDays: z<number, number, "defined">;
    }>>, "plain">;
    journal: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        idleMinutes: z<number, number, "volatile-defined">;
        maxParagraphs: z<number, number, "volatile-defined">;
        consolidateEvery: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        idleMinutes: z<number, number, "volatile-defined">;
        maxParagraphs: z<number, number, "volatile-defined">;
        consolidateEvery: z<number, number, "volatile-defined">;
    }>>, "plain">;
    judge: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        maxEntriesPerRun: z<number, number, "defined">;
        maxOutputTokens: z<number, number, "defined">;
        timeoutMs: z<number, number, "defined">;
        maxAgentsChars: z<number, number, "defined">;
        minConfidenceToApply: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        maxEntriesPerRun: z<number, number, "defined">;
        maxOutputTokens: z<number, number, "defined">;
        timeoutMs: z<number, number, "defined">;
        maxAgentsChars: z<number, number, "defined">;
        minConfidenceToApply: z<number, number, "defined">;
    }>>, "plain">;
    panel: z<Schemastery.ObjectS<NoInfer<{
        refreshSeconds: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        refreshSeconds: z<number, number, "volatile-defined">;
    }>>, "plain">;
}>>, Schemastery.ObjectT<NoInfer<{
    language: z<string, string, "volatile-defined">;
    dataDir: z<string, string, "defined">;
    exposeSkill: z<boolean, boolean, "defined">;
    capture: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        nudge: z<boolean, boolean, "volatile-defined">;
        skipPresets: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        maxPerTurn: z<number, number, "volatile-defined">;
        maxPerSession: z<number, number, "volatile-defined">;
        cooldownTurns: z<number, number, "volatile-defined">;
        ignoreTools: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        skipAgentInstructions: z<boolean, boolean, "volatile-defined">;
        repeatThreshold: z<number, number, "volatile-defined">;
        patterns: z<Schemastery.ObjectS<NoInfer<{
            correction: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
            capability: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            correction: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
            capability: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        }>>, "plain">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        nudge: z<boolean, boolean, "volatile-defined">;
        skipPresets: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        maxPerTurn: z<number, number, "volatile-defined">;
        maxPerSession: z<number, number, "volatile-defined">;
        cooldownTurns: z<number, number, "volatile-defined">;
        ignoreTools: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        skipAgentInstructions: z<boolean, boolean, "volatile-defined">;
        repeatThreshold: z<number, number, "volatile-defined">;
        patterns: z<Schemastery.ObjectS<NoInfer<{
            correction: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
            capability: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            correction: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
            capability: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
        }>>, "plain">;
    }>>, "plain">;
    investigate: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        threshold: z<number, number, "volatile-defined">;
        maxPerSession: z<number, number, "volatile-defined">;
        timeoutMs: z<number, number, "volatile-defined">;
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        threshold: z<number, number, "volatile-defined">;
        maxPerSession: z<number, number, "volatile-defined">;
        timeoutMs: z<number, number, "volatile-defined">;
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
    }>>, "plain">;
    redact: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        patterns: z<string[], string[], "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        patterns: z<string[], string[], "defined">;
    }>>, "plain">;
    limits: z<Schemastery.ObjectS<NoInfer<{
        maxEntryChars: z<number, number, "defined">;
        maxFileBytes: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        maxEntryChars: z<number, number, "defined">;
        maxFileBytes: z<number, number, "defined">;
    }>>, "plain">;
    promotion: z<Schemastery.ObjectS<NoInfer<{
        mode: z<string, string, "volatile-defined">;
        minCount: z<number, number, "defined">;
        minTasks: z<number, number, "defined">;
        windowDays: z<number, number, "defined">;
        reviewAfterDays: z<number, number, "defined">;
        autoApply: z<boolean, boolean, "defined">;
        maxPerRun: z<number, number, "defined">;
        agentsFile: z<string, string, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        mode: z<string, string, "volatile-defined">;
        minCount: z<number, number, "defined">;
        minTasks: z<number, number, "defined">;
        windowDays: z<number, number, "defined">;
        reviewAfterDays: z<number, number, "defined">;
        autoApply: z<boolean, boolean, "defined">;
        maxPerRun: z<number, number, "defined">;
        agentsFile: z<string, string, "defined">;
    }>>, "plain">;
    recall: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxItems: z<number, number, "volatile-defined">;
        maxChars: z<number, number, "volatile-defined">;
        minScore: z<number, number, "volatile-defined">;
        skipPromoted: z<boolean, boolean, "volatile-defined">;
        maxSessionChars: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxItems: z<number, number, "volatile-defined">;
        maxChars: z<number, number, "volatile-defined">;
        minScore: z<number, number, "volatile-defined">;
        skipPromoted: z<boolean, boolean, "volatile-defined">;
        maxSessionChars: z<number, number, "volatile-defined">;
    }>>, "plain">;
    consolidate: z<Schemastery.ObjectS<NoInfer<{
        threshold: z<number, number, "volatile-defined">;
        maxClusters: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        threshold: z<number, number, "volatile-defined">;
        maxClusters: z<number, number, "volatile-defined">;
    }>>, "plain">;
    scoped: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxRules: z<number, number, "volatile-defined">;
        maxChars: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxRules: z<number, number, "volatile-defined">;
        maxChars: z<number, number, "volatile-defined">;
    }>>, "plain">;
    ruleset: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        autoExport: z<boolean, boolean, "volatile-defined">;
        exportOnlyChecked: z<boolean, boolean, "volatile-defined">;
        remindAfterChange: z<boolean, boolean, "volatile-defined">;
        auditWindowHours: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        autoExport: z<boolean, boolean, "volatile-defined">;
        exportOnlyChecked: z<boolean, boolean, "volatile-defined">;
        remindAfterChange: z<boolean, boolean, "volatile-defined">;
        auditWindowHours: z<number, number, "volatile-defined">;
    }>>, "plain">;
    review: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxPerRun: z<number, number, "volatile-defined">;
        includeSkill: z<boolean, boolean, "volatile-defined">;
        autoApply: z<boolean, boolean, "volatile-defined">;
        staleDays: z<number, number, "volatile-defined">;
        notifyDue: z<boolean, boolean, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxPerRun: z<number, number, "volatile-defined">;
        includeSkill: z<boolean, boolean, "volatile-defined">;
        autoApply: z<boolean, boolean, "volatile-defined">;
        staleDays: z<number, number, "volatile-defined">;
        notifyDue: z<boolean, boolean, "volatile-defined">;
    }>>, "plain">;
    autoResolve: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        afterDays: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        afterDays: z<number, number, "defined">;
    }>>, "plain">;
    journal: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        idleMinutes: z<number, number, "volatile-defined">;
        maxParagraphs: z<number, number, "volatile-defined">;
        consolidateEvery: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        idleMinutes: z<number, number, "volatile-defined">;
        maxParagraphs: z<number, number, "volatile-defined">;
        consolidateEvery: z<number, number, "volatile-defined">;
    }>>, "plain">;
    judge: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        maxEntriesPerRun: z<number, number, "defined">;
        maxOutputTokens: z<number, number, "defined">;
        timeoutMs: z<number, number, "defined">;
        maxAgentsChars: z<number, number, "defined">;
        minConfidenceToApply: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        maxEntriesPerRun: z<number, number, "defined">;
        maxOutputTokens: z<number, number, "defined">;
        timeoutMs: z<number, number, "defined">;
        maxAgentsChars: z<number, number, "defined">;
        minConfidenceToApply: z<number, number, "defined">;
    }>>, "plain">;
    panel: z<Schemastery.ObjectS<NoInfer<{
        refreshSeconds: z<number, number, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        refreshSeconds: z<number, number, "volatile-defined">;
    }>>, "plain">;
}>>, "plain">;
export default Config;
