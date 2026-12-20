/**
 * Learning store parser and renderer.
 *
 * The store is Markdown a person can open, grep and edit. That means the parser
 * cannot be strict: a hand edit that leaves an unknown line, an unexpected
 * field or a truncated block must not destroy the file. Every block keeps its
 * exact source text (`raw`), and only a block that is deliberately rewritten is
 * rendered again. Untouched blocks are re-emitted byte for byte, so a panel edit
 * to one entry cannot reformat the other ninety.
 *
 * Block grammar:
 *
 *   ## [LRN-20261204-001] correction      <- id and type
 *                                        <- blank line
 *   - Key: value                          <- fields, one per line
 *   ...
 *                                        <- blank line
 *   ### Summary
 *   text until the next heading
 *
 * @module dsh-self-improvement/parse
 */
import type { ParsedBlock } from './types.js';
/** Entry ids look like LRN-20261204-001 or ERR-20261204-A3F. */
export declare const ID_PATTERN: RegExp;
/**
 * Marker that separates the entries from anything a person appended after them.
 *
 * Without it, text at the end of the file is indistinguishable from the last
 * entry's prose, and removing that entry would take the note with it. The
 * plugin writes the marker and keeps it at the bottom; a note added below it
 * survives every edit.
 */
export declare const TRAILER = "<!-- end of entries -->";
/** Canonical field order: what a rendered entry prints, top to bottom. */
export declare const FIELD_ORDER: string[];
/** Also "see also", "See  Also" and "see_also". */
export declare function normalizeFieldName(name: string): string;
/** Canonical section names, in render order. */
export declare const SECTION_ORDER: string[];
/** A value the store renders for "nothing here". */
export declare const EMPTY = "\u2014";
/** A whole document split into preamble, blocks and trailing text. */
export interface ParsedDocument {
    preamble: string;
    blocks: ParsedBlock[];
    trailing: string;
}
/**
 * Split a whole document into its preamble and its blocks.
 */
export declare function parseDocument(text: string): ParsedDocument;
/**
 * Parse one block.
 *
 * Unknown lines are kept in `extra` so a rewrite can put them back instead of
 * silently dropping a field the user added by hand.
 */
export declare function parseBlock(raw: string): ParsedBlock;
/**
 * Build the canonical text for one entry.
 */
export declare function renderEntry(entry: ParsedBlock): string;
/**
 * Replace one block inside a document, leaving every other byte alone.
 */
export declare function replaceBlock(text: string, id: string, rendered: string): string | null;
/**
 * Remove one block, keeping the rest of the file intact.
 */
export declare function removeBlock(text: string, id: string): string | null;
/**
 * The header a fresh store file starts with.
 */
export declare function fileHeader(title: string, purpose: string): string;
