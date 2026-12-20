/**
 * Judge model catalogue helpers: listing provider models, resolving the
 * models stage 2 will call, and picking the model one investigation
 * verdict is asked of.
 *
 * @module dsh-self-improvement/judge/models
 */
import { errorMessage } from './clamp.js';
/**
 * The models stage 2 will call: the configured list, or the DSH default.
 *
 */
export function resolveJudgeModels(config, defaultModelOf) {
    if (Array.isArray(config.models) && config.models.length > 0) {
        return { models: config.models.map((model) => ({ provider: model.provider, id: model.id })), source: 'configured' };
    }
    const selection = typeof defaultModelOf === 'function' ? defaultModelOf() : undefined;
    if (selection !== undefined && selection !== null && selection.provider && selection.model) {
        return {
            models: [{ provider: selection.provider, id: selection.model }],
            source: 'default',
        };
    }
    return { models: [], source: 'none' };
}
/**
 * The model one investigation verdict is asked of.
 *
 * The investigation block wins when it names a provider or a model, and the
 * judge's own selection fills whatever it leaves empty. An override that keeps
 * the judge's pair also keeps its reasoning effort.
 *
 */
export function investigationModel(fallback, request) {
    const provider = String(request?.provider ?? '').trim();
    const id = String(request?.model ?? '').trim();
    if (provider.length === 0 && id.length === 0)
        return fallback;
    const resolvedProvider = provider.length > 0 ? provider : fallback?.provider;
    const resolvedId = id.length > 0 ? id : fallback?.id;
    if (typeof resolvedProvider !== 'string' || resolvedProvider.length === 0)
        return undefined;
    if (typeof resolvedId !== 'string' || resolvedId.length === 0)
        return undefined;
    if (resolvedProvider === fallback?.provider && resolvedId === fallback?.id)
        return fallback;
    return { provider: resolvedProvider, id: resolvedId };
}
/**
 * Ask every registered provider for its catalogue, tolerating one that throws.
 *
 */
export async function listJudgeModels(llm) {
    if (llm === undefined || llm === null || typeof llm.listProviders !== 'function')
        return [];
    let providers = [];
    try {
        providers = llm.listProviders();
    }
    catch {
        return [];
    }
    const out = [];
    for (const provider of providers) {
        const entry = { id: provider.id, name: provider.name ?? provider.id, models: [] };
        try {
            // Call the method on the service object: the host implementation reads its own registry through `this`.
            if (typeof llm.listModels !== 'function')
                throw new Error('llm.listModels is not available');
            const models = await llm.listModels(provider.id);
            entry.models = (models ?? []).map((model) => ({ id: model.id, name: model.name ?? model.id }));
        }
        catch (error) {
            entry.problem = errorMessage(error).slice(0, 200);
        }
        out.push(entry);
    }
    return out;
}
