/**
 * Self-improvement panel.
 *
 * One sidebar entry and one page. The page reads the bundle's own JSON route and
 * never touches the store files directly, so the validation, the backups and the
 * redaction stay in one place on the host.
 *
 * Editing here is ordinary editing: change a status, fix a summary you wrote
 * badly, delete an entry that was noise, approve a proposal. The panel does not
 * write AGENTS.md; approving a promotion marks it approved, and the agent
 * applies the snippet on the next session.
 *
 * @module dsh-self-improvement/client
 */

window.__ModuleLoader__.load({
  id: 'dsh-self-improvement',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'self-improvement';
    const PANEL_ID = 'self-improvement';
    const BASE = '/self-improvement';

    const en = {
      panel: 'Learnings',
      title: 'Self-improvement',
      subtitle: 'What the agent learned, what is waiting for approval, and what to fix by hand.',
      refresh: 'Refresh',
      store: 'Store',
      entries: 'Entries',
      pending: 'Pending',
      resolved: 'Resolved',
      promotions: 'Promotions',
      dueReview: 'Due for review',
      search: 'Search',
      searchPlaceholder: 'text, pattern, area or id',
      allTypes: 'All types',
      allStatuses: 'All statuses',
      type: 'Type',
      status: 'Status',
      priority: 'Priority',
      area: 'Area',
      pattern: 'Pattern',
      seen: 'Seen',
      last: 'Last',
      summary: 'Summary',
      details: 'Details',
      action: 'Prevention rule',
      resolution: 'Resolution',
      save: 'Save',
      saved: 'Saved.',
      remove: 'Delete',
      confirmRemove: 'Delete this entry from the file?',
      cancel: 'Cancel',
      open: 'Open',
      close: 'Close',
      empty: 'Nothing here yet. The agent logs an entry when you correct it or a tool fails, or you can ask it to.',
      emptyFiltered: 'No entry matches this filter.',
      approvedBanner: 'Approved and not applied yet: the agent writes the snippet into the target file at the start of the next session.',
      approve: 'Approve',
      reject: 'Reject',
      verify: 'Mark reviewed',
      verdict: 'Verdict',
      helped: 'Helped',
      neutral: 'Neutral',
      hurt: 'Hurt',
      target: 'Target',
      state: 'State',
      noPromotions: 'No promotion proposal. A pattern becomes one after it is seen often enough.',
      errorTitle: 'Could not read the store',
      retry: 'Try again',
      unreachable: 'The host did not answer.',
      updated: 'updated {value}',
      indexing: 'reading the store',
      privacy: 'Everything stays on this machine: the store is plain Markdown and the plugin makes no network call.',
      footer: 'Edit by hand in the store directory, or here. The panel rescans the files on every refresh.',
      ruleHint: 'One or two imperative lines. It is injected into the agent context, so keep it short.',
      language: 'Language',
      languageSaved: 'applies next turn',
    };

    const ptBR = {
      panel: 'Aprendizados',
      title: 'Auto-aprendizado',
      subtitle: 'O que o agente aprendeu, o que espera aprovação e o que corrigir à mão.',
      refresh: 'Atualizar',
      store: 'Store',
      entries: 'Entradas',
      pending: 'Pendentes',
      resolved: 'Resolvidas',
      promotions: 'Promoções',
      dueReview: 'Revisão vencida',
      search: 'Buscar',
      searchPlaceholder: 'texto, padrão, área ou id',
      allTypes: 'Todos os tipos',
      allStatuses: 'Todos os estados',
      type: 'Tipo',
      status: 'Estado',
      priority: 'Prioridade',
      area: 'Área',
      pattern: 'Padrão',
      seen: 'Visto',
      last: 'Último',
      summary: 'Resumo',
      details: 'Detalhes',
      action: 'Regra de prevenção',
      resolution: 'Resolução',
      save: 'Salvar',
      saved: 'Salvo.',
      remove: 'Excluir',
      confirmRemove: 'Excluir esta entrada do arquivo?',
      cancel: 'Cancelar',
      open: 'Abrir',
      close: 'Fechar',
      empty: 'Nada aqui ainda. O agente registra uma entrada quando você o corrige ou uma ferramenta falha, ou você pode pedir.',
      emptyFiltered: 'Nenhuma entrada casa com este filtro.',
      approvedBanner: 'Aprovado e ainda não aplicado: o agente escreve o trecho no arquivo de destino no começo da próxima sessão.',
      approve: 'Aprovar',
      reject: 'Recusar',
      verify: 'Marcar revisado',
      verdict: 'Veredito',
      helped: 'Ajudou',
      neutral: 'Neutro',
      hurt: 'Atrapalhou',
      target: 'Destino',
      state: 'Estado',
      noPromotions: 'Nenhuma proposta de promoção. Um padrão vira proposta depois de ser visto vezes suficientes.',
      errorTitle: 'Não foi possível ler o store',
      retry: 'Tentar de novo',
      unreachable: 'O host não respondeu.',
      updated: 'atualizado {value}',
      indexing: 'lendo o store',
      privacy: 'Tudo fica nesta máquina: o store é Markdown comum e o plugin não faz chamada de rede.',
      footer: 'Edite à mão no diretório do store, ou aqui. O painel relê os arquivos a cada atualização.',
      ruleHint: 'Uma ou duas linhas imperativas. Isso entra no contexto do agente, então seja curto.',
      language: 'Idioma',
      languageSaved: 'vale no próximo turno',
    };

    const TYPE_LABEL = {
      correction: 'correction',
      'knowledge-gap': 'knowledge gap',
      'best-practice': 'best practice',
      'capability-gap': 'capability gap',
      environment: 'environment',
      'tool-error': 'tool error',
      promotion: 'promotion',
    };

    const styles = {
      page: {
        boxSizing: 'border-box',
        height: '100%',
        overflow: 'auto',
        padding: '20px 24px 40px',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        fontFamily: 'inherit',
        fontSize: 13.5,
        lineHeight: 1.55,
      },
      head: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 18 },
      title: { margin: 0, fontSize: 19, fontWeight: 600, letterSpacing: '-0.01em' },
      sub: { margin: '4px 0 0', fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)', maxWidth: '78ch' },
      button: {
        appearance: 'none',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: 8,
        padding: '5px 11px',
        fontSize: 12.5,
        cursor: 'pointer',
      },
      buttonSmall: { padding: '3px 9px', fontSize: 12 },
      buttonDanger: { color: 'var(--dsw-alias-state-error-primary)', borderColor: 'var(--dsw-alias-state-error-primary)' },
      meters: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 18 },
      meter: {
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: 10,
        padding: '10px 12px',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      meterLabel: { fontSize: 11.5, color: 'var(--dsw-alias-label-secondary)' },
      meterValue: { fontSize: 20, fontWeight: 600, marginTop: 2 },
      banner: {
        border: '1px solid var(--dsw-alias-brand-primary)',
        borderRadius: 8,
        padding: '8px 11px',
        marginBottom: 14,
        fontSize: 12.5,
        color: 'var(--dsw-alias-label-primary)',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      filters: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'center' },
      input: {
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: 7,
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
        padding: '5px 9px',
        fontSize: 12.5,
        minWidth: 200,
      },
      table: { width: '100%', borderCollapse: 'collapse', fontSize: 12.5 },
      th: {
        textAlign: 'left',
        fontWeight: 500,
        color: 'var(--dsw-alias-label-secondary)',
        borderBottom: '1px solid var(--dsw-alias-border-l1)',
        padding: '6px 8px',
        whiteSpace: 'nowrap',
      },
      td: { borderBottom: '1px solid var(--dsw-alias-border-l1)', padding: '7px 8px', verticalAlign: 'top' },
      row: { cursor: 'pointer' },
      mono: { fontFamily: 'var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)', fontSize: 11.5 },
      pill: {
        display: 'inline-block',
        padding: '1px 7px',
        borderRadius: 999,
        border: '1px solid var(--dsw-alias-border-l1)',
        fontSize: 11,
        color: 'var(--dsw-alias-label-secondary)',
      },
      detail: {
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: 8,
        padding: '12px 14px',
        background: 'var(--dsw-alias-bg-layer-1)',
        margin: '2px 0 12px',
      },
      field: { display: 'block', marginBottom: 10 },
      label: { display: 'block', fontSize: 11.5, color: 'var(--dsw-alias-label-secondary)', marginBottom: 3 },
      textarea: {
        width: '100%',
        minHeight: 64,
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: 7,
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        padding: '6px 9px',
        fontSize: 12.5,
        fontFamily: 'inherit',
        resize: 'vertical',
      },
      actions: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 },
      note: { margin: '14px 0 0', fontSize: 11.5, color: 'var(--dsw-alias-label-secondary)' },
      error: {
        border: '1px solid var(--dsw-alias-state-error-primary)',
        borderRadius: 8,
        padding: '10px 12px',
        color: 'var(--dsw-alias-label-primary)',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      sectionTitle: { fontSize: 13, fontWeight: 600, margin: '22px 0 8px' },
    };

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
    function Panel({ t, refreshSeconds }) {
      const [summary, setSummary] = React.useState(undefined);
      const [rows, setRows] = React.useState([]);
      const [error, setError] = React.useState(undefined);
      const [loading, setLoading] = React.useState(true);
      const [filter, setFilter] = React.useState({ q: '', type: '', status: '' });
      const [open, setOpen] = React.useState(undefined);
      const [draft, setDraft] = React.useState(undefined);
      const [saved, setSaved] = React.useState(undefined);
      const [language, setLanguage] = React.useState(undefined);
      const [languageSaved, setLanguageSaved] = React.useState(undefined);

      const load = React.useCallback(async () => {
        try {
          const query = new URLSearchParams({ limit: '100' });
          if (filter.q.length > 0) query.set('q', filter.q);
          if (filter.type.length > 0) query.set('type', filter.type);
          if (filter.status.length > 0) query.set('status', filter.status);
          const [nextSummary, nextRows] = await Promise.all([
            fetch(`${BASE}/summary`, { headers: { accept: 'application/json' } }).then((r) => r.json()),
            fetch(`${BASE}/entries?${query.toString()}`, { headers: { accept: 'application/json' } }).then((r) => r.json()),
          ]);
          setSummary(nextSummary);
          setRows(Array.isArray(nextRows.entries) ? nextRows.entries : []);
          setError(undefined);
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        } finally {
          setLoading(false);
        }
      }, [filter.q, filter.type, filter.status]);

      React.useEffect(() => {
        load();
        const seconds = Number(refreshSeconds) > 0 ? Number(refreshSeconds) : 30;
        const timer = setInterval(load, seconds * 1000);
        return () => clearInterval(timer);
      }, [load, refreshSeconds]);

      async function send(path, body) {
        const response = await fetch(`${BASE}${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error?.message ?? 'request failed');
        return payload;
      }

      async function save(id) {
        try {
          await send('/entry', { id, ...draft });
          setSaved(id);
          setOpen(undefined);
          setDraft(undefined);
          await load();
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }

      async function applyLanguage(next) {
        setError(undefined);
        setLanguageSaved(undefined);
        try {
          const payload = await send('/language', { language: next });
          setLanguage(payload.language);
          setLanguageSaved(payload.language);
          await load();
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }

      async function remove(id) {
        try {
          await send('/entry', { id, op: 'delete' });
          setOpen(undefined);
          setDraft(undefined);
          await load();
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }

      async function decide(id, decision, verdict) {
        try {
          await send('/promotion', { id, decision, verdict });
          await load();
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }

      function openRow(row) {
        if (open === row.id) {
          setOpen(undefined);
          setDraft(undefined);
          return;
        }
        setOpen(row.id);
        setSaved(undefined);
        setDraft({
          status: row.status,
          priority: row.priority,
          tags: row.tags,
          summary: row.summary,
          details: row.details,
          action: row.action,
          resolution: row.resolution,
        });
      }

      const stats = summary?.stats;
      const promotions = rows.filter((row) => row.type === 'promotion');
      const entries = rows.filter((row) => row.type !== 'promotion');
      const approved = Array.isArray(summary?.approved) ? summary.approved : [];

      return h(
        'div',
        { style: styles.page, 'data-self-improvement-panel': true },
        h(
          'div',
          { style: styles.head },
          h(
            'div',
            null,
            h('h1', { style: styles.title }, t('title')),
            h('p', { style: styles.sub }, t('subtitle')),
            stats === undefined
              ? null
              : h('p', { style: { ...styles.sub, ...styles.mono } }, `${t('store')}: ${stats.dir}`),
          ),
          h(
            'div',
            { style: { display: 'flex', gap: 8, alignItems: 'center' } },
            loading ? h('span', { style: styles.pill }, t('indexing')) : null,
            languageControl(t, summary, language, applyLanguage, languageSaved),
            h('button', { type: 'button', style: styles.button, onClick: load }, t('refresh')),
          ),
        ),

        error === undefined
          ? null
          : h(
              'div',
              { style: styles.error },
              h('strong', null, t('errorTitle')),
              h('p', { style: { margin: '4px 0 0' } }, error),
              h('button', { type: 'button', style: { ...styles.button, marginTop: 8 }, onClick: load }, t('retry')),
            ),

        stats === undefined
          ? null
          : h(
              'div',
              { style: styles.meters },
              meter(t('entries'), stats.total),
              meter(t('pending'), stats.byStatus?.pending ?? 0),
              meter(t('resolved'), stats.byStatus?.resolved ?? 0),
              meter(t('promotions'), stats.promotions?.total ?? 0),
              meter(t('dueReview'), stats.promotions?.due ?? 0),
            ),

        approved.length === 0
          ? null
          : h(
              'div',
              { style: styles.banner },
              `${t('approvedBanner')} ${approved.map((row) => row.id).join(', ')}`,
            ),

        h(
          'div',
          { style: styles.filters },
          h('input', {
            style: styles.input,
            placeholder: t('searchPlaceholder'),
            value: filter.q,
            onChange: (event) => setFilter({ ...filter, q: event.target.value }),
            'aria-label': t('search'),
          }),
          select(styles.input, [
            ['', t('allTypes')],
            ...['correction', 'knowledge-gap', 'best-practice', 'capability-gap', 'environment', 'tool-error'].map((value) => [value, TYPE_LABEL[value] ?? value]),
          ], filter.type, (value) => setFilter({ ...filter, type: value })),
          select(styles.input, [
            ['', t('allStatuses')],
            ...['pending', 'resolved', 'promoted', 'wont-fix'].map((value) => [value, value]),
          ], filter.status, (value) => setFilter({ ...filter, status: value })),
        ),

        entries.length === 0
          ? h('p', { style: styles.note }, filter.q.length > 0 || filter.type.length > 0 || filter.status.length > 0 ? t('emptyFiltered') : t('empty'))
          : h(
              'table',
              { style: styles.table },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  h('th', { style: styles.th }, t('type')),
                  h('th', { style: styles.th }, t('summary')),
                  h('th', { style: styles.th }, t('pattern')),
                  h('th', { style: styles.th }, t('seen')),
                  h('th', { style: styles.th }, t('last')),
                  h('th', { style: styles.th }, t('status')),
                ),
              ),
              h(
                'tbody',
                null,
                entries.map((row) =>
                  h(
                    React.Fragment,
                    { key: row.id },
                    h(
                      'tr',
                      { style: styles.row, onClick: () => openRow(row) },
                      h('td', { style: styles.td }, h('span', { style: styles.pill }, TYPE_LABEL[row.type] ?? row.type)),
                      h(
                        'td',
                        { style: styles.td },
                        h('div', null, row.summary),
                        h('div', { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)' } }, `${row.id} · ${row.area}`),
                      ),
                      h('td', { style: { ...styles.td, ...styles.mono } }, row.pattern || '—'),
                      h('td', { style: styles.td }, String(row.count)),
                      h('td', { style: { ...styles.td, ...styles.mono } }, row.last),
                      h(
                        'td',
                        { style: styles.td },
                        h('span', { style: styles.pill }, row.status),
                        saved === row.id ? h('span', { style: { ...styles.pill, marginLeft: 6 } }, t('saved')) : null,
                      ),
                    ),
                    open === row.id && draft !== undefined
                      ? h(
                          'tr',
                          { key: `${row.id}-detail` },
                          h(
                            'td',
                            { colSpan: 6, style: styles.td },
                            h(
                              'div',
                              { style: styles.detail },
                              h('div', { style: { ...styles.mono, marginBottom: 8 } }, `${row.file} · ${row.scope} · ${row.source}`),
                              field(t, 'summary', textarea(draft.summary, (value) => setDraft({ ...draft, summary: value }))),
                              field(t, 'details', textarea(draft.details, (value) => setDraft({ ...draft, details: value }))),
                              field(t, 'action', textarea(draft.action, (value) => setDraft({ ...draft, action: value }))),
                              field(
                                t,
                                'resolution',
                                textarea(draft.resolution, (value) => setDraft({ ...draft, resolution: value }), 40),
                              ),
                              h(
                                'div',
                                { style: styles.filters },
                                h('label', { style: styles.label }, t('status')),
                                select(
                                  styles.input,
                                  ['pending', 'resolved', 'promoted', 'wont-fix'].map((value) => [value, value]),
                                  draft.status,
                                  (value) => setDraft({ ...draft, status: value }),
                                ),
                                h('label', { style: styles.label }, t('priority')),
                                select(
                                  styles.input,
                                  ['low', 'medium', 'high', 'critical'].map((value) => [value, value]),
                                  draft.priority,
                                  (value) => setDraft({ ...draft, priority: value }),
                                ),
                              ),
                              h(
                                'div',
                                { style: styles.actions },
                                h('button', { type: 'button', style: styles.button, onClick: () => save(row.id) }, t('save')),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    style: { ...styles.button, ...styles.buttonDanger },
                                    onClick: () => {
                                      if (window.confirm(t('confirmRemove'))) remove(row.id);
                                    },
                                  },
                                  t('remove'),
                                ),
                                h(
                                  'button',
                                  { type: 'button', style: styles.button, onClick: () => openRow(row) },
                                  t('close'),
                                ),
                              ),
                            ),
                          ),
                        )
                      : null,
                  ),
                ),
              ),
            ),

        h('h2', { style: styles.sectionTitle }, t('promotions')),
        promotions.length === 0
          ? h('p', { style: styles.note }, t('noPromotions'))
          : h(
              'table',
              { style: styles.table },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  h('th', { style: styles.th }, t('state')),
                  h('th', { style: styles.th }, t('pattern')),
                  h('th', { style: styles.th }, t('target')),
                  h('th', { style: styles.th }, t('action')),
                  h('th', { style: styles.th }, t('verdict')),
                ),
              ),
              h(
                'tbody',
                null,
                promotions.map((row) =>
                  h(
                    'tr',
                    { key: row.id },
                    h('td', { style: styles.td }, h('span', { style: styles.pill }, row.state || 'pending')),
                    h(
                      'td',
                      { style: styles.td },
                      h('div', { style: styles.mono }, row.pattern || '—'),
                      h('div', { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)' } }, row.id),
                    ),
                    h('td', { style: { ...styles.td, ...styles.mono } }, row.target || '—'),
                    h('td', { style: styles.td }, row.summary || row.action || '—'),
                    h(
                      'td',
                      { style: styles.td },
                      row.verdict ? h('span', { style: styles.pill }, row.verdict) : null,
                      h(
                        'div',
                        { style: styles.actions },
                        row.state === 'pending' || row.state === 'proposed'
                          ? h('button', { type: 'button', style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, 'approve') }, t('approve'))
                          : null,
                        row.state === 'pending' || row.state === 'proposed'
                          ? h('button', { type: 'button', style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, 'reject') }, t('reject'))
                          : null,
                        row.state === 'applied'
                          ? h('button', { type: 'button', style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, 'verify', 'helped') }, t('verify'))
                          : null,
                      ),
                    ),
                  ),
                ),
              ),
            ),

        h('p', { style: styles.note }, t('privacy')),
        h('p', { style: styles.note }, t('footer')),
      );
    }

    function meter(label, value) {
      return h('div', { style: styles.meter }, h('div', { style: styles.meterLabel }, label), h('div', { style: styles.meterValue }, String(value ?? 0)));
    }

    /**
     * The language picker.
     *
     * The Plugins page opens no configuration surface for this bundle, so the
     * switch lives here. It writes through the plugin route, which asks the
     * settings service, so the value lands in the profile patch the same way the
     * Plugins form would have written it.
     *
     * @param {function} t @param {object} summary @param {string|undefined} current
     * @param {function} onChange @param {string|undefined} saved
     */
    function languageControl(t, summary, current, onChange, saved) {
      const configured = summary?.config?.language ?? 'en';
      const value = current ?? configured;
      const known = Array.isArray(summary?.config?.languages) && summary.config.languages.length > 0
        ? summary.config.languages
        : ['en', 'pt-BR', 'es', 'fr', 'de', 'it', 'ja', 'zh-CN'];
      const options = [...new Set([...known, value])];
      return h(
        'label',
        { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' } },
        h('span', null, t('language')),
        select({ ...styles.input, minWidth: 96, width: 108 }, options.map((code) => [code, code]), value, onChange),
        saved !== undefined && saved === value ? h('span', { style: styles.pill }, t('languageSaved')) : null,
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

    function select(style, options, value, onChange) {
      return h(
        'select',
        { style, value: value ?? '', onChange: (event) => onChange(event.target.value) },
        options.map(([optionValue, label]) => h('option', { key: optionValue, value: optionValue }, label)),
      );
    }

    function apply(ctx, config) {
      const t = ctx.locale.bind(NS);
      ctx.effect(() => ctx.locale.register(NS, { en, 'pt-BR': ptBR }), 'self-improvement: dictionaries');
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
      ctx.slots.inject('main', () =>
        ctx.slots.register(
          {
            name: 'main',
            key: PANEL_ID,
            locale: NS,
            inject: () => ({
              t,
              refreshSeconds: Number(config?.panel?.refreshSeconds) || 30,
            }),
          },
          Panel,
        ),
      );
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
