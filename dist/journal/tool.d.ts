/**
 * The `journal_config` tool: read or replace journal categories and indicators.
 *
 * This is the agent's path to the same validated configuration file the
 * settings page edits. It reads first when called without arguments, replaces
 * the whole list when `categories` is passed, or restores the defaults with
 * `reset: true`.
 *
 * @module dsh-self-improvement/journal/tool
 */
/** Build the journal configuration tool definition. */
export declare function journalConfigTool(deps: {
    dataDir: string;
    language: string;
}): import("@deepseek-ai/dsh-tools").ToolDefinition;
