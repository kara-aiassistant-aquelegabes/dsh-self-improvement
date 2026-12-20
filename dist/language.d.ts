/**
 * The language entries are written in.
 *
 * The store is a file a person reads months later, next to AGENTS.md and the
 * skills, which are written in English. A session in Portuguese that appends
 * Portuguese entries therefore produces a store nobody can search with one
 * query. The rule is the same one the skills follow: prose in English by
 * default, and the deployment can change it.
 *
 * A configured language is prose the model writes, so the plugin cannot enforce
 * it. What it can do is put the instruction where the model reads it every
 * turn: the tool description, and the skill body on invocation.
 *
 * @module dsh-self-improvement/language
 */
/** Language every entry uses when the configuration says nothing. */
export declare const DEFAULT_LANGUAGE = "en";
/**
 * Names for the codes people actually type.
 *
 * The value goes into an English sentence, so it needs a name, not a code. An
 * unknown code is used as written, which is what someone who wants Japanese and
 * types `Japanese` expects.
 */
export declare const LANGUAGE_NAMES: Readonly<Record<string, string>>;
/**
 * The configured language, normalised.
 */
export declare function languageOf(value: unknown): string;
/**
 * The name used in the instruction, for a code that may not be in the map.
 */
export declare function languageName(value: unknown): string;
/**
 * The instruction appended to every description that produces prose.
 *
 * Kept to two sentences on purpose: it lands in tool descriptions, which are
 * read on every turn, and a paragraph there costs attention the actual task
 * needs.
 */
export declare function languageDirective(value: unknown): string;
