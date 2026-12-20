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
/** Entry ids look like LRN-20261204-001 or ERR-20261204-A3F. */
export const ID_PATTERN = /^[A-Z]{3}-\d{8}-[A-Z0-9]{3}$/;
/**
 * Marker that separates the entries from anything a person appended after them.
 *
 * Without it, text at the end of the file is indistinguishable from the last
 * entry's prose, and removing that entry would take the note with it. The
 * plugin writes the marker and keeps it at the bottom; a note added below it
 * survives every edit.
 */
export const TRAILER = '<!-- end of entries -->';
/** A block starts with the id line at column zero. */
const BLOCK_START = /^## \[([^\]]+)\]\s*(\S+)\s*$/;
const SECTION_START = /^###\s+(.+?)\s*$/;
const FIELD_LINE = /^-\s+([^:]+):\s*(.*)$/;
/** Canonical field order: what a rendered entry prints, top to bottom. */
export const FIELD_ORDER = [
    'logged',
    'type',
    'memory',
    'status',
    'priority',
    'area',
    'scope',
    'pattern',
    'count',
    'tasks',
    'first',
    'last',
    'see-also',
    'supersedes',
    'source',
    'quote',
    'session',
    'related',
    'tags',
    'judged',
    'judgement',
    'confidence',
    'judge',
    'decided-by',
    'path',
    'paths',
    'check',
];
/** Also "see also", "See  Also" and "see_also". */
export function normalizeFieldName(name) {
    return name.trim().toLowerCase().replace(/[\s_]+/g, '-');
}
/** Canonical section names, in render order. */
export const SECTION_ORDER = ['summary', 'details', 'action', 'resolution', 'judge'];
const SECTION_LABEL = {
    summary: 'Summary',
    details: 'Details',
    action: 'Action',
    resolution: 'Resolution',
    judge: 'Judge',
};
const FIELD_LABEL = {
    logged: 'Logged',
    type: 'Type',
    memory: 'Memory',
    status: 'Status',
    priority: 'Priority',
    area: 'Area',
    scope: 'Scope',
    pattern: 'Pattern',
    count: 'Count',
    tasks: 'Tasks',
    first: 'First',
    last: 'Last',
    'see-also': 'See also',
    supersedes: 'Supersedes',
    source: 'Source',
    quote: 'Quote',
    session: 'Session',
    related: 'Related',
    tags: 'Tags',
    judged: 'Judged',
    judgement: 'Judgement',
    confidence: 'Confidence',
    // The label has to normalize back to the key, so it cannot be "Judge model":
    // a field labelled that way parses as `judge-model` and the value is lost on
    // the next read.
    judge: 'Judge',
    'decided-by': 'Decided by',
    path: 'Path',
    paths: 'Paths',
    check: 'Check',
};
/** A value the store renders for "nothing here". */
export const EMPTY = '—';
/**
 * Split a whole document into its preamble and its blocks.
 */
export function parseDocument(text) {
    const source = typeof text === 'string' ? text : '';
    const cut = source.indexOf(TRAILER);
    const body = cut >= 0 ? source.slice(0, cut) : source;
    const trailing = cut >= 0 ? source.slice(cut) : '';
    const lines = body.split('\n');
    const starts = [];
    for (let i = 0; i < lines.length; i += 1) {
        if (BLOCK_START.test(lines[i] ?? ''))
            starts.push(i);
    }
    if (starts.length === 0) {
        return { preamble: body, blocks: [], trailing };
    }
    const preamble = lines.slice(0, starts[0]).join('\n');
    const blocks = [];
    for (let n = 0; n < starts.length; n += 1) {
        const from = starts[n];
        const to = n + 1 < starts.length ? starts[n + 1] : lines.length;
        // A block owns its content, not the blank lines after it. Trimming them
        // keeps a note a person left between two entries outside both blocks, so
        // rewriting one entry cannot swallow the note.
        let last = (to ?? lines.length) - 1;
        while (last > (from ?? 0) && (lines[last] ?? '').trim().length === 0)
            last -= 1;
        blocks.push(parseBlock(lines.slice(from, last + 1).join('\n')));
    }
    const lastBlock = blocks[blocks.length - 1];
    const end = (starts[starts.length - 1] ?? 0) + (lastBlock?.raw.split('\n').length ?? 0);
    const tail = lines.slice(end).join('\n');
    return { preamble, blocks, trailing: `${tail}${trailing}` };
}
/**
 * Parse one block.
 *
 * Unknown lines are kept in `extra` so a rewrite can put them back instead of
 * silently dropping a field the user added by hand.
 */
export function parseBlock(raw) {
    const lines = String(raw).split('\n');
    const head = BLOCK_START.exec(lines[0] ?? '');
    const block = {
        id: head?.[1] ?? '',
        type: head?.[2] ?? '',
        fields: {},
        sections: {},
        extra: [],
        raw: String(raw),
        malformed: head === null,
    };
    let section = null;
    for (let i = 1; i < lines.length; i += 1) {
        const line = lines[i] ?? '';
        const sectionMatch = SECTION_START.exec(line);
        if (sectionMatch !== null) {
            section = normalizeFieldName(sectionMatch[1] ?? '');
            if (block.sections[section] === undefined)
                block.sections[section] = '';
            continue;
        }
        if (section !== null) {
            const current = block.sections[section] ?? '';
            block.sections[section] = current + (current.length > 0 ? '\n' : '') + line;
            continue;
        }
        const fieldMatch = FIELD_LINE.exec(line);
        if (fieldMatch !== null) {
            const key = normalizeFieldName(fieldMatch[1] ?? '');
            block.fields[key] = (fieldMatch[2] ?? '').trim();
            continue;
        }
        if (line.trim().length > 0)
            block.extra.push(line);
    }
    for (const key of Object.keys(block.sections)) {
        block.sections[key] = (block.sections[key] ?? '').replace(/\s+$/, '');
    }
    return block;
}
/**
 * Build the canonical text for one entry.
 */
export function renderEntry(entry) {
    const fields = entry.fields ?? {};
    const sections = entry.sections ?? {};
    const out = [`## [${entry.id}] ${entry.type}`, ''];
    for (const key of FIELD_ORDER) {
        const value = fields[key];
        if (value === undefined || value === null || String(value).length === 0) {
            if (key === 'see-also')
                continue;
            continue;
        }
        out.push(`- ${FIELD_LABEL[key] ?? key}: ${oneLine(value)}`);
    }
    for (const [key, value] of Object.entries(fields)) {
        if (FIELD_ORDER.includes(key))
            continue;
        out.push(`- ${FIELD_LABEL[key] ?? key}: ${oneLine(value)}`);
    }
    if (Array.isArray(entry.extra) && entry.extra.length > 0) {
        out.push('');
        for (const line of entry.extra)
            out.push(line);
    }
    for (const key of SECTION_ORDER) {
        const body = sections[key];
        if (body === undefined || String(body).trim().length === 0)
            continue;
        out.push('', `### ${SECTION_LABEL[key] ?? key}`, ...String(body).trimEnd().split('\n'));
    }
    return out.join('\n');
}
/** A field is one line by construction; a newline in a value would corrupt it. */
function oneLine(value) {
    return String(value).replace(/\s*\n\s*/g, ' ').trim();
}
/**
 * Replace one block inside a document, leaving every other byte alone.
 */
export function replaceBlock(text, id, rendered) {
    const { blocks } = parseDocument(text);
    const target = blocks.find((block) => block.id === id);
    if (target === undefined)
        return null;
    const index = text.indexOf(target.raw);
    if (index < 0)
        return null;
    return text.slice(0, index) + rendered + text.slice(index + target.raw.length);
}
/**
 * Remove one block, keeping the rest of the file intact.
 */
export function removeBlock(text, id) {
    const { blocks } = parseDocument(text);
    const target = blocks.find((block) => block.id === id);
    if (target === undefined)
        return null;
    const index = text.indexOf(target.raw);
    if (index < 0)
        return null;
    const before = text.slice(0, index);
    const after = text.slice(index + target.raw.length);
    // Collapse only the blank lines created at the seam. A `\n{3,}` sweep over
    // the whole document would also eat blank lines inside prose the user wrote.
    const head = before.replace(/\n+$/, '');
    const tail = after.replace(/^\n+/, '');
    if (head.trim().length === 0 && tail.trim().length === 0)
        return '';
    return `${head}${head.length > 0 ? '\n\n' : ''}${tail}`;
}
/**
 * The header a fresh store file starts with.
 */
export function fileHeader(title, purpose) {
    return `# ${title}\n\n${purpose}\n\n<!-- Entries below are appended by the self-improvement plugin. Editing by hand is supported: keep the "## [ID] type" heading and the "- Key: value" lines intact. Notes typed below the marker at the bottom of this file are never touched. -->\n\n${TRAILER}\n`;
}
