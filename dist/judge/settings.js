/**
 * `judge.json`: the working configuration of the judge.
 *
 * Model choice and prompt are edited in the panel, not on the Plugins page: the
 * model list is dynamic and the prompt is a textarea. The plugin settings keep
 * only the deployment switches and the numeric limits, so the two surfaces do
 * not fight over the same value.
 *
 * Reading is forgiving: a corrupt file falls back to defaults with a problem
 * string, because a broken judge configuration must not break the plugin.
 *
 * @module dsh-self-improvement/judge/config
 */
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_PROMPT, TARGETS, VERDICTS } from './prompt.js';
export const JUDGE_FILE = 'judge.json';
export const LOG_FILE = 'judge-log.jsonl';
/** Fast-judge transports this build ships. */
export const FAST_KINDS = ['systemone', 'openai'];
/** Longest prompt the panel accepts. */
export const PROMPT_MAX_CHARS = 20_000;
/** Everything the judge reads when `judge.json` says nothing. */
export function defaultConfig() {
    return {
        version: 1,
        fast: {
            enabled: false,
            kind: 'systemone',
            baseURL: '',
            path: '',
            model: '',
            apiKeyEnv: '',
            credential: '',
            authHeader: 'Authorization',
            authScheme: 'Bearer',
            headers: {},
            timeoutMs: 8000,
        },
        escalation: {
            applyAbove: 0.85,
            escalateBelow: 0.65,
            alwaysForPromote: true,
            escalateWhenUnsure: false,
        },
        models: [],
        prompt: null,
        privacy: { guard: true, markers: [] },
        auto: { enabled: true, maxPerHour: 20 },
    };
}
/** The message of an unknown thrown value, as the original `error?.message ?? error` read it. */
function errorMessage(error) {
    if (error !== null && typeof error === 'object' && 'message' in error) {
        const message = error.message;
        if (message !== null && message !== undefined)
            return String(message);
    }
    return String(error);
}
/** The `code` of an unknown thrown value (`ENOENT` and friends). */
function errorCode(error) {
    if (error !== null && typeof error === 'object' && 'code' in error) {
        const code = error.code;
        return typeof code === 'string' ? code : undefined;
    }
    return undefined;
}
/** Whether a value is a plain record of string header values. */
function isHeaderMap(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value))
        return false;
    return Object.entries(value).every(([key, item]) => typeof key === 'string' && typeof item === 'string');
}
/** Coerce a value to a number clamped to [min, max], or min when not finite. */
function clampNumber(value, min, max) {
    const number = Number(value);
    if (!Number.isFinite(number))
        return min;
    return Math.min(max, Math.max(min, number));
}
/**
 * The automatic judgment switch and its hourly budget.
 */
function autoConfig(raw, fallback) {
    const input = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const maxPerHour = Math.round(clampNumber(input.maxPerHour ?? fallback.maxPerHour, 1, 200));
    return { enabled: input.enabled !== false, maxPerHour };
}
/**
 * Validate and normalize a whole judge configuration.
 */
export function validateConfig(input) {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
        return { ok: false, problem: 'configuration must be an object' };
    }
    const root = input;
    const defaults = defaultConfig();
    const models = root.models ?? defaults.models;
    if (!Array.isArray(models) || models.length > 3) {
        return { ok: false, problem: 'models must be a list of at most 3 entries' };
    }
    const seen = new Set();
    const cleanModels = [];
    for (const model of models) {
        if (model === null || typeof model !== 'object')
            return { ok: false, problem: 'each model needs provider and id' };
        const record = model;
        const provider = String(record.provider ?? '').trim();
        const id = String(record.id ?? '').trim();
        if (provider.length === 0 || id.length === 0)
            return { ok: false, problem: 'each model needs provider and id' };
        const key = `${provider}/${id}`;
        if (seen.has(key))
            continue;
        seen.add(key);
        cleanModels.push({ provider, id });
    }
    const rawFast = (root.fast ?? {});
    const kind = String(rawFast.kind ?? defaults.fast.kind).trim();
    if (!FAST_KINDS.includes(kind))
        return { ok: false, problem: `fast.kind must be one of ${FAST_KINDS.join(', ')}` };
    if (!isHeaderMap(rawFast.headers ?? {}))
        return { ok: false, problem: 'fast.headers must map names to strings' };
    const rawPrompt = root.prompt;
    let prompt = null;
    if (rawPrompt !== null && rawPrompt !== undefined) {
        if (typeof rawPrompt !== 'string')
            return { ok: false, problem: 'prompt must be a string or null' };
        if (rawPrompt.length > PROMPT_MAX_CHARS)
            return { ok: false, problem: `prompt is longer than ${PROMPT_MAX_CHARS} characters` };
        prompt = rawPrompt.length === 0 ? null : rawPrompt;
    }
    const rawPrivacy = (root.privacy ?? {});
    const rawMarkers = rawPrivacy.markers ?? [];
    if (!Array.isArray(rawMarkers))
        return { ok: false, problem: 'privacy.markers must be a list' };
    const markers = rawMarkers
        .map((marker) => String(marker).trim())
        .filter((marker) => marker.length > 0 && marker.length <= 200)
        .slice(0, 200);
    const rawEscalation = (root.escalation ?? {});
    const applyAbove = clampNumber(rawEscalation.applyAbove ?? defaults.escalation.applyAbove, 0, 1);
    const escalateBelow = clampNumber(rawEscalation.escalateBelow ?? defaults.escalation.escalateBelow, 0, 1);
    if (escalateBelow > applyAbove) {
        return { ok: false, problem: 'escalation.escalateBelow cannot be above escalation.applyAbove' };
    }
    const timeoutMs = Math.round(clampNumber(rawFast.timeoutMs ?? defaults.fast.timeoutMs, 500, 60_000));
    return {
        ok: true,
        value: {
            version: 1,
            fast: {
                enabled: rawFast.enabled === true,
                kind,
                baseURL: String(rawFast.baseURL ?? defaults.fast.baseURL).trim(),
                path: String(rawFast.path ?? defaults.fast.path).trim(),
                model: String(rawFast.model ?? defaults.fast.model).trim(),
                apiKeyEnv: String(rawFast.apiKeyEnv ?? defaults.fast.apiKeyEnv).trim(),
                credential: String(rawFast.credential ?? defaults.fast.credential).trim(),
                authHeader: String(rawFast.authHeader ?? defaults.fast.authHeader).trim(),
                authScheme: String(rawFast.authScheme ?? defaults.fast.authScheme).trim(),
                headers: Object.fromEntries(Object.entries((rawFast.headers ?? {})).map(([name, value]) => [
                    String(name),
                    String(value),
                ])),
                timeoutMs,
            },
            escalation: {
                applyAbove,
                escalateBelow,
                alwaysForPromote: rawEscalation.alwaysForPromote !== false,
                escalateWhenUnsure: rawEscalation.escalateWhenUnsure === true,
            },
            models: cleanModels,
            prompt,
            privacy: { guard: rawPrivacy.guard !== false, markers },
            auto: autoConfig(root.auto, defaults.auto),
        },
    };
}
/**
 * Read `judge.json`, falling back to defaults when it is missing or broken.
 */
export function readJudgeConfig(dir) {
    const file = path.join(dir, JUDGE_FILE);
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    }
    catch (error) {
        if (errorCode(error) === 'ENOENT')
            return { config: defaultConfig(), source: 'defaults' };
        return { config: defaultConfig(), source: 'defaults', problem: `judge.json is unreadable: ${errorMessage(error)}` };
    }
    let parsed;
    try {
        parsed = JSON.parse(text);
    }
    catch (error) {
        return { config: defaultConfig(), source: 'file', problem: `judge.json is not valid JSON: ${errorMessage(error)}` };
    }
    const checked = validateConfig({ ...defaultConfig(), ...parsed });
    if (!checked.ok)
        return { config: defaultConfig(), source: 'file', problem: `judge.json was ignored: ${checked.problem}` };
    return { config: checked.value, source: 'file' };
}
/**
 * Write the whole configuration, atomically, keeping one backup.
 */
export function writeJudgeConfig(dir, input) {
    const checked = validateConfig(input);
    if (!checked.ok)
        return checked;
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, JUDGE_FILE);
    if (fs.existsSync(file)) {
        try {
            fs.copyFileSync(file, `${file}.bak`);
        }
        catch {
            /* a backup that cannot be written is not worth failing the save */
        }
    }
    const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmp, `${JSON.stringify(checked.value, null, 2)}\n`);
    fs.renameSync(tmp, file);
    return { ok: true, config: checked.value };
}
/**
 * The prompt the judge actually uses: the user's text when there is one, the
 * built-in default otherwise.
 */
export function effectivePrompt(config) {
    const prompt = config?.prompt;
    return typeof prompt === 'string' && prompt.trim().length > 0 ? prompt : DEFAULT_PROMPT;
}
/**
 * Append one judgment line to the audit log, capping the file size.
 */
export function appendJudgeLog(dir, line) {
    const file = path.join(dir, LOG_FILE);
    try {
        fs.mkdirSync(dir, { recursive: true });
        fs.appendFileSync(file, `${JSON.stringify(line)}\n`);
        const stat = fs.statSync(file);
        if (stat.size > 2_000_000) {
            const lines = fs.readFileSync(file, 'utf8').trimEnd().split('\n');
            fs.writeFileSync(file, `${lines.slice(-2000).join('\n')}\n`);
        }
    }
    catch {
        /* the audit log is best effort; losing one line must not fail a verdict */
    }
}
export { DEFAULT_PROMPT, TARGETS, VERDICTS };
