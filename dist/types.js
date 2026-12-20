/**
 * Shared shapes for the Host half: the narrow Cordis context, the store
 * records every module reads, and the effective configuration after schema
 * defaults and volatile unwrapping.
 *
 * The plugin does not import the full Cordis Context. It declares only the
 * surface it calls, reads optional services through the single typed
 * `readService` accessor, and keeps host types behind `import type`.
 *
 * @module dsh-self-improvement/types
 */
/**
 * Read one optional host service from the narrow plugin context.
 *
 * This is the single boundary where `unknown` becomes a service type; call
 * sites keep a nullish check and never cast inline.
 */
export function readService(ctx, name) {
    if (typeof ctx.get !== 'function')
        return undefined;
    const value = ctx.get(name);
    return value === null || value === undefined ? undefined : value;
}
