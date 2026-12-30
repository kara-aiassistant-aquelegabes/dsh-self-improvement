/**
 * Model-callable tools.
 *
 * Eight tools, and the names say what they do. The model logs a lesson, searches
 * what is already there, updates an entry or a promotion, turns a promotion into
 * a rule, inspects duplicates, asks the judge and edits journal categories. In
 * manual mode the promotion tool returns a proposal and a person decides. In
 * agent mode the same tool writes the rule through the validated writer and
 * settles the records, and the panel has no approval controls.
 *
 * Every tool that writes prose carries the store's language instruction in its
 * description, because that is the text the model reads on each turn.
 *
 * @module dsh-self-improvement/tools
 */
import { languageDirective, languageOf } from './language.js';
import { logTool, searchTool, updateTool } from './tools-entries.js';
import { promoteTool } from './tools-promote.js';
import { consolidateTool, mergeTool } from './tools-maintenance.js';
import { judgeTool } from './tools-judge.js';
import { journalConfigTool } from './journal/tool.js';
/** Register the model-callable learning tools and return sync and dispose handles for language changes and teardown. */
export function registerTools(ctx, deps) {
    if (ctx.tools === undefined)
        return { sync: () => { }, dispose: () => { } };
    const { store, configOf, dshHome, judge, onApplied } = deps;
    const note = typeof deps.note === 'function' ? deps.note : () => { };
    let disposeMounted;
    let mountedLanguage;
    /** Register every tool once with the current language directive. */
    function mount(language) {
        if (typeof disposeMounted === 'function')
            disposeMounted();
        const directive = languageDirective(language);
        const tools = [
            logTool({ store, note, directive }),
            searchTool({ store }),
            updateTool({ store, configOf, directive }),
            promoteTool({ store, configOf, dshHome, directive, onApplied }),
            consolidateTool({ store, configOf }),
            mergeTool({ store }),
        ];
        if (judge !== undefined)
            tools.push(judgeTool({ judge, configOf, directive }));
        tools.push(journalConfigTool({ dataDir: store.dir, language }));
        const toolsService = ctx.tools;
        const disposers = tools.map((tool) => toolsService.register(tool));
        disposeMounted = () => {
            for (const dispose of disposers)
                if (typeof dispose === 'function')
                    dispose();
        };
        mountedLanguage = language;
    }
    mount(languageOf(configOf()?.language));
    /** Re-register the tools when the configured language changed. */
    function sync() {
        const language = languageOf(configOf()?.language);
        if (language === mountedLanguage)
            return;
        try {
            mount(language);
        }
        catch (error) {
            ctx.logger?.('self-improvement')?.warn?.(`tool re-registration failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    return {
        sync,
        dispose: () => {
            if (typeof disposeMounted === 'function')
                disposeMounted();
            disposeMounted = undefined;
            mountedLanguage = undefined;
        },
    };
}
