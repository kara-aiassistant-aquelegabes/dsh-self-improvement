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
  IconClockOutlineRegular,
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
import { createJournalTimer } from './journal-timer.js';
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
  IconClockOutlineRegular,
};

/** Searchable single-select built from the injected atoms. */
const SearchableSelect = createSearchableSelect({ React, Menu, Button });

/** Searchable multi-select built from the injected atoms. */
const SearchableMultiSelect = createSearchableMultiSelect({ React, Input, Checkbox, Button });

/** Sidebar panel component. */
const Panel = createPanel({ React, h, ui, SearchableSelect, SearchableMultiSelect });

/** Bundle settings section component. */
const PluginSettings = createSettings({ React, h, ui, SearchableSelect });

/** Composer dock timer component. */
const JournalTimer = createJournalTimer({ React, h, ui });

/** Sidebar navigation icon of the panel. */
function Icon(): React.ReactElement {
  return h(
    'svg',
    { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
    h('path', { d: 'M6 18L18 6', strokeWidth: 1.5 }),
    h('path', { d: 'M7.5 3.6C6.9 2.8 5.6 2.7 4.8 3.4C4.2 3.9 4 4.6 4.2 5.3C3.2 5.6 2.6 6.5 2.8 7.5C3 8.4 3.8 9.1 4.7 9.3C5 10.2 5.8 10.9 6.8 11C7 11 7.3 10.9 7.5 10.7' }),
    h('path', { d: 'M7.5 3.6C8.1 2.8 9.4 2.7 10.2 3.4C10.8 3.9 11 4.6 10.8 5.3C11.8 5.6 12.4 6.5 12.2 7.5C12 8.4 11.2 9.1 10.3 9.3C10 10.2 9.2 10.9 8.2 11C8 11 7.7 10.9 7.5 10.7' }),
    h('path', { d: 'M7.5 3.8V10.5M5.1 6.6C5.7 6.1 6.5 6.1 7.1 6.5M9.9 8.5C9.3 8 8.5 8 7.9 8.4' }),
    h('path', { d: 'M18.6 18.3C18.8 17.5 19.2 16.9 19.7 16.4C20.2 15.9 20.5 15.4 20.5 15A3 3 0 0 0 14.5 15C14.5 15.4 14.8 15.9 15.3 16.4C15.8 16.9 16.2 17.5 16.4 18.3' }),
    h('path', { d: 'M15.3 19.7H19.7M16 21.5H19' }),
    h('path', { d: 'M18.7 12.9C19.2 13.2 19.5 13.8 19.6 14.4' }),
    h('path', { d: 'M17.5 11V9.8M19.9 12.6L20.9 11.6M21 15H22.2' }),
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
  ctx.slots.inject('conversation.composer.dock', () =>
    ctx.slots.register(
      {
        name: 'conversation.composer.dock',
        id: 'journal-timer',
        order: 2,
        locale: NS,
      },
      JournalTimer,
    ),
  );
}

/** Pure helpers exported for tests. */
export const helpers = {
  dictionaries,
  FIELDS,
  TABS,
};
