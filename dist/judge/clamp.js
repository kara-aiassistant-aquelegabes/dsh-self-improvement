/**
 * Small numeric, marker and error helpers shared by the judge modules.
 *
 * @module dsh-self-improvement/judge/clamp
 */
/** The message of an unknown thrown value, as the original `error?.message ?? error` read it. */
export function errorMessage(error) {
    if (error !== null && typeof error === 'object' && 'message' in error) {
        const message = error.message;
        if (message !== null && message !== undefined)
            return String(message);
    }
    return String(error);
}
/** The `status` of an unknown thrown value, when it carries one. */
export function errorStatus(error) {
    if (error !== null && typeof error === 'object' && 'status' in error) {
        return error.status;
    }
    return undefined;
}
/** The `body` of an unknown thrown value, when it is a string. */
export function errorBody(error) {
    if (error !== null && typeof error === 'object' && 'body' in error) {
        const body = error.body;
        return typeof body === 'string' ? body : undefined;
    }
    return undefined;
}
/** Priority order used when picking which pending entries to judge first. */
export const PRIORITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };
/** Whether `text` contains any non-empty marker, case-insensitively. */
export function matchesMarker(text, markers) {
    if (!Array.isArray(markers) || markers.length === 0)
        return false;
    const haystack = String(text ?? '').toLowerCase();
    return markers.some((marker) => marker.length > 0 && haystack.includes(marker.toLowerCase()));
}
/** Parse `value` as an integer clamped to [`min`, `max`], or `fallback` when it is not finite. */
export function clampInt(value, min, max, fallback) {
    const number = Number.parseInt(String(value ?? ''), 10);
    if (!Number.isFinite(number))
        return fallback;
    return Math.min(max, Math.max(min, number));
}
/** Coerce `value` to a number clamped to [`min`, `max`], or `fallback` when it is not finite. */
export function clampNumber(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number))
        return fallback;
    return Math.min(max, Math.max(min, number));
}
/** Round `value` to two decimal places, or 0 when it is not finite. */
export function round(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number * 100) / 100 : 0;
}
