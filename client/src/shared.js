import { styles } from './data.js';

/**
 * Small helpers shared by the panel and the settings page.
 *
 * Every visible label is passed through the host locale `t`; controls come
 * from the native primitives or from the local searchable select modules.
 */
export function createShared(h) {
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

  return { field, textarea };
}
