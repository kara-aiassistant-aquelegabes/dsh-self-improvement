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
import type { JournalCategory, JournalConfigFile, JournalConfigRead, JournalConfigValidation } from './types.js';
/** File name inside the journal data directory. */
export declare const JOURNAL_CONFIG_FILE = "journal-categories.json";
/** The categories a fresh deployment starts with. */
export declare const DEFAULT_CATEGORIES: JournalCategory[];
/** Optional categories a user or the agent can add; none is active by default. */
export declare const SUGGESTED_CATEGORIES: JournalCategory[];
/** A deep copy of the default categories. */
export declare function defaultCategories(): JournalCategory[];
/** The default config file shape. */
export declare function defaultConfig(): JournalConfigFile;
/**
 * Validate and normalize a category list.
 *
 * Accepts either `{ categories: [...] }` or a bare array, returns the stored
 * shape with ASCII ids and trimmed text, or the first concrete problem.
 */
export declare function validateJournalConfig(input: unknown): JournalConfigValidation;
/** Read and validate the journal configuration, falling back to defaults. */
export declare function readJournalConfig(dir: string): JournalConfigRead;
/** Write a validated journal configuration, keeping a backup of the previous one. */
export declare function writeJournalConfig(dir: string, input: unknown): JournalConfigFile;
