import type * as React from 'react';
import { styles } from './data.js';
import type { CreateElement, Translate } from './types.js';

/**
 * Small helpers shared by the panel and the settings page.
 *
 * Every visible label is passed through the host locale `t`; controls come
 * from the native primitives or from the local searchable select modules.
 */
export function createShared(h: CreateElement): {
  field: (t: Translate, label: string, control: React.ReactNode) => React.ReactElement;
  textarea: (value: string | undefined, onChange: (value: string) => void, rows?: number) => React.ReactElement;
} {
  /** Render a labeled field wrapper with the translated label above its control. */
  function field(t: Translate, label: string, control: React.ReactNode): React.ReactElement {
    return h('label', { style: styles.field }, h('span', { style: styles.label }, t(label)), control);
  }

  /** Render a textarea bound to a string value, defaulting to an empty string and three rows. */
  function textarea(
    value: string | undefined,
    onChange: (value: string) => void,
    rows?: number,
  ): React.ReactElement {
    return h('textarea', {
      style: styles.textarea,
      rows: rows ?? 3,
      value: value ?? '',
      onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value),
    });
  }

  return { field, textarea };
}

/** Message of a thrown value, falling back to its string form. */
export function errorMessage(failure: unknown): string {
  if (failure !== null && typeof failure === 'object' && 'message' in failure) {
    return String(failure.message);
  }
  return String(failure);
}

/** Name of a thrown value, when it carries one. */
export function errorName(failure: unknown): string | undefined {
  if (failure !== null && typeof failure === 'object' && 'name' in failure) {
    return String(failure.name);
  }
  return undefined;
}
