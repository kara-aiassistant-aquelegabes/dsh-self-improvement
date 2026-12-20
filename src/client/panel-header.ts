import type * as React from 'react';
import { styles } from './data.js';
import type { CreateElement, Translate, UiBag } from './types.js';

/** Dependencies injected into the panel header. */
export interface PanelHeaderDeps {
  h: CreateElement;
  ui: UiBag;
}

/** Inputs the panel header renders. */
export interface PanelHeaderProps {
  t: Translate;
  narrow: boolean;
  loading: boolean;
  agentMode: boolean;
  storeDir?: string;
  load: () => void;
  openSettings?: () => boolean;
  setSettingsError: (message: string | undefined) => void;
}

/** Render the panel header with its title, store line and icon-only actions. */
export function panelHeader({ h, ui }: PanelHeaderDeps, props: PanelHeaderProps): React.ReactElement {
  const { Button, Tooltip, IconRefreshOutlineRegular, IconSettingsOutlineRegular } = ui;
  const { t, narrow, loading, agentMode, storeDir, load, openSettings, setSettingsError } = props;
  return h(
    'div',
    { style: { ...styles.head, ...(narrow ? { flexDirection: 'column', alignItems: 'stretch' } : {}) } },
    h(
      'div',
      null,
      h('h1', { style: styles.title }, t('title')),
      h('p', { style: styles.sub }, t(agentMode ? 'agentSubtitle' : 'subtitle')),
      storeDir === undefined
        ? null
        : h('p', { style: { ...styles.sub, ...styles.mono } }, `${t('store')}: ${storeDir}`),
    ),
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, flexWrap: 'nowrap' } },
      loading ? h('span', { style: styles.pill }, t('indexing')) : null,
      h(
        Tooltip,
        { label: t('refresh'), side: 'bottom' },
        h(Button, {
          variant: 'ghost',
          'aria-label': t('refresh'),
          'data-refresh': true,
          disabled: loading,
          icon: h(IconRefreshOutlineRegular, { size: 18 }),
          onClick: load,
        }),
      ),
      h(
        Tooltip,
        { label: t('pluginSettings'), side: 'bottom' },
        h(Button, {
          variant: 'ghost',
          'aria-label': t('pluginSettings'),
          'data-plugin-settings-shortcut': true,
          icon: h(IconSettingsOutlineRegular, { size: 18 }),
          onClick: () => {
            setSettingsError(undefined);
            let opened = false;
            try {
              opened = typeof openSettings === 'function' && openSettings() === true;
            } catch {
              opened = false;
            }
            if (!opened) setSettingsError(t('settingsUnavailable'));
          },
        }),
      ),
    ),
  );
}
