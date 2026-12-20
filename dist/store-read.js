import fs from 'node:fs';
import path from 'node:path';
import { fileHeader, parseDocument } from './parse.js';
import { dateStamp } from './ids.js';
import { KINDS, errorCode, int, kindPrefixOf, patternKey, slug } from './store-constants.js';
/** Build the read side of the store over the shared state. */
export function createStoreReader(storeState) {
    const state = storeState.state;
    const byId = storeState.byId;
    const byPattern = storeState.byPattern;
    const dir = storeState.dir;
    const limits = storeState.limits;
    const threshold = storeState.threshold;
    const paths = storeState.paths;
    /** Create the store directory and files on first use, then read each kind. */
    function ensure() {
        fs.mkdirSync(dir, { recursive: true });
        for (const [kind, spec] of Object.entries(KINDS)) {
            const file = path.join(dir, spec.file);
            if (!fs.existsSync(file)) {
                fs.writeFileSync(file, fileHeader(spec.title, spec.purpose));
            }
            // `Object.entries` widens the kind key to string; the keys come from KINDS itself.
            if (state.get(kind) === undefined)
                read(kind);
        }
        return paths;
    }
    /** Read one kind from disk, replacing its cached copy. */
    function read(kind) {
        const spec = KINDS[kind];
        const file = path.join(dir, spec.file);
        let text = '';
        let stat;
        try {
            stat = fs.statSync(file);
            text = fs.readFileSync(file, 'utf8');
        }
        catch (error) {
            if (errorCode(error) !== 'ENOENT')
                throw error;
            text = fileHeader(spec.title, spec.purpose);
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(file, text);
            stat = fs.statSync(file);
        }
        state.set(kind, {
            text,
            // Boundary: `parse.js` is untyped JS returning ParsedBlock-shaped blocks.
            blocks: parseDocument(text).blocks,
            mtimeMs: stat.mtimeMs,
            sizeBytes: stat.size,
        });
        reindex();
        return text;
    }
    /** Rebuild the id and pattern maps from every cached document. */
    function reindex() {
        byId.clear();
        byPattern.clear();
        for (const kind of Object.keys(KINDS)) {
            const cached = state.get(kind);
            if (cached === undefined)
                continue;
            for (const block of cached.blocks) {
                if (block.id.length === 0)
                    continue;
                byId.set(block.id, block);
                const key = patternKey(block);
                if (key.length > 0 && !byPattern.has(key))
                    byPattern.set(key, block);
            }
        }
    }
    /**
     * Reload any file that changed on disk (a person editing, another process).
     * Cheap: one `stat` per file, no read unless the stamp moved.
     */
    function refresh() {
        for (const [kind, spec] of Object.entries(KINDS)) {
            const kindName = kind;
            const file = path.join(dir, spec.file);
            const cached = state.get(kindName);
            let stat;
            try {
                stat = fs.statSync(file);
            }
            catch {
                read(kindName);
                continue;
            }
            if (cached === undefined || cached.mtimeMs !== stat.mtimeMs || cached.sizeBytes !== stat.size)
                read(kindName);
        }
    }
    /**
     * Find the promotion that still governs a pattern, if any.
     */
    function livePromotion(key) {
        const pattern = key.split('\u0000')[0];
        for (const block of byId.values()) {
            if (block.type !== 'promotion')
                continue;
            if (slug(block.fields.pattern ?? '') !== pattern)
                continue;
            if (['pending', 'proposed', 'approved', 'applied', 'verified'].includes(block.fields.state ?? ''))
                return block;
        }
        return undefined;
    }
    /**
     * Query entries, newest first.
     */
    function search(query = {}) {
        refresh();
        const limit = Math.max(1, Math.min(200, Number.parseInt(String(query.limit ?? 20), 10) || 20));
        const offset = Math.max(0, Number.parseInt(String(query.offset ?? 0), 10) || 0);
        const needle = String(query.query ?? '').trim().toLowerCase();
        const due = query.dueReview === true;
        const today = dateStamp();
        const rows = [];
        for (const block of byId.values()) {
            if (query.kind === 'entry' && block.type === 'promotion')
                continue;
            if (query.kind === 'promotion' && block.type !== 'promotion')
                continue;
            if (query.type !== undefined && block.fields.type !== query.type && block.type !== query.type)
                continue;
            if (query.memory !== undefined && (block.fields.memory ?? 'lesson') !== query.memory)
                continue;
            // A promotion's lifecycle lives in `state`; its `status` field is not the
            // entry status, so a status filter must not sweep promotions in. This is
            // the same rule `stats()` follows.
            if (query.status !== undefined) {
                if (block.type === 'promotion')
                    continue;
                if (block.fields.status !== query.status)
                    continue;
            }
            if (query.pattern !== undefined && slug(block.fields.pattern ?? '') !== slug(query.pattern))
                continue;
            if (query.area !== undefined && (block.fields.area ?? 'general') !== slug(query.area, 32))
                continue;
            if (query.state !== undefined && block.fields.state !== query.state)
                continue;
            if (query.judgement !== undefined && block.fields.judgement !== query.judgement)
                continue;
            if (query.verdict !== undefined && block.fields.verdict !== query.verdict)
                continue;
            if (due) {
                if (block.type !== 'promotion')
                    continue;
                if (!['applied', 'verified'].includes(String(block.fields.state ?? '')))
                    continue;
                if (String(block.fields.review ?? '') === '' || String(block.fields.review) > today)
                    continue;
            }
            if (needle.length > 0 && !matches(block, needle))
                continue;
            rows.push(toRow(block));
        }
        rows.sort((a, b) => String(b.logged).localeCompare(String(a.logged)) || b.id.localeCompare(a.id));
        return { total: rows.length, entries: rows.slice(offset, offset + limit) };
    }
    /** Whether a block's searchable text contains the needle. */
    function matches(block, needle) {
        const haystack = [
            block.id,
            block.type,
            block.fields.memory ?? 'lesson',
            block.fields.quote ?? '',
            block.fields.session ?? '',
            block.fields.supersedes ?? '',
            block.fields.paths ?? '',
            block.fields.pattern ?? '',
            block.fields.area ?? '',
            block.fields.tags ?? '',
            block.fields.related ?? '',
            block.sections.summary ?? '',
            block.sections.details ?? '',
            block.sections.action ?? '',
            block.sections.resolution ?? '',
        ]
            .join('\n')
            .toLowerCase();
        return haystack.includes(needle);
    }
    /** The shape the panel and the search tool return for one entry. */
    function toRow(block) {
        const kind = kindPrefixOf(block.id);
        return {
            id: block.id,
            type: block.type,
            memory: block.fields.memory ?? 'lesson',
            file: kind === undefined ? '' : KINDS[kind].file,
            logged: block.fields.logged ?? '',
            status: block.fields.status ?? '',
            priority: block.fields.priority ?? '',
            area: block.fields.area ?? '',
            scope: block.fields.scope ?? '',
            pattern: block.fields.pattern ?? '',
            count: int(block.fields.count),
            tasks: int(block.fields.tasks),
            first: block.fields.first ?? '',
            last: block.fields.last ?? '',
            source: block.fields.source ?? '',
            quote: block.fields.quote ?? '',
            session: block.fields.session ?? '',
            seeAlso: block.fields['see-also'] ?? '',
            supersedes: block.fields.supersedes ?? '',
            related: block.fields.related ?? '',
            tags: block.fields.tags ?? '',
            state: block.fields.state ?? '',
            target: block.fields.target ?? '',
            path: block.fields.path ?? '',
            paths: block.fields.paths ?? '',
            check: block.fields.check ?? '',
            review: block.fields.review ?? '',
            verdict: block.fields.verdict ?? '',
            judged: block.fields.judged ?? '',
            judgement: block.fields.judgement ?? '',
            confidence: block.fields.confidence ?? '',
            judge: block.fields.judge ?? '',
            decidedBy: block.fields['decided-by'] ?? '',
            summary: block.sections.summary ?? '',
            details: block.sections.details ?? '',
            action: block.sections.action ?? '',
            resolution: block.sections.resolution ?? '',
            judgeReason: block.sections.judge ?? '',
        };
    }
    /** One entry row plus its raw block text, if it exists. */
    function get(id) {
        refresh();
        const block = byId.get(String(id));
        if (block === undefined)
            return undefined;
        return { ...toRow(block), raw: block.raw };
    }
    /** Counters for the panel and for a cheap status answer. */
    function stats() {
        refresh();
        const byType = {};
        const byStatus = {};
        const byArea = {};
        const byMemory = { lesson: 0, directive: 0, failure: 0, profile: 0 };
        const patterns = new Map();
        let promotions = 0;
        let entriesTotal = 0;
        let due = 0;
        const byState = {};
        const byVerdict = { helped: 0, neutral: 0, hurt: 0 };
        const today = dateStamp();
        for (const block of byId.values()) {
            const type = block.fields.type ?? block.type;
            byType[type] = (byType[type] ?? 0) + 1;
            if (block.type === 'promotion') {
                promotions += 1;
                const stateValue = String(block.fields.state ?? 'pending');
                byState[stateValue] = (byState[stateValue] ?? 0) + 1;
                const verdict = String(block.fields.verdict ?? '');
                if (Object.hasOwn(byVerdict, verdict))
                    byVerdict[verdict] += 1;
                if (['applied', 'verified'].includes(String(block.fields.state ?? '')) && String(block.fields.review ?? '') !== '' && String(block.fields.review) <= today) {
                    due += 1;
                }
                continue;
            }
            entriesTotal += 1;
            const status = block.fields.status ?? 'pending';
            byStatus[status] = (byStatus[status] ?? 0) + 1;
            const area = block.fields.area ?? 'general';
            byArea[area] = (byArea[area] ?? 0) + 1;
            const memory = String(block.fields.memory ?? 'lesson');
            if (Object.hasOwn(byMemory, memory))
                byMemory[memory] += 1;
            const pattern = slug(block.fields.pattern ?? '');
            if (pattern.length === 0)
                continue;
            const row = patterns.get(pattern) ?? { pattern, count: 0, tasks: 0, entries: [] };
            row.count += int(block.fields.count);
            row.tasks = Math.max(row.tasks, int(block.fields.tasks));
            row.entries.push(block.id);
            patterns.set(pattern, row);
        }
        const files = Object.entries(KINDS).map(([kind, spec]) => {
            const cached = state.get(kind);
            return { name: spec.file, entries: cached?.blocks.length ?? 0, bytes: cached?.sizeBytes ?? 0 };
        });
        return {
            dir,
            total: byId.size,
            entriesTotal,
            byType,
            byStatus,
            byArea,
            byMemory,
            files,
            patterns: [...patterns.values()].sort((a, b) => b.count - a.count).slice(0, 20),
            promotions: { total: promotions, due, byVerdict, byState },
            threshold,
            limits,
            lastWrite: storeState.lastWrite,
        };
    }
    /** The promotion still governing a pattern, if any. */
    function promotionFor(pattern) {
        refresh();
        const wanted = slug(pattern);
        if (wanted.length === 0)
            return undefined;
        for (const block of byId.values()) {
            if (block.type !== 'promotion')
                continue;
            if (slug(block.fields.pattern ?? '') !== wanted)
                continue;
            if (['pending', 'proposed', 'approved', 'applied', 'verified'].includes(block.fields.state ?? ''))
                return block;
        }
        return undefined;
    }
    /** Promotions a person approved that no session has applied yet. */
    function approved() {
        refresh();
        const rows = [];
        for (const block of byId.values()) {
            if (block.type !== 'promotion')
                continue;
            if (block.fields.state === 'approved')
                rows.push(toRow(block));
        }
        return rows;
    }
    return {
        ensure,
        refresh,
        read,
        reindex,
        search,
        matches,
        toRow,
        get,
        stats,
        approved,
        promotionFor,
        livePromotion,
        /** Exposed for tests and for the panel's raw view. */
        raw: (kind) => state.get(kind)?.text ?? '',
    };
}
