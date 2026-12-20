/**
 * Self-improvement panel entry point.
 *
 * Registers the locale dictionaries, the sidebar panel entry, the bundle
 * settings section and the main panel slot. The bundled registration wraps
 * this module in the lazy-CJS contract `window.__ModuleLoader__.load`;
 * `react` and the client primitives stay external at bundle time.
 *
 * @module dsh-self-improvement/client
 */
import * as React from 'react';
import {
  Button,
  Checkbox,
  IconRefreshOutlineRegular,
  IconSettingsOutlineRegular,
  Input,
  Menu,
  SegmentedTabs,
  Switch,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives/client';
import { dictionaries, NS, PANEL_ID, PACKAGE_NAME } from './data.js';
import { createPanel } from './panel.js';
import { createSettings } from './settings.js';
import { createSearchableSelect } from './searchable-select.js';
import { createSearchableMultiSelect } from './searchable-multi-select.js';
import { openPluginSettings } from './open-plugin-settings.js';
import type { ClientConfig, ClientContext, CreateElement, SettingsProps, UiBag } from './types.js';
import { FIELDS, TABS } from './fields.js';

/** `React.createElement`, aliased as `h` by the factories. */
const h: CreateElement = React.createElement;

/** Native atoms and React handed to the panel and settings factories. */
const ui: UiBag = {
  React,
  h,
  Button,
  Tooltip,
  SegmentedTabs,
  Switch,
  Checkbox,
  Input,
  Menu,
  IconRefreshOutlineRegular,
  IconSettingsOutlineRegular,
};

/** Searchable single-select built from the injected atoms. */
const SearchableSelect = createSearchableSelect({ React, Menu, Button });

/** Searchable multi-select built from the injected atoms. */
const SearchableMultiSelect = createSearchableMultiSelect({ React, Input, Checkbox, Button });

/** Sidebar panel component. */
const Panel = createPanel({ React, h, ui, SearchableSelect, SearchableMultiSelect });

/** Bundle settings section component. */
const PluginSettings = createSettings({ React, h, ui, SearchableSelect });

/** Sidebar navigation icon of the panel. */
function Icon(): React.ReactElement {
  return h(
    'svg',
    { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' },
    h('path', { d: 'M12 3a5 5 0 0 0-5 5v1.2A4 4 0 0 0 5 13a4 4 0 0 0 1.4 3A3.5 3.5 0 0 0 9 21h3' }),
    h('path', { d: 'M12 3a5 5 0 0 1 5 5v1.2A4 4 0 0 1 19 13a4 4 0 0 1-1.4 3A3.5 3.5 0 0 1 15 21h-3' }),
    h('path', { d: 'M9 9.5h6M9 14h6' }),
  );
}

/** Cordis injection list of the client half. */
export const inject = ['slots', 'locale'];

/**
 * Register the dictionaries and the panel, settings and main slots.
 *
 * @param ctx - client context carrying slots and locale services.
 * @param config - raw client configuration with the panel refresh interval.
 */
export function apply(ctx: ClientContext, config?: ClientConfig): void {
  const t = ctx.locale.bind(NS);
  ctx.effect(() => ctx.locale.register(NS, dictionaries), 'self-improvement: dictionaries');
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
      (props: SettingsProps) => h(PluginSettings, props ?? ({} as unknown as SettingsProps)),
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

/** Pure helpers exported for tests. */
export const helpers = {
  dictionaries,
  FIELDS,
  TABS,
};
