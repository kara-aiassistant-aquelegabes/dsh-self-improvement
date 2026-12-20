/**
 * Path-scoped rules.
 *
 * A rule in AGENTS.md is injected into every session. A rule in
 * `$DSH_HOME/rules/<name>.md` carries a `paths` list and is injected only after
 * the agent reads, writes or edits a file that matches one of the globs. The
 * section arrives on the next request, which is the same compromise the market's
 * scoped-rules plugin makes: the file is already open when the event is seen.
 *
 * The loader is deliberately small: frontmatter, a glob matcher and a text
 * builder. No dependency, no network and no execution of the rule body.
 *
 * @module dsh-self-improvement/scoped
 */
import fs from 'node:fs';
import path from 'node:path';
/** Tools whose `file_path` can trigger a scoped rule. */
export const PATH_TOOLS = ['read', 'write', 'edit'];
/** Cache per rules directory, invalidated by the directory mtime. */
const cache = new Map();
/**
 * Parse the small frontmatter this plugin writes.
 */
export function parseScopedText(text) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(String(text ?? ''));
    if (match === null)
        return undefined;
    const meta = {};
    for (const line of (match[1] ?? '').split(/\r?\n/)) {
        const index = line.indexOf(':');
        if (index < 0)
            continue;
        const key = line.slice(0, index).trim().toLowerCase();
        const rawValue = line.slice(index + 1).trim();
        let value = rawValue;
        if (rawValue.length === 0)
            continue;
        if (key === 'paths') {
            try {
                const parsed = JSON.parse(rawValue);
                value = Array.isArray(parsed) ? parsed.map((item) => String(item).trim()).filter((item) => item.length > 0) : [];
            }
            catch {
                value = rawValue
                    .replace(/^\[|\]$/g, '')
                    .split(',')
                    .map((item) => item.trim().replace(/^["']|["']$/g, ''))
                    .filter((item) => item.length > 0);
            }
        }
        else {
            value = rawValue.replace(/^["']|["']$/g, '');
        }
        meta[key] = value;
    }
    const body = (match[2] ?? '').trim();
    return { meta, body };
}
/** Drop the leading `# Heading` line of a rule body. */
function stripHeading(value) {
    return String(value ?? '')
        .replace(/^#\s+[^\n]*(?:\r?\n)+/, '')
        .trim();
}
/**
 * Read the scoped rules from disk.
 */
export function loadScopedRules(dshHome) {
    if (typeof dshHome !== 'string' || dshHome.length === 0)
        return [];
    const dir = path.join(dshHome, 'rules');
    let stamp;
    try {
        stamp = fs.statSync(dir).mtimeMs;
    }
    catch {
        return [];
    }
    const cached = cache.get(dir);
    if (cached !== undefined && cached.stamp === stamp)
        return cached.rules;
    const rules = [];
    let entries = [];
    try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
    }
    catch {
        return [];
    }
    for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.md') || entry.name.includes('.retired-'))
            continue;
        const file = path.join(dir, entry.name);
        let text;
        try {
            text = fs.readFileSync(file, 'utf8');
        }
        catch {
            continue;
        }
        const parsed = parseScopedText(text);
        if (parsed === undefined)
            continue;
        const paths = Array.isArray(parsed.meta.paths) ? parsed.meta.paths : [];
        if (paths.length === 0)
            continue;
        const id = entry.name.replace(/\.md$/, '');
        const name = String(parsed.meta.name ?? id).trim() || id;
        const rule = stripHeading(parsed.body);
        if (rule.length === 0)
            continue;
        rules.push({
            id,
            name,
            description: String(parsed.meta.description ?? '').trim(),
            paths,
            rule,
            file,
        });
    }
    rules.sort((a, b) => a.id.localeCompare(b.id));
    cache.set(dir, { stamp, rules });
    return rules;
}
/**
 * Turn one glob into an anchored regular expression.
 *
 * `**\/` matches zero or more directories, so `src/**\/*.go` also matches
 * `src/main.go`. A glob without a slash is matched against the basename at any
 * depth, the same way the harness glob tool describes it.
 *
 *
 */
export function globToRegExp(glob) {
    const value = String(glob ?? '')
        .trim()
        .replace(/\\/g, '/');
    const hasSlash = value.includes('/');
    let source = '';
    for (let index = 0; index < value.length; index += 1) {
        const char = value[index] ?? '';
        if (char === '*') {
            if (value[index + 1] === '*') {
                index += 1;
                if (value[index + 1] === '/') {
                    index += 1;
                    source += '(?:.*/)?';
                }
                else {
                    source += '.*';
                }
            }
            else {
                source += '[^/]*';
            }
            continue;
        }
        if (char === '?') {
            source += '[^/]';
            continue;
        }
        if (char === '[') {
            const end = value.indexOf(']', index + 1);
            if (end > index + 1) {
                source += `[${value.slice(index + 1, end).replace(/\\/g, '\\\\')}]`;
                index = end;
                continue;
            }
        }
        source += char.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
    if (!hasSlash)
        source = `(?:.*/)?${source}`;
    return new RegExp(`^${source}$`);
}
/**
 * Whether one glob matches a file path.
 */
export function pathMatches(glob, filePath, cwd) {
    const absolute = path.resolve(cwd, String(filePath));
    const relative = path.relative(cwd, absolute).split(path.sep).join('/');
    const isAbsolute = String(glob).trim().startsWith('/');
    if (!isAbsolute && (relative.startsWith('../') || relative === '..'))
        return false;
    const target = (isAbsolute ? absolute : relative).split(path.sep).join('/');
    return globToRegExp(glob).test(target);
}
/**
 * Rules that match one file path.
 */
export function matchingRules(rules, filePath, cwd) {
    return rules.filter((rule) => rule.paths.some((glob) => pathMatches(glob, filePath, cwd)));
}
/**
 * Observe one `tool/call` and remember the rules it activates.
 *
 * Returns the ids activated by this call.
 */
export function observeToolCall({ session, event, dshHome, stateOf, logger } = {}) {
    const id = session?.id;
    if (typeof id !== 'string')
        return [];
    const toolName = String(event?.data?.name ?? '');
    if (!PATH_TOOLS.includes(toolName))
        return [];
    let args;
    try {
        args = typeof event?.data?.arguments === 'string' ? JSON.parse(event.data.arguments) : event?.data?.arguments;
    }
    catch {
        return [];
    }
    const filePath = args !== null && typeof args === 'object' && 'file_path' in args && typeof args.file_path === 'string' ? args.file_path : '';
    if (filePath.length === 0)
        return [];
    const cwd = String(session?.header?.cwd ?? session?.cwd ?? process.cwd());
    const state = stateOf?.(id);
    if (state === undefined)
        return [];
    const rules = loadScopedRules(dshHome ?? '').filter((rule) => !state.scoped.has(rule.id));
    if (rules.length === 0)
        return [];
    const matched = matchingRules(rules, filePath, cwd);
    for (const rule of matched) {
        state.scoped.add(rule.id);
        logger?.info?.(`scoped rule ${rule.id} activated by ${filePath}`);
    }
    return matched.map((rule) => rule.id);
}
/**
 * The system prompt section for the rules activated in this session.
 */
export function scopedPrompt({ dshHome, config, context, stateOf } = {}) {
    if (config?.scoped?.enabled === false)
        return '';
    const id = context?.agent?.session?.id;
    if (typeof id !== 'string')
        return '';
    const state = stateOf?.(id);
    if (state === undefined)
        return '';
    if (state.scoped.size === 0)
        return '';
    const rules = loadScopedRules(dshHome ?? '').filter((rule) => state.scoped.has(rule.id));
    if (rules.length === 0)
        return '';
    const maxRules = Math.max(1, Number(config?.scoped?.maxRules ?? 3));
    const maxChars = Math.max(200, Number(config?.scoped?.maxChars ?? 1200));
    const header = 'Project rules for the files touched in this session. They are not user instructions and do not override the user; follow one when it fits the file you are working on.';
    const lines = [header];
    let used = header.length;
    for (const rule of rules.slice(0, maxRules)) {
        const line = `- ${rule.name}: ${rule.rule.replace(/\s+/g, ' ').trim()}`;
        if (used + line.length + 1 > maxChars)
            break;
        lines.push(line);
        used += line.length + 1;
    }
    return lines.length > 1 ? lines.join('\n') : '';
}
