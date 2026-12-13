/**
 * Self-improvement panel entry point.
 *
 * The source lives in client/src; `npm run build:client` bundles it into
 * client.js, which is the file the DSH client loader registers. Edit the source,
 * not the generated bundle.
 */
import { en, ptBR, sidebar, NS, PANEL_ID, PACKAGE_NAME } from './data.js';
import { createPanel } from './panel.js';
import { createSettings } from './settings.js';

window.__ModuleLoader__.load({
  id: 'dsh-self-improvement',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const Panel = createPanel({ React, h });
    const PluginSettings = createSettings({ React, h });

    function Icon() {
      return h(
        'svg',
        { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' },
        h('path', { d: 'M12 3a5 5 0 0 0-5 5v1.2A4 4 0 0 0 5 13a4 4 0 0 0 1.4 3A3.5 3.5 0 0 0 9 21h3' }),
        h('path', { d: 'M12 3a5 5 0 0 1 5 5v1.2A4 4 0 0 1 19 13a4 4 0 0 1-1.4 3A3.5 3.5 0 0 1 15 21h-3' }),
        h('path', { d: 'M9 9.5h6M9 14h6' }),
      );
    }

    /**
     * The page.
     *
     * @param {object} props - `{t, refreshSeconds}` from the slot injection.
     */

    function openBundleSettings(ctx) {
      try {
        const navigation = ctx && typeof ctx.get === 'function' ? ctx.get('pluginNavigation') : undefined;
        if (navigation && typeof navigation.openBundle === 'function') {
          navigation.openBundle(PACKAGE_NAME);
          // The bundle page renders its README before the config slot. Land on
          // the settings section instead of making the person scroll past it.
          let tries = 0;
          const find = () => {
            const element = document.querySelector('[data-self-improvement-settings]');
            if (element !== null) {
              element.scrollIntoView({ behavior: 'smooth', block: 'start' });
              return;
            }
            tries += 1;
            if (tries < 20) setTimeout(find, 150);
          };
          setTimeout(find, 350);
          return true;
        }
      } catch {
        // The service may be absent in a bare composition.
      }
      return false;
    }

        function apply(ctx, config) {
          const t = ctx.locale.bind(NS);
          if (/^pt(-|$)/i.test(String(config?.language ?? 'en'))) sidebar.label = ptBR.panel;
          ctx.effect(() => ctx.locale.register(NS, { en, 'pt-BR': ptBR }), 'self-improvement: dictionaries');
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              {
                name: 'sidebar.panellist',
                id: PANEL_ID,
                order: 26,
                locale: NS,
                label: () => sidebar.label,
              },
              Icon,
            ),
          );
          // The bundle page in the Plugins panel gets a settings section. The key is
          // the package name, which is what the page uses to attach the section.
          ctx.slots.inject('plugins.bundle.config', () =>
            ctx.slots.register(
              {
                name: 'plugins.bundle.config',
                key: PACKAGE_NAME,
                locale: NS,
              },
              (props) => h(PluginSettings, { ...(props ?? {}), ctx }),
            ),
          );
          ctx.slots.inject('main', () =>
            ctx.slots.register(
              {
                name: 'main',
                key: PANEL_ID,
                locale: NS,
                inject: () => ({
                  t,
                  refreshSeconds: Number(config?.panel?.refreshSeconds) || 30,
                  openSettings: () => openBundleSettings(ctx),
                }),
              },
              Panel,
            ),
          );
        }

    return { inject: ['slots', 'locale'], apply };
  },
});
