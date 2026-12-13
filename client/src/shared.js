import { styles } from './data.js';

export function createShared(h) {
function languageControl(t, summary, current, onChange, saved) {
  const configured = summary?.config?.language ?? 'en';
  const value = current ?? configured;
  const known = Array.isArray(summary?.config?.languages) && summary.config.languages.length > 0
    ? summary.config.languages
    : ['en', 'pt-BR'];
  const supported = ['en', 'pt-BR'];
  const options = [...new Set([...known.filter((code) => supported.includes(code)), value])];
  return h(
    'label',
    { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' } },
    h('span', null, t('language')),
    select({ ...styles.input, minWidth: 96, width: 108 }, options.map((code) => [code, code]), value, onChange),
    supported.includes(value) ? null : h('span', { style: styles.pill }, t('languageFallback')),
    saved !== undefined && saved === value ? h('span', { style: styles.pill }, t('languageSaved')) : null,
  );
}

/**
 * The decision mode picker.
 *
 * manual keeps the proposal and the approval buttons; agent lets the tool
 * and the judge write the rule. It writes through the plugin route, so the
 * choice lands in the profile patch like the language picker.
 *
 * @param {function} t @param {string} current @param {function} onChange
 * @param {string|undefined} saved
 */
function modeControl(t, current, onChange, saved) {
  const value = current === 'agent' ? 'agent' : 'manual';
  return h(
    'label',
    { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' } },
    h('span', null, t('mode')),
    select({ ...styles.input, minWidth: 96, width: 108 }, [['agent', t('modeAgent')], ['manual', t('modeManual')]], value, onChange),
    saved !== undefined ? h('span', { style: styles.pill }, t('modeSaved')) : null,
  );
}

function field(t, label, control) {
  return h('label', { style: styles.field }, h('span', { style: styles.label }, t(label)), control);
}

function textarea(value, onChange, rows) {
  return h('textarea', {
    style: styles.textarea,
    rows: rows ?? 3,
    value: value ?? '',
    onChange: (event) => onChange(event.target.value),
  });
}

function select(style, options, value, onChange, ariaLabel) {
  return h(
    'select',
    { style, value: value ?? '', onChange: (event) => onChange(event.target.value), ...(ariaLabel ? { 'aria-label': ariaLabel } : {}) },
    options.map(([optionValue, label]) => h('option', { key: optionValue, value: optionValue }, label)),
  );
}

/**
 * The plugin settings page in the Plugins panel.
 *
 * It reads the resolved configuration from `/summary` and writes a partial
 * patch to `/settings`; the host merges it into the profile patch and the
 * schema validates it. The markdown store is never touched here.
 */

  return { select, languageControl, modeControl };
}
