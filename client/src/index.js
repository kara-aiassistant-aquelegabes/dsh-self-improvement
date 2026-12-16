/**
 * Self-improvement panel entry point.
 *
 * The source lives in client/src; `npm run build:client` bundles it into
 * client.js, which is the file the DSH client loader registers. Edit the source,
 * not the generated bundle.
 */
import { en, pt, es, zh, NS, PANEL_ID, PACKAGE_NAME } from './data.js';
import { createPanel } from './panel.js';
import { createSettings } from './settings.js';
import { createSearchableSelect } from './searchable-select.js';
import { createSearchableMultiSelect } from './searchable-multi-select.js';
import { openPluginSettings } from './open-plugin-settings.js';

window.__ModuleLoader__.load({
  id: 'dsh-self-improvement',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives/client');
    const { Button, Tooltip, SegmentedTabs, Switch, Checkbox, Input, Menu, IconSettingsOutlineRegular } = primitives;
    const ui = { React, h, Button, Tooltip, SegmentedTabs, Switch, Checkbox, Input, Menu, IconSettingsOutlineRegular };
    const SearchableSelect = createSearchableSelect({ React, Menu, Button });
    const SearchableMultiSelect = createSearchableMultiSelect({ React, Input, Checkbox, Button });
    const Panel = createPanel({ React, h, ui, SearchableSelect, SearchableMultiSelect });
    const PluginSettings = createSettings({ React, h, ui, SearchableSelect });

    function Icon() {
      return h(
        'svg',
        { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' },
        h('path', { d: 'M12 3a5 5 0 0 0-5 5v1.2A4 4 0 0 0 5 13a4 4 0 0 0 1.4 3A3.5 3.5 0 0 0 9 21h3' }),
        h('path', { d: 'M12 3a5 5 0 0 1 5 5v1.2A4 4 0 0 1 19 13a4 4 0 0 1-1.4 3A3.5 3.5 0 0 1 15 21h-3' }),
        h('path', { d: 'M9 9.5h6M9 14h6' }),
      );
    }

    function apply(ctx, config) {
      const t = ctx.locale.bind(NS);
      ctx.effect(() => ctx.locale.register(NS, { en, pt, es, zh }), 'self-improvement: dictionaries');
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 26,
            locale: NS,
            label: () => t('panel'),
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
          (props) => h(PluginSettings, props ?? {}),
        ),
      );
      ctx.slots.inject('main', () =>
        ctx.slots.register(
          {
            name: 'main',
            key: PANEL_ID,
            locale: NS,
            inject: () => ({
              refreshSeconds: Number(config?.panel?.refreshSeconds) || 30,
              openSettings: () => openPluginSettings(ctx, PACKAGE_NAME),
            }),
          },
          Panel,
        ),
      );
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
