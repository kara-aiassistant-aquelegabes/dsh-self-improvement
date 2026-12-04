/**
 * HTTP surface for the panel.
 *
 * The browser cannot reach a bundle's internals, so the panel reads and writes
 * one same-origin JSON route. The route is deliberately narrow: four reads and
 * two writes, no file paths from the client, no raw file access, a body cap and
 * a same-site check. Everything it writes goes through the store, which keeps
 * backups and refuses invalid values.
 *
 * @module dsh-self-improvement/route
 */

import { StoreError } from './store.js';

/** Route prefix registered on the host web server. */
export const PREFIX = '/self-improvement';

/** Bodies are a handful of fields; anything larger is a mistake or an attack. */
const MAX_BODY_BYTES = 64 * 1024;

/**
 * @param {object} deps
 * @param {object} deps.store
 * @param {object} deps.config
 * @param {string} deps.version
 * @param {object} [deps.logger]
 * @param {() => object} [deps.health]
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>}
 */
export function createRouteHandler(deps) {
  return async function handler(req, res) {
    let url;
    try {
      url = new URL(req.url ?? '/', 'http://localhost');
    } catch {
      return send(res, 400, { error: { code: 'bad-request', message: 'invalid URL' } });
    }
    if (!url.pathname.startsWith(PREFIX)) {
      return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
    }
    if (!trusted(req)) {
      return send(res, 403, { error: { code: 'forbidden', message: 'untrusted origin' } });
    }
    if (req.method === 'GET') return get(url, res, deps);
    if (req.method === 'POST') return post(url, req, res, deps);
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
      const config = typeof deps.config === 'function' ? deps.config() : (deps.config ?? {});
      return send(res, 200, {
        version: deps.version,
        stats,
        approved: deps.store.approved(),
        config: {
          language: config.language ?? 'en',
          languages: deps.languages ?? [],
          dataDir: config.dataDir ?? '',
          capture: config.capture ?? {},
          promotion: config.promotion ?? {},
          limits: config.limits ?? {},
          refreshSeconds: config.panel?.refreshSeconds ?? 30,
        },
      });
    }
    if (route === '/entries') {
      const result = deps.store.search({
        query: params.get('q') ?? undefined,
        type: params.get('type') ?? undefined,
        status: params.get('status') ?? undefined,
        pattern: params.get('pattern') ?? undefined,
        area: params.get('area') ?? undefined,
        state: params.get('state') ?? undefined,
        dueReview: params.get('dueReview') === 'true',
        limit: params.get('limit') ?? undefined,
        offset: params.get('offset') ?? undefined,
      });
      return send(res, 200, result);
    }
    if (route === '/entry') {
      const id = params.get('id') ?? '';
      const entry = deps.store.get(id);
      if (entry === undefined) return send(res, 404, { error: { code: 'not-found', message: `no entry ${id}` } });
      return send(res, 200, entry);
    }
    return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
  } catch (error) {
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
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid body';
    return send(res, 400, { error: { code: 'bad-body', message } });
  }
  try {
    if (route === '/entry') {
      const id = String(body.id ?? '');
      if (id.length === 0) return send(res, 400, { error: { code: 'bad-body', message: 'id is required' } });
      if (body.op === 'delete') return send(res, 200, deps.store.remove(id));
      const updated = deps.store.update(id, {
        status: body.status,
        priority: body.priority,
        area: body.area,
        tags: body.tags,
        summary: body.summary,
        details: body.details,
        action: body.action,
        resolution: body.resolution,
      });
      return send(res, 200, { id: updated.id, status: updated.fields.status, priority: updated.fields.priority });
    }
    if (route === '/promotion') {
      const id = String(body.id ?? '');
      const decision = String(body.decision ?? '');
      if (id.length === 0) return send(res, 400, { error: { code: 'bad-body', message: 'id is required' } });
      const row = deps.store.get(id);
      if (row === undefined || row.type !== 'promotion') {
        return send(res, 404, { error: { code: 'not-found', message: `no promotion ${id}` } });
      }
      const patch = { resolution: typeof body.note === 'string' ? body.note : undefined };
      if (decision === 'approve') {
        patch.state = 'approved';
        patch.decided = new Date().toISOString();
      } else if (decision === 'reject') {
        patch.state = 'rejected';
        patch.decided = new Date().toISOString();
      } else if (decision === 'verify') {
        patch.state = 'verified';
        patch.verdict = String(body.verdict ?? 'neutral');
      } else {
        return send(res, 400, { error: { code: 'bad-body', message: 'decision must be approve, reject or verify' } });
      }
      const updated = deps.store.update(id, patch);
      return send(res, 200, { id: updated.id, state: updated.fields.state, verdict: updated.fields.verdict ?? null });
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
    return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
  } catch (error) {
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
      if (text.length === 0) return resolve({});
      try {
        const value = JSON.parse(text);
        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
          return reject(new Error('body must be a JSON object'));
        }
        return resolve(value);
      } catch {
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
  logger?.warn?.(`route failed: ${error?.message ?? error}`);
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
  if (typeof site === 'string' && site.toLowerCase() === 'cross-site') return false;
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (typeof origin === 'string' && typeof host === 'string') {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return true;
}
