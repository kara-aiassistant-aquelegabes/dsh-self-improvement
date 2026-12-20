/**
 * HTTP surface for the panel.
 *
 * The browser cannot reach a bundle's internals, so the panel reads and writes
 * one same-origin JSON route. Every path it accepts is fixed: no file path
 * arrives from the client, no raw file access, a 64 KB body cap, and writes that
 * go through the store, which keeps backups and refuses invalid values.
 *
 * The check on the caller is same-origin, not authentication. `trusted()` rejects
 * a cross-site request and a mismatched Origin, and accepts a request that
 * carries no Origin header at all, which is what a local process sends. So the
 * guard stops a hostile page in the browser; it does not stop anything that can
 * already run on this host, including the agent itself. That is by design: the
 * route changes settings and records decisions, and the process that composes
 * this plugin is the same process that owns the store.
 *
 * @module dsh-self-improvement/route
 */
import { StoreError } from './store.js';
import { LOG_FILE, writeJudgeConfig } from './judge/settings.js';
import { DEFAULT_PROMPT } from './judge/prompt.js';
import { applyAccepted, judgeEligible, keepApplied, retireApplied, reviewCandidates, reviseApplied } from './review.js';
import { clusterEntries } from './consolidate.js';
import { exportRulesetPolicy, readRulesetReport, reportSummary, rulesetFreshness, rulesetPaths } from './ruleset.js';
import { LIMITS } from './config-loader.js';
import fs from 'node:fs';
import path from 'node:path';
/** Route prefix registered on the host web server. */
export const PREFIX = '/self-improvement';
/** Bodies are a handful of fields; anything larger is a mistake or an attack. */
const MAX_BODY_BYTES = LIMITS.route.maxBodyBytes;
/** Resolve the effective configuration from a function or a plain object. */
function configOf(deps) {
    if (typeof deps.config === 'function')
        return deps.config();
    // A missing object reads as an empty configuration; every access below is
    // optional-chained, exactly as the untyped handler behaved.
    return deps.config ?? {};
}
/** Read one string field from a JSON body, or undefined when absent or not a string. */
function strField(body, key) {
    const value = body[key];
    return typeof value === 'string' ? value : undefined;
}
/**
 * The last few judgment lines, for the panel's "what happened" line.
 *
 * @param {string} dir @param {number} count
 * @returns {Array<object>}
 */
export function readJudgeLog(dir, count = 6) {
    try {
        const text = fs.readFileSync(path.join(dir, LOG_FILE), 'utf8').trimEnd();
        if (text.length === 0)
            return [];
        return text
            .split('\n')
            .slice(-Math.max(1, count))
            .map((line) => {
            try {
                return JSON.parse(line);
            }
            catch {
                return { raw: line.slice(0, 200) };
            }
        });
    }
    catch {
        return [];
    }
}
/**
 * @param {object} deps
 * @param {object} deps.store
 * @param {object} deps.config
 * @param {string} deps.version
 * @param {object} [deps.logger]
 * @param {() => object} [deps.health]
 * @param {(value: string) => Promise<string>} [deps.setLanguage]
 * @param {(value: string) => Promise<string>} [deps.setMode]
 * @param {(patch: object) => Promise<object>} [deps.setConfig]
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>}
 */
export function createRouteHandler(deps) {
    return async function handler(req, res) {
        let url;
        try {
            url = new URL(req.url ?? '/', 'http://localhost');
        }
        catch {
            return send(res, 400, { error: { code: 'bad-request', message: 'invalid URL' } });
        }
        if (!url.pathname.startsWith(PREFIX)) {
            return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
        }
        if (!trusted(req)) {
            return send(res, 403, { error: { code: 'forbidden', message: 'untrusted origin' } });
        }
        if (req.method === 'GET')
            return get(url, res, deps);
        if (req.method === 'POST')
            return post(url, req, res, deps);
        res.setHeader('Allow', 'GET, POST');
        return send(res, 405, { error: { code: 'method-not-allowed', message: 'use GET or POST' } });
    };
}
/**
 * @param {URL} url @param {object} res @param {object} deps
 */
async function get(url, res, deps) {
    const route = url.pathname.slice(PREFIX.length);
    const params = url.searchParams;
    try {
        if (route === '/health') {
            return send(res, 200, {
                route: true,
                version: deps.version,
                store: deps.store.dir,
                ...(deps.health?.() ?? {}),
            });
        }
        if (route === '/summary') {
            const stats = deps.store.stats();
            const config = configOf(deps);
            // The intervention queue: pending entries plus promotions a person still
            // has to approve. Everything else was settled by the judge or by hand.
            const promotionsWaiting = deps.store
                .search({ type: 'promotion', limit: 200 })
                .entries.filter((row) => row.state === 'pending' || row.state === 'proposed').length;
            return send(res, 200, {
                version: deps.version,
                stats,
                approved: deps.store.approved(),
                awaiting: (stats.byStatus?.pending ?? 0) + promotionsWaiting,
                config: {
                    language: config.language ?? 'en',
                    languages: deps.languages ?? [],
                    dataDir: config.dataDir ?? '',
                    capture: config.capture ?? {},
                    promotion: config.promotion ?? {},
                    review: config.review ?? {},
                    recall: config.recall ?? {},
                    autoResolve: config.autoResolve ?? {},
                    consolidate: config.consolidate ?? {},
                    scoped: config.scoped ?? {},
                    ruleset: config.ruleset ?? {},
                    limits: config.limits ?? {},
                    judge: config.judge ?? {},
                    refreshSeconds: config.panel?.refreshSeconds ?? 30,
                },
            });
        }
        if (route === '/consolidate') {
            const config = configOf(deps);
            const thresholdRaw = params.get('threshold');
            const limitRaw = params.get('limit');
            return send(res, 200, clusterEntries(deps.store, config, {
                threshold: thresholdRaw === null ? undefined : Number(thresholdRaw),
                area: params.get('area') ?? undefined,
                scope: params.get('scope') ?? undefined,
                limit: limitRaw === null ? undefined : Number(limitRaw),
            }));
        }
        if (route === '/ruleset') {
            const config = configOf(deps);
            if (config.ruleset?.enabled === false)
                return send(res, 200, { enabled: false, available: false });
            const paths = rulesetPaths(deps.dshHome ?? '');
            const read = readRulesetReport(paths.report);
            return send(res, 200, {
                enabled: true,
                available: read.available,
                reason: read.reason ?? null,
                path: read.path,
                paths,
                ...rulesetFreshness(deps.dshHome ?? ''),
                report: read.available ? reportSummary(read.report) : null,
            });
        }
        if (route === '/review') {
            const config = configOf(deps);
            if (config.review?.enabled === false) {
                return send(res, 200, { enabled: false, items: [], summary: { total: 0, due: 0, duplicate: 0, missing: 0, stale: 0, private: 0, approved: 0 } });
            }
            if (typeof deps.dshHome !== 'string' || deps.dshHome.length === 0) {
                return send(res, 501, { error: { code: 'unsupported', message: 'the review needs the DSH home to resolve target paths' } });
            }
            const review = reviewCandidates(deps.store, { config, dshHome: deps.dshHome ?? '', allowedRoots: typeof deps.workspaceRoots === 'function' ? deps.workspaceRoots() : [] });
            return send(res, 200, { enabled: true, ...review });
        }
        if (route === '/entries') {
            const result = deps.store.search({
                query: params.get('q') ?? undefined,
                kind: params.get('kind') ?? undefined,
                type: params.get('type') ?? undefined,
                memory: params.get('memory') ?? undefined,
                status: params.get('status') ?? undefined,
                pattern: params.get('pattern') ?? undefined,
                area: params.get('area') ?? undefined,
                state: params.get('state') ?? undefined,
                judgement: params.get('judgement') ?? undefined,
                verdict: params.get('verdict') ?? undefined,
                dueReview: params.get('dueReview') === 'true',
                limit: params.get('limit') ?? undefined,
                offset: params.get('offset') ?? undefined,
            });
            return send(res, 200, result);
        }
        if (route === '/entry') {
            const id = params.get('id') ?? '';
            const entry = deps.store.get(id);
            if (entry === undefined)
                return send(res, 404, { error: { code: 'not-found', message: `no entry ${id}` } });
            return send(res, 200, entry);
        }
        if (route === '/judge') {
            if (deps.judge === undefined) {
                return send(res, 503, { error: { code: 'unsupported', message: 'the judge is not mounted in this composition' } });
            }
            const read = deps.judge.config();
            const config = configOf(deps);
            const models = await (typeof deps.judgeModels === 'function' ? deps.judgeModels() : Promise.resolve([]));
            const resolved = deps.judge.resolveModels(read.config);
            return send(res, 200, {
                enabled: config.judge?.enabled !== false,
                config: read.config,
                source: read.source,
                problem: read.problem ?? null,
                defaultPrompt: DEFAULT_PROMPT,
                defaultModel: (typeof deps.defaultModel === 'function' ? deps.defaultModel() : null) ?? null,
                resolved: { models: resolved.models, source: resolved.source },
                providers: models,
                limits: config.judge ?? {},
                ...(typeof deps.judge.status === 'function' ? deps.judge.status() : {}),
                log: readJudgeLog(deps.store.dir, 6),
            });
        }
        return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
    }
    catch (error) {
        return fail(res, error, deps.logger);
    }
}
/**
 * @param {URL} url @param {object} req @param {object} res @param {object} deps
 */
async function post(url, req, res, deps) {
    const route = url.pathname.slice(PREFIX.length);
    let body;
    try {
        body = await readJson(req);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : 'invalid body';
        return send(res, 400, { error: { code: 'bad-body', message } });
    }
    try {
        if (route === '/entry') {
            const id = String(body.id ?? '');
            if (id.length === 0)
                return send(res, 400, { error: { code: 'bad-body', message: 'id is required' } });
            if (body.op === 'delete')
                return send(res, 200, deps.store.remove(id));
            const updated = deps.store.update(id, {
                status: strField(body, 'status'),
                priority: strField(body, 'priority'),
                area: strField(body, 'area'),
                memory: strField(body, 'memory'),
                quote: strField(body, 'quote'),
                session: strField(body, 'session'),
                tags: strField(body, 'tags'),
                summary: strField(body, 'summary'),
                details: strField(body, 'details'),
                action: strField(body, 'action'),
                resolution: strField(body, 'resolution'),
            });
            return send(res, 200, { id: updated.id, status: updated.fields.status, priority: updated.fields.priority });
        }
        if (route === '/promotion') {
            const id = String(body.id ?? '');
            const decision = String(body.decision ?? '');
            if (id.length === 0)
                return send(res, 400, { error: { code: 'bad-body', message: 'id is required' } });
            const row = deps.store.get(id);
            if (row === undefined || row.type !== 'promotion') {
                return send(res, 404, { error: { code: 'not-found', message: `no promotion ${id}` } });
            }
            const patch = { resolution: typeof body.note === 'string' ? body.note : undefined };
            if (decision === 'approve') {
                patch.state = 'approved';
                patch.decided = new Date().toISOString();
            }
            else if (decision === 'reject') {
                patch.state = 'rejected';
                patch.decided = new Date().toISOString();
            }
            else if (decision === 'verify') {
                patch.state = 'verified';
                patch.verdict = String(body.verdict ?? 'neutral');
            }
            else {
                return send(res, 400, { error: { code: 'bad-body', message: 'decision must be approve, reject or verify' } });
            }
            const updated = deps.store.update(id, patch);
            return send(res, 200, { id: updated.id, state: updated.fields.state, verdict: updated.fields.verdict ?? null });
        }
        if (route === '/consolidate') {
            const canonical = String(body.canonical ?? '');
            const ids = Array.isArray(body.ids) ? body.ids.filter((value) => typeof value === 'string') : [];
            if (canonical.length === 0 || ids.length === 0) {
                return send(res, 400, { error: { code: 'bad-body', message: 'canonical and ids are required' } });
            }
            try {
                const merged = deps.store.mergeEntries(canonical, ids);
                return send(res, 200, merged);
            }
            catch (error) {
                if (error instanceof StoreError) {
                    return send(res, 409, { error: { code: error.code, message: error.message } });
                }
                throw error;
            }
        }
        if (route === '/ruleset/export') {
            const config = configOf(deps);
            if (config.ruleset?.enabled === false)
                return send(res, 200, { enabled: false, written: false });
            if (typeof deps.dshHome !== 'string' || deps.dshHome.length === 0) {
                return send(res, 501, { error: { code: 'unsupported', message: 'the export needs the DSH home' } });
            }
            const onlyChecked = config.ruleset?.exportOnlyChecked !== false;
            return send(res, 200, exportRulesetPolicy(deps.dshHome, deps.store, deps.logger, { onlyChecked }));
        }
        if (route === '/review') {
            const config = configOf(deps);
            if (config.review?.enabled === false) {
                return send(res, 501, { error: { code: 'unsupported', message: 'the accepted-rule review is disabled' } });
            }
            const id = String(body.id ?? '');
            if (id.length === 0)
                return send(res, 400, { error: { code: 'bad-body', message: 'id is required' } });
            const review = reviewCandidates(deps.store, { config, dshHome: deps.dshHome ?? '', allowedRoots: typeof deps.workspaceRoots === 'function' ? deps.workspaceRoots() : [] });
            const item = review.items.find((entry) => entry.id === id);
            if (item === undefined)
                return send(res, 404, { error: { code: 'not-found', message: `no accepted rule ${id}` } });
            const decision = String(body.decision ?? '');
            if (decision === 'keep') {
                const verdict = String(body.verdict ?? '');
                if (!['helped', 'neutral', 'hurt'].includes(verdict)) {
                    return send(res, 400, { error: { code: 'bad-body', message: 'verdict must be helped, neutral or hurt' } });
                }
                const kept = keepApplied(deps.store, item, { verdict, note: strField(body, 'note') ?? '', config });
                return send(res, 200, { id, decision, ...kept });
            }
            if (decision === 'retire') {
                const retired = retireApplied(deps.store, item, { note: strField(body, 'note') ?? '', config, logger: deps.logger });
                return send(res, retired.ok ? 200 : 409, retired.ok ? { id, decision, ...retired } : { error: { code: 'review-failed', message: retired.problem } });
            }
            if (decision === 'revise') {
                const revised = reviseApplied(deps.store, item, { rule: strField(body, 'rule') ?? '', note: strField(body, 'note') ?? '', config, logger: deps.logger });
                return send(res, revised.ok ? 200 : 409, revised.ok ? { id, decision, ...revised } : { error: { code: 'review-failed', message: revised.problem } });
            }
            if (decision === 'apply') {
                const applied = applyAccepted(deps.store, item, { config, logger: deps.logger, onApplied: deps.onApplied });
                return send(res, applied.ok ? 200 : 409, applied.ok ? { id, decision, ...applied } : { error: { code: 'review-failed', message: applied.problem } });
            }
            return send(res, 400, { error: { code: 'bad-body', message: 'decision must be keep, retire, revise or apply' } });
        }
        if (route === '/review/agent') {
            if (deps.judge === undefined || typeof deps.judge.reviewRules !== 'function') {
                return send(res, 503, { error: { code: 'unsupported', message: 'the judge is not mounted in this composition' } });
            }
            const config = configOf(deps);
            if (config.review?.enabled === false) {
                return send(res, 501, { error: { code: 'unsupported', message: 'the accepted-rule review is disabled' } });
            }
            const candidates = reviewCandidates(deps.store, { config, dshHome: deps.dshHome ?? '', allowedRoots: typeof deps.workspaceRoots === 'function' ? deps.workspaceRoots() : [] });
            const limit = Math.max(1, Math.min(20, Number(config.review?.maxPerRun ?? 5)));
            const selected = candidates.items.filter(judgeEligible).slice(0, limit);
            if (selected.length === 0) {
                return send(res, 200, { ok: true, auto: false, mode: config.promotion?.mode ?? 'manual', results: [], note: 'no eligible rule to review' });
            }
            const judged = await deps.judge.reviewRules({
                items: selected.map((item) => ({
                    id: item.id,
                    rule: item.rule,
                    target: item.target,
                    path: item.path,
                    checks: item.checks,
                    entry: item.entry,
                    excerpt: item.excerpt,
                    priorVerdict: item.verdict,
                })),
            });
            if (judged.ok !== true) {
                return send(res, 503, { error: { code: 'judge-unavailable', message: judged.problem ?? 'the review model is not available' } });
            }
            const mode = String(body.mode ?? config.promotion?.mode ?? 'manual') === 'agent' ? 'agent' : 'manual';
            const auto = mode === 'agent' && config.review?.autoApply !== false;
            const results = [];
            for (const result of judged.results ?? []) {
                const item = selected.find((entry) => entry.id === result.id);
                if (item === undefined)
                    continue;
                let applied = undefined;
                if (result.ok === true && auto) {
                    if (result.decision === 'keep')
                        applied = keepApplied(deps.store, item, { verdict: 'neutral', note: `Agent review: ${result.reason}`, config });
                    else if (result.decision === 'retire')
                        applied = retireApplied(deps.store, item, { note: `Agent review: ${result.reason}`, config, logger: deps.logger });
                    else if (result.decision === 'revise')
                        applied = reviseApplied(deps.store, item, { rule: result.rule ?? '', note: `Agent review: ${result.reason}`, config, logger: deps.logger });
                }
                results.push({ ...result, applied: applied?.ok === true, applyProblem: applied?.ok === false ? applied.problem : undefined });
            }
            return send(res, 200, { ok: true, auto, mode, model: judged.model, results });
        }
        if (route === '/language') {
            const requested = String(body.language ?? '').trim();
            if (requested.length === 0 || requested.length > 40) {
                return send(res, 400, { error: { code: 'bad-body', message: 'language must be 1 to 40 characters' } });
            }
            if (typeof deps.setLanguage !== 'function') {
                return send(res, 501, { error: { code: 'unsupported', message: 'this deployment cannot change the language from the panel' } });
            }
            const language = await deps.setLanguage(requested);
            return send(res, 200, { language });
        }
        if (route === '/settings') {
            if (typeof deps.setConfig !== 'function') {
                return send(res, 501, { error: { code: 'unsupported', message: 'this deployment cannot write the plugin settings from the page' } });
            }
            const patch = body.config;
            if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
                return send(res, 400, { error: { code: 'bad-body', message: 'config must be an object' } });
            }
            await deps.setConfig(patch);
            const config = configOf(deps);
            return send(res, 200, { ok: true, config });
        }
        if (route === '/mode') {
            const mode = String(body.mode ?? '').trim();
            if (mode !== 'agent' && mode !== 'manual') {
                return send(res, 400, { error: { code: 'bad-body', message: 'mode must be agent or manual' } });
            }
            if (typeof deps.setMode !== 'function') {
                return send(res, 501, { error: { code: 'unsupported', message: 'this deployment cannot change the promotion mode from the panel' } });
            }
            const applied = await deps.setMode(mode);
            return send(res, 200, { mode: applied });
        }
        if (route === '/judge') {
            if (deps.judge === undefined) {
                return send(res, 503, { error: { code: 'unsupported', message: 'the judge is not mounted in this composition' } });
            }
            const op = String(body.op ?? '');
            if (op === 'save') {
                const read = deps.judge.config();
                const next = {
                    ...read.config,
                    models: body.models ?? read.config.models,
                    prompt: body.prompt === undefined ? read.config.prompt : body.prompt,
                    fast: body.fast === undefined ? read.config.fast : { ...read.config.fast, ...body.fast },
                    escalation: body.escalation === undefined ? read.config.escalation : { ...read.config.escalation, ...body.escalation },
                    privacy: body.privacy === undefined ? read.config.privacy : { ...read.config.privacy, ...body.privacy },
                };
                // The body fields are unvalidated JSON; writeJudgeConfig validates the
                // whole file and reports the problem, so the cast stays at this edge.
                const written = writeJudgeConfig(deps.store.dir, next);
                if (!written.ok)
                    return send(res, 400, { error: { code: 'invalid', message: written.problem } });
                return send(res, 200, { ok: true, config: written.config });
            }
            if (op === 'reset-prompt') {
                const read = deps.judge.config();
                const written = writeJudgeConfig(deps.store.dir, { ...read.config, prompt: null });
                if (!written.ok)
                    return send(res, 400, { error: { code: 'invalid', message: written.problem } });
                return send(res, 200, { ok: true, config: written.config, prompt: DEFAULT_PROMPT });
            }
            if (op === 'probe-fast') {
                const result = await deps.judge.probeFast(body.fast);
                return send(res, 200, result);
            }
            if (op === 'run') {
                // Body fields are unvalidated JSON; the judge validates ids and limit
                // again before spending a model call.
                const request = { ids: body.ids, limit: body.limit, force: body.force === true };
                const result = deps.judge.start !== undefined ? await deps.judge.start(request) : await deps.judge.judge(request);
                if (result.busy === true) {
                    return send(res, 409, { error: { code: 'busy', message: 'a judgment is already running' } });
                }
                if (result.ok === false) {
                    return send(res, 400, { error: { code: 'cannot-judge', message: result.problem } });
                }
                return send(res, 200, result);
            }
            return send(res, 400, { error: { code: 'bad-body', message: 'op must be save, reset-prompt, probe-fast or run' } });
        }
        return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
    }
    catch (error) {
        return fail(res, error, deps.logger);
    }
}
/**
 * Read and parse a JSON body with a hard size cap.
 *
 * @param {object} req
 * @returns {Promise<object>}
 */
function readJson(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                reject(new Error(`body above ${MAX_BODY_BYTES} bytes`));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            const text = Buffer.concat(chunks).toString('utf8').trim();
            if (text.length === 0)
                return resolve({});
            try {
                const value = JSON.parse(text);
                if (value === null || typeof value !== 'object' || Array.isArray(value)) {
                    return reject(new Error('body must be a JSON object'));
                }
                return resolve(value);
            }
            catch {
                return reject(new Error('body is not valid JSON'));
            }
        });
        req.on('error', reject);
    });
}
/**
 * @param {object} res @param {unknown} error @param {object} [logger]
 */
function fail(res, error, logger) {
    if (error instanceof StoreError) {
        const status = error.code === 'missing' ? 404 : error.code === 'limit' ? 413 : 400;
        return send(res, status, { error: { code: error.code, message: error.message } });
    }
    logger?.warn?.(`route failed: ${error instanceof Error ? error.message : String(error)}`);
    return send(res, 500, { error: { code: 'internal', message: 'the store could not be read' } });
}
/**
 * @param {object} res @param {number} status @param {object} payload
 */
function send(res, status, payload) {
    const body = JSON.stringify(payload);
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(body);
}
/**
 * Reject cross-site callers. Same-origin fetches from the panel carry either no
 * Origin or the host's own, and `sec-fetch-site: cross-site` is a browser fact a
 * script cannot forge.
 *
 * @param {object} req
 * @returns {boolean}
 */
function trusted(req) {
    const site = req.headers['sec-fetch-site'];
    if (typeof site === 'string' && site.toLowerCase() === 'cross-site')
        return false;
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (typeof origin === 'string' && typeof host === 'string') {
        try {
            return new URL(origin).host === host;
        }
        catch {
            return false;
        }
    }
    return true;
}
