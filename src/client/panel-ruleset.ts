import type * as React from 'react';
import { styles } from './data.js';
import { errorMessage, errorName } from './shared.js';
import type {
  ApiErrorPayload,
  PanelRulesetProps,
  PanelSharedDeps,
  RulesetExportPayload,
  RulesetRow,
  RulesetState,
} from './types.js';

/** Render the ruleset card with audit status counts, freshness, re-audit and export actions and per-rule details. */
export function rulesetSection(deps: PanelSharedDeps, props: PanelRulesetProps): React.ReactElement | null {
  const { h, t } = deps;
  const { Button } = deps.ui;
  const { ruleset, rulesetOpen, rulesetBusy, rulesetMessage, rulesetError, narrow, setRuleset, setRulesetOpen, setRulesetBusy, setRulesetMessage, setRulesetError, get, send } = props;
  /** Reload the ruleset state from the host, reporting any failure as a ruleset error. */
  async function refreshRuleset() {
    setRulesetError(undefined);
    try {
      setRuleset(await get<RulesetState>('/ruleset'));
    } catch (failure) {
      setRulesetError(errorMessage(failure));
    }
  }

  /** Trigger a ruleset audit (with a 60 second timeout), then show the outcome and refresh the state. */
  async function reAuditRuleset() {
    setRulesetBusy(true);
    setRulesetError(undefined);
    setRulesetMessage(undefined);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const response = await fetch('/api/dsh-ruleset/audit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ window_hours: Number(ruleset?.report?.windowHours ?? 720) || 720 }),
        signal: controller.signal,
      });
      const payload = (await response.json().catch(() => undefined)) as
        | (ApiErrorPayload & { ok?: boolean })
        | undefined;
      if (!response.ok || payload?.ok === false) {
        throw new Error(payload?.error?.message ?? t('httpError', { status: String(response.status) }));
      }
      setRulesetMessage(t('rulesetAudited'));
      await refreshRuleset();
    } catch (failure) {
      setRulesetError(
        errorName(failure) === 'AbortError' ? t('rulesetAuditTimeout') : errorMessage(failure),
      );
    } finally {
      clearTimeout(timer);
      setRulesetBusy(false);
    }
  }

  /** Export the ruleset policy, show the returned instructions and refresh the state. */
  async function exportRuleset() {
    setRulesetBusy(true);
    setRulesetError(undefined);
    setRulesetMessage(undefined);
    try {
      const result = await send<RulesetExportPayload>('/ruleset/export', {});
      setRulesetMessage(result?.instructions ?? t('rulesetExported'));
      await refreshRuleset();
    } catch (failure) {
      setRulesetError(errorMessage(failure));
    } finally {
      setRulesetBusy(false);
    }
  }

  if (ruleset === undefined) return null;
  if (ruleset.enabled === false) return null;
  const report = ruleset.report;
  const reportRows = Array.isArray(report?.rows) ? report.rows : [];
  const reportSummary = report?.summary ?? {};
  /** Return the localized label for a ruleset row status, falling back to the raw value. */
  const rulesetStatusLabel = (value: string): string => {
    const labels: Record<string, string> = {
      pass: t('rulesetPass'),
      violation: t('rulesetViolation'),
      warn: t('rulesetWarn'),
      stat: t('rulesetStat'),
      unknown: t('rulesetUnknown'),
    };
    return labels[value] ?? value;
  };
  /** Return the display color for a ruleset row status. */
  const statusColor = (value: string): string =>
    value === 'violation' ? 'var(--dsw-alias-state-error-primary)' : value === 'warn' ? 'var(--dsw-alias-state-warning-primary)' : 'var(--dsw-alias-label-secondary)';
  /** Return a row's detail text, translating the undeclared-predicate case for unknown rows. */
  const rowDetail = (row: RulesetRow): string =>
    row.status === 'unknown' && /未声明谓词|semantic 规则/.test(String(row.detail ?? '')) ? t('rulesetNoPredicate') : row.detail || '';
  return h(
    'div',
    { style: { ...styles.judgeCard, marginBottom: 16 } },
    h(
      'div',
      { style: { ...styles.head, ...(narrow ? { flexDirection: 'column', alignItems: 'stretch', gap: 8 } : {}) } },
      h(
        'div',
        null,
        h('h2', { style: { ...styles.sectionTitle, margin: '0 0 4px' } }, t('rulesetTitle')),
        h('p', { style: styles.note }, ruleset.available ? t('rulesetIntro') : t('rulesetMissing')),
      ),
      h(
        'div',
        { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
        h(Button, { variant: 'outline', disabled: rulesetBusy, onClick: reAuditRuleset }, t('rulesetAuditNow')),
        h(Button, { variant: 'outline', onClick: refreshRuleset }, t('rulesetRefresh')),
        h(Button, { variant: 'outline', disabled: rulesetBusy, onClick: exportRuleset }, t('rulesetExport')),
      ),
    ),
    ruleset.available
      ? h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 } },
          ...['pass', 'violation', 'warn', 'stat', 'unknown'].map((status) =>
            h(
              'span',
              { key: status, style: { ...styles.pill, color: statusColor(status) } },
              `${rulesetStatusLabel(status)}: ${Number(reportSummary[status] ?? 0)}`,
            ),
          ),
        )
      : null,
    ruleset.available
      ? h(
          'div',
          { style: { ...styles.note, marginTop: 6 } },
          h(
            'span',
            {
              style: {
                ...styles.pill,
                color: ruleset.stale ? 'var(--dsw-alias-state-warning-primary)' : 'var(--dsw-alias-label-secondary)',
              },
            },
            ruleset.stale ? t('rulesetStale') : t('rulesetFresh'),
          ),
          ruleset.sidecar ? ` ${t('rulesetSidecar')}` : '',
        )
      : null,
    report?.at
      ? h('div', { style: { ...styles.note, ...styles.mono, marginTop: 6 } }, `${t('rulesetLast')}: ${new Date(report.at).toLocaleString()}`)
      : null,
    rulesetError ? h('div', { style: { ...styles.error, marginTop: 8 } }, rulesetError) : null,
    rulesetMessage ? h('div', { style: { ...styles.banner, marginTop: 8 } }, rulesetMessage) : null,
    reportRows.length > 0
      ? h(
          Button,
          { variant: 'outline', size: 'sm', onClick: () => setRulesetOpen((value) => !value), style: { marginTop: 8 } },
          rulesetOpen ? t('rulesetHide') : t('rulesetDetails'),
        )
      : null,
    rulesetOpen && reportRows.length > 0
      ? h(
          'div',
          { style: { maxHeight: 360, overflow: 'auto', marginTop: 8 } },
          reportRows.map((row) =>
            h(
              'div',
              { key: row.id, style: { ...styles.detail, marginBottom: 6 } },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                h('strong', { style: { fontWeight: 500 } }, row.title || row.id),
                h('span', { style: { ...styles.pill, color: statusColor(row.status) } }, rulesetStatusLabel(row.status)),
              ),
              h(
                'div',
                { style: { ...styles.note, ...styles.mono, wordBreak: 'break-word' } },
                `${row.id} · ${Number(row.hits ?? 0)}/${Number(row.base ?? 0)} · ${rowDetail(row)}`,
              ),
            ),
          ),
        )
      : null,
    ruleset.available && reportRows.length === 0 ? h('p', { style: styles.note }, t('rulesetNoRules')) : null,
  );
}
