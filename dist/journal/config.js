/**
 * Journal categories and indicators.
 *
 * The working configuration lives in `journal-categories.json`, not in the profile
 * patch, because it is a structured list edited both by the settings page and
 * by the agent's `journal_config` tool. The file is validated on every read
 * and write; an absent or corrupt file falls back to the default two
 * categories with a problem string instead of breaking the plugin.
 *
 * @module dsh-self-improvement/journal/config
 */
import fs from 'node:fs';
import path from 'node:path';
import { LockError, withLock } from '../lock.js';
import { LIMITS } from '../config-loader.js';
import { StoreError, slug } from '../store-constants.js';
import { backupFile, errorMessage, isRecord, readJson, writeAtomic } from './files.js';
/** File name inside the journal data directory. */
export const JOURNAL_CONFIG_FILE = 'journal-categories.json';
/** The three indicators every default category answers. */
function baseIndicators() {
    return [
        { id: 'what-could-be-improved', question: 'What could be improved?' },
        { id: 'is-it-a-tool-we-maintain', question: 'Is it a tool we maintain?' },
        { id: 'can-we-open-an-issue', question: 'Can we open an issue?' },
    ];
}
/** The categories a fresh deployment starts with. */
export const DEFAULT_CATEGORIES = [
    {
        id: 'tool-calling',
        name: 'Tool calling',
        description: 'How tools were chosen, called and handled.',
        indicators: baseIndicators(),
    },
    {
        id: 'interaction-summary',
        name: 'Interaction summary',
        description: 'What the user asked, what was delivered and where the friction was.',
        indicators: baseIndicators(),
    },
];
/** Optional categories a user or the agent can add; none is active by default. */
export const SUGGESTED_CATEGORIES = [
    {
        id: 'context-and-recall',
        name: 'Context and recall',
        description: 'How context, remembered lessons and rules helped or hurt.',
        indicators: [
            ...baseIndicators(),
            { id: 'did-recall-help', question: 'Did a recalled lesson or rule help, hurt, or stay unused?' },
            { id: 'what-context-was-missing', question: 'What context was missing, stale, or wasted?' },
        ],
    },
    {
        id: 'permissions-and-safety',
        name: 'Permissions and safety',
        description: 'Approvals, risk gates, sandboxes and secret handling.',
        indicators: [
            ...baseIndicators(),
            { id: 'which-boundary-caused-friction', question: 'Which approval or safety boundary caused friction?' },
            { id: 'was-anything-risky-attempted', question: 'Was anything risky attempted?' },
        ],
    },
    {
        id: 'cost-and-latency',
        name: 'Cost and latency',
        description: 'Slow or expensive calls and tools.',
        indicators: [
            ...baseIndicators(),
            { id: 'which-call-was-slow', question: 'Which call or tool was slow or expensive?' },
            { id: 'what-could-have-avoided-it', question: 'What could have avoided it?' },
        ],
    },
    {
        id: 'documentation-and-conventions',
        name: 'Documentation and conventions',
        description: 'Missing or stale docs, skills and project conventions.',
        indicators: [
            ...baseIndicators(),
            { id: 'which-document-was-stale', question: 'Which document, skill or convention was missing or stale?' },
            { id: 'which-file-should-change', question: 'Which file should change?' },
        ],
    },
    {
        id: 'user-experience',
        name: 'User experience',
        description: 'Clarity, language, formatting and length of the answer.',
        indicators: [
            ...baseIndicators(),
            { id: 'was-the-answer-clear', question: 'Was the answer clear, concise and in the right language?' },
            { id: 'what-would-have-made-it-better', question: 'What would have made it better?' },
        ],
    },
];
/** A deep copy of the default categories. */
export function defaultCategories() {
    return structuredClone(DEFAULT_CATEGORIES);
}
/** The default config file shape. */
export function defaultConfig() {
    return { version: 1, categories: defaultCategories() };
}
/** Trimmed text of an unknown value. */
function text(value) {
    return typeof value === 'string' ? value.trim() : '';
}
/** Validate a category id, deriving one from the name when absent. */
function categoryId(raw, name) {
    const value = slug(text(raw).length > 0 ? raw : name, 40);
    return value;
}
/** Validate one indicator list for a category. */
function validateIndicators(raw, where) {
    if (!Array.isArray(raw) || raw.length === 0)
        return `${where} needs at least one indicator`;
    if (raw.length > LIMITS.journal.maxIndicators)
        return `${where} allows at most ${LIMITS.journal.maxIndicators} indicators`;
    const out = [];
    const seen = new Set();
    for (const item of raw) {
        if (!isRecord(item))
            return `${where} has an indicator that is not an object`;
        const question = text(item.question);
        if (question.length === 0)
            return `${where} has an indicator without a question`;
        if (question.length > 200)
            return `${where} has an indicator question over 200 characters`;
        const id = slug(text(item.id).length > 0 ? item.id : question, 40);
        if (id.length === 0)
            return `${where} has an indicator whose id is empty`;
        if (seen.has(id))
            return `${where} repeats indicator id "${id}"`;
        seen.add(id);
        out.push({ id, question });
    }
    return out;
}
/**
 * Validate and normalize a category list.
 *
 * Accepts either `{ categories: [...] }` or a bare array, returns the stored
 * shape with ASCII ids and trimmed text, or the first concrete problem.
 */
export function validateJournalConfig(input) {
    const root = Array.isArray(input) ? input : isRecord(input) ? input.categories : undefined;
    if (isRecord(input) && input.version !== undefined && input.version !== 1) {
        return { ok: false, problem: `journal config version must be 1` };
    }
    if (!Array.isArray(root))
        return { ok: false, problem: 'categories must be a list' };
    if (root.length === 0)
        return { ok: false, problem: 'journal config needs at least one category' };
    if (root.length > LIMITS.journal.maxCategories) {
        return { ok: false, problem: `journal config allows at most ${LIMITS.journal.maxCategories} categories` };
    }
    const categories = [];
    const seen = new Set();
    for (let index = 0; index < root.length; index += 1) {
        const raw = root[index];
        if (!isRecord(raw))
            return { ok: false, problem: `category ${index + 1} must be an object` };
        const name = text(raw.name);
        if (name.length === 0)
            return { ok: false, problem: `category ${index + 1} needs a name` };
        if (name.length > 80)
            return { ok: false, problem: `category ${index + 1} name is over 80 characters` };
        const id = categoryId(raw.id, name);
        if (id.length === 0)
            return { ok: false, problem: `category ${index + 1} needs an id` };
        if (seen.has(id))
            return { ok: false, problem: `journal config repeats category id "${id}"` };
        seen.add(id);
        const description = text(raw.description);
        if (description.length > 300)
            return { ok: false, problem: `category "${id}" description is over 300 characters` };
        const indicators = validateIndicators(raw.indicators, `category "${id}"`);
        if (typeof indicators === 'string')
            return { ok: false, problem: indicators };
        categories.push({ id, name, ...(description.length > 0 ? { description } : {}), indicators });
    }
    return { ok: true, value: { version: 1, categories } };
}
/** Read and validate the journal configuration, falling back to defaults. */
export function readJournalConfig(dir) {
    const file = path.join(dir, JOURNAL_CONFIG_FILE);
    const parsed = readJson(file);
    if (parsed.problem !== undefined) {
        return { config: defaultConfig(), problem: parsed.problem, source: 'defaults' };
    }
    if (parsed.value === undefined)
        return { config: defaultConfig(), source: 'defaults' };
    const checked = validateJournalConfig(parsed.value);
    if (!checked.ok)
        return { config: defaultConfig(), problem: checked.problem, source: 'defaults' };
    return { config: checked.value, source: 'file' };
}
/** Write a validated journal configuration, keeping a backup of the previous one. */
export function writeJournalConfig(dir, input) {
    const checked = validateJournalConfig(input);
    if (!checked.ok)
        throw new StoreError('invalid', checked.problem);
    const file = path.join(dir, JOURNAL_CONFIG_FILE);
    try {
        return withLock(path.join(dir, '.journal-config.lock'), () => {
            if (fs.existsSync(file))
                backupFile(file, path.join(dir, 'backups'));
            writeAtomic(file, `${JSON.stringify(checked.value, null, 2)}\n`);
            return checked.value;
        });
    }
    catch (error) {
        if (error instanceof LockError)
            throw new StoreError('busy', error.message);
        throw error instanceof StoreError ? error : new StoreError('invalid', errorMessage(error));
    }
}
