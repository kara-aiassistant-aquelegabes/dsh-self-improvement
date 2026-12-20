/**
 * Small numeric, marker and error helpers shared by the judge modules.
 *
 * @module dsh-self-improvement/judge/clamp
 */
/** The message of an unknown thrown value, as the original `error?.message ?? error` read it. */
export declare function errorMessage(error: unknown): string;
/** The `status` of an unknown thrown value, when it carries one. */
export declare function errorStatus(error: unknown): unknown;
/** The `body` of an unknown thrown value, when it is a string. */
export declare function errorBody(error: unknown): string | undefined;
/** Priority order used when picking which pending entries to judge first. */
export declare const PRIORITY_RANK: Record<string, number>;
/** Whether `text` contains any non-empty marker, case-insensitively. */
export declare function matchesMarker(text: string, markers: string[] | undefined): boolean;
/** Parse `value` as an integer clamped to [`min`, `max`], or `fallback` when it is not finite. */
export declare function clampInt(value: unknown, min: number, max: number, fallback: number): number;
/** Coerce `value` to a number clamped to [`min`, `max`], or `fallback` when it is not finite. */
export declare function clampNumber(value: unknown, min: number, max: number, fallback: number): number;
/** Round `value` to two decimal places, or 0 when it is not finite. */
export declare function round(value: unknown): number;
