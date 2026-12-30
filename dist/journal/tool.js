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
import { defineTool } from '@deepseek-ai/dsh-tools';
import { languageName } from '../language.js';
import { StoreError } from '../store-constants.js';
import { jsonSafe, OUTPUT } from '../tools-support.js';
import { defaultCategories, readJournalConfig, writeJournalConfig } from './config.js';
/** Build the journal configuration tool definition. */
export function journalConfigTool(deps) {
    const { dataDir, language } = deps;
    return defineTool({
        name: 'journal_config',
        description: 'Read or change the categories and indicators used by automatic session journaling. Call it with no arguments to read the current configuration. Pass `categories` to replace the whole list, or `reset: true` to restore the two default categories. Categories shape every future journal entry; read before overwriting. Each category needs a name and at least one indicator; ids are derived from names and questions when omitted. Keep ids ASCII English. ' +
            `Write category names, descriptions and indicator questions in ${languageName(language)}.`,
        parameters: {
            categories: {
                type: 'array',
                description: 'Complete replacement list of categories. Omit it to read the current configuration.',
                items: {
                    type: 'object',
                    additionalProperties: false,
                    properties: {
                        id: { type: 'string', description: 'Optional ASCII slug; derived from name when omitted.' },
                        name: { type: 'string', required: true, description: 'Display name of the category.' },
                        description: { type: 'string', description: 'Optional sentence describing what the category covers.' },
                        indicators: {
                            type: 'array',
                            required: true,
                            description: 'Questions this category answers in every journal entry. At least one.',
                            items: {
                                type: 'object',
                                additionalProperties: false,
                                properties: {
                                    id: { type: 'string', description: 'Optional ASCII slug; derived from the question when omitted.' },
                                    question: { type: 'string', required: true, description: 'Indicator question.' },
                                },
                            },
                        },
                    },
                },
            },
            reset: {
                type: 'boolean',
                description: 'Restore the default categories: tool calling and interaction summary with their three indicators.',
            },
        },
        output: OUTPUT,
        async execute(args) {
            const hasCategories = Array.isArray(args.categories);
            if (args.reset === true && hasCategories) {
                throw new StoreError('invalid', 'pass categories or reset, not both');
            }
            if (args.reset === true) {
                const config = writeJournalConfig(dataDir, { categories: defaultCategories() });
                return jsonSafe({ changed: true, reset: true, categories: config.categories });
            }
            if (hasCategories) {
                const config = writeJournalConfig(dataDir, { categories: args.categories });
                return jsonSafe({ changed: true, reset: false, categories: config.categories });
            }
            const read = readJournalConfig(dataDir);
            return jsonSafe({
                changed: false,
                reset: false,
                categories: read.config.categories,
                source: read.source,
                problem: read.problem ?? null,
            });
        },
    });
}
