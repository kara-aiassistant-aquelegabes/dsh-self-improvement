/* Generated from client/src by `npm run build:client`. Edit the source, not this file. */
(() => {
  // client/src/locales/en.js
  var en = {
    panel: "Learnings",
    title: "Self-improvement",
    subtitle: "What the agent learned, what is waiting for approval, and what to fix by hand.",
    agentSubtitle: "What the agent learned and the rules it promoted. You read; the agent decides and writes.",
    mode: "Decision",
    modeAgent: "Agent",
    modeManual: "Manual",
    modeSaved: "applied",
    refresh: "Refresh",
    store: "Store",
    entries: "Entries",
    pending: "Pending",
    resolved: "Resolved",
    promotions: "Promotions",
    dueReview: "Due for review",
    awaiting: "Needs you",
    judgeAuto: "Judge every new entry automatically",
    judgeAutoLimit: "Per hour",
    judgeAutoHint: "New entries are judged right after they are logged, so only what needs a decision stays pending.",
    search: "Search",
    searchPlaceholder: "text, pattern, area or id",
    allTypes: "All types",
    allMemories: "All memories",
    allStatuses: "All statuses",
    allStates: "All promotion states",
    allPromotionVerdicts: "All rule verdicts",
    dueOnly: "Due for review only",
    previous: "Previous",
    next: "Next",
    pageOf: "Page {page} of {pages}",
    perPage: "Per page",
    totalItems: "{total} items",
    awaitingEmpty: "Nothing is waiting for you.",
    awaitingEntries: "Pending entries",
    awaitingPromotions: "Promotions waiting for a decision",
    viewAll: "View all",
    promotionsEmpty: "No promotion matches this filter.",
    type: "Type",
    memory: "Memory",
    status: "Status",
    priority: "Priority",
    area: "Area",
    pattern: "Pattern",
    seen: "Seen",
    last: "Last",
    summary: "Summary",
    details: "Details",
    action: "Prevention rule",
    resolution: "Resolution",
    quote: "Quote",
    session: "Session",
    save: "Save",
    saved: "Saved.",
    remove: "Delete",
    confirmRemove: "Delete this entry from the file?",
    cancel: "Cancel",
    open: "Open",
    close: "Close",
    empty: "Nothing here yet. The agent logs an entry when you correct it or a tool fails, or you can ask it to.",
    emptyFiltered: "No entry matches this filter.",
    approvedBanner: "Approved and not applied yet: the agent writes the snippet into the target file at the start of the next session.",
    approve: "Approve",
    reject: "Reject",
    verify: "Mark reviewed",
    verdict: "Verdict",
    helped: "Helped",
    neutral: "Neutral",
    hurt: "Hurt",
    target: "Target",
    state: "State",
    noPromotions: "No promotion proposal. A pattern becomes one after it is seen often enough.",
    noPromotionsAgent: "No promotion yet. A pattern becomes a rule once it was seen enough times, and the agent writes it.",
    promotionsHint: "The agent decides and writes these rules. This section is the record of what it applied; there is no approval step.",
    reviewAccepted: "Review accepted",
    reviewTitle: "Accepted rules",
    reviewClose: "Close",
    reviewManual: "Manual",
    reviewAgent: "Agent",
    reviewMode: "Review mode",
    reviewManualHint: "Read each rule and decide. Keep records a verdict, Retire removes it with a backup, Revise replaces the line.",
    reviewAgentHint: "The agent judge reviews the batch with the current prompt and models. In agent mode it applies the decisions; in manual mode it stages them.",
    reviewRun: "Review with the agent",
    reviewRunning: "Reviewing\u2026",
    reviewSummary: "{total} rules \xB7 {due} due \xB7 {duplicate} duplicated \xB7 {missing} missing",
    reviewEmpty: "No accepted rule yet.",
    reviewChecks: "Checks",
    reviewNoIssues: "No issue found.",
    reviewKeep: "Keep",
    reviewRetire: "Retire",
    reviewRevise: "Revise",
    reviewApply: "Apply",
    reviewSave: "Save",
    reviewRule: "Rule",
    reviewPath: "Path",
    reviewEvidence: "Source",
    reviewDecision: "Decision",
    reviewReason: "Reason",
    reviewCost: "The agent review uses the current judge model, one generation per rule, up to {count}.",
    reviewDone: "Review done.",
    reviewConfirmRetire: "Remove this rule from its target? A backup is kept.",
    reviewKept: "Kept",
    reviewRetired: "Retired",
    reviewRevised: "Revised",
    reviewApplied: "Applied",
    reviewHealth: "Rule health",
    reviewHelped: "helped",
    reviewNeutral: "neutral",
    reviewHurt: "hurt",
    reviewDue: "due",
    reviewPrivate: "private, manual only",
    reviewStaged: "staged",
    reviewNoModel: "No model available. The checks are still shown; review manually.",
    reviewAgentResult: "Agent review",
    reviewInferred: "inferred",
    reviewCheck: "check: {check}",
    reviewDecisionError: "error",
    rulesetTitle: "Audit (dsh-ruleset)",
    rulesetIntro: "Last audit from the dsh-ruleset plugin. A rule without a check is unknown, never pass.",
    rulesetMissing: "dsh-ruleset has no audit yet. Install it, run an audit, and export the rules here.",
    rulesetExport: "Export rules",
    rulesetAuditNow: "Re-audit",
    rulesetAudited: "Audit finished.",
    rulesetAuditTimeout: "The audit took longer than 60 seconds and was cancelled.",
    rulesetStale: "stale",
    rulesetFresh: "up to date",
    rulesetSidecar: "The policy is YAML; new rules are in the sidecar and were not audited.",
    rulesetRefresh: "Refresh",
    rulesetDetails: "Show rules",
    rulesetHide: "Hide rules",
    rulesetLast: "Last audit",
    rulesetNoRules: "The report has no rules.",
    rulesetExported: "Export finished.",
    rulesetPass: "pass",
    rulesetViolation: "violation",
    rulesetWarn: "warn",
    rulesetStat: "stat",
    rulesetUnknown: "unknown",
    rulesetNoPredicate: "no predicate: prompt only, not auditable",
    pluginSettings: "Settings",
    settingsTitle: "Plugin settings",
    settingsIntro: "Saved in your profile. Changes apply on the next turn; the markdown store is not touched.",
    settingsLoading: "Reading the settings\u2026",
    settingsSaved: "Saved.",
    settingsFailed: "Could not save. Try again.",
    settingsUnavailable: "This build cannot open the plugin page from here. Open Plugins in the sidebar.",
    settingsAssistant: "Assistant",
    settingsMemory: "Memory",
    settingsCapture: "Capture",
    settingsPromotion: "Promotion",
    settingsJudge: "Judge",
    settingsInfo: "About",
    settingsRecall: "Recall lessons in the prompt",
    settingsRecallItems: "Lessons per prompt",
    settingsReview: "Review accepted rules",
    settingsReviewAuto: "Apply agent review decisions",
    settingsReviewDue: "Announce due reviews",
    settingsReviewBatch: "Rules per agent review",
    settingsCaptureEnabled: "Capture signals",
    settingsCaptureNudge: "Nudge when a lesson is unlogged",
    settingsSkipInstructions: "Ignore AGENTS.md updates",
    settingsRepeat: "Repeated failure threshold",
    settingsAutoApply: "Apply promotions in the background",
    settingsAutoResolve: "Close aged pending entries",
    settingsJudgeEnabled: "Judge new entries",
    settingsJudgeBatch: "Entries per judge run",
    settingsRuleset: "Audit (dsh-ruleset)",
    settingsRulesetEnabled: "Show the ruleset audit and export rules",
    settingsRulesetAutoExport: "Export the policy after a rule is applied",
    settingsRulesetOnlyChecked: "Export only rules with a check",
    settingsRulesetRemind: "Ask the agent to audit when the report is stale",
    settingsScoped: "Path rules",
    settingsScopedEnabled: "Inject a rule when a matching file is touched",
    settingsScopedRules: "Rules per injection",
    settingsScopedChars: "Character budget",
    settingsConsolidate: "Consolidation",
    settingsThreshold: "Similarity threshold",
    settingsClusters: "Groups per pass",
    consolidateButton: "Consolidate",
    consolidateTitle: "Similar entries",
    consolidateIntro: "Groups of active entries that say nearly the same thing. Merging keeps the selected entry and marks the others resolved, with a backup.",
    consolidateEmpty: "No similar active entries. Nothing to merge.",
    consolidateKeep: "Keep",
    consolidateMerge: "Merge",
    consolidateClose: "Close",
    consolidateDone: "Merged.",
    consolidateFailed: "Could not merge. Try again.",
    consolidateConflict: "Possible conflict",
    consolidateEntries: "{count} entries",
    consolidateSimilarity: "similarity",
    confirmConsolidate: "Merge these entries into the selected one? The others are marked resolved and a backup is kept.",
    settingsStore: "Store",
    settingsVersion: "Version",
    settingsProfile: "The data directory and agents file are edited in the profile patch.",
    errorTitle: "Could not read the store",
    retry: "Try again",
    unreachable: "The host did not answer.",
    updated: "updated {value}",
    indexing: "reading the store",
    privacy: "Everything stays on this machine: the store is plain Markdown and the plugin makes no network call.",
    footer: "Edit by hand in the store directory, or here. The panel rescans the files on every refresh.",
    ruleHint: "One or two imperative lines. It is injected into the agent context, so keep it short.",
    language: "Language",
    languageSaved: "applies next turn",
    languageFallback: "Not in the common list; kept as configured.",
    contentLanguage: "Content language",
    contentLanguageHint: "Language the agent writes entries in. The panel interface follows the DSH language.",
    judge: "Judge",
    judgeOpen: "Configure",
    judgeClose: "Hide",
    judgePending: "Judge {count} pending",
    judgeRunning: "Judging\u2026",
    judgeCost: "{entries} entries \xB7 {fast} fast calls \xB7 up to {generations} generations",
    judgeNoModel: "No judge model. Choose one below, or set a default model in DSH.",
    judgeDefaultModel: "DSH default",
    judgeModelList: "Text judge",
    judgeModelHint: "One model by default. Add up to three and the verdict is decided by majority.",
    judgeUseDefault: "Use the DSH default model",
    judgeModelsSelected: "{count} selected",
    judgeModelsPlaceholder: "No explicit model",
    judgeSearchModels: "Search models",
    judgeModelPlaceholder: "Choose a model",
    judgeFast: "Fast judge",
    judgeFastHint: "A classifier settles the obvious cases before a text model is called. Any decision endpoint or OpenAI-compatible API works.",
    judgeKind: "Protocol",
    judgeBaseURL: "Endpoint",
    judgeBaseURLPlaceholder: "https://\u2026",
    judgePath: "Path",
    judgePathPlaceholder: "/chat/completions",
    judgeModel: "Model",
    judgeKeyEnv: "Key env var or credential name",
    judgeKeyEnvPlaceholder: "MY_API_KEY",
    judgeCredential: "Credential name (takes priority)",
    judgeAuthHeader: "Auth header",
    judgeAuthScheme: "Scheme",
    judgeTimeout: "Timeout (ms)",
    judgeTest: "Test",
    judgeTesting: "Testing\u2026",
    judgeTestOk: "{model} answered in {ms} ms",
    judgeAuthFrom: "key from {source}",
    judgeAuthMissing: "no key for these names: the request would go out without auth",
    judgeTestFail: "No answer: {problem}",
    judgePrompt: "Instruction",
    judgePromptDefault: "built-in",
    judgePromptCustom: "customized",
    judgeRestore: "Restore default",
    judgeSave: "Save",
    judgeSaved: "Saved.",
    judgeLastRun: "Last run: {fast} by the fast judge, {escalated} escalated, {errors} failed",
    judgeStillRunning: "The judgment is still running; refresh to see the result.",
    judgeNotApplied: "not applied",
    judgeSkipped: "skipped",
    judgeError: "error ({problem})",
    judgeNone: "No judgment yet.",
    judgeVerdict: "Verdict",
    judgeDecidedBy: "decided by",
    judgeAllVerdicts: "All verdicts",
    judgeThis: "Judge",
    marks: "Marks",
    marksHint: "Text that never leaves this machine. An entry containing one of these is not sent to any model.",
    marksPlaceholder: "one marker per line",
    escalation: "Escalation",
    escalationHint: "Between these confidences the text judge is asked. A promote always escalates.",
    escalateBelow: "Escalate below",
    applyAbove: "Apply above",
    approvedStatus: "approved",
    acceptedStatus: "Accepted by the judge",
    selectPlaceholder: "Select\u2026",
    searchOptions: "Search options",
    noMatches: "No matching options",
    clearSearch: "Clear search",
    clearSelection: "Clear selection",
    requestFailed: "request failed",
    httpError: "HTTP {status}",
    tabGeneral: "General",
    tabMemory: "Memory",
    tabReview: "Review",
    tabRules: "Rules",
    settingsTabs: "Settings categories",
    panelTabs: "Learnings views",
    "type.correction": "correction",
    "type.knowledge-gap": "knowledge gap",
    "type.best-practice": "best practice",
    "type.capability-gap": "capability gap",
    "type.environment": "environment",
    "type.tool-error": "tool error",
    "type.promotion": "promotion",
    "status.pending": "pending",
    "status.approved": "approved",
    "status.resolved": "resolved",
    "status.promoted": "promoted",
    "status.wont-fix": "wont fix",
    "status.proposed": "proposed",
    "status.applied": "applied",
    "status.rejected": "rejected",
    "status.verified": "verified",
    "memory.lesson": "lesson",
    "memory.directive": "directive",
    "memory.failure": "failure",
    "memory.profile": "fact",
    "verdict.helped": "helped",
    "verdict.neutral": "neutral",
    "verdict.hurt": "hurt",
    "judgement.promote": "promote",
    "judgement.keep": "keep",
    "judgement.deny": "deny",
    "judgement.needs-evidence": "needs evidence",
    "target.agents-global": "global rule",
    "target.agents-project": "project rule",
    "target.agents-scoped": "path rule",
    "target.skill": "skill",
    "priority.low": "low",
    "priority.medium": "medium",
    "priority.high": "high",
    "priority.critical": "critical"
  };

  // client/src/locales/pt.js
  var pt = {
    panel: "Aprendizados",
    title: "Auto-aprendizado",
    subtitle: "O que o agente aprendeu, o que espera aprova\xE7\xE3o e o que corrigir \xE0 m\xE3o.",
    agentSubtitle: "O que o agente aprendeu e as regras que ele promoveu. Voc\xEA l\xEA; o agente decide e escreve.",
    mode: "Decis\xE3o",
    modeAgent: "Agente",
    modeManual: "Manual",
    modeSaved: "aplicado",
    refresh: "Atualizar",
    store: "Store",
    entries: "Entradas",
    pending: "Pendentes",
    resolved: "Resolvidas",
    promotions: "Promo\xE7\xF5es",
    dueReview: "Revis\xE3o vencida",
    awaiting: "Precisa de voc\xEA",
    judgeAuto: "Julgar toda entrada nova automaticamente",
    judgeAutoLimit: "Por hora",
    judgeAutoHint: "Entradas novas s\xE3o julgadas logo depois de registradas, ent\xE3o s\xF3 fica pendente o que exige decis\xE3o.",
    search: "Buscar",
    searchPlaceholder: "texto, padr\xE3o, \xE1rea ou id",
    allTypes: "Todos os tipos",
    allMemories: "Todas as mem\xF3rias",
    allStatuses: "Todos os estados",
    allStates: "Todos os estados de promo\xE7\xE3o",
    allPromotionVerdicts: "Todos os vereditos de regra",
    dueOnly: "Somente revis\xE3o vencida",
    previous: "Anterior",
    next: "Pr\xF3xima",
    pageOf: "P\xE1gina {page} de {pages}",
    perPage: "Por p\xE1gina",
    totalItems: "{total} itens",
    awaitingEmpty: "Nada esperando por voc\xEA.",
    awaitingEntries: "Entradas pendentes",
    awaitingPromotions: "Promo\xE7\xF5es aguardando decis\xE3o",
    viewAll: "Ver todas",
    promotionsEmpty: "Nenhuma promo\xE7\xE3o corresponde a este filtro.",
    type: "Tipo",
    memory: "Mem\xF3ria",
    status: "Estado",
    priority: "Prioridade",
    area: "\xC1rea",
    pattern: "Padr\xE3o",
    seen: "Visto",
    last: "\xDAltimo",
    summary: "Resumo",
    details: "Detalhes",
    action: "Regra de preven\xE7\xE3o",
    resolution: "Resolu\xE7\xE3o",
    quote: "Cita\xE7\xE3o",
    session: "Sess\xE3o",
    save: "Salvar",
    saved: "Salvo.",
    remove: "Excluir",
    confirmRemove: "Excluir esta entrada do arquivo?",
    cancel: "Cancelar",
    open: "Abrir",
    close: "Fechar",
    empty: "Nada aqui ainda. O agente registra uma entrada quando voc\xEA o corrige ou uma ferramenta falha, ou voc\xEA pode pedir.",
    emptyFiltered: "Nenhuma entrada casa com este filtro.",
    approvedBanner: "Aprovado e ainda n\xE3o aplicado: o agente escreve o trecho no arquivo de destino no come\xE7o da pr\xF3xima sess\xE3o.",
    approve: "Aprovar",
    reject: "Recusar",
    verify: "Marcar revisado",
    verdict: "Veredito",
    helped: "Ajudou",
    neutral: "Neutro",
    hurt: "Atrapalhou",
    target: "Destino",
    state: "Estado",
    noPromotions: "Nenhuma proposta de promo\xE7\xE3o. Um padr\xE3o vira proposta depois de ser visto vezes suficientes.",
    noPromotionsAgent: "Nenhuma promo\xE7\xE3o ainda. Um padr\xE3o vira regra depois de ser visto vezes suficientes, e o agente a escreve.",
    promotionsHint: "O agente decide e escreve estas regras. Esta se\xE7\xE3o \xE9 o registro do que ele aplicou; n\xE3o h\xE1 etapa de aprova\xE7\xE3o.",
    reviewAccepted: "Revisar aceitas",
    reviewTitle: "Regras aceitas",
    reviewClose: "Fechar",
    reviewManual: "Manual",
    reviewAgent: "Agente",
    reviewMode: "Modo da revis\xE3o",
    reviewManualHint: "Leia cada regra e decida. Manter registra um veredito, Aposentar remove com backup, Revisar troca a linha.",
    reviewAgentHint: "O juiz do agente revisa o lote com o prompt e os modelos atuais. No modo agente ele aplica as decis\xF5es; no manual ele deixa para voc\xEA.",
    reviewRun: "Revisar com o agente",
    reviewRunning: "Revisando\u2026",
    reviewSummary: "{total} regras \xB7 {due} vencidas \xB7 {duplicate} duplicadas \xB7 {missing} ausentes",
    reviewEmpty: "Nenhuma regra aceita ainda.",
    reviewChecks: "Checagens",
    reviewNoIssues: "Nenhum problema encontrado.",
    reviewKeep: "Manter",
    reviewRetire: "Aposentar",
    reviewRevise: "Revisar",
    reviewApply: "Aplicar",
    reviewSave: "Salvar",
    reviewRule: "Regra",
    reviewPath: "Caminho",
    reviewEvidence: "Origem",
    reviewDecision: "Decis\xE3o",
    reviewReason: "Raz\xE3o",
    reviewCost: "A revis\xE3o do agente usa o modelo atual do juiz, uma gera\xE7\xE3o por regra, at\xE9 {count}.",
    reviewDone: "Revis\xE3o conclu\xEDda.",
    reviewConfirmRetire: "Remover esta regra do destino? Um backup \xE9 mantido.",
    reviewKept: "Mantida",
    reviewRetired: "Aposentada",
    reviewRevised: "Revisada",
    reviewApplied: "Aplicada",
    reviewHealth: "Sa\xFAde das regras",
    reviewHelped: "ajudou",
    reviewNeutral: "neutra",
    reviewHurt: "atrapalhou",
    reviewDue: "vencida",
    reviewPrivate: "privada, s\xF3 manual",
    reviewStaged: "estagiada",
    reviewNoModel: "Nenhum modelo dispon\xEDvel. As checagens continuam na tela; revise manualmente.",
    reviewAgentResult: "Revis\xE3o do agente",
    reviewInferred: "inferido",
    reviewCheck: "check: {check}",
    reviewDecisionError: "erro",
    rulesetTitle: "Auditoria (dsh-ruleset)",
    rulesetIntro: "\xDAltima auditoria do plugin dsh-ruleset. Regra sem check fica desconhecida, nunca aprovada.",
    rulesetMissing: "O dsh-ruleset ainda n\xE3o tem auditoria. Instale, rode uma auditoria e exporte as regras aqui.",
    rulesetExport: "Exportar regras",
    rulesetAuditNow: "Re-auditar",
    rulesetAudited: "Auditoria conclu\xEDda.",
    rulesetAuditTimeout: "A auditoria demorou mais de 60 segundos e foi cancelada.",
    rulesetStale: "desatualizada",
    rulesetFresh: "atualizada",
    rulesetSidecar: "A pol\xEDtica \xE9 YAML; as regras novas est\xE3o no sidecar e n\xE3o entraram na auditoria.",
    rulesetRefresh: "Atualizar",
    rulesetDetails: "Ver regras",
    rulesetHide: "Ocultar regras",
    rulesetLast: "\xDAltima auditoria",
    rulesetNoRules: "O relat\xF3rio n\xE3o tem regras.",
    rulesetExported: "Exporta\xE7\xE3o conclu\xEDda.",
    rulesetPass: "aprovada",
    rulesetViolation: "viola\xE7\xE3o",
    rulesetWarn: "aten\xE7\xE3o",
    rulesetStat: "estat\xEDstica",
    rulesetUnknown: "desconhecida",
    rulesetNoPredicate: "sem predicado: apenas orienta\xE7\xE3o, n\xE3o audit\xE1vel",
    pluginSettings: "Configura\xE7\xF5es",
    settingsTitle: "Configura\xE7\xF5es do plugin",
    settingsIntro: "Ficam salvas no seu perfil. Valem no pr\xF3ximo turno; o store em Markdown n\xE3o \xE9 tocado.",
    settingsLoading: "Lendo as configura\xE7\xF5es\u2026",
    settingsSaved: "Salvo.",
    settingsFailed: "N\xE3o foi poss\xEDvel salvar. Tente de novo.",
    settingsUnavailable: "Esta vers\xE3o n\xE3o consegue abrir a p\xE1gina do plugin por aqui. Abra Plugins na barra.",
    settingsAssistant: "Assistente",
    settingsMemory: "Mem\xF3ria",
    settingsCapture: "Captura",
    settingsPromotion: "Promo\xE7\xF5es",
    settingsJudge: "Juiz",
    settingsInfo: "Sobre",
    settingsRecall: "Lembrar li\xE7\xF5es no prompt",
    settingsRecallItems: "Li\xE7\xF5es por prompt",
    settingsReview: "Revisar regras aceitas",
    settingsReviewAuto: "Aplicar decis\xF5es da revis\xE3o do agente",
    settingsReviewDue: "Avisar revis\xF5es vencidas",
    settingsReviewBatch: "Regras por revis\xE3o do agente",
    settingsCaptureEnabled: "Capturar sinais",
    settingsCaptureNudge: "Avisar quando uma li\xE7\xE3o n\xE3o foi registrada",
    settingsSkipInstructions: "Ignorar atualiza\xE7\xF5es do AGENTS.md",
    settingsRepeat: "Limiar de falhas repetidas",
    settingsAutoApply: "Aplicar promo\xE7\xF5es em segundo plano",
    settingsAutoResolve: "Fechar entradas antigas pendentes",
    settingsJudgeEnabled: "Julgar entradas novas",
    settingsJudgeBatch: "Entradas por rodada do juiz",
    settingsRuleset: "Auditoria (dsh-ruleset)",
    settingsRulesetEnabled: "Mostrar a auditoria e exportar as regras",
    settingsRulesetAutoExport: "Exportar a pol\xEDtica ao aplicar uma regra",
    settingsRulesetOnlyChecked: "Exportar s\xF3 regras com check",
    settingsRulesetRemind: "Pedir ao agente para auditar quando o relat\xF3rio estiver velho",
    settingsScoped: "Regras por caminho",
    settingsScopedEnabled: "Injetar uma regra quando um arquivo compat\xEDvel for tocado",
    settingsScopedRules: "Regras por inje\xE7\xE3o",
    settingsScopedChars: "Or\xE7amento de caracteres",
    settingsConsolidate: "Consolida\xE7\xE3o",
    settingsThreshold: "Limiar de similaridade",
    settingsClusters: "Grupos por rodada",
    consolidateButton: "Consolidar",
    consolidateTitle: "Entradas parecidas",
    consolidateIntro: "Grupos de entradas ativas que dizem quase a mesma coisa. Fundir mant\xE9m a selecionada e marca as outras como resolvidas, com backup.",
    consolidateEmpty: "Nenhuma entrada ativa parecida. Nada para fundir.",
    consolidateKeep: "Manter",
    consolidateMerge: "Fundir",
    consolidateClose: "Fechar",
    consolidateDone: "Fundido.",
    consolidateFailed: "N\xE3o foi poss\xEDvel fundir. Tente de novo.",
    consolidateConflict: "Poss\xEDvel conflito",
    consolidateEntries: "{count} entradas",
    consolidateSimilarity: "similaridade",
    confirmConsolidate: "Fundir estas entradas na selecionada? As outras viram resolvidas e um backup \xE9 mantido.",
    settingsStore: "Store",
    settingsVersion: "Vers\xE3o",
    settingsProfile: "O dataDir e o agents file s\xE3o editados no patch do perfil.",
    errorTitle: "N\xE3o foi poss\xEDvel ler o store",
    retry: "Tentar de novo",
    unreachable: "O host n\xE3o respondeu.",
    updated: "atualizado {value}",
    indexing: "lendo o store",
    privacy: "Tudo fica nesta m\xE1quina: o store \xE9 Markdown comum e o plugin n\xE3o faz chamada de rede.",
    footer: "Edite \xE0 m\xE3o no diret\xF3rio do store, ou aqui. O painel rel\xEA os arquivos a cada atualiza\xE7\xE3o.",
    ruleHint: "Uma ou duas linhas imperativas. Isso entra no contexto do agente, ent\xE3o seja curto.",
    language: "Idioma",
    languageSaved: "vale no pr\xF3ximo turno",
    languageFallback: "Fora da lista comum; mantido como configurado.",
    contentLanguage: "Idioma do conte\xFAdo",
    contentLanguageHint: "Idioma em que o agente escreve as entradas. A interface do painel segue o idioma do DSH.",
    judge: "Juiz",
    judgeOpen: "Configurar",
    judgeClose: "Esconder",
    judgePending: "Julgar {count} pendentes",
    judgeRunning: "Julgando\u2026",
    judgeCost: "{entries} entradas \xB7 {fast} chamadas r\xE1pidas \xB7 at\xE9 {generations} gera\xE7\xF5es",
    judgeNoModel: "Sem modelo de juiz. Escolha um abaixo, ou defina um modelo padr\xE3o no DSH.",
    judgeDefaultModel: "Padr\xE3o do DSH",
    judgeModelList: "Juiz de texto",
    judgeModelHint: "Um modelo por padr\xE3o. At\xE9 tr\xEAs, e o veredito sai por maioria.",
    judgeUseDefault: "Usar o modelo padr\xE3o do DSH",
    judgeModelsSelected: "{count} selecionados",
    judgeModelsPlaceholder: "Nenhum modelo expl\xEDcito",
    judgeSearchModels: "Buscar modelos",
    judgeModelPlaceholder: "Escolher um modelo",
    judgeFast: "Juiz r\xE1pido",
    judgeFastHint: "Um classificador resolve os casos \xF3bvios antes de chamar modelo de texto. Serve qualquer endpoint de decis\xE3o ou API compat\xEDvel com OpenAI.",
    judgeKind: "Protocolo",
    judgeBaseURL: "Endpoint",
    judgeBaseURLPlaceholder: "https://\u2026",
    judgePath: "Caminho",
    judgePathPlaceholder: "/chat/completions",
    judgeModel: "Modelo",
    judgeKeyEnv: "Vari\xE1vel da chave ou nome da credencial",
    judgeKeyEnvPlaceholder: "MY_API_KEY",
    judgeCredential: "Nome da credencial (tem prioridade)",
    judgeAuthHeader: "Cabe\xE7alho de auth",
    judgeAuthScheme: "Esquema",
    judgeTimeout: "Prazo (ms)",
    judgeTest: "Testar",
    judgeTesting: "Testando\u2026",
    judgeTestOk: "{model} respondeu em {ms} ms",
    judgeAuthFrom: "chave de {source}",
    judgeAuthMissing: "nenhuma chave para esses nomes: a requisi\xE7\xE3o sairia sem autentica\xE7\xE3o",
    judgeTestFail: "Sem resposta: {problem}",
    judgePrompt: "Instru\xE7\xE3o",
    judgePromptDefault: "embutida",
    judgePromptCustom: "personalizada",
    judgeRestore: "Restaurar padr\xE3o",
    judgeSave: "Salvar",
    judgeSaved: "Salvo.",
    judgeLastRun: "\xDAltima rodada: {fast} no juiz r\xE1pido, {escalated} escalaram, {errors} falharam",
    judgeStillRunning: "O julgamento ainda est\xE1 rodando; atualize para ver o resultado.",
    judgeNotApplied: "n\xE3o aplicado",
    judgeSkipped: "ignorado",
    judgeError: "erro ({problem})",
    judgeNone: "Nenhum julgamento ainda.",
    judgeVerdict: "Veredito",
    judgeDecidedBy: "decidido por",
    judgeAllVerdicts: "Todos os vereditos",
    judgeThis: "Julgar",
    marks: "Marcadores",
    marksHint: "Texto que nunca sai desta m\xE1quina. Entrada que contenha um destes n\xE3o vai para nenhum modelo.",
    marksPlaceholder: "um marcador por linha",
    escalation: "Escalada",
    escalationHint: "Entre essas confian\xE7as o juiz de texto \xE9 consultado. Um promote sempre escala.",
    escalateBelow: "Escalar abaixo de",
    applyAbove: "Aplicar acima de",
    approvedStatus: "aprovado",
    acceptedStatus: "Aceitas pelo juiz",
    selectPlaceholder: "Selecionar\u2026",
    searchOptions: "Buscar op\xE7\xF5es",
    noMatches: "Nenhuma op\xE7\xE3o encontrada",
    clearSearch: "Limpar busca",
    clearSelection: "Limpar sele\xE7\xE3o",
    requestFailed: "requisi\xE7\xE3o falhou",
    httpError: "HTTP {status}",
    tabGeneral: "Geral",
    tabMemory: "Mem\xF3ria",
    tabReview: "Revis\xE3o",
    tabRules: "Regras",
    settingsTabs: "Categorias de configura\xE7\xE3o",
    panelTabs: "Vis\xF5es de aprendizados",
    "type.correction": "corre\xE7\xE3o",
    "type.knowledge-gap": "lacuna de conhecimento",
    "type.best-practice": "boa pr\xE1tica",
    "type.capability-gap": "lacuna de capacidade",
    "type.environment": "ambiente",
    "type.tool-error": "erro de ferramenta",
    "type.promotion": "promo\xE7\xE3o",
    "status.pending": "pendente",
    "status.approved": "aprovada",
    "status.resolved": "resolvida",
    "status.promoted": "promovida",
    "status.wont-fix": "n\xE3o corrigir",
    "status.proposed": "proposta",
    "status.applied": "aplicada",
    "status.rejected": "recusada",
    "status.verified": "verificada",
    "memory.lesson": "li\xE7\xE3o",
    "memory.directive": "diretriz",
    "memory.failure": "falha",
    "memory.profile": "fato",
    "verdict.helped": "ajudou",
    "verdict.neutral": "neutra",
    "verdict.hurt": "atrapalhou",
    "judgement.promote": "promover",
    "judgement.keep": "manter",
    "judgement.deny": "recusar",
    "judgement.needs-evidence": "falta evid\xEAncia",
    "target.agents-global": "regra global",
    "target.agents-project": "regra do projeto",
    "target.agents-scoped": "regra por caminho",
    "target.skill": "skill",
    "priority.low": "baixa",
    "priority.medium": "m\xE9dia",
    "priority.high": "alta",
    "priority.critical": "cr\xEDtica"
  };

  // client/src/locales/es.js
  var es = {
    panel: "Aprendizajes",
    title: "Autoaprendizaje",
    subtitle: "Lo que el agente aprendi\xF3, lo que espera aprobaci\xF3n y lo que hay que corregir a mano.",
    agentSubtitle: "Lo que el agente aprendi\xF3 y las reglas que promovi\xF3. T\xFA lees; el agente decide y escribe.",
    mode: "Decisi\xF3n",
    modeAgent: "Agente",
    modeManual: "Manual",
    modeSaved: "aplicado",
    refresh: "Actualizar",
    store: "Almac\xE9n",
    entries: "Entradas",
    pending: "Pendientes",
    resolved: "Resueltas",
    promotions: "Promociones",
    dueReview: "Revisi\xF3n vencida",
    awaiting: "Te necesita",
    judgeAuto: "Juzgar cada entrada nueva autom\xE1ticamente",
    judgeAutoLimit: "Por hora",
    judgeAutoHint: "Las entradas nuevas se juzgan justo despu\xE9s de registrarse, as\xED que solo queda pendiente lo que exige una decisi\xF3n.",
    search: "Buscar",
    searchPlaceholder: "texto, patr\xF3n, \xE1rea o id",
    allTypes: "Todos los tipos",
    allMemories: "Todas las memorias",
    allStatuses: "Todos los estados",
    allStates: "Todos los estados de promoci\xF3n",
    allPromotionVerdicts: "Todos los veredictos de regla",
    dueOnly: "Solo revisi\xF3n vencida",
    previous: "Anterior",
    next: "Siguiente",
    pageOf: "P\xE1gina {page} de {pages}",
    perPage: "Por p\xE1gina",
    totalItems: "{total} elementos",
    awaitingEmpty: "Nada te est\xE1 esperando.",
    awaitingEntries: "Entradas pendientes",
    awaitingPromotions: "Promociones esperando una decisi\xF3n",
    viewAll: "Ver todas",
    promotionsEmpty: "Ninguna promoci\xF3n coincide con este filtro.",
    type: "Tipo",
    memory: "Memoria",
    status: "Estado",
    priority: "Prioridad",
    area: "\xC1rea",
    pattern: "Patr\xF3n",
    seen: "Visto",
    last: "\xDAltimo",
    summary: "Resumen",
    details: "Detalles",
    action: "Regla de prevenci\xF3n",
    resolution: "Resoluci\xF3n",
    quote: "Cita",
    session: "Sesi\xF3n",
    save: "Guardar",
    saved: "Guardado.",
    remove: "Eliminar",
    confirmRemove: "\xBFEliminar esta entrada del archivo?",
    cancel: "Cancelar",
    open: "Abrir",
    close: "Cerrar",
    empty: "A\xFAn no hay nada. El agente registra una entrada cuando lo corriges o falla una herramienta, o puedes ped\xEDrselo.",
    emptyFiltered: "Ninguna entrada coincide con este filtro.",
    approvedBanner: "Aprobado y a\xFAn no aplicado: el agente escribe el fragmento en el archivo de destino al inicio de la pr\xF3xima sesi\xF3n.",
    approve: "Aprobar",
    reject: "Rechazar",
    verify: "Marcar revisada",
    verdict: "Veredicto",
    helped: "Ayud\xF3",
    neutral: "Neutro",
    hurt: "Perjudic\xF3",
    target: "Destino",
    state: "Estado",
    noPromotions: "Ninguna propuesta de promoci\xF3n. Un patr\xF3n se convierte en propuesta tras verse suficientes veces.",
    noPromotionsAgent: "A\xFAn no hay promoci\xF3n. Un patr\xF3n se convierte en regla cuando se ha visto suficientes veces, y el agente la escribe.",
    promotionsHint: "El agente decide y escribe estas reglas. Esta secci\xF3n es el registro de lo que aplic\xF3; no hay paso de aprobaci\xF3n.",
    reviewAccepted: "Revisar aceptadas",
    reviewTitle: "Reglas aceptadas",
    reviewClose: "Cerrar",
    reviewManual: "Manual",
    reviewAgent: "Agente",
    reviewMode: "Modo de revisi\xF3n",
    reviewManualHint: "Lee cada regla y decide. Conservar registra un veredicto, Retirar la elimina con una copia de seguridad, Revisar sustituye la l\xEDnea.",
    reviewAgentHint: "El juez del agente revisa el lote con el prompt y los modelos actuales. En modo agente aplica las decisiones; en modo manual las deja preparadas.",
    reviewRun: "Revisar con el agente",
    reviewRunning: "Revisando\u2026",
    reviewSummary: "{total} reglas \xB7 {due} vencidas \xB7 {duplicate} duplicadas \xB7 {missing} ausentes",
    reviewEmpty: "A\xFAn no hay reglas aceptadas.",
    reviewChecks: "Comprobaciones",
    reviewNoIssues: "No se encontr\xF3 ning\xFAn problema.",
    reviewKeep: "Conservar",
    reviewRetire: "Retirar",
    reviewRevise: "Revisar",
    reviewApply: "Aplicar",
    reviewSave: "Guardar",
    reviewRule: "Regla",
    reviewPath: "Ruta",
    reviewEvidence: "Origen",
    reviewDecision: "Decisi\xF3n",
    reviewReason: "Motivo",
    reviewCost: "La revisi\xF3n del agente usa el modelo actual del juez, una generaci\xF3n por regla, hasta {count}.",
    reviewDone: "Revisi\xF3n terminada.",
    reviewConfirmRetire: "\xBFEliminar esta regla de su destino? Se conserva una copia de seguridad.",
    reviewKept: "Conservada",
    reviewRetired: "Retirada",
    reviewRevised: "Revisada",
    reviewApplied: "Aplicada",
    reviewHealth: "Salud de las reglas",
    reviewHelped: "ayud\xF3",
    reviewNeutral: "neutro",
    reviewHurt: "perjudic\xF3",
    reviewDue: "vencida",
    reviewPrivate: "privada, solo manual",
    reviewStaged: "preparada",
    reviewNoModel: "No hay modelo disponible. Las comprobaciones siguen visibles; revisa manualmente.",
    reviewAgentResult: "Revisi\xF3n del agente",
    reviewInferred: "inferido",
    reviewCheck: "check: {check}",
    reviewDecisionError: "error",
    rulesetTitle: "Auditor\xEDa (dsh-ruleset)",
    rulesetIntro: "\xDAltima auditor\xEDa del plugin dsh-ruleset. Una regla sin check es desconocida, nunca aprobada.",
    rulesetMissing: "dsh-ruleset a\xFAn no tiene auditor\xEDa. Inst\xE1lalo, ejecuta una auditor\xEDa y exporta las reglas aqu\xED.",
    rulesetExport: "Exportar reglas",
    rulesetAuditNow: "Reauditar",
    rulesetAudited: "Auditor\xEDa terminada.",
    rulesetAuditTimeout: "La auditor\xEDa tard\xF3 m\xE1s de 60 segundos y se cancel\xF3.",
    rulesetStale: "desactualizada",
    rulesetFresh: "actualizada",
    rulesetSidecar: "La pol\xEDtica es YAML; las reglas nuevas est\xE1n en el sidecar y no se auditaron.",
    rulesetRefresh: "Actualizar",
    rulesetDetails: "Ver reglas",
    rulesetHide: "Ocultar reglas",
    rulesetLast: "\xDAltima auditor\xEDa",
    rulesetNoRules: "El informe no tiene reglas.",
    rulesetExported: "Exportaci\xF3n terminada.",
    rulesetPass: "aprobada",
    rulesetViolation: "violaci\xF3n",
    rulesetWarn: "aviso",
    rulesetStat: "estad\xEDstica",
    rulesetUnknown: "desconocida",
    rulesetNoPredicate: "sin predicado: solo orientaci\xF3n, no auditable",
    pluginSettings: "Configuraci\xF3n",
    settingsTitle: "Configuraci\xF3n del plugin",
    settingsIntro: "Se guarda en tu perfil. Los cambios se aplican en el pr\xF3ximo turno; el almac\xE9n en Markdown no se toca.",
    settingsLoading: "Leyendo la configuraci\xF3n\u2026",
    settingsSaved: "Guardado.",
    settingsFailed: "No se pudo guardar. Int\xE9ntalo de nuevo.",
    settingsUnavailable: "Esta compilaci\xF3n no puede abrir la p\xE1gina del plugin desde aqu\xED. Abre Plugins en la barra lateral.",
    settingsAssistant: "Asistente",
    settingsMemory: "Memoria",
    settingsCapture: "Captura",
    settingsPromotion: "Promoci\xF3n",
    settingsJudge: "Juez",
    settingsInfo: "Acerca de",
    settingsRecall: "Recordar lecciones en el prompt",
    settingsRecallItems: "Lecciones por prompt",
    settingsReview: "Revisar reglas aceptadas",
    settingsReviewAuto: "Aplicar decisiones de la revisi\xF3n del agente",
    settingsReviewDue: "Anunciar revisiones vencidas",
    settingsReviewBatch: "Reglas por revisi\xF3n del agente",
    settingsCaptureEnabled: "Capturar se\xF1ales",
    settingsCaptureNudge: "Avisar cuando una lecci\xF3n no se registr\xF3",
    settingsSkipInstructions: "Ignorar actualizaciones de AGENTS.md",
    settingsRepeat: "Umbral de fallos repetidos",
    settingsAutoApply: "Aplicar promociones en segundo plano",
    settingsAutoResolve: "Cerrar entradas pendientes antiguas",
    settingsJudgeEnabled: "Juzgar entradas nuevas",
    settingsJudgeBatch: "Entradas por ejecuci\xF3n del juez",
    settingsRuleset: "Auditor\xEDa (dsh-ruleset)",
    settingsRulesetEnabled: "Mostrar la auditor\xEDa y exportar reglas",
    settingsRulesetAutoExport: "Exportar la pol\xEDtica al aplicar una regla",
    settingsRulesetOnlyChecked: "Exportar solo reglas con check",
    settingsRulesetRemind: "Pedir al agente que audite cuando el informe est\xE9 desactualizado",
    settingsScoped: "Reglas por ruta",
    settingsScopedEnabled: "Inyectar una regla cuando se toca un archivo coincidente",
    settingsScopedRules: "Reglas por inyecci\xF3n",
    settingsScopedChars: "Presupuesto de caracteres",
    settingsConsolidate: "Consolidaci\xF3n",
    settingsThreshold: "Umbral de similitud",
    settingsClusters: "Grupos por pasada",
    consolidateButton: "Consolidar",
    consolidateTitle: "Entradas similares",
    consolidateIntro: "Grupos de entradas activas que dicen casi lo mismo. Fusionar conserva la seleccionada y marca las dem\xE1s como resueltas, con copia de seguridad.",
    consolidateEmpty: "No hay entradas activas similares. Nada que fusionar.",
    consolidateKeep: "Conservar",
    consolidateMerge: "Fusionar",
    consolidateClose: "Cerrar",
    consolidateDone: "Fusionado.",
    consolidateFailed: "No se pudo fusionar. Int\xE9ntalo de nuevo.",
    consolidateConflict: "Posible conflicto",
    consolidateEntries: "{count} entradas",
    consolidateSimilarity: "similitud",
    confirmConsolidate: "\xBFFusionar estas entradas en la seleccionada? Las dem\xE1s se marcan como resueltas y se conserva una copia de seguridad.",
    settingsStore: "Almac\xE9n",
    settingsVersion: "Versi\xF3n",
    settingsProfile: "El directorio de datos y el archivo de agentes se editan en el parche del perfil.",
    errorTitle: "No se pudo leer el almac\xE9n",
    retry: "Intentar de nuevo",
    unreachable: "El host no respondi\xF3.",
    updated: "actualizado {value}",
    indexing: "leyendo el almac\xE9n",
    privacy: "Todo se queda en esta m\xE1quina: el almac\xE9n es Markdown simple y el plugin no hace llamadas de red.",
    footer: "Edita a mano en el directorio del almac\xE9n, o aqu\xED. El panel relee los archivos en cada actualizaci\xF3n.",
    ruleHint: "Una o dos l\xEDneas imperativas. Se inyecta en el contexto del agente, as\xED que s\xE9 breve.",
    language: "Idioma",
    languageSaved: "se aplica en el pr\xF3ximo turno",
    languageFallback: "Fuera de la lista com\xFAn; se conserva tal como est\xE1 configurado.",
    contentLanguage: "Idioma del contenido",
    contentLanguageHint: "Idioma en el que el agente escribe las entradas. La interfaz del panel sigue el idioma de DSH.",
    judge: "Juez",
    judgeOpen: "Configurar",
    judgeClose: "Ocultar",
    judgePending: "Juzgar {count} pendientes",
    judgeRunning: "Juzgando\u2026",
    judgeCost: "{entries} entradas \xB7 {fast} llamadas r\xE1pidas \xB7 hasta {generations} generaciones",
    judgeNoModel: "Sin modelo de juez. Elige uno abajo, o define un modelo predeterminado en DSH.",
    judgeDefaultModel: "Predeterminado de DSH",
    judgeModelList: "Juez de texto",
    judgeModelHint: "Un modelo por defecto. Hasta tres, y el veredicto se decide por mayor\xEDa.",
    judgeUseDefault: "Usar el modelo predeterminado de DSH",
    judgeModelsSelected: "{count} seleccionados",
    judgeModelsPlaceholder: "Sin modelo expl\xEDcito",
    judgeSearchModels: "Buscar modelos",
    judgeModelPlaceholder: "Elegir un modelo",
    judgeFast: "Juez r\xE1pido",
    judgeFastHint: "Un clasificador resuelve los casos obvios antes de llamar a un modelo de texto. Sirve cualquier endpoint de decisi\xF3n o API compatible con OpenAI.",
    judgeKind: "Protocolo",
    judgeBaseURL: "Endpoint",
    judgeBaseURLPlaceholder: "https://\u2026",
    judgePath: "Ruta",
    judgePathPlaceholder: "/chat/completions",
    judgeModel: "Modelo",
    judgeKeyEnv: "Variable de la clave o nombre de la credencial",
    judgeKeyEnvPlaceholder: "MY_API_KEY",
    judgeCredential: "Nombre de la credencial (tiene prioridad)",
    judgeAuthHeader: "Cabecera de auth",
    judgeAuthScheme: "Esquema",
    judgeTimeout: "Tiempo l\xEDmite (ms)",
    judgeTest: "Probar",
    judgeTesting: "Probando\u2026",
    judgeTestOk: "{model} respondi\xF3 en {ms} ms",
    judgeAuthFrom: "clave de {source}",
    judgeAuthMissing: "no hay clave para estos nombres: la petici\xF3n saldr\xEDa sin autenticaci\xF3n",
    judgeTestFail: "Sin respuesta: {problem}",
    judgePrompt: "Instrucci\xF3n",
    judgePromptDefault: "incorporada",
    judgePromptCustom: "personalizada",
    judgeRestore: "Restaurar predeterminada",
    judgeSave: "Guardar",
    judgeSaved: "Guardado.",
    judgeLastRun: "\xDAltima ejecuci\xF3n: {fast} del juez r\xE1pido, {escalated} escaladas, {errors} fallidas",
    judgeStillRunning: "El juicio sigue en curso; actualiza para ver el resultado.",
    judgeNotApplied: "no aplicado",
    judgeSkipped: "omitido",
    judgeError: "error ({problem})",
    judgeNone: "A\xFAn no hay juicios.",
    judgeVerdict: "Veredicto",
    judgeDecidedBy: "decidido por",
    judgeAllVerdicts: "Todos los veredictos",
    judgeThis: "Juzgar",
    marks: "Marcadores",
    marksHint: "Texto que nunca sale de esta m\xE1quina. Una entrada que contenga uno de estos no se env\xEDa a ning\xFAn modelo.",
    marksPlaceholder: "un marcador por l\xEDnea",
    escalation: "Escalada",
    escalationHint: "Entre estas confianzas se consulta al juez de texto. Un promote siempre escala.",
    escalateBelow: "Escalar por debajo de",
    applyAbove: "Aplicar por encima de",
    approvedStatus: "aprobado",
    acceptedStatus: "Aceptadas por el juez",
    selectPlaceholder: "Seleccionar\u2026",
    searchOptions: "Buscar opciones",
    noMatches: "No hay opciones coincidentes",
    clearSearch: "Limpiar b\xFAsqueda",
    clearSelection: "Limpiar selecci\xF3n",
    requestFailed: "la solicitud fall\xF3",
    httpError: "HTTP {status}",
    tabGeneral: "General",
    tabMemory: "Memoria",
    tabReview: "Revisi\xF3n",
    tabRules: "Reglas",
    settingsTabs: "Categor\xEDas de configuraci\xF3n",
    panelTabs: "Vistas de aprendizajes",
    "type.correction": "correcci\xF3n",
    "type.knowledge-gap": "laguna de conocimiento",
    "type.best-practice": "buena pr\xE1ctica",
    "type.capability-gap": "laguna de capacidad",
    "type.environment": "entorno",
    "type.tool-error": "error de herramienta",
    "type.promotion": "promoci\xF3n",
    "status.pending": "pendiente",
    "status.approved": "aprobada",
    "status.resolved": "resuelta",
    "status.promoted": "promovida",
    "status.wont-fix": "no corregir",
    "status.proposed": "propuesta",
    "status.applied": "aplicada",
    "status.rejected": "rechazada",
    "status.verified": "verificada",
    "memory.lesson": "lecci\xF3n",
    "memory.directive": "directiva",
    "memory.failure": "fallo",
    "memory.profile": "hecho",
    "verdict.helped": "ayud\xF3",
    "verdict.neutral": "neutro",
    "verdict.hurt": "perjudic\xF3",
    "judgement.promote": "promover",
    "judgement.keep": "conservar",
    "judgement.deny": "rechazar",
    "judgement.needs-evidence": "falta evidencia",
    "target.agents-global": "regla global",
    "target.agents-project": "regla del proyecto",
    "target.agents-scoped": "regla por ruta",
    "target.skill": "skill",
    "priority.low": "baja",
    "priority.medium": "media",
    "priority.high": "alta",
    "priority.critical": "cr\xEDtica"
  };

  // client/src/locales/zh.js
  var zh = {
    panel: "\u5B66\u4E60\u8BB0\u5F55",
    title: "\u81EA\u6211\u6539\u8FDB",
    subtitle: "\u667A\u80FD\u4F53\u5B66\u5230\u4E86\u4EC0\u4E48\u3001\u4EC0\u4E48\u5728\u7B49\u5F85\u6279\u51C6\uFF0C\u4EE5\u53CA\u54EA\u4E9B\u9700\u8981\u624B\u52A8\u4FEE\u6B63\u3002",
    agentSubtitle: "\u667A\u80FD\u4F53\u5B66\u5230\u4E86\u4EC0\u4E48\u4EE5\u53CA\u5B83\u664B\u5347\u7684\u89C4\u5219\u3002\u4F60\u8D1F\u8D23\u9605\u8BFB\uFF1B\u667A\u80FD\u4F53\u8D1F\u8D23\u51B3\u7B56\u548C\u5199\u5165\u3002",
    mode: "\u51B3\u7B56",
    modeAgent: "\u667A\u80FD\u4F53",
    modeManual: "\u624B\u52A8",
    modeSaved: "\u5DF2\u5E94\u7528",
    refresh: "\u5237\u65B0",
    store: "\u5B58\u50A8",
    entries: "\u6761\u76EE",
    pending: "\u5F85\u5904\u7406",
    resolved: "\u5DF2\u89E3\u51B3",
    promotions: "\u664B\u5347",
    dueReview: "\u5F85\u590D\u67E5",
    awaiting: "\u9700\u8981\u4F60\u5904\u7406",
    judgeAuto: "\u81EA\u52A8\u5224\u5B9A\u6BCF\u4E2A\u65B0\u6761\u76EE",
    judgeAutoLimit: "\u6BCF\u5C0F\u65F6",
    judgeAutoHint: "\u65B0\u6761\u76EE\u8BB0\u5F55\u540E\u4F1A\u7ACB\u5373\u5224\u5B9A\uFF0C\u56E0\u6B64\u53EA\u6709\u9700\u8981\u51B3\u7B56\u7684\u5185\u5BB9\u624D\u4F1A\u4FDD\u6301\u5F85\u5904\u7406\u3002",
    search: "\u641C\u7D22",
    searchPlaceholder: "\u6587\u672C\u3001\u6A21\u5F0F\u3001\u533A\u57DF\u6216 id",
    allTypes: "\u6240\u6709\u7C7B\u578B",
    allMemories: "\u6240\u6709\u8BB0\u5FC6",
    allStatuses: "\u6240\u6709\u72B6\u6001",
    allStates: "\u6240\u6709\u664B\u5347\u72B6\u6001",
    allPromotionVerdicts: "\u6240\u6709\u89C4\u5219\u7ED3\u8BBA",
    dueOnly: "\u4EC5\u5F85\u590D\u67E5",
    previous: "\u4E0A\u4E00\u9875",
    next: "\u4E0B\u4E00\u9875",
    pageOf: "\u7B2C {page} \u9875\uFF0C\u5171 {pages} \u9875",
    perPage: "\u6BCF\u9875\u6761\u6570",
    totalItems: "{total} \u6761",
    awaitingEmpty: "\u6CA1\u6709\u9700\u8981\u4F60\u5904\u7406\u7684\u4E8B\u9879\u3002",
    awaitingEntries: "\u5F85\u5904\u7406\u6761\u76EE",
    awaitingPromotions: "\u7B49\u5F85\u51B3\u7B56\u7684\u664B\u5347",
    viewAll: "\u67E5\u770B\u5168\u90E8",
    promotionsEmpty: "\u6CA1\u6709\u664B\u5347\u5339\u914D\u6B64\u7B5B\u9009\u6761\u4EF6\u3002",
    type: "\u7C7B\u578B",
    memory: "\u8BB0\u5FC6",
    status: "\u72B6\u6001",
    priority: "\u4F18\u5148\u7EA7",
    area: "\u533A\u57DF",
    pattern: "\u6A21\u5F0F",
    seen: "\u51FA\u73B0\u6B21\u6570",
    last: "\u6700\u8FD1",
    summary: "\u6458\u8981",
    details: "\u8BE6\u60C5",
    action: "\u9884\u9632\u89C4\u5219",
    resolution: "\u89E3\u51B3\u65B9\u5F0F",
    quote: "\u5F15\u7528",
    session: "\u4F1A\u8BDD",
    save: "\u4FDD\u5B58",
    saved: "\u5DF2\u4FDD\u5B58\u3002",
    remove: "\u5220\u9664",
    confirmRemove: "\u4ECE\u6587\u4EF6\u4E2D\u5220\u9664\u6B64\u6761\u76EE\uFF1F",
    cancel: "\u53D6\u6D88",
    open: "\u6253\u5F00",
    close: "\u5173\u95ED",
    empty: "\u8FD9\u91CC\u8FD8\u6CA1\u6709\u5185\u5BB9\u3002\u5F53\u4F60\u7EA0\u6B63\u667A\u80FD\u4F53\u6216\u5DE5\u5177\u5931\u8D25\u65F6\uFF0C\u667A\u80FD\u4F53\u4F1A\u8BB0\u5F55\u6761\u76EE\uFF0C\u4F60\u4E5F\u53EF\u4EE5\u8981\u6C42\u5B83\u8BB0\u5F55\u3002",
    emptyFiltered: "\u6CA1\u6709\u6761\u76EE\u5339\u914D\u6B64\u7B5B\u9009\u6761\u4EF6\u3002",
    approvedBanner: "\u5DF2\u6279\u51C6\u4F46\u5C1A\u672A\u5E94\u7528\uFF1A\u667A\u80FD\u4F53\u4F1A\u5728\u4E0B\u4E00\u4E2A\u4F1A\u8BDD\u5F00\u59CB\u65F6\u628A\u7247\u6BB5\u5199\u5165\u76EE\u6807\u6587\u4EF6\u3002",
    approve: "\u6279\u51C6",
    reject: "\u62D2\u7EDD",
    verify: "\u6807\u8BB0\u4E3A\u5DF2\u590D\u67E5",
    verdict: "\u7ED3\u8BBA",
    helped: "\u6709\u5E2E\u52A9",
    neutral: "\u4E2D\u7ACB",
    hurt: "\u6709\u5BB3",
    target: "\u76EE\u6807",
    state: "\u72B6\u6001",
    noPromotions: "\u6CA1\u6709\u664B\u5347\u63D0\u6848\u3002\u4E00\u4E2A\u6A21\u5F0F\u88AB\u770B\u5230\u8DB3\u591F\u591A\u6B21\u540E\u624D\u4F1A\u6210\u4E3A\u63D0\u6848\u3002",
    noPromotionsAgent: "\u8FD8\u6CA1\u6709\u664B\u5347\u3002\u4E00\u4E2A\u6A21\u5F0F\u88AB\u770B\u5230\u8DB3\u591F\u591A\u6B21\u540E\u4F1A\u6210\u4E3A\u89C4\u5219\uFF0C\u7531\u667A\u80FD\u4F53\u5199\u5165\u3002",
    promotionsHint: "\u667A\u80FD\u4F53\u51B3\u5B9A\u5E76\u5199\u5165\u8FD9\u4E9B\u89C4\u5219\u3002\u672C\u8282\u662F\u5B83\u5DF2\u5E94\u7528\u5185\u5BB9\u7684\u8BB0\u5F55\uFF0C\u6CA1\u6709\u6279\u51C6\u6B65\u9AA4\u3002",
    reviewAccepted: "\u590D\u67E5\u5DF2\u63A5\u53D7\u7684\u89C4\u5219",
    reviewTitle: "\u5DF2\u63A5\u53D7\u7684\u89C4\u5219",
    reviewClose: "\u5173\u95ED",
    reviewManual: "\u624B\u52A8",
    reviewAgent: "\u667A\u80FD\u4F53",
    reviewMode: "\u590D\u67E5\u6A21\u5F0F",
    reviewManualHint: "\u9605\u8BFB\u6BCF\u6761\u89C4\u5219\u5E76\u51B3\u5B9A\u3002\u4FDD\u7559\u4F1A\u8BB0\u5F55\u7ED3\u8BBA\uFF0C\u9000\u5F79\u4F1A\u5728\u5907\u4EFD\u540E\u79FB\u9664\uFF0C\u4FEE\u6539\u4F1A\u66FF\u6362\u8BE5\u884C\u3002",
    reviewAgentHint: "\u667A\u80FD\u4F53\u8BC4\u5BA1\u4F7F\u7528\u5F53\u524D\u63D0\u793A\u8BCD\u548C\u6A21\u578B\u590D\u67E5\u8FD9\u6279\u89C4\u5219\u3002\u667A\u80FD\u4F53\u6A21\u5F0F\u4F1A\u5E94\u7528\u51B3\u5B9A\uFF1B\u624B\u52A8\u6A21\u5F0F\u4F1A\u5148\u6682\u5B58\u3002",
    reviewRun: "\u7528\u667A\u80FD\u4F53\u590D\u67E5",
    reviewRunning: "\u590D\u67E5\u4E2D\u2026",
    reviewSummary: "{total} \u6761\u89C4\u5219 \xB7 {due} \u6761\u5F85\u590D\u67E5 \xB7 {duplicate} \u6761\u91CD\u590D \xB7 {missing} \u6761\u7F3A\u5931",
    reviewEmpty: "\u8FD8\u6CA1\u6709\u5DF2\u63A5\u53D7\u7684\u89C4\u5219\u3002",
    reviewChecks: "\u68C0\u67E5\u9879",
    reviewNoIssues: "\u672A\u53D1\u73B0\u95EE\u9898\u3002",
    reviewKeep: "\u4FDD\u7559",
    reviewRetire: "\u9000\u5F79",
    reviewRevise: "\u4FEE\u6539",
    reviewApply: "\u5E94\u7528",
    reviewSave: "\u4FDD\u5B58",
    reviewRule: "\u89C4\u5219",
    reviewPath: "\u8DEF\u5F84",
    reviewEvidence: "\u6765\u6E90",
    reviewDecision: "\u51B3\u5B9A",
    reviewReason: "\u539F\u56E0",
    reviewCost: "\u667A\u80FD\u4F53\u590D\u67E5\u4F7F\u7528\u5F53\u524D\u8BC4\u5BA1\u6A21\u578B\uFF0C\u6BCF\u6761\u89C4\u5219\u751F\u6210\u4E00\u6B21\uFF0C\u6700\u591A {count} \u6761\u3002",
    reviewDone: "\u590D\u67E5\u5B8C\u6210\u3002",
    reviewConfirmRetire: "\u4ECE\u76EE\u6807\u4E2D\u79FB\u9664\u6B64\u89C4\u5219\uFF1F\u4F1A\u4FDD\u7559\u5907\u4EFD\u3002",
    reviewKept: "\u5DF2\u4FDD\u7559",
    reviewRetired: "\u5DF2\u9000\u5F79",
    reviewRevised: "\u5DF2\u4FEE\u6539",
    reviewApplied: "\u5DF2\u5E94\u7528",
    reviewHealth: "\u89C4\u5219\u5065\u5EB7\u5EA6",
    reviewHelped: "\u6709\u5E2E\u52A9",
    reviewNeutral: "\u4E2D\u7ACB",
    reviewHurt: "\u6709\u5BB3",
    reviewDue: "\u5F85\u590D\u67E5",
    reviewPrivate: "\u79C1\u6709\uFF0C\u4EC5\u624B\u52A8",
    reviewStaged: "\u5DF2\u6682\u5B58",
    reviewNoModel: "\u6CA1\u6709\u53EF\u7528\u6A21\u578B\u3002\u68C0\u67E5\u9879\u4ECD\u4F1A\u663E\u793A\uFF1B\u8BF7\u624B\u52A8\u590D\u67E5\u3002",
    reviewAgentResult: "\u667A\u80FD\u4F53\u590D\u67E5",
    reviewInferred: "\u63A8\u65AD",
    reviewCheck: "\u68C0\u67E5\uFF1A{check}",
    reviewDecisionError: "\u9519\u8BEF",
    rulesetTitle: "\u5BA1\u8BA1 (dsh-ruleset)",
    rulesetIntro: "dsh-ruleset \u63D2\u4EF6\u7684\u6700\u8FD1\u4E00\u6B21\u5BA1\u8BA1\u3002\u6CA1\u6709\u68C0\u67E5\u9879\u7684\u89C4\u5219\u89C6\u4E3A\u672A\u77E5\uFF0C\u7EDD\u4E0D\u7B97\u901A\u8FC7\u3002",
    rulesetMissing: "dsh-ruleset \u8FD8\u6CA1\u6709\u5BA1\u8BA1\u8BB0\u5F55\u3002\u5B89\u88C5\u5B83\uFF0C\u8FD0\u884C\u5BA1\u8BA1\uFF0C\u7136\u540E\u5728\u8FD9\u91CC\u5BFC\u51FA\u89C4\u5219\u3002",
    rulesetExport: "\u5BFC\u51FA\u89C4\u5219",
    rulesetAuditNow: "\u91CD\u65B0\u5BA1\u8BA1",
    rulesetAudited: "\u5BA1\u8BA1\u5B8C\u6210\u3002",
    rulesetAuditTimeout: "\u5BA1\u8BA1\u8D85\u8FC7 60 \u79D2\u5E76\u88AB\u53D6\u6D88\u3002",
    rulesetStale: "\u5DF2\u8FC7\u671F",
    rulesetFresh: "\u6700\u65B0",
    rulesetSidecar: "\u7B56\u7565\u662F YAML\uFF1B\u65B0\u89C4\u5219\u4F4D\u4E8E sidecar \u4E2D\uFF0C\u5C1A\u672A\u5BA1\u8BA1\u3002",
    rulesetRefresh: "\u5237\u65B0",
    rulesetDetails: "\u663E\u793A\u89C4\u5219",
    rulesetHide: "\u9690\u85CF\u89C4\u5219",
    rulesetLast: "\u6700\u8FD1\u5BA1\u8BA1",
    rulesetNoRules: "\u62A5\u544A\u4E2D\u6CA1\u6709\u89C4\u5219\u3002",
    rulesetExported: "\u5BFC\u51FA\u5B8C\u6210\u3002",
    rulesetPass: "\u901A\u8FC7",
    rulesetViolation: "\u8FDD\u89C4",
    rulesetWarn: "\u8B66\u544A",
    rulesetStat: "\u7EDF\u8BA1",
    rulesetUnknown: "\u672A\u77E5",
    rulesetNoPredicate: "\u6CA1\u6709\u8C13\u8BCD\uFF1A\u4EC5\u63D0\u793A\u8BCD\uFF0C\u4E0D\u53EF\u5BA1\u8BA1",
    pluginSettings: "\u8BBE\u7F6E",
    settingsTitle: "\u63D2\u4EF6\u8BBE\u7F6E",
    settingsIntro: "\u4FDD\u5B58\u5728\u4F60\u7684\u914D\u7F6E\u4E2D\u3002\u66F4\u6539\u4F1A\u5728\u4E0B\u4E00\u8F6E\u751F\u6548\uFF1B\u4E0D\u4F1A\u89E6\u78B0 Markdown \u5B58\u50A8\u3002",
    settingsLoading: "\u6B63\u5728\u8BFB\u53D6\u8BBE\u7F6E\u2026",
    settingsSaved: "\u5DF2\u4FDD\u5B58\u3002",
    settingsFailed: "\u4FDD\u5B58\u5931\u8D25\u3002\u8BF7\u91CD\u8BD5\u3002",
    settingsUnavailable: "\u6B64\u6784\u5EFA\u65E0\u6CD5\u4ECE\u8FD9\u91CC\u6253\u5F00\u63D2\u4EF6\u9875\u9762\u3002\u8BF7\u5728\u4FA7\u8FB9\u680F\u6253\u5F00\u201C\u63D2\u4EF6\u201D\u3002",
    settingsAssistant: "\u52A9\u624B",
    settingsMemory: "\u8BB0\u5FC6",
    settingsCapture: "\u6355\u83B7",
    settingsPromotion: "\u664B\u5347",
    settingsJudge: "\u8BC4\u5BA1",
    settingsInfo: "\u5173\u4E8E",
    settingsRecall: "\u5728\u63D0\u793A\u8BCD\u4E2D\u56DE\u5FC6\u6559\u8BAD",
    settingsRecallItems: "\u6BCF\u4E2A\u63D0\u793A\u8BCD\u7684\u6559\u8BAD\u6570",
    settingsReview: "\u590D\u67E5\u5DF2\u63A5\u53D7\u7684\u89C4\u5219",
    settingsReviewAuto: "\u5E94\u7528\u667A\u80FD\u4F53\u590D\u67E5\u7684\u51B3\u5B9A",
    settingsReviewDue: "\u901A\u77E5\u5F85\u590D\u67E5\u9879",
    settingsReviewBatch: "\u6BCF\u6B21\u667A\u80FD\u4F53\u590D\u67E5\u7684\u89C4\u5219\u6570",
    settingsCaptureEnabled: "\u6355\u83B7\u4FE1\u53F7",
    settingsCaptureNudge: "\u6709\u6559\u8BAD\u672A\u8BB0\u5F55\u65F6\u63D0\u9192",
    settingsSkipInstructions: "\u5FFD\u7565 AGENTS.md \u66F4\u65B0",
    settingsRepeat: "\u91CD\u590D\u5931\u8D25\u9608\u503C",
    settingsAutoApply: "\u5728\u540E\u53F0\u5E94\u7528\u664B\u5347",
    settingsAutoResolve: "\u5173\u95ED\u8FC7\u671F\u7684\u5F85\u5904\u7406\u6761\u76EE",
    settingsJudgeEnabled: "\u5224\u5B9A\u65B0\u6761\u76EE",
    settingsJudgeBatch: "\u6BCF\u6B21\u8BC4\u5BA1\u8FD0\u884C\u5904\u7406\u7684\u6761\u76EE\u6570",
    settingsRuleset: "\u5BA1\u8BA1 (dsh-ruleset)",
    settingsRulesetEnabled: "\u663E\u793A\u89C4\u5219\u96C6\u5BA1\u8BA1\u5E76\u5BFC\u51FA\u89C4\u5219",
    settingsRulesetAutoExport: "\u5E94\u7528\u89C4\u5219\u540E\u5BFC\u51FA\u7B56\u7565",
    settingsRulesetOnlyChecked: "\u4EC5\u5BFC\u51FA\u5E26\u68C0\u67E5\u9879\u7684\u89C4\u5219",
    settingsRulesetRemind: "\u5F53\u62A5\u544A\u8FC7\u671F\u65F6\u63D0\u9192\u667A\u80FD\u4F53\u5BA1\u8BA1",
    settingsScoped: "\u8DEF\u5F84\u89C4\u5219",
    settingsScopedEnabled: "\u89E6\u78B0\u5339\u914D\u6587\u4EF6\u65F6\u6CE8\u5165\u89C4\u5219",
    settingsScopedRules: "\u6BCF\u6B21\u6CE8\u5165\u7684\u89C4\u5219\u6570",
    settingsScopedChars: "\u5B57\u7B26\u9884\u7B97",
    settingsConsolidate: "\u5408\u5E76\u6574\u7406",
    settingsThreshold: "\u76F8\u4F3C\u5EA6\u9608\u503C",
    settingsClusters: "\u6BCF\u8F6E\u5206\u7EC4\u6570",
    consolidateButton: "\u5408\u5E76\u6574\u7406",
    consolidateTitle: "\u76F8\u4F3C\u6761\u76EE",
    consolidateIntro: "\u5185\u5BB9\u51E0\u4E4E\u76F8\u540C\u7684\u6D3B\u8DC3\u6761\u76EE\u5206\u7EC4\u3002\u5408\u5E76\u4F1A\u4FDD\u7559\u9009\u4E2D\u7684\u6761\u76EE\u5E76\u628A\u5176\u4ED6\u6761\u76EE\u6807\u8BB0\u4E3A\u5DF2\u89E3\u51B3\uFF0C\u540C\u65F6\u4FDD\u7559\u5907\u4EFD\u3002",
    consolidateEmpty: "\u6CA1\u6709\u76F8\u4F3C\u7684\u6D3B\u8DC3\u6761\u76EE\u3002\u65E0\u9700\u5408\u5E76\u3002",
    consolidateKeep: "\u4FDD\u7559",
    consolidateMerge: "\u5408\u5E76",
    consolidateClose: "\u5173\u95ED",
    consolidateDone: "\u5DF2\u5408\u5E76\u3002",
    consolidateFailed: "\u5408\u5E76\u5931\u8D25\u3002\u8BF7\u91CD\u8BD5\u3002",
    consolidateConflict: "\u53EF\u80FD\u51B2\u7A81",
    consolidateEntries: "{count} \u6761",
    consolidateSimilarity: "\u76F8\u4F3C\u5EA6",
    confirmConsolidate: "\u628A\u8FD9\u4E9B\u6761\u76EE\u5408\u5E76\u5230\u9009\u4E2D\u7684\u6761\u76EE\uFF1F\u5176\u4ED6\u6761\u76EE\u6807\u8BB0\u4E3A\u5DF2\u89E3\u51B3\u5E76\u4FDD\u7559\u5907\u4EFD\u3002",
    settingsStore: "\u5B58\u50A8",
    settingsVersion: "\u7248\u672C",
    settingsProfile: "\u6570\u636E\u76EE\u5F55\u548C agents \u6587\u4EF6\u5728\u914D\u7F6E\u8865\u4E01\u4E2D\u7F16\u8F91\u3002",
    errorTitle: "\u65E0\u6CD5\u8BFB\u53D6\u5B58\u50A8",
    retry: "\u91CD\u8BD5",
    unreachable: "\u4E3B\u673A\u6CA1\u6709\u54CD\u5E94\u3002",
    updated: "\u5DF2\u66F4\u65B0 {value}",
    indexing: "\u6B63\u5728\u8BFB\u53D6\u5B58\u50A8",
    privacy: "\u4E00\u5207\u90FD\u5728\u672C\u673A\uFF1A\u5B58\u50A8\u662F\u7EAF Markdown\uFF0C\u63D2\u4EF6\u4E0D\u53D1\u8D77\u7F51\u7EDC\u8BF7\u6C42\u3002",
    footer: "\u53EF\u5728\u5B58\u50A8\u76EE\u5F55\u624B\u52A8\u7F16\u8F91\uFF0C\u4E5F\u53EF\u5728\u6B64\u7F16\u8F91\u3002\u9762\u677F\u6BCF\u6B21\u5237\u65B0\u65F6\u91CD\u65B0\u626B\u63CF\u6587\u4EF6\u3002",
    ruleHint: "\u4E00\u5230\u4E24\u6761\u7948\u4F7F\u53E5\u3002\u5B83\u4F1A\u6CE8\u5165\u5230\u667A\u80FD\u4F53\u4E0A\u4E0B\u6587\u4E2D\uFF0C\u6240\u4EE5\u8BF7\u4FDD\u6301\u7B80\u77ED\u3002",
    language: "\u8BED\u8A00",
    languageSaved: "\u4E0B\u4E00\u8F6E\u751F\u6548",
    languageFallback: "\u4E0D\u5728\u5E38\u7528\u5217\u8868\u4E2D\uFF1B\u6309\u914D\u7F6E\u4FDD\u7559\u3002",
    contentLanguage: "\u5185\u5BB9\u8BED\u8A00",
    contentLanguageHint: "\u667A\u80FD\u4F53\u5199\u5165\u6761\u76EE\u7684\u8BED\u8A00\u3002\u9762\u677F\u754C\u9762\u8DDF\u968F DSH \u8BED\u8A00\u3002",
    judge: "\u8BC4\u5BA1",
    judgeOpen: "\u914D\u7F6E",
    judgeClose: "\u9690\u85CF",
    judgePending: "\u5224\u5B9A {count} \u4E2A\u5F85\u5904\u7406\u9879",
    judgeRunning: "\u5224\u5B9A\u4E2D\u2026",
    judgeCost: "{entries} \u4E2A\u6761\u76EE \xB7 {fast} \u6B21\u5FEB\u901F\u8C03\u7528 \xB7 \u6700\u591A {generations} \u6B21\u751F\u6210",
    judgeNoModel: "\u6CA1\u6709\u8BC4\u5BA1\u6A21\u578B\u3002\u8BF7\u5728\u4E0B\u9762\u9009\u62E9\uFF0C\u6216\u5728 DSH \u4E2D\u8BBE\u7F6E\u9ED8\u8BA4\u6A21\u578B\u3002",
    judgeDefaultModel: "DSH \u9ED8\u8BA4",
    judgeModelList: "\u6587\u672C\u8BC4\u5BA1",
    judgeModelHint: "\u9ED8\u8BA4\u4E00\u4E2A\u6A21\u578B\u3002\u6700\u591A\u6DFB\u52A0\u4E09\u4E2A\uFF0C\u7ED3\u8BBA\u6309\u591A\u6570\u51B3\u5B9A\u3002",
    judgeUseDefault: "\u4F7F\u7528 DSH \u9ED8\u8BA4\u6A21\u578B",
    judgeModelsSelected: "\u5DF2\u9009\u62E9 {count} \u4E2A",
    judgeModelsPlaceholder: "\u672A\u6307\u5B9A\u6A21\u578B",
    judgeSearchModels: "\u641C\u7D22\u6A21\u578B",
    judgeModelPlaceholder: "\u9009\u62E9\u6A21\u578B",
    judgeFast: "\u5FEB\u901F\u8BC4\u5BA1",
    judgeFastHint: "\u5206\u7C7B\u5668\u4F1A\u5728\u8C03\u7528\u6587\u672C\u6A21\u578B\u524D\u5904\u7406\u660E\u663E\u60C5\u51B5\u3002\u4EFB\u4F55\u51B3\u7B56\u7AEF\u70B9\u6216\u517C\u5BB9 OpenAI \u7684 API \u90FD\u53EF\u4EE5\u3002",
    judgeKind: "\u534F\u8BAE",
    judgeBaseURL: "\u7AEF\u70B9",
    judgeBaseURLPlaceholder: "https://\u2026",
    judgePath: "\u8DEF\u5F84",
    judgePathPlaceholder: "/chat/completions",
    judgeModel: "\u6A21\u578B",
    judgeKeyEnv: "\u5BC6\u94A5\u73AF\u5883\u53D8\u91CF\u6216\u51ED\u636E\u540D\u79F0",
    judgeKeyEnvPlaceholder: "MY_API_KEY",
    judgeCredential: "\u51ED\u636E\u540D\u79F0\uFF08\u4F18\u5148\uFF09",
    judgeAuthHeader: "\u8BA4\u8BC1\u5934",
    judgeAuthScheme: "\u65B9\u6848",
    judgeTimeout: "\u8D85\u65F6 (ms)",
    judgeTest: "\u6D4B\u8BD5",
    judgeTesting: "\u6D4B\u8BD5\u4E2D\u2026",
    judgeTestOk: "{model} \u5728 {ms} ms \u5185\u54CD\u5E94",
    judgeAuthFrom: "\u5BC6\u94A5\u6765\u81EA {source}",
    judgeAuthMissing: "\u8FD9\u4E9B\u540D\u79F0\u6CA1\u6709\u5BC6\u94A5\uFF1A\u8BF7\u6C42\u5C06\u4E0D\u5E26\u8BA4\u8BC1\u53D1\u51FA",
    judgeTestFail: "\u65E0\u54CD\u5E94\uFF1A{problem}",
    judgePrompt: "\u6307\u4EE4",
    judgePromptDefault: "\u5185\u7F6E",
    judgePromptCustom: "\u81EA\u5B9A\u4E49",
    judgeRestore: "\u6062\u590D\u9ED8\u8BA4",
    judgeSave: "\u4FDD\u5B58",
    judgeSaved: "\u5DF2\u4FDD\u5B58\u3002",
    judgeLastRun: "\u4E0A\u6B21\u8FD0\u884C\uFF1A\u5FEB\u901F\u8BC4\u5BA1 {fast} \u6B21\uFF0C\u5347\u7EA7 {escalated} \u6B21\uFF0C\u5931\u8D25 {errors} \u6B21",
    judgeStillRunning: "\u5224\u5B9A\u4ECD\u5728\u8FD0\u884C\uFF1B\u5237\u65B0\u4EE5\u67E5\u770B\u7ED3\u679C\u3002",
    judgeNotApplied: "\u672A\u5E94\u7528",
    judgeSkipped: "\u5DF2\u8DF3\u8FC7",
    judgeError: "\u9519\u8BEF\uFF08{problem}\uFF09",
    judgeNone: "\u8FD8\u6CA1\u6709\u5224\u5B9A\u3002",
    judgeVerdict: "\u7ED3\u8BBA",
    judgeDecidedBy: "\u51B3\u5B9A\u8005",
    judgeAllVerdicts: "\u6240\u6709\u7ED3\u8BBA",
    judgeThis: "\u5224\u5B9A",
    marks: "\u6807\u8BB0",
    marksHint: "\u6C38\u4E0D\u79BB\u5F00\u672C\u673A\u7684\u6587\u672C\u3002\u5305\u542B\u8FD9\u4E9B\u6807\u8BB0\u7684\u6761\u76EE\u4E0D\u4F1A\u53D1\u9001\u7ED9\u4EFB\u4F55\u6A21\u578B\u3002",
    marksPlaceholder: "\u6BCF\u884C\u4E00\u4E2A\u6807\u8BB0",
    escalation: "\u5347\u7EA7",
    escalationHint: "\u7F6E\u4FE1\u5EA6\u5728\u6B64\u533A\u95F4\u65F6\u4F1A\u8BE2\u95EE\u6587\u672C\u8BC4\u5BA1\u3002promote \u603B\u662F\u5347\u7EA7\u3002",
    escalateBelow: "\u4F4E\u4E8E\u6B64\u503C\u5347\u7EA7",
    applyAbove: "\u9AD8\u4E8E\u6B64\u503C\u5E94\u7528",
    approvedStatus: "\u5DF2\u6279\u51C6",
    acceptedStatus: "\u7531\u8BC4\u5BA1\u63A5\u53D7",
    selectPlaceholder: "\u8BF7\u9009\u62E9\u2026",
    searchOptions: "\u641C\u7D22\u9009\u9879",
    noMatches: "\u6CA1\u6709\u5339\u914D\u7684\u9009\u9879",
    clearSearch: "\u6E05\u9664\u641C\u7D22",
    clearSelection: "\u6E05\u9664\u9009\u62E9",
    requestFailed: "\u8BF7\u6C42\u5931\u8D25",
    httpError: "HTTP {status}",
    tabGeneral: "\u5E38\u89C4",
    tabMemory: "\u8BB0\u5FC6",
    tabReview: "\u590D\u67E5",
    tabRules: "\u89C4\u5219",
    settingsTabs: "\u8BBE\u7F6E\u5206\u7C7B",
    panelTabs: "\u5B66\u4E60\u8BB0\u5F55\u89C6\u56FE",
    "type.correction": "\u7EA0\u6B63",
    "type.knowledge-gap": "\u77E5\u8BC6\u7F3A\u53E3",
    "type.best-practice": "\u6700\u4F73\u5B9E\u8DF5",
    "type.capability-gap": "\u80FD\u529B\u7F3A\u53E3",
    "type.environment": "\u73AF\u5883",
    "type.tool-error": "\u5DE5\u5177\u9519\u8BEF",
    "type.promotion": "\u664B\u5347",
    "status.pending": "\u5F85\u5904\u7406",
    "status.approved": "\u5DF2\u6279\u51C6",
    "status.resolved": "\u5DF2\u89E3\u51B3",
    "status.promoted": "\u5DF2\u664B\u5347",
    "status.wont-fix": "\u4E0D\u4FEE\u590D",
    "status.proposed": "\u5DF2\u63D0\u8BAE",
    "status.applied": "\u5DF2\u5E94\u7528",
    "status.rejected": "\u5DF2\u62D2\u7EDD",
    "status.verified": "\u5DF2\u9A8C\u8BC1",
    "memory.lesson": "\u6559\u8BAD",
    "memory.directive": "\u6307\u4EE4",
    "memory.failure": "\u5931\u8D25",
    "memory.profile": "\u4E8B\u5B9E",
    "verdict.helped": "\u6709\u5E2E\u52A9",
    "verdict.neutral": "\u4E2D\u7ACB",
    "verdict.hurt": "\u6709\u5BB3",
    "judgement.promote": "\u664B\u5347",
    "judgement.keep": "\u4FDD\u7559",
    "judgement.deny": "\u62D2\u7EDD",
    "judgement.needs-evidence": "\u9700\u8981\u8BC1\u636E",
    "target.agents-global": "\u5168\u5C40\u89C4\u5219",
    "target.agents-project": "\u9879\u76EE\u89C4\u5219",
    "target.agents-scoped": "\u8DEF\u5F84\u89C4\u5219",
    "target.skill": "\u6280\u80FD",
    "priority.low": "\u4F4E",
    "priority.medium": "\u4E2D",
    "priority.high": "\u9AD8",
    "priority.critical": "\u7D27\u6025"
  };

  // client/src/data.js
  var NS = "self-improvement";
  var PANEL_ID = "self-improvement";
  var PACKAGE_NAME = "dsh-self-improvement";
  var BASE = "/self-improvement";
  var LOCALE_IDS = Object.freeze(["en", "pt", "es", "zh"]);
  var dictionaries = Object.freeze({ en, pt, es, zh });
  var styles = {
    page: {
      boxSizing: "border-box",
      height: "100%",
      overflow: "auto",
      padding: "20px 24px 40px",
      background: "var(--dsw-alias-bg-base)",
      color: "var(--dsw-alias-label-primary)",
      fontFamily: "inherit",
      fontSize: 13.5,
      lineHeight: 1.55
    },
    head: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 18 },
    title: { margin: 0, fontSize: 19, fontWeight: 600, letterSpacing: "-0.01em" },
    sub: { margin: "4px 0 0", fontSize: 12.5, color: "var(--dsw-alias-label-secondary)", maxWidth: "78ch" },
    dangerText: { color: "var(--dsw-alias-state-error-primary)" },
    meters: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 18 },
    meter: {
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: "var(--dsw-alias-border-l1)",
      boxShadow: "none",
      borderRadius: 10,
      padding: "10px 12px",
      background: "var(--dsw-alias-bg-layer-1)",
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      justifyContent: "center",
      height: "auto",
      textAlign: "left",
      color: "inherit"
    },
    meterLabel: { fontSize: 11.5, color: "var(--dsw-alias-label-secondary)" },
    meterValue: { fontSize: 20, fontWeight: 600, marginTop: 2 },
    meterActive: { borderColor: "var(--dsw-alias-brand-primary)", boxShadow: "inset 0 0 0 1px var(--dsw-alias-brand-primary)" },
    segmented: { marginBottom: 12 },
    pagination: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginTop: 12 },
    banner: {
      border: "1px solid var(--dsw-alias-brand-primary)",
      borderRadius: 8,
      padding: "8px 11px",
      marginBottom: 14,
      fontSize: 12.5,
      color: "var(--dsw-alias-label-primary)",
      background: "var(--dsw-alias-bg-layer-1)"
    },
    filters: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12, alignItems: "flex-end" },
    searchField: { flex: "1 1 220px", minWidth: 180 },
    switchRow: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, margin: "8px 0", fontSize: 12.5 },
    toolbarRow: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
    table: { width: "100%", borderCollapse: "collapse", fontSize: 12.5 },
    th: {
      textAlign: "left",
      fontWeight: 500,
      color: "var(--dsw-alias-label-secondary)",
      borderBottom: "1px solid var(--dsw-alias-border-l1)",
      padding: "6px 8px",
      whiteSpace: "nowrap"
    },
    td: { borderBottom: "1px solid var(--dsw-alias-border-l1)", padding: "7px 8px", verticalAlign: "top" },
    row: { cursor: "pointer" },
    mono: { fontFamily: "var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)", fontSize: 11.5 },
    pill: {
      display: "inline-block",
      padding: "1px 7px",
      borderRadius: 999,
      border: "1px solid var(--dsw-alias-border-l1)",
      fontSize: 11,
      color: "var(--dsw-alias-label-secondary)"
    },
    pillButton: {
      borderRadius: 999,
      border: "1px solid var(--dsw-alias-border-l1)",
      fontSize: 11,
      color: "inherit",
      padding: "1px 7px",
      height: "auto",
      minHeight: 0
    },
    detail: {
      border: "1px solid var(--dsw-alias-border-l1)",
      borderRadius: 8,
      padding: "12px 14px",
      background: "var(--dsw-alias-bg-layer-1)",
      margin: "2px 0 12px"
    },
    field: { display: "block", marginBottom: 10 },
    label: { display: "block", fontSize: 11.5, color: "var(--dsw-alias-label-secondary)", marginBottom: 3 },
    textarea: {
      width: "100%",
      minHeight: 64,
      border: "1px solid var(--dsw-alias-border-l1)",
      borderRadius: 7,
      background: "var(--dsw-alias-bg-base)",
      color: "var(--dsw-alias-label-primary)",
      padding: "6px 9px",
      fontSize: 12.5,
      fontFamily: "inherit",
      resize: "vertical"
    },
    actions: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 4 },
    note: { margin: "14px 0 0", fontSize: 11.5, color: "var(--dsw-alias-label-secondary)" },
    error: {
      border: "1px solid var(--dsw-alias-state-error-primary)",
      borderRadius: 8,
      padding: "10px 12px",
      color: "var(--dsw-alias-label-primary)",
      background: "var(--dsw-alias-bg-layer-1)"
    },
    sectionTitle: { fontSize: 13, fontWeight: 600, margin: "22px 0 8px" },
    judgeCard: {
      border: "1px solid var(--dsw-alias-border-l1)",
      borderRadius: 10,
      padding: "12px 14px",
      marginBottom: 18,
      background: "var(--dsw-alias-bg-layer-1)"
    },
    judgeBody: { marginTop: 12, borderTop: "1px solid var(--dsw-alias-border-l1)", paddingTop: 12 },
    judgeSubtitle: { fontSize: 12.5, fontWeight: 600, margin: "14px 0 4px" },
    numberField: { width: 150, maxWidth: "100%" },
    settingsRoot: { padding: "4px 0 24px", maxWidth: 760 }
  };

  // client/src/shared.js
  function createShared(h) {
    function field(t, label, control) {
      return h("label", { style: styles.field }, h("span", { style: styles.label }, t(label)), control);
    }
    function textarea(value, onChange, rows) {
      return h("textarea", {
        style: styles.textarea,
        rows: rows ?? 3,
        value: value ?? "",
        onChange: (event) => onChange(event.target.value)
      });
    }
    return { field, textarea };
  }

  // client/src/logic.js
  var EMPTY_FILTER = Object.freeze({
    q: "",
    type: "",
    memory: "",
    status: "",
    judgement: "",
    state: "",
    verdict: "",
    due: false
  });
  function pageCount(total, pageSize) {
    return Math.max(1, Math.ceil(Math.max(0, Number(total) || 0) / Math.max(1, Number(pageSize) || 1)));
  }
  function clampPage(page, total, pageSize) {
    return Math.min(Math.max(1, Number(page) || 1), pageCount(total, pageSize));
  }
  function offsetFor(page, pageSize) {
    return (Math.max(1, Number(page) || 1) - 1) * Math.max(1, Number(pageSize) || 1);
  }
  function entriesFilter(patch = {}) {
    return { ...EMPTY_FILTER, ...patch };
  }
  function promotionsFilter(patch = {}) {
    return { ...EMPTY_FILTER, ...patch };
  }
  function isEntriesClean(filter, tab) {
    return tab === "entries" && !filter.q && !filter.type && !filter.memory && !filter.status && !filter.judgement;
  }
  function isPromotionsClean(filter, tab) {
    return tab === "promotions" && !filter.q && !filter.state && !filter.verdict && filter.due !== true;
  }
  function isStatusActive(filter, tab, status) {
    return tab === "entries" && filter.status === status && !filter.q && !filter.type && !filter.memory && !filter.judgement;
  }
  function isDueActive(filter, tab) {
    return tab === "promotions" && filter.due === true && !filter.q && !filter.state && !filter.verdict;
  }
  function isVerdictActive(filter, tab, verdict) {
    return tab === "promotions" && filter.verdict === verdict && !filter.q && !filter.state && filter.due !== true;
  }

  // client/src/panel.js
  function createPanel({ React, h, ui, SearchableSelect, SearchableMultiSelect }) {
    const { Button, Tooltip, Switch, Input, SegmentedTabs, IconSettingsOutlineRegular } = ui;
    const { field, textarea } = createShared(h);
    function Panel({ t, refreshSeconds, openSettings }) {
      const [summary, setSummary] = React.useState(void 0);
      const [rows, setRows] = React.useState([]);
      const [error, setError] = React.useState(void 0);
      const [settingsError, setSettingsError] = React.useState(void 0);
      const [loading, setLoading] = React.useState(true);
      const [filter, setFilter] = React.useState({ ...EMPTY_FILTER });
      const [tab, setTab] = React.useState("entries");
      const [page, setPage] = React.useState(1);
      const [pageSize, setPageSize] = React.useState(25);
      const [rowTotal, setRowTotal] = React.useState(0);
      const [awaitingEntries, setAwaitingEntries] = React.useState([]);
      const [awaitingPromotions, setAwaitingPromotions] = React.useState([]);
      const [open, setOpen] = React.useState(void 0);
      const [draft, setDraft] = React.useState(void 0);
      const [saved, setSaved] = React.useState(void 0);
      const [judge, setJudge] = React.useState(void 0);
      const [judgeForm, setJudgeForm] = React.useState(void 0);
      const [judgeOpen, setJudgeOpen] = React.useState(false);
      const [promptOpen, setPromptOpen] = React.useState(false);
      const [judgeBusy, setJudgeBusy] = React.useState(false);
      const [judgeResult, setJudgeResult] = React.useState(void 0);
      const [judgeSaved, setJudgeSaved] = React.useState(false);
      const [probe, setProbe] = React.useState(void 0);
      const [reviewOpen, setReviewOpen] = React.useState(false);
      const [review, setReview] = React.useState(void 0);
      const [reviewMode, setReviewMode] = React.useState("manual");
      const [reviewBusy, setReviewBusy] = React.useState(false);
      const [reviewRun, setReviewRun] = React.useState(void 0);
      const [reviewMessage, setReviewMessage] = React.useState(void 0);
      const [reviewError, setReviewError] = React.useState(void 0);
      const [reviewEdits, setReviewEdits] = React.useState({});
      const [reviewVerdicts, setReviewVerdicts] = React.useState({});
      const [consolidateOpen, setConsolidateOpen] = React.useState(false);
      const [consolidate, setConsolidate] = React.useState(void 0);
      const [consolidateBusy, setConsolidateBusy] = React.useState(false);
      const [consolidateError, setConsolidateError] = React.useState(void 0);
      const [consolidateMessage, setConsolidateMessage] = React.useState(void 0);
      const [ruleset, setRuleset] = React.useState(void 0);
      const [rulesetOpen, setRulesetOpen] = React.useState(false);
      const [rulesetBusy, setRulesetBusy] = React.useState(false);
      const [rulesetMessage, setRulesetMessage] = React.useState(void 0);
      const [rulesetError, setRulesetError] = React.useState(void 0);
      const loadGeneration = React.useRef(0);
      const loadAbort = React.useRef(void 0);
      const [narrow, setNarrow] = React.useState(() => {
        try {
          return window.matchMedia("(max-width: 760px)").matches;
        } catch {
          return false;
        }
      });
      React.useEffect(() => {
        let media;
        try {
          media = window.matchMedia("(max-width: 760px)");
        } catch {
          return void 0;
        }
        const update = () => setNarrow(media.matches);
        update();
        media.addEventListener?.("change", update);
        return () => media.removeEventListener?.("change", update);
      }, []);
      function labelOf(prefix, value) {
        if (value === void 0 || value === null || value === "") return "";
        const key = `${prefix}.${value}`;
        const text = t(key);
        return text === key ? String(value) : text;
      }
      const typeLabel = (value) => labelOf("type", value);
      const statusLabel = (value) => labelOf("status", value);
      const priorityLabel = (value) => labelOf("priority", value);
      const memoryLabel = (value) => labelOf("memory", value);
      const targetLabel = (value) => labelOf("target", value);
      const verdictLabel = (value) => labelOf("verdict", value);
      const judgementLabel = (value) => labelOf("judgement", value);
      function selectField(label, value, options, onChange, extra = {}) {
        return h(SearchableSelect, {
          label,
          value,
          options,
          onChange,
          placeholder: t("selectPlaceholder"),
          searchLabel: t("searchOptions"),
          emptyMessage: t("noMatches"),
          clearLabel: t("clearSearch"),
          ...extra
        });
      }
      const load = React.useCallback(async () => {
        const generation = ++loadGeneration.current;
        loadAbort.current?.abort();
        const controller = new AbortController();
        loadAbort.current = controller;
        try {
          const base = { headers: { accept: "application/json" }, signal: controller.signal };
          if (tab === "awaiting") {
            const [nextSummary2, entryList, promoList, nextJudge2, nextRuleset2] = await Promise.all([
              fetch(`${BASE}/summary`, base).then((r) => r.json()),
              fetch(`${BASE}/entries?kind=entry&status=pending&limit=10`, base).then((r) => r.json()),
              fetch(`${BASE}/entries?kind=promotion&limit=100`, base).then((r) => r.json()),
              fetch(`${BASE}/judge`, base).then((r) => r.ok ? r.json() : void 0).catch(() => void 0),
              fetch(`${BASE}/ruleset`, base).then((r) => r.ok ? r.json() : void 0).catch(() => void 0)
            ]);
            if (generation !== loadGeneration.current) return;
            setSummary(nextSummary2);
            setAwaitingEntries(Array.isArray(entryList.entries) ? entryList.entries : []);
            setAwaitingPromotions(
              (Array.isArray(promoList.entries) ? promoList.entries : []).filter((row) => ["pending", "proposed"].includes(String(row.state ?? "")))
            );
            setRows([]);
            setRowTotal(0);
            if (nextRuleset2 !== void 0) setRuleset(nextRuleset2);
            if (nextJudge2 !== void 0) {
              setJudge(nextJudge2);
              setJudgeForm((current) => current ?? nextJudge2.config);
            }
            setError(void 0);
            return;
          }
          const kind = tab === "promotions" ? "promotion" : "entry";
          const query = new URLSearchParams({
            kind,
            limit: String(pageSize),
            offset: String(offsetFor(page, pageSize))
          });
          if (filter.q.length > 0) query.set("q", filter.q);
          if (kind === "entry") {
            if (filter.type.length > 0) query.set("type", filter.type);
            if (filter.memory.length > 0) query.set("memory", filter.memory);
            if (filter.status.length > 0) query.set("status", filter.status);
            if (filter.judgement.length > 0) query.set("judgement", filter.judgement);
          } else {
            if (filter.state.length > 0) query.set("state", filter.state);
            if (filter.verdict.length > 0) query.set("verdict", filter.verdict);
            if (filter.due === true) query.set("dueReview", "true");
          }
          const [nextSummary, list, nextJudge, nextRuleset] = await Promise.all([
            fetch(`${BASE}/summary`, base).then((r) => r.json()),
            fetch(`${BASE}/entries?${query.toString()}`, base).then((r) => r.json()),
            fetch(`${BASE}/judge`, base).then((r) => r.ok ? r.json() : void 0).catch(() => void 0),
            fetch(`${BASE}/ruleset`, base).then((r) => r.ok ? r.json() : void 0).catch(() => void 0)
          ]);
          if (generation !== loadGeneration.current) return;
          setSummary(nextSummary);
          const total = Number(list.total ?? 0);
          setRows(Array.isArray(list.entries) ? list.entries : []);
          setRowTotal(total);
          setPage((current) => clampPage(current, total, pageSize));
          if (nextRuleset !== void 0) setRuleset(nextRuleset);
          if (nextJudge !== void 0) {
            setJudge(nextJudge);
            setJudgeForm((current) => current ?? nextJudge.config);
          }
          setError(void 0);
        } catch (failure) {
          if (failure?.name === "AbortError" || generation !== loadGeneration.current) return;
          setError(String(failure?.message ?? failure));
        } finally {
          if (generation === loadGeneration.current) setLoading(false);
        }
      }, [tab, page, pageSize, filter.q, filter.type, filter.memory, filter.status, filter.judgement, filter.state, filter.verdict, filter.due]);
      React.useEffect(() => {
        load();
        const seconds = Number(refreshSeconds) > 0 ? Number(refreshSeconds) : 30;
        const timer = setInterval(load, seconds * 1e3);
        return () => {
          clearInterval(timer);
          loadAbort.current?.abort();
        };
      }, [load, refreshSeconds]);
      async function send(path, body) {
        const response = await fetch(`${BASE}${path}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body)
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error?.message ?? t("requestFailed"));
        return payload;
      }
      async function get(path) {
        const response = await fetch(`${BASE}${path}`, { headers: { accept: "application/json" } });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error?.message ?? t("requestFailed"));
        return payload;
      }
      async function openReview() {
        setReviewOpen(true);
        setReviewError(void 0);
        setReviewMessage(void 0);
        setReview(void 0);
        try {
          const payload = await get("/review");
          setReview(payload);
        } catch (failure) {
          setReviewError(String(failure?.message ?? failure));
        }
      }
      async function openConsolidate() {
        setConsolidateOpen(true);
        setConsolidateError(void 0);
        setConsolidateMessage(void 0);
        setConsolidate(void 0);
        try {
          setConsolidate(await get("/consolidate"));
        } catch (failure) {
          setConsolidateError(String(failure?.message ?? failure));
        }
      }
      async function mergeCluster(cluster) {
        if (!window.confirm(t("confirmConsolidate"))) return;
        setConsolidateBusy(true);
        setConsolidateError(void 0);
        setConsolidateMessage(void 0);
        try {
          const ids = cluster.items.map((item) => item.id).filter((id) => id !== cluster.canonical.id);
          await send("/consolidate", { canonical: cluster.canonical.id, ids });
          setConsolidateMessage(t("consolidateDone"));
          setConsolidate(await get("/consolidate"));
          await load();
        } catch (failure) {
          setConsolidateError(String(failure?.message ?? failure));
        } finally {
          setConsolidateBusy(false);
        }
      }
      async function refreshRuleset() {
        setRulesetError(void 0);
        try {
          setRuleset(await get("/ruleset"));
        } catch (failure) {
          setRulesetError(String(failure?.message ?? failure));
        }
      }
      async function reAuditRuleset() {
        setRulesetBusy(true);
        setRulesetError(void 0);
        setRulesetMessage(void 0);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6e4);
        try {
          const response = await fetch("/api/dsh-ruleset/audit", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ window_hours: Number(ruleset?.report?.windowHours ?? 720) || 720 }),
            signal: controller.signal
          });
          const payload = await response.json().catch(() => void 0);
          if (!response.ok || payload?.ok === false) {
            throw new Error(payload?.error?.message ?? t("httpError", { status: String(response.status) }));
          }
          setRulesetMessage(t("rulesetAudited"));
          await refreshRuleset();
        } catch (failure) {
          setRulesetError(
            failure?.name === "AbortError" ? t("rulesetAuditTimeout") : String(failure?.message ?? failure)
          );
        } finally {
          clearTimeout(timer);
          setRulesetBusy(false);
        }
      }
      async function exportRuleset() {
        setRulesetBusy(true);
        setRulesetError(void 0);
        setRulesetMessage(void 0);
        try {
          const result = await send("/ruleset/export", {});
          setRulesetMessage(result?.instructions ?? t("rulesetExported"));
          await refreshRuleset();
        } catch (failure) {
          setRulesetError(String(failure?.message ?? failure));
        } finally {
          setRulesetBusy(false);
        }
      }
      async function refreshReview() {
        const [nextReview, nextSummary] = await Promise.all([get("/review"), get("/summary")]);
        setReview(nextReview);
        setSummary(nextSummary);
        return nextReview;
      }
      async function actOnReview(item, decision, extra = {}) {
        if (decision === "retire" && !window.confirm(t("reviewConfirmRetire"))) return;
        setReviewBusy(true);
        setReviewError(void 0);
        setReviewMessage(void 0);
        try {
          await send("/review", { id: item.id, decision, ...extra });
          setReviewMessage(`${item.id}: ${decision === "keep" ? t("reviewKept") : decision === "retire" ? t("reviewRetired") : decision === "revise" ? t("reviewRevised") : t("reviewApplied")}`);
          await refreshReview();
        } catch (failure) {
          setReviewError(String(failure?.message ?? failure));
        } finally {
          setReviewBusy(false);
        }
      }
      async function runAgentReview() {
        setReviewBusy(true);
        setReviewError(void 0);
        setReviewRun(void 0);
        try {
          const payload = await send("/review/agent", { mode: reviewMode });
          setReviewRun(payload);
          await refreshReview();
        } catch (failure) {
          setReviewError(String(failure?.message ?? failure));
        } finally {
          setReviewBusy(false);
        }
      }
      async function save(id) {
        try {
          await send("/entry", { id, ...draft });
          setSaved(id);
          setOpen(void 0);
          setDraft(void 0);
          await load();
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }
      async function remove(id) {
        try {
          await send("/entry", { id, op: "delete" });
          setOpen(void 0);
          setDraft(void 0);
          await load();
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }
      async function decide(id, decision, verdict) {
        try {
          await send("/promotion", { id, decision, verdict });
          await load();
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }
      async function saveJudge() {
        if (judgeForm === void 0) return;
        setJudgeSaved(false);
        try {
          const payload = await send("/judge", {
            op: "save",
            models: judgeForm.models,
            prompt: judgeForm.prompt,
            fast: judgeForm.fast,
            escalation: judgeForm.escalation,
            privacy: judgeForm.privacy,
            auto: judgeForm.auto
          });
          setJudgeForm(payload.config);
          setJudgeSaved(true);
          await load();
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }
      async function resetPrompt() {
        try {
          const payload = await send("/judge", { op: "reset-prompt" });
          setJudgeForm(payload.config);
          setJudgeSaved(true);
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }
      async function testFast() {
        setProbe({ pending: true });
        try {
          const payload = await send("/judge", { op: "probe-fast", fast: judgeForm?.fast });
          setProbe(payload);
        } catch (failure) {
          setProbe({ ok: false, problem: String(failure?.message ?? failure) });
        }
      }
      async function runJudge(ids) {
        setJudgeBusy(true);
        setJudgeResult(void 0);
        try {
          const payload = await send("/judge", { op: "run", ids });
          if (payload.started !== true) {
            setJudgeResult(payload);
            await load();
            return;
          }
          setJudgeResult({ ...payload, judging: true });
          const deadline = Date.now() + 15 * 60 * 1e3;
          while (Date.now() < deadline) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
            const next = await get("/judge");
            setJudge(next);
            if (next.running !== true) {
              setJudgeResult(next.lastResult ?? { ok: true, judged: [], skipped: [], errors: [] });
              await load();
              return;
            }
          }
          setJudgeResult({ ok: false, problem: t("judgeStillRunning") });
        } catch (failure) {
          setJudgeResult({ ok: false, problem: String(failure?.message ?? failure) });
          try {
            await load();
          } catch {
          }
        } finally {
          setJudgeBusy(false);
        }
      }
      function modelKey(model) {
        return `${model.provider}/${model.id}`;
      }
      function modelsFromKeys(keys) {
        return keys.map((key) => {
          const index = key.indexOf("/");
          return { provider: key.slice(0, index), id: key.slice(index + 1) };
        });
      }
      function setJudgeModels(keys) {
        setJudgeSaved(false);
        setJudgeForm((current) => {
          if (current === void 0) return current;
          return { ...current, models: modelsFromKeys(keys).slice(0, 3) };
        });
      }
      function toggleDefaultModel(next) {
        setJudgeSaved(false);
        setJudgeForm((current) => {
          if (current === void 0) return current;
          if (next) return { ...current, models: [] };
          const first = providerModelOptions[0];
          return first === void 0 ? current : { ...current, models: modelsFromKeys([first.value]) };
        });
      }
      function patchFast(patch) {
        setJudgeSaved(false);
        setJudgeForm((current) => current === void 0 ? current : { ...current, fast: { ...current.fast, ...patch } });
      }
      function patchEscalation(patch) {
        setJudgeSaved(false);
        setJudgeForm((current) => current === void 0 ? current : { ...current, escalation: { ...current.escalation, ...patch } });
      }
      function patchAuto(patch) {
        setJudgeSaved(false);
        setJudgeForm((current) => current === void 0 ? current : { ...current, auto: { ...current.auto, ...patch } });
      }
      function patchPrivacy(patch) {
        setJudgeSaved(false);
        setJudgeForm((current) => current === void 0 ? current : { ...current, privacy: { ...current.privacy, ...patch } });
      }
      function openRow(row) {
        if (open === row.id) {
          setOpen(void 0);
          setDraft(void 0);
          return;
        }
        setOpen(row.id);
        setSaved(void 0);
        setDraft({
          status: row.status,
          priority: row.priority,
          memory: row.memory ?? "lesson",
          tags: row.tags,
          summary: row.summary,
          details: row.details,
          action: row.action,
          resolution: row.resolution,
          quote: row.quote ?? "",
          session: row.session ?? ""
        });
      }
      const stats = summary?.stats;
      const promotions = tab === "promotions" ? rows : [];
      const entries = tab === "entries" ? rows : [];
      const approved = Array.isArray(summary?.approved) ? summary.approved : [];
      const currentMode = summary?.config?.promotion?.mode === "agent" ? "agent" : "manual";
      const agentMode = currentMode === "agent";
      const byVerdict = stats?.promotions?.byVerdict ?? {};
      const entriesClean = isEntriesClean(filter, tab);
      const acceptedActive = isStatusActive(filter, tab, "approved");
      const pendingActive = isStatusActive(filter, tab, "pending");
      const promotionsClean = isPromotionsClean(filter, tab);
      const dueActive = isDueActive(filter, tab);
      const awaitingActive = tab === "awaiting";
      const awaitingCount = Number(summary?.awaiting ?? 0);
      React.useEffect(() => {
        if (tab === "awaiting" && (agentMode || awaitingCount === 0)) setTab("entries");
      }, [tab, agentMode, awaitingCount]);
      const pendingCount = stats?.byStatus?.pending ?? 0;
      const judgeModels = (judge?.resolved?.models ?? []).map((model) => `${model.provider}/${model.id}`);
      const usingDefault = judge?.resolved?.source === "default";
      const maxBatch = Math.max(1, Number(judge?.limits?.maxEntriesPerRun ?? summary?.config?.judge?.maxEntriesPerRun ?? 5));
      const batchCount = Math.min(pendingCount, maxBatch);
      const judgeRunning = judgeBusy || judge?.running === true;
      const modelCount = Math.max(1, judgeForm?.models?.length ?? 0);
      const fastEnabled = judgeForm?.fast?.enabled === true;
      const providerModelOptions = [];
      for (const provider of judge?.providers ?? []) {
        for (const model of provider.models ?? []) {
          providerModelOptions.push({
            value: `${provider.id}/${model.id}`,
            label: `${provider.id}/${model.id}${model.name ? ` \u2014 ${model.name}` : ""}`
          });
        }
      }
      const selectedModelKeys = (judgeForm?.models ?? []).map(modelKey);
      for (const key of selectedModelKeys) {
        if (!providerModelOptions.some((option) => option.value === key)) {
          providerModelOptions.push({ value: key, label: key });
        }
      }
      const modelOptions = providerModelOptions.map((option) => ({
        ...option,
        disabled: selectedModelKeys.length >= 3 && !selectedModelKeys.includes(option.value)
      }));
      const usingDefaultModel = (judgeForm?.models ?? []).length === 0;
      function updateFilter(patch) {
        setFilter((current) => ({ ...current, ...patch }));
        setPage(1);
      }
      function applyEntries(patch = {}) {
        setTab("entries");
        setPage(1);
        setOpen(void 0);
        setDraft(void 0);
        setFilter(entriesFilter(patch));
      }
      function applyPromotions(patch = {}) {
        setTab("promotions");
        setPage(1);
        setOpen(void 0);
        setDraft(void 0);
        setFilter(promotionsFilter(patch));
      }
      function applyAwaiting() {
        setTab("awaiting");
        setPage(1);
        setOpen(void 0);
        setDraft(void 0);
        setFilter({ ...EMPTY_FILTER });
      }
      function switchTab(next) {
        if (next === "entries") applyEntries();
        else if (next === "promotions") applyPromotions();
        else applyAwaiting();
      }
      function healthMeter() {
        return h(
          "div",
          { style: styles.meter },
          h("div", { style: styles.meterLabel }, t("reviewHealth")),
          h(
            "div",
            { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 } },
            ...["helped", "neutral", "hurt"].map((value) => {
              const active = isVerdictActive(filter, tab, value);
              return h(
                Button,
                {
                  key: value,
                  variant: "ghost",
                  "aria-pressed": active,
                  style: {
                    ...styles.pillButton,
                    ...active ? styles.meterActive : null
                  },
                  onClick: () => active ? applyPromotions() : applyPromotions({ verdict: value })
                },
                `${verdictLabel(value)} ${byVerdict[value] ?? 0}`
              );
            })
          )
        );
      }
      function pagination() {
        const pages = pageCount(rowTotal, pageSize);
        return h(
          "div",
          { style: styles.pagination },
          h("span", { style: styles.note }, t("pageOf", { page: String(page), pages: String(pages) }), " \xB7 ", t("totalItems", { total: String(rowTotal) })),
          h(
            "div",
            { style: { display: "flex", alignItems: "flex-end", gap: 8, flexWrap: "wrap" } },
            h(Button, { variant: "outline", disabled: page <= 1, onClick: () => setPage(page - 1) }, t("previous")),
            selectField(
              t("perPage"),
              String(pageSize),
              [25, 50, 100].map((value) => ({ value: String(value), label: String(value) })),
              (value) => {
                setPageSize(Number(value));
                setPage(1);
              }
            ),
            h(Button, { variant: "outline", disabled: page >= pages, onClick: () => setPage(page + 1) }, t("next"))
          )
        );
      }
      function awaitingView() {
        if (agentMode || awaitingCount === 0) return h("p", { style: styles.note }, t("awaitingEmpty"));
        const compact = (row) => h(
          "div",
          { key: row.id, style: { ...styles.detail, marginBottom: 6 } },
          h("div", { style: { fontWeight: 500, wordBreak: "break-word" } }, row.summary || row.pattern || row.id),
          h(
            "div",
            { style: { ...styles.mono, color: "var(--dsw-alias-label-secondary)" } },
            `${row.id} \xB7 ${row.area || ""} \xB7 ${statusLabel(row.type === "promotion" ? row.state || "pending" : row.status)}`
          )
        );
        return h(
          React.Fragment,
          null,
          h("h2", { style: styles.sectionTitle }, t("awaitingEntries")),
          awaitingEntries.length === 0 ? h("p", { style: styles.note }, t("awaitingEmpty")) : awaitingEntries.map(compact),
          h(Button, { variant: "outline", onClick: () => applyEntries({ status: "pending" }) }, t("viewAll")),
          h("h2", { style: styles.sectionTitle }, t("awaitingPromotions")),
          awaitingPromotions.length === 0 ? h("p", { style: styles.note }, t("awaitingEmpty")) : awaitingPromotions.map(compact),
          h(Button, { variant: "outline", onClick: () => applyPromotions() }, t("viewAll"))
        );
      }
      function fieldRow(label, control) {
        return h(
          "div",
          { style: styles.field },
          label ? h("span", { style: styles.label }, label) : null,
          control
        );
      }
      function textInput(value, onChange, placeholder) {
        return h(Input, {
          value: value ?? "",
          placeholder: placeholder ?? "",
          onChange: (event) => onChange(event.target.value)
        });
      }
      function numberInput(value, options) {
        return h(Input, {
          type: "number",
          style: styles.numberField,
          ...options,
          value: value ?? ""
        });
      }
      function judgeSection() {
        if (judge === void 0 || judgeForm === void 0) return null;
        const savedPill = judgeSaved ? h("span", { style: { ...styles.pill, marginLeft: 8 } }, t("judgeSaved")) : null;
        const status = usingDefault ? `${t("judgeDefaultModel")}: ${judgeModels[0] ?? "\u2014"}` : judgeModels.length > 0 ? judgeModels.join(", ") : t("judgeNoModel");
        const resultLine = judgeResult === void 0 ? null : judgeResult.judging === true ? t("judgeRunning") : judgeResult.ok === false ? judgeResult.problem : (judgeResult.judged ?? []).map((item) => `${item.id}: ${item.verdict} ${item.applied ? "\u2713" : t("judgeNotApplied")}`).concat((judgeResult.skipped ?? []).map((item) => `${item.id}: ${t("judgeSkipped")}`)).concat((judgeResult.errors ?? []).map((item) => `${item.id}: ${t("judgeError", { problem: String(item.problem ?? "") })}`)).join(" \xB7 ") || "\u2014";
        return h(
          "div",
          { style: styles.judgeCard },
          h(
            "div",
            { style: { ...styles.head, ...narrow ? { flexDirection: "column", alignItems: "stretch", gap: 8 } : {} } },
            h(
              "div",
              null,
              h("h2", { style: { ...styles.sectionTitle, margin: "0 0 4px" } }, t("judge")),
              h("p", { style: styles.note }, status, savedPill),
              judge?.log?.length > 0 ? h(
                "p",
                { style: styles.note },
                t("judgeLastRun", {
                  fast: String(judge.log.filter((line) => line.stage === "fast").length),
                  escalated: String(judge.log.filter((line) => line.stage === "text").length),
                  errors: String(judge.log.filter((line) => line.result === "error").length)
                })
              ) : h("p", { style: styles.note }, t("judgeNone"))
            ),
            h(
              "div",
              { style: styles.toolbarRow },
              h(Button, { variant: "outline", onClick: () => setJudgeOpen(!judgeOpen) }, judgeOpen ? t("judgeClose") : t("judgeOpen")),
              h(
                Button,
                {
                  variant: "primary",
                  disabled: judgeRunning || pendingCount === 0,
                  onClick: () => runJudge()
                },
                judgeRunning ? t("judgeRunning") : t("judgePending", { count: String(batchCount) })
              )
            )
          ),
          h(
            "p",
            { style: styles.note },
            t("judgeCost", {
              entries: String(batchCount),
              fast: fastEnabled ? String(batchCount) : "0",
              generations: String(batchCount * modelCount)
            })
          ),
          judgeResult === void 0 ? null : h(
            "div",
            { style: judgeResult.ok === false ? styles.error : styles.banner },
            resultLine
          ),
          judgeOpen ? h(
            "div",
            { style: styles.judgeBody },
            h("h3", { style: styles.judgeSubtitle }, t("judgeModelList")),
            h("p", { style: styles.note }, t("judgeModelHint")),
            h(
              "div",
              { style: styles.switchRow },
              h(
                "span",
                null,
                `${t("judgeDefaultModel")}${judge?.defaultModel ? `: ${judge.defaultModel.provider}/${judge.defaultModel.model}` : ""}`
              ),
              h(Switch, {
                checked: usingDefaultModel,
                onChange: toggleDefaultModel,
                label: t("judgeUseDefault")
              })
            ),
            h(
              "div",
              { style: { maxWidth: 480, marginBottom: 8 } },
              h(SearchableMultiSelect, {
                label: t("judgeModelList"),
                values: selectedModelKeys,
                options: modelOptions,
                onChange: setJudgeModels,
                summary: (selected) => t("judgeModelsSelected", { count: String(selected.length) }),
                placeholder: t("judgeModelsPlaceholder"),
                searchLabel: t("judgeSearchModels"),
                emptyMessage: t("noMatches"),
                clearLabel: t("clearSelection")
              })
            ),
            (judge?.providers ?? []).filter((provider) => provider.problem !== void 0).map(
              (provider) => h("div", { key: `${provider.id}-problem`, style: styles.note }, `${provider.name}: ${provider.problem}`)
            ),
            h("h3", { style: styles.judgeSubtitle }, t("judgeFast")),
            h("p", { style: styles.note }, t("judgeFastHint")),
            h(
              "div",
              { style: styles.switchRow },
              h("span", null, t("judgeFast")),
              h(Switch, {
                checked: fastEnabled,
                onChange: () => patchFast({ enabled: !fastEnabled }),
                label: t("judgeFast")
              })
            ),
            fastEnabled ? h(
              "div",
              null,
              h(
                "div",
                { style: styles.filters },
                selectField(t("judgeKind"), judgeForm.fast.kind, [
                  { value: "systemone", label: "systemone" },
                  { value: "openai", label: "openai" }
                ], (value) => patchFast({ kind: value })),
                fieldRow(t("judgeBaseURL"), textInput(judgeForm.fast.baseURL, (value) => patchFast({ baseURL: value }), t("judgeBaseURLPlaceholder"))),
                fieldRow(t("judgePath"), textInput(judgeForm.fast.path, (value) => patchFast({ path: value }), t("judgePathPlaceholder"))),
                fieldRow(t("judgeModel"), textInput(judgeForm.fast.model, (value) => patchFast({ model: value })))
              ),
              h(
                "div",
                { style: styles.filters },
                fieldRow(t("judgeKeyEnv"), textInput(judgeForm.fast.apiKeyEnv, (value) => patchFast({ apiKeyEnv: value }), t("judgeKeyEnvPlaceholder"))),
                fieldRow(t("judgeCredential"), textInput(judgeForm.fast.credential, (value) => patchFast({ credential: value }))),
                fieldRow(t("judgeAuthHeader"), textInput(judgeForm.fast.authHeader, (value) => patchFast({ authHeader: value }))),
                fieldRow(t("judgeAuthScheme"), textInput(judgeForm.fast.authScheme, (value) => patchFast({ authScheme: value })))
              ),
              h(
                "div",
                { style: styles.actions },
                h(
                  Button,
                  { variant: "outline", onClick: testFast, disabled: probe?.pending === true },
                  probe?.pending === true ? t("judgeTesting") : t("judgeTest")
                ),
                probe === void 0 ? null : h(
                  "span",
                  { style: styles.note },
                  probe.pending ? "" : probe.ok ? [
                    t("judgeTestOk", { model: probe.model ?? "?", ms: String(probe.latencyMs ?? 0) }),
                    probe.auth?.source ? ` \xB7 ${t("judgeAuthFrom", { source: probe.auth.source })}` : ` \xB7 ${t("judgeAuthMissing")}`
                  ].join("") : t("judgeTestFail", { problem: probe.problem ?? probe.status ?? "?" })
                )
              )
            ) : null,
            h("h3", { style: styles.judgeSubtitle }, t("escalation")),
            h("p", { style: styles.note }, t("escalationHint")),
            h(
              "div",
              { style: styles.filters },
              fieldRow(
                t("escalateBelow"),
                numberInput(judgeForm.escalation.escalateBelow, {
                  min: 0,
                  max: 1,
                  step: 0.05,
                  onChange: (event) => patchEscalation({ escalateBelow: Number(event.target.value) })
                })
              ),
              fieldRow(
                t("applyAbove"),
                numberInput(judgeForm.escalation.applyAbove, {
                  min: 0,
                  max: 1,
                  step: 0.05,
                  onChange: (event) => patchEscalation({ applyAbove: Number(event.target.value) })
                })
              )
            ),
            h("h3", { style: styles.judgeSubtitle }, t("judgeAuto")),
            h("p", { style: styles.note }, t("judgeAutoHint")),
            h(
              "div",
              { style: styles.filters },
              h(
                "div",
                { style: { ...styles.switchRow, margin: 0 } },
                h("span", null, t("judgeAuto")),
                h(Switch, {
                  checked: judgeForm.auto?.enabled !== false,
                  onChange: () => patchAuto({ enabled: judgeForm.auto?.enabled === false }),
                  label: t("judgeAuto")
                })
              ),
              fieldRow(
                t("judgeAutoLimit"),
                numberInput(judgeForm.auto?.maxPerHour ?? 20, {
                  min: 1,
                  max: 200,
                  step: 1,
                  onChange: (event) => patchAuto({ maxPerHour: Number(event.target.value) })
                })
              )
            ),
            h("h3", { style: styles.judgeSubtitle }, t("marks")),
            h("p", { style: styles.note }, t("marksHint")),
            h(
              "div",
              { style: styles.field },
              h("textarea", {
                style: { ...styles.textarea, minHeight: 48 },
                "aria-label": t("marks"),
                placeholder: t("marksPlaceholder"),
                value: (judgeForm.privacy?.markers ?? []).join("\n"),
                onChange: (event) => patchPrivacy({ markers: event.target.value.split("\n").map((line) => line.trim()).filter((line) => line.length > 0) })
              })
            ),
            h(
              "div",
              { style: styles.actions },
              h(Button, { variant: "outline", onClick: () => setPromptOpen(!promptOpen) }, t("judgePrompt")),
              h("span", { style: styles.pill }, judgeForm.prompt === null ? t("judgePromptDefault") : t("judgePromptCustom")),
              h(Button, { variant: "outline", onClick: resetPrompt }, t("judgeRestore")),
              h(Button, { variant: "primary", onClick: saveJudge }, t("judgeSave"))
            ),
            promptOpen ? h("textarea", {
              style: { ...styles.textarea, minHeight: 220 },
              "aria-label": t("judgePrompt"),
              value: judgeForm.prompt ?? judge?.defaultPrompt ?? "",
              onChange: (event) => {
                setJudgeSaved(false);
                setJudgeForm({ ...judgeForm, prompt: event.target.value });
              }
            }) : null
          ) : null
        );
      }
      function reviewItem(item) {
        const verdict = reviewVerdicts[item.id] ?? "neutral";
        const edit = reviewEdits[item.id] ?? item.rule;
        return h(
          "div",
          { key: item.id, style: { ...styles.detail, marginBottom: 10 } },
          h(
            "div",
            { style: { display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", ...narrow ? { flexDirection: "column" } : {} } },
            h(
              "div",
              null,
              h(
                "div",
                { style: { display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" } },
                h("span", { style: styles.pill }, statusLabel(item.state || "applied")),
                h("span", { style: styles.mono }, item.id),
                h("span", { style: styles.mono }, item.pattern || ""),
                item.due ? h("span", { style: styles.pill }, t("reviewDue")) : null,
                item.private ? h("span", { style: styles.pill }, t("reviewPrivate")) : null
              ),
              h("div", { style: { marginTop: 4, wordBreak: "break-word" } }, item.rule || "\u2014"),
              h(
                "div",
                { style: { ...styles.note, ...styles.mono, wordBreak: "break-word" } },
                `${item.target ? targetLabel(item.target) : "\u2014"} ${item.path || "\u2014"}${item.pathInferred ? ` (${t("reviewInferred")})` : ""}`
              ),
              item.check ? h("div", { style: { ...styles.note, ...styles.mono } }, t("reviewCheck", { check: String(item.check) })) : null
            )
          ),
          h(
            "div",
            { style: { ...styles.note, marginTop: 6 } },
            h("strong", null, `${t("reviewChecks")}: `),
            item.checks?.length ? item.checks.join(" \xB7 ") : t("reviewNoIssues")
          ),
          item.entry ? h(
            "div",
            { style: { ...styles.note, ...styles.mono } },
            `${t("reviewEvidence")}: ${item.entry.id} ${item.entry.status} ${item.entry.count}x ${item.entry.last}`
          ) : null,
          h(
            "div",
            { style: { ...styles.filters, marginTop: 8, alignItems: "flex-end" } },
            selectField(t("verdict"), verdict, [
              { value: "helped", label: t("reviewHelped") },
              { value: "neutral", label: t("reviewNeutral") },
              { value: "hurt", label: t("reviewHurt") }
            ], (value) => setReviewVerdicts({ ...reviewVerdicts, [item.id]: value })),
            h(
              Button,
              { variant: "outline", disabled: reviewBusy, onClick: () => actOnReview(item, "keep", { verdict }) },
              t("reviewKeep")
            ),
            item.state === "approved" ? h(
              Button,
              { variant: "primary", disabled: reviewBusy, onClick: () => actOnReview(item, "apply") },
              t("reviewApply")
            ) : null,
            h(
              Button,
              { variant: "outline", style: styles.dangerText, disabled: reviewBusy, onClick: () => actOnReview(item, "retire") },
              t("reviewRetire")
            )
          ),
          h(
            "div",
            { style: { marginTop: 6 } },
            h("textarea", {
              style: { ...styles.textarea, minHeight: 54 },
              "aria-label": t("reviewRule"),
              value: edit,
              onChange: (event) => setReviewEdits({ ...reviewEdits, [item.id]: event.target.value })
            }),
            h(
              Button,
              { variant: "outline", disabled: reviewBusy, onClick: () => actOnReview(item, "revise", { rule: edit }), style: { marginTop: 4 } },
              t("reviewRevise")
            )
          )
        );
      }
      function reviewSection() {
        if (!reviewOpen) return null;
        const items = Array.isArray(review?.items) ? review.items : [];
        const counts = review?.summary ?? {};
        const maxPerRun = summary?.config?.review?.maxPerRun ?? 5;
        return h(
          "div",
          { style: { ...styles.detail, marginBottom: 16 } },
          h(
            "div",
            { style: { ...styles.head, marginBottom: 8, ...narrow ? { flexDirection: "column", alignItems: "stretch" } : {} } },
            h(
              "div",
              null,
              h("h2", { style: { ...styles.sectionTitle, margin: 0 } }, t("reviewTitle")),
              h(
                "p",
                { style: styles.note },
                t("reviewSummary", {
                  total: String(counts.total ?? 0),
                  due: String(counts.due ?? 0),
                  duplicate: String(counts.duplicate ?? 0),
                  missing: String(counts.missing ?? 0)
                })
              )
            ),
            h(
              "div",
              { style: { ...styles.toolbarRow, alignItems: "flex-end" } },
              selectField(t("reviewMode"), reviewMode, [
                { value: "manual", label: t("reviewManual") },
                { value: "agent", label: t("reviewAgent") }
              ], setReviewMode),
              reviewMode === "agent" ? h(
                Button,
                { variant: "primary", disabled: reviewBusy, onClick: runAgentReview },
                reviewBusy ? t("reviewRunning") : t("reviewRun")
              ) : null,
              h(Button, { variant: "outline", onClick: () => setReviewOpen(false) }, t("reviewClose"))
            )
          ),
          h("p", { style: styles.note }, t(reviewMode === "agent" ? "reviewAgentHint" : "reviewManualHint")),
          reviewMode === "agent" ? h("p", { style: styles.note }, t("reviewCost", { count: String(maxPerRun) })) : null,
          reviewError ? h("div", { style: { ...styles.error, marginBottom: 8 } }, reviewError) : null,
          reviewMessage ? h("div", { style: { ...styles.banner, marginBottom: 8 } }, reviewMessage) : null,
          reviewRun ? h(
            "div",
            { style: { ...styles.detail, marginBottom: 10 } },
            h("strong", null, t("reviewAgentResult")),
            reviewRun.note ? h("div", { style: styles.note }, reviewRun.note) : null,
            (reviewRun.results ?? []).map(
              (result) => h(
                "div",
                { key: result.id, style: { ...styles.note, ...styles.mono } },
                `${result.id}: ${result.decision ?? t("reviewDecisionError")} ${result.confidence !== void 0 ? result.confidence.toFixed(2) : ""} ${result.applied ? "\u2713" : t("reviewStaged")} ${result.reason ?? result.problem ?? ""}`
              )
            )
          ) : null,
          items.length === 0 ? h("p", { style: styles.note }, t("reviewEmpty")) : items.map((item) => reviewItem(item))
        );
      }
      function rulesetSection() {
        if (ruleset === void 0) return null;
        if (ruleset.enabled === false) return null;
        const report = ruleset.report;
        const reportRows = Array.isArray(report?.rows) ? report.rows : [];
        const reportSummary = report?.summary ?? {};
        const rulesetStatusLabel = (value) => ({ pass: t("rulesetPass"), violation: t("rulesetViolation"), warn: t("rulesetWarn"), stat: t("rulesetStat"), unknown: t("rulesetUnknown") })[value] ?? value;
        const statusColor = (value) => value === "violation" ? "var(--dsw-alias-state-error-primary)" : value === "warn" ? "var(--dsw-alias-state-warning-primary)" : "var(--dsw-alias-label-secondary)";
        const rowDetail = (row) => row.status === "unknown" && /未声明谓词|semantic 规则/.test(String(row.detail ?? "")) ? t("rulesetNoPredicate") : row.detail || "";
        return h(
          "div",
          { style: { ...styles.judgeCard, marginBottom: 16 } },
          h(
            "div",
            { style: { ...styles.head, ...narrow ? { flexDirection: "column", alignItems: "stretch", gap: 8 } : {} } },
            h(
              "div",
              null,
              h("h2", { style: { ...styles.sectionTitle, margin: "0 0 4px" } }, t("rulesetTitle")),
              h("p", { style: styles.note }, ruleset.available ? t("rulesetIntro") : t("rulesetMissing"))
            ),
            h(
              "div",
              { style: { display: "flex", gap: 6, flexWrap: "wrap" } },
              h(Button, { variant: "outline", disabled: rulesetBusy, onClick: reAuditRuleset }, t("rulesetAuditNow")),
              h(Button, { variant: "outline", onClick: refreshRuleset }, t("rulesetRefresh")),
              h(Button, { variant: "outline", disabled: rulesetBusy, onClick: exportRuleset }, t("rulesetExport"))
            )
          ),
          ruleset.available ? h(
            "div",
            { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 } },
            ...["pass", "violation", "warn", "stat", "unknown"].map(
              (status) => h(
                "span",
                { key: status, style: { ...styles.pill, color: statusColor(status) } },
                `${rulesetStatusLabel(status)}: ${Number(reportSummary[status] ?? 0)}`
              )
            )
          ) : null,
          ruleset.available ? h(
            "div",
            { style: { ...styles.note, marginTop: 6 } },
            h(
              "span",
              {
                style: {
                  ...styles.pill,
                  color: ruleset.stale ? "var(--dsw-alias-state-warning-primary)" : "var(--dsw-alias-label-secondary)"
                }
              },
              ruleset.stale ? t("rulesetStale") : t("rulesetFresh")
            ),
            ruleset.sidecar ? ` ${t("rulesetSidecar")}` : ""
          ) : null,
          report?.at ? h("div", { style: { ...styles.note, ...styles.mono, marginTop: 6 } }, `${t("rulesetLast")}: ${new Date(report.at).toLocaleString()}`) : null,
          rulesetError ? h("div", { style: { ...styles.error, marginTop: 8 } }, rulesetError) : null,
          rulesetMessage ? h("div", { style: { ...styles.banner, marginTop: 8 } }, rulesetMessage) : null,
          reportRows.length > 0 ? h(
            Button,
            { variant: "outline", size: "sm", onClick: () => setRulesetOpen((value) => !value), style: { marginTop: 8 } },
            rulesetOpen ? t("rulesetHide") : t("rulesetDetails")
          ) : null,
          rulesetOpen && reportRows.length > 0 ? h(
            "div",
            { style: { maxHeight: 360, overflow: "auto", marginTop: 8 } },
            reportRows.map(
              (row) => h(
                "div",
                { key: row.id, style: { ...styles.detail, marginBottom: 6 } },
                h(
                  "div",
                  { style: { display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" } },
                  h("strong", { style: { fontWeight: 500 } }, row.title || row.id),
                  h("span", { style: { ...styles.pill, color: statusColor(row.status) } }, rulesetStatusLabel(row.status))
                ),
                h(
                  "div",
                  { style: { ...styles.note, ...styles.mono, wordBreak: "break-word" } },
                  `${row.id} \xB7 ${Number(row.hits ?? 0)}/${Number(row.base ?? 0)} \xB7 ${rowDetail(row)}`
                )
              )
            )
          ) : null,
          ruleset.available && reportRows.length === 0 ? h("p", { style: styles.note }, t("rulesetNoRules")) : null
        );
      }
      function consolidateSection() {
        if (!consolidateOpen) return null;
        const clusters = Array.isArray(consolidate?.clusters) ? consolidate.clusters : [];
        const conflicts = Array.isArray(consolidate?.conflicts) ? consolidate.conflicts : [];
        return h(
          "div",
          { style: { ...styles.detail, marginBottom: 16 } },
          h(
            "div",
            { style: { ...styles.head, marginBottom: 8, ...narrow ? { flexDirection: "column", alignItems: "stretch" } : {} } },
            h(
              "div",
              null,
              h("h2", { style: { ...styles.sectionTitle, margin: 0 } }, t("consolidateTitle")),
              h("p", { style: styles.note }, t("consolidateIntro"))
            ),
            h(Button, { variant: "outline", onClick: () => setConsolidateOpen(false) }, t("consolidateClose"))
          ),
          consolidateError ? h("div", { style: { ...styles.error, marginBottom: 8 } }, consolidateError) : null,
          consolidateMessage ? h("div", { style: { ...styles.banner, marginBottom: 8 } }, consolidateMessage) : null,
          consolidate === void 0 ? h("p", { style: styles.note }, t("settingsLoading")) : null,
          consolidate !== void 0 && clusters.length === 0 ? h("p", { style: styles.note }, t("consolidateEmpty")) : clusters.map(
            (cluster) => h(
              "div",
              { key: cluster.id, style: { ...styles.detail, marginBottom: 10 } },
              h(
                "div",
                { style: { display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "flex-start" } },
                h(
                  "div",
                  null,
                  h("div", { style: { fontWeight: 500, wordBreak: "break-word" } }, cluster.canonical.summary || cluster.canonical.id),
                  h(
                    "div",
                    { style: { ...styles.mono, color: "var(--dsw-alias-label-secondary)" } },
                    `${cluster.canonical.id} \xB7 ${memoryLabel(cluster.canonical.memory)} \xB7 ${t("consolidateEntries", { count: String(cluster.size) })}`
                  )
                ),
                h(
                  Button,
                  {
                    variant: "primary",
                    disabled: consolidateBusy,
                    onClick: () => mergeCluster(cluster)
                  },
                  t("consolidateMerge")
                )
              ),
              cluster.items.filter((item) => item.id !== cluster.canonical.id).map(
                (item) => h(
                  "div",
                  { key: item.id, style: { ...styles.note, ...styles.mono, wordBreak: "break-word" } },
                  `${item.id} \xB7 ${memoryLabel(item.memory)} \xB7 ${item.count}x \xB7 ${t("consolidateSimilarity")} ${item.similarity.toFixed(2)}`
                )
              )
            )
          ),
          conflicts.length > 0 ? h(
            "div",
            { style: { ...styles.banner, marginTop: 8 } },
            h("strong", null, t("consolidateConflict")),
            conflicts.map(
              (conflict) => h(
                "div",
                { key: `${conflict.a.id}-${conflict.b.id}`, style: { ...styles.note, ...styles.mono } },
                `${conflict.a.id} \u2194 ${conflict.b.id}: ${conflict.a.action} / ${conflict.b.action}`
              )
            )
          ) : null
        );
      }
      const meterCards = [
        ...agentMode ? [] : [meter(t("awaiting"), awaitingCount, { active: awaitingActive, onClick: applyAwaiting })],
        meter(t("entries"), stats?.entriesTotal ?? stats?.total, { active: entriesClean, onClick: () => applyEntries() }),
        meter(t(agentMode ? "acceptedStatus" : "approvedStatus"), stats?.byStatus?.approved ?? 0, {
          active: acceptedActive,
          onClick: () => acceptedActive ? applyEntries() : applyEntries({ status: "approved" })
        }),
        meter(t("pending"), stats?.byStatus?.pending ?? 0, {
          active: pendingActive,
          onClick: () => pendingActive ? applyEntries() : applyEntries({ status: "pending" })
        }),
        meter(t("promotions"), stats?.promotions?.total ?? 0, { active: promotionsClean, onClick: () => applyPromotions() }),
        meter(t("dueReview"), stats?.promotions?.due ?? 0, {
          active: dueActive,
          onClick: () => dueActive ? applyPromotions() : applyPromotions({ due: true })
        }),
        healthMeter()
      ];
      function tabLabel(label, count, active) {
        return h(
          "span",
          { style: { display: "inline-flex", alignItems: "center", gap: 6 } },
          h("span", null, label),
          h("span", { style: { ...styles.pill, ...active ? styles.meterActive : null } }, String(count))
        );
      }
      const panelTabs = [
        {
          value: "entries",
          label: tabLabel(t("entries"), stats?.entriesTotal ?? stats?.total ?? 0, tab === "entries"),
          id: "self-improvement-tab-entries",
          panelId: "self-improvement-panel-entries"
        },
        {
          value: "promotions",
          label: tabLabel(t("promotions"), stats?.promotions?.total ?? 0, tab === "promotions"),
          id: "self-improvement-tab-promotions",
          panelId: "self-improvement-panel-promotions"
        },
        ...!agentMode && awaitingCount > 0 ? [
          {
            value: "awaiting",
            label: tabLabel(t("awaiting"), awaitingCount, tab === "awaiting"),
            id: "self-improvement-tab-awaiting",
            panelId: "self-improvement-panel-awaiting"
          }
        ] : []
      ];
      const activeTab = panelTabs.find((item) => item.value === tab) ?? panelTabs[0];
      function searchBox() {
        return h(
          "div",
          { style: narrow ? { width: "100%" } : styles.searchField },
          h(Input, {
            type: "search",
            style: { width: narrow ? 220 : 300 },
            placeholder: t("searchPlaceholder"),
            value: filter.q,
            onChange: (event) => updateFilter({ q: event.target.value }),
            "aria-label": t("search")
          })
        );
      }
      function entriesFilters() {
        return h(
          "div",
          { style: styles.filters },
          searchBox(),
          selectField(t("type"), filter.type, [
            { value: "", label: t("allTypes") },
            ...["correction", "knowledge-gap", "best-practice", "capability-gap", "environment", "tool-error"].map((value) => ({
              value,
              label: typeLabel(value)
            }))
          ], (value) => updateFilter({ type: value })),
          selectField(t("memory"), filter.memory, [
            { value: "", label: t("allMemories") },
            ...["lesson", "directive", "failure", "profile"].map((value) => ({
              value,
              label: memoryLabel(value)
            }))
          ], (value) => updateFilter({ memory: value })),
          selectField(t("status"), filter.status, [
            { value: "", label: t("allStatuses") },
            ...["pending", "approved", "resolved", "promoted", "wont-fix"].map((value) => ({
              value,
              label: statusLabel(value)
            }))
          ], (value) => updateFilter({ status: value })),
          selectField(t("judgeVerdict"), filter.judgement, [
            { value: "", label: t("judgeAllVerdicts") },
            ...["promote", "keep", "deny", "needs-evidence"].map((value) => ({
              value,
              label: judgementLabel(value)
            }))
          ], (value) => updateFilter({ judgement: value }))
        );
      }
      function promotionsFilters() {
        return h(
          "div",
          { style: styles.filters },
          searchBox(),
          selectField(t("status"), filter.state, [
            { value: "", label: t("allStates") },
            ...["pending", "proposed", "approved", "applied", "rejected", "verified"].map((value) => ({
              value,
              label: statusLabel(value)
            }))
          ], (value) => updateFilter({ state: value })),
          selectField(t("verdict"), filter.verdict, [
            { value: "", label: t("allPromotionVerdicts") },
            ...["helped", "neutral", "hurt"].map((value) => ({
              value,
              label: verdictLabel(value)
            }))
          ], (value) => updateFilter({ verdict: value })),
          h(
            "div",
            { style: { ...styles.switchRow, margin: 0 } },
            h("span", null, t("dueOnly")),
            h(Switch, {
              checked: filter.due === true,
              onChange: (next) => updateFilter({ due: next }),
              label: t("dueOnly")
            })
          )
        );
      }
      function entriesPane() {
        const filtered = filter.q.length > 0 || filter.type.length > 0 || filter.memory.length > 0 || filter.status.length > 0 || filter.judgement.length > 0;
        return h(
          React.Fragment,
          null,
          entriesFilters(),
          h(
            "div",
            { style: { display: "flex", justifyContent: "flex-end", marginBottom: 8 } },
            h(
              Button,
              { variant: "outline", onClick: openConsolidate, style: narrow ? { width: "100%" } : void 0 },
              t("consolidateButton")
            )
          ),
          consolidateOpen ? consolidateSection() : null,
          entries.length === 0 ? h("p", { style: styles.note }, filtered ? t("emptyFiltered") : t("empty")) : h(
            "table",
            { style: { ...styles.table, ...narrow ? { tableLayout: "fixed" } : {} } },
            h(
              "thead",
              null,
              h(
                "tr",
                null,
                h("th", { style: { ...styles.th, ...narrow ? { width: 78 } : {} } }, t("type")),
                h("th", { style: styles.th }, t("summary")),
                h("th", { style: { ...styles.th, ...narrow ? { width: 104 } : {} } }, t("pattern")),
                narrow ? null : h("th", { style: styles.th }, t("seen")),
                narrow ? null : h("th", { style: styles.th }, t("last")),
                narrow ? null : h("th", { style: styles.th }, t("judgeVerdict")),
                narrow ? null : h("th", { style: styles.th }, t("status"))
              )
            ),
            h(
              "tbody",
              null,
              entries.map(
                (row) => h(
                  React.Fragment,
                  { key: row.id },
                  h(
                    "tr",
                    {
                      style: styles.row,
                      tabIndex: 0,
                      role: "button",
                      onClick: () => openRow(row),
                      onKeyDown: (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openRow(row);
                        }
                      }
                    },
                    h(
                      "td",
                      { style: { ...styles.td, ...narrow ? { width: 78 } : {} } },
                      h("span", { style: styles.pill }, typeLabel(row.type))
                    ),
                    h(
                      "td",
                      { style: styles.td },
                      h("div", null, row.summary),
                      h("div", { style: { ...styles.mono, color: "var(--dsw-alias-label-secondary)", wordBreak: "break-word" } }, `${row.id} \xB7 ${row.area}${row.memory && row.memory !== "lesson" ? ` \xB7 ${memoryLabel(row.memory)}` : ""}`),
                      narrow ? h(
                        "div",
                        { style: { ...styles.note, margin: "4px 0 0" } },
                        `${row.count}x \xB7 ${row.last}${row.memory && row.memory !== "lesson" ? ` \xB7 ${memoryLabel(row.memory)}` : ""}`,
                        row.judgement ? ` \xB7 ${judgementLabel(row.judgement)}` : "",
                        " ",
                        h("span", { style: styles.pill }, statusLabel(row.status))
                      ) : null
                    ),
                    h(
                      "td",
                      { style: { ...styles.td, ...styles.mono, ...narrow ? { width: 104, wordBreak: "break-word" } : {} } },
                      row.pattern || "\u2014"
                    ),
                    narrow ? null : h("td", { style: styles.td }, String(row.count)),
                    narrow ? null : h("td", { style: { ...styles.td, ...styles.mono } }, row.last),
                    narrow ? null : h(
                      "td",
                      { style: styles.td },
                      row.judgement ? h("span", { style: styles.pill }, `${judgementLabel(row.judgement)} ${row.confidence ?? ""}`.trim()) : h("span", { style: { ...styles.note } }, "\u2014"),
                      row.decidedBy ? h("div", { style: { ...styles.mono, color: "var(--dsw-alias-label-secondary)" } }, row.decidedBy) : null
                    ),
                    narrow ? null : h(
                      "td",
                      { style: styles.td },
                      h("span", { style: styles.pill }, statusLabel(row.status)),
                      saved === row.id ? h("span", { style: { ...styles.pill, marginLeft: 6 } }, t("saved")) : null
                    )
                  ),
                  open === row.id && draft !== void 0 ? h(
                    "tr",
                    { key: `${row.id}-detail` },
                    h(
                      "td",
                      { colSpan: narrow ? 3 : 7, style: styles.td },
                      h(
                        "div",
                        { style: styles.detail },
                        h("div", { style: { ...styles.mono, marginBottom: 8 } }, `${row.file} \xB7 ${row.scope} \xB7 ${row.source}`),
                        field(t, "summary", textarea(draft.summary, (value) => setDraft({ ...draft, summary: value }))),
                        field(t, "details", textarea(draft.details, (value) => setDraft({ ...draft, details: value }))),
                        field(t, "action", textarea(draft.action, (value) => setDraft({ ...draft, action: value }))),
                        field(
                          t,
                          "resolution",
                          textarea(draft.resolution, (value) => setDraft({ ...draft, resolution: value }), 40)
                        ),
                        row.judged ? h(
                          "div",
                          { style: { ...styles.banner, marginBottom: 10 } },
                          h(
                            "div",
                            { style: styles.mono },
                            `${row.judgement} \xB7 ${row.confidence} \xB7 ${t("judgeDecidedBy")} ${row.decidedBy || row.judge || "\u2014"} \xB7 ${row.judged}`
                          ),
                          row.judgeReason ? h("p", { style: { margin: "4px 0 0" } }, row.judgeReason) : null
                        ) : null,
                        h(
                          "div",
                          { style: styles.filters },
                          selectField(
                            t("status"),
                            draft.status,
                            ["pending", "approved", "resolved", "promoted", "wont-fix"].map((value) => ({ value, label: statusLabel(value) })),
                            (value) => setDraft({ ...draft, status: value })
                          ),
                          selectField(
                            t("priority"),
                            draft.priority,
                            ["low", "medium", "high", "critical"].map((value) => ({ value, label: priorityLabel(value) })),
                            (value) => setDraft({ ...draft, priority: value })
                          ),
                          selectField(
                            t("memory"),
                            draft.memory,
                            ["lesson", "directive", "failure", "profile"].map((value) => ({ value, label: memoryLabel(value) })),
                            (value) => setDraft({ ...draft, memory: value })
                          )
                        ),
                        field(t, "quote", textarea(draft.quote ?? "", (value) => setDraft({ ...draft, quote: value }))),
                        h(
                          "div",
                          { style: { ...styles.note, ...styles.mono, margin: "0 0 8px" } },
                          `${t("session")}: ${draft.session || "\u2014"}`
                        ),
                        h(
                          "div",
                          { style: styles.actions },
                          h(Button, { variant: "primary", onClick: () => save(row.id) }, t("save")),
                          h(
                            Button,
                            {
                              variant: "outline",
                              disabled: judgeBusy,
                              onClick: () => runJudge([row.id])
                            },
                            t("judgeThis")
                          ),
                          h(
                            Button,
                            {
                              variant: "outline",
                              style: styles.dangerText,
                              onClick: () => {
                                if (window.confirm(t("confirmRemove"))) remove(row.id);
                              }
                            },
                            t("remove")
                          ),
                          h(
                            Button,
                            { variant: "outline", onClick: () => openRow(row) },
                            t("close")
                          )
                        )
                      )
                    )
                  ) : null
                )
              )
            )
          ),
          pagination()
        );
      }
      function promotionsPane() {
        const filtered = filter.q || filter.state || filter.verdict || filter.due;
        return h(
          React.Fragment,
          null,
          promotionsFilters(),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", ...narrow ? { flexDirection: "column", alignItems: "stretch" } : {} } },
            h("h2", { style: styles.sectionTitle }, t("promotions")),
            stats?.promotions?.total > 0 ? h(Button, { variant: "outline", onClick: openReview, style: narrow ? { width: "100%" } : void 0 }, t("reviewAccepted")) : null
          ),
          reviewOpen ? reviewSection() : null,
          agentMode ? h("p", { style: styles.note }, t("promotionsHint")) : null,
          promotions.length === 0 ? h("p", { style: styles.note }, t(filtered ? "promotionsEmpty" : agentMode ? "noPromotionsAgent" : "noPromotions")) : h(
            "table",
            { style: { ...styles.table, ...narrow ? { tableLayout: "fixed" } : {} } },
            h(
              "thead",
              null,
              h(
                "tr",
                null,
                h("th", { style: styles.th }, t("state")),
                narrow ? null : h("th", { style: styles.th }, t("pattern")),
                narrow ? null : h("th", { style: styles.th }, t("target")),
                h("th", { style: styles.th }, t("action")),
                narrow ? null : h("th", { style: styles.th }, t("verdict"))
              )
            ),
            h(
              "tbody",
              null,
              promotions.map(
                (row) => h(
                  "tr",
                  { key: row.id },
                  h(
                    "td",
                    { style: { ...styles.td, ...narrow ? { width: 82 } : {} } },
                    h("span", { style: styles.pill }, statusLabel(row.state || "pending"))
                  ),
                  narrow ? null : h(
                    "td",
                    { style: styles.td },
                    h("div", { style: styles.mono }, row.pattern || "\u2014"),
                    h("div", { style: { ...styles.mono, color: "var(--dsw-alias-label-secondary)" } }, row.id)
                  ),
                  narrow ? null : h("td", { style: { ...styles.td, ...styles.mono } }, row.target ? targetLabel(row.target) : "\u2014"),
                  h(
                    "td",
                    { style: { ...styles.td, ...narrow ? { wordBreak: "break-word" } : {} } },
                    row.summary || row.action || "\u2014",
                    narrow ? h(
                      "div",
                      { style: { ...styles.mono, color: "var(--dsw-alias-label-secondary)", marginTop: 4, wordBreak: "break-word" } },
                      `${row.pattern || "\u2014"} \xB7 ${row.target || "\u2014"} \xB7 ${row.id}`
                    ) : null,
                    narrow && row.verdict ? h("div", { style: { marginTop: 4 } }, h("span", { style: styles.pill }, verdictLabel(row.verdict))) : null,
                    narrow && !agentMode ? h(
                      "div",
                      { style: { ...styles.actions, marginTop: 6 } },
                      row.state === "pending" || row.state === "proposed" ? h(Button, { variant: "outline", size: "sm", onClick: () => decide(row.id, "approve") }, t("approve")) : null,
                      row.state === "pending" || row.state === "proposed" ? h(Button, { variant: "outline", size: "sm", onClick: () => decide(row.id, "reject") }, t("reject")) : null,
                      row.state === "applied" ? h(Button, { variant: "outline", size: "sm", onClick: () => decide(row.id, "verify", "helped") }, t("verify")) : null
                    ) : null
                  ),
                  narrow ? null : h(
                    "td",
                    { style: styles.td },
                    row.verdict ? h("span", { style: styles.pill }, verdictLabel(row.verdict)) : null,
                    agentMode ? null : h(
                      "div",
                      { style: styles.actions },
                      row.state === "pending" || row.state === "proposed" ? h(Button, { variant: "outline", size: "sm", onClick: () => decide(row.id, "approve") }, t("approve")) : null,
                      row.state === "pending" || row.state === "proposed" ? h(Button, { variant: "outline", size: "sm", onClick: () => decide(row.id, "reject") }, t("reject")) : null,
                      row.state === "applied" ? h(Button, { variant: "outline", size: "sm", onClick: () => decide(row.id, "verify", "helped") }, t("verify")) : null
                    )
                  )
                )
              )
            )
          ),
          pagination()
        );
      }
      return h(
        "div",
        { style: { ...styles.page, ...narrow ? { padding: "14px 14px 32px" } : {} }, "data-self-improvement-panel": true },
        h(
          "div",
          { style: { ...styles.head, ...narrow ? { flexDirection: "column", alignItems: "stretch" } : {} } },
          h(
            "div",
            null,
            h("h1", { style: styles.title }, t("title")),
            h("p", { style: styles.sub }, t(agentMode ? "agentSubtitle" : "subtitle")),
            stats === void 0 ? null : h("p", { style: { ...styles.sub, ...styles.mono } }, `${t("store")}: ${stats.dir}`)
          ),
          h(
            "div",
            { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } },
            loading ? h("span", { style: styles.pill }, t("indexing")) : null,
            h(Button, { variant: "outline", onClick: load }, t("refresh")),
            h(
              Tooltip,
              { label: t("pluginSettings"), side: "bottom" },
              h(Button, {
                variant: "ghost",
                "aria-label": t("pluginSettings"),
                "data-plugin-settings-shortcut": true,
                icon: h(IconSettingsOutlineRegular, { size: 18 }),
                onClick: () => {
                  setSettingsError(void 0);
                  let opened = false;
                  try {
                    opened = typeof openSettings === "function" && openSettings() === true;
                  } catch {
                    opened = false;
                  }
                  if (!opened) setSettingsError(t("settingsUnavailable"));
                }
              })
            )
          )
        ),
        settingsError === void 0 ? null : h("div", { style: { ...styles.error, marginBottom: 12 } }, settingsError),
        error === void 0 ? null : h(
          "div",
          { style: styles.error },
          h("strong", null, t("errorTitle")),
          h("p", { style: { margin: "4px 0 0" } }, error),
          h(Button, { variant: "outline", onClick: load, style: { marginTop: 8 } }, t("retry"))
        ),
        stats === void 0 ? null : judgeSection(),
        rulesetSection(),
        stats === void 0 ? null : h("div", { style: styles.meters }, ...meterCards),
        activeTab.value !== "promotions" || agentMode || approved.length === 0 ? null : h(
          "div",
          { style: styles.banner },
          `${t("approvedBanner")} ${approved.map((row) => row.id).join(", ")}`
        ),
        h(
          "div",
          { style: styles.segmented },
          h(SegmentedTabs, {
            items: panelTabs,
            value: activeTab.value,
            onChange: switchTab,
            label: t("panelTabs")
          })
        ),
        h(
          "div",
          { role: "tabpanel", id: activeTab.panelId, "aria-labelledby": activeTab.id },
          activeTab.value === "entries" ? entriesPane() : activeTab.value === "promotions" ? promotionsPane() : awaitingView()
        ),
        h("p", { style: styles.note }, t("privacy")),
        h("p", { style: styles.note }, t("footer"))
      );
    }
    function meter(label, value, options = {}) {
      const active = options.active === true;
      return h(
        Button,
        {
          variant: "ghost",
          "aria-pressed": active,
          style: { ...styles.meter, ...active ? styles.meterActive : null },
          onClick: options.onClick
        },
        h("div", { style: styles.meterLabel }, label),
        h("div", { style: styles.meterValue }, String(value ?? 0))
      );
    }
    return Panel;
  }

  // client/src/settings.js
  function createSettings({ React, h, ui, SearchableSelect }) {
    const { Button, Switch, Input, SegmentedTabs } = ui;
    function PluginSettings({ t }) {
      const [summary, setSummary] = React.useState(void 0);
      const [draft, setDraft] = React.useState(void 0);
      const [loading, setLoading] = React.useState(true);
      const [saved, setSaved] = React.useState(false);
      const [error, setError] = React.useState(void 0);
      const [tab, setTab] = React.useState("general");
      const language = draft?.language ?? summary?.config?.language ?? "en";
      const load = React.useCallback(async () => {
        setError(void 0);
        setLoading(true);
        try {
          const response = await fetch(`${BASE}/summary`, { headers: { accept: "application/json" } });
          if (!response.ok) throw new Error(t("httpError", { status: String(response.status) }));
          const data = await response.json();
          setSummary(data);
          setDraft(data.config);
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        } finally {
          setLoading(false);
        }
      }, []);
      React.useEffect(() => {
        load();
      }, [load]);
      async function persist(patch) {
        setSaved(false);
        setError(void 0);
        try {
          const response = await fetch(`${BASE}/settings`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ config: patch })
          });
          const payload = await response.json().catch(() => null);
          if (!response.ok) throw new Error(payload?.error?.message ?? t("httpError", { status: String(response.status) }));
          if (payload?.config) setDraft((current) => ({ ...current, ...payload.config }));
          setSaved(true);
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }
      function setTop(key, value) {
        setDraft((current) => ({ ...current, [key]: value }));
        persist({ [key]: value });
      }
      function setSection(key, value) {
        setDraft((current) => ({ ...current, [key]: value }));
        persist({ [key]: value });
      }
      function section(key) {
        return draft?.[key] !== null && typeof draft?.[key] === "object" ? draft[key] : {};
      }
      function toggle(key, field, value) {
        setSection(key, { ...section(key), [field]: value });
      }
      function number(key, field, value, commit = false) {
        const next = { ...section(key), [field]: value };
        setDraft((current) => ({ ...current, [key]: next }));
        if (commit) persist({ [key]: next });
      }
      function selectField(label, value, options, onChange) {
        return h(SearchableSelect, {
          label,
          value,
          options,
          onChange,
          placeholder: t("selectPlaceholder"),
          searchLabel: t("searchOptions"),
          emptyMessage: t("noMatches"),
          clearLabel: t("clearSearch")
        });
      }
      const switchRow = (label, checked, onChange) => h(
        "div",
        { style: styles.switchRow },
        h("span", { style: { fontSize: 12.5 } }, label),
        h(Switch, { checked: Boolean(checked), onChange, label })
      );
      const numberRow = (label, value, min, max, onChange, onCommit, step = 1) => h(
        "label",
        { style: styles.field },
        h("span", { style: styles.label }, label),
        h(
          "div",
          { style: styles.numberField },
          h(Input, {
            type: "number",
            min,
            max,
            step,
            value: value ?? "",
            onChange: (event) => onChange(Number(event.target.value)),
            onBlur: (event) => onCommit(Number(event.target.value))
          })
        )
      );
      const card = (title, children) => h(
        "div",
        { style: { ...styles.detail, marginBottom: 12 } },
        h("h3", { style: { ...styles.judgeSubtitle, margin: "0 0 6px" } }, title),
        ...children
      );
      const rootProps = { style: styles.settingsRoot, "data-plugin-settings": true };
      if (loading || draft === void 0) {
        return h(
          "div",
          rootProps,
          h("h2", { style: { ...styles.sectionTitle, margin: "0 0 4px" } }, t("settingsTitle")),
          error ? h("div", { style: { ...styles.error, marginBottom: 10 } }, error) : h("p", { style: { ...styles.note, marginTop: 0 } }, t("settingsLoading")),
          error ? h(Button, { variant: "outline", onClick: load, style: { marginTop: 8 } }, t("retry")) : null
        );
      }
      const languages = Array.isArray(summary?.config?.languages) && summary.config.languages.length > 0 ? summary.config.languages : ["en", "pt-BR", "es", "fr", "de", "it", "ja", "zh-CN"];
      const languageOptions = [.../* @__PURE__ */ new Set([...languages, language])].map((code) => ({ value: code, label: code }));
      const languageKnown = languages.includes(language);
      const recall = section("recall");
      const review = section("review");
      const capture = section("capture");
      const promotion = section("promotion");
      const autoResolve = section("autoResolve");
      const judge = section("judge");
      const consolidate = section("consolidate");
      const scoped = section("scoped");
      const ruleset = section("ruleset");
      const tabs = [
        {
          value: "general",
          label: t("tabGeneral"),
          id: "self-improvement-settings-tab-general",
          panelId: "self-improvement-settings-panel-general"
        },
        {
          value: "memory",
          label: t("tabMemory"),
          id: "self-improvement-settings-tab-memory",
          panelId: "self-improvement-settings-panel-memory"
        },
        {
          value: "review",
          label: t("tabReview"),
          id: "self-improvement-settings-tab-review",
          panelId: "self-improvement-settings-panel-review"
        },
        {
          value: "rules",
          label: t("tabRules"),
          id: "self-improvement-settings-tab-rules",
          panelId: "self-improvement-settings-panel-rules"
        }
      ];
      const activeTab = tabs.find((item) => item.value === tab) ?? tabs[0];
      function generalPanel() {
        return h(
          React.Fragment,
          null,
          card(t("settingsAssistant"), [
            selectField(
              t("contentLanguage"),
              language,
              languageOptions,
              (value) => setTop("language", value)
            ),
            h("p", { style: { ...styles.note, marginTop: 4 } }, t("contentLanguageHint")),
            languageKnown ? null : h("span", { style: styles.pill }, t("languageFallback")),
            h("div", { style: { height: 10 } }),
            selectField(
              t("mode"),
              promotion.mode ?? "manual",
              [
                { value: "agent", label: t("modeAgent") },
                { value: "manual", label: t("modeManual") }
              ],
              (value) => setSection("promotion", { ...promotion, mode: value })
            )
          ]),
          card(t("settingsInfo"), [
            h("p", { style: { ...styles.note, marginTop: 0 } }, `${t("settingsStore")}: ${summary?.stats?.dir ?? summary?.config?.dataDir ?? "\u2014"}`),
            h("p", { style: styles.note }, `${t("settingsVersion")}: ${summary?.version ?? "\u2014"}`),
            h("p", { style: { ...styles.note, marginTop: 0 } }, t("settingsProfile"))
          ])
        );
      }
      function memoryPanel() {
        return h(
          React.Fragment,
          null,
          card(t("settingsMemory"), [
            switchRow(t("settingsRecall"), recall.enabled !== false, (value) => toggle("recall", "enabled", value)),
            numberRow(
              t("settingsRecallItems"),
              recall.maxItems ?? 2,
              1,
              5,
              (value) => number("recall", "maxItems", value),
              (value) => number("recall", "maxItems", value, true)
            )
          ]),
          card(t("settingsCapture"), [
            switchRow(t("settingsCaptureEnabled"), capture.enabled !== false, (value) => toggle("capture", "enabled", value)),
            switchRow(t("settingsCaptureNudge"), capture.nudge !== false, (value) => toggle("capture", "nudge", value)),
            switchRow(
              t("settingsSkipInstructions"),
              capture.skipAgentInstructions !== false,
              (value) => toggle("capture", "skipAgentInstructions", value)
            ),
            numberRow(
              t("settingsRepeat"),
              capture.repeatThreshold ?? 2,
              2,
              10,
              (value) => number("capture", "repeatThreshold", value),
              (value) => number("capture", "repeatThreshold", value, true)
            )
          ]),
          card(t("settingsScoped"), [
            switchRow(t("settingsScopedEnabled"), scoped.enabled !== false, (value) => toggle("scoped", "enabled", value)),
            numberRow(
              t("settingsScopedRules"),
              scoped.maxRules ?? 3,
              1,
              5,
              (value) => number("scoped", "maxRules", value),
              (value) => number("scoped", "maxRules", value, true)
            ),
            numberRow(
              t("settingsScopedChars"),
              scoped.maxChars ?? 1200,
              200,
              3e3,
              (value) => number("scoped", "maxChars", value),
              (value) => number("scoped", "maxChars", value, true)
            )
          ]),
          card(t("settingsConsolidate"), [
            numberRow(
              t("settingsThreshold"),
              consolidate.threshold ?? 0.55,
              0.3,
              0.95,
              (value) => number("consolidate", "threshold", value),
              (value) => number("consolidate", "threshold", value, true),
              0.05
            ),
            numberRow(
              t("settingsClusters"),
              consolidate.maxClusters ?? 20,
              1,
              50,
              (value) => number("consolidate", "maxClusters", value),
              (value) => number("consolidate", "maxClusters", value, true)
            )
          ])
        );
      }
      function reviewPanelContent() {
        return h(
          React.Fragment,
          null,
          card(t("settingsReview"), [
            switchRow(t("settingsReview"), review.enabled !== false, (value) => toggle("review", "enabled", value)),
            switchRow(t("settingsReviewAuto"), review.autoApply !== false, (value) => toggle("review", "autoApply", value)),
            switchRow(t("settingsReviewDue"), review.notifyDue !== false, (value) => toggle("review", "notifyDue", value)),
            numberRow(
              t("settingsReviewBatch"),
              review.maxPerRun ?? 5,
              1,
              20,
              (value) => number("review", "maxPerRun", value),
              (value) => number("review", "maxPerRun", value, true)
            )
          ]),
          card(t("settingsPromotion"), [
            switchRow(t("settingsAutoApply"), promotion.autoApply === true, (value) => toggle("promotion", "autoApply", value)),
            switchRow(t("settingsAutoResolve"), autoResolve.enabled === true, (value) => toggle("autoResolve", "enabled", value))
          ]),
          card(t("settingsJudge"), [
            switchRow(t("settingsJudgeEnabled"), judge.enabled !== false, (value) => toggle("judge", "enabled", value)),
            numberRow(
              t("settingsJudgeBatch"),
              judge.maxEntriesPerRun ?? 5,
              1,
              20,
              (value) => number("judge", "maxEntriesPerRun", value),
              (value) => number("judge", "maxEntriesPerRun", value, true)
            )
          ])
        );
      }
      function rulesPanel() {
        return card(t("settingsRuleset"), [
          switchRow(t("settingsRulesetEnabled"), ruleset.enabled !== false, (value) => toggle("ruleset", "enabled", value)),
          switchRow(t("settingsRulesetAutoExport"), ruleset.autoExport !== false, (value) => toggle("ruleset", "autoExport", value)),
          switchRow(
            t("settingsRulesetOnlyChecked"),
            ruleset.exportOnlyChecked !== false,
            (value) => toggle("ruleset", "exportOnlyChecked", value)
          ),
          switchRow(
            t("settingsRulesetRemind"),
            ruleset.remindAfterChange !== false,
            (value) => toggle("ruleset", "remindAfterChange", value)
          )
        ]);
      }
      function activePanel() {
        if (activeTab.value === "memory") return memoryPanel();
        if (activeTab.value === "review") return reviewPanelContent();
        if (activeTab.value === "rules") return rulesPanel();
        return generalPanel();
      }
      return h(
        "div",
        rootProps,
        h("h2", { style: { ...styles.sectionTitle, margin: "0 0 4px" } }, t("settingsTitle")),
        h("p", { style: { ...styles.note, marginTop: 0 } }, t("settingsIntro")),
        error ? h("div", { style: { ...styles.error, marginBottom: 10 } }, error) : null,
        saved ? h("div", { style: { ...styles.banner, marginBottom: 10 } }, t("settingsSaved")) : null,
        h(
          "div",
          { style: styles.segmented },
          h(SegmentedTabs, {
            items: tabs,
            value: activeTab.value,
            onChange: setTab,
            label: t("settingsTabs")
          })
        ),
        h(
          "div",
          { role: "tabpanel", id: activeTab.panelId, "aria-labelledby": activeTab.id },
          activePanel()
        )
      );
    }
    return PluginSettings;
  }

  // client/src/searchable-select.js
  function filterOptions(options, query) {
    const needle = normalize(query);
    if (needle === "") return options;
    return options.filter((option) => normalize(option.label).includes(needle));
  }
  function normalize(value) {
    return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  }
  function createSearchableSelect({ React, Menu, Button }) {
    const h = React.createElement;
    function SearchableSelect({
      label,
      value,
      options,
      onChange,
      placeholder,
      searchLabel,
      emptyMessage,
      clearLabel,
      disabled = false,
      portal = false
    }) {
      const [open, setOpen] = React.useState(false);
      const [query, setQuery] = React.useState("");
      const selected = options.find((option) => option.value === value);
      const visible = filterOptions(options, query);
      const items = visible.map((option) => ({
        id: String(option.value),
        label: option.label,
        disabled: option.disabled === true
      }));
      function close() {
        setOpen(false);
        setQuery("");
      }
      const anchor = h(
        Button,
        {
          variant: "outline",
          "aria-label": label,
          "aria-haspopup": "menu",
          "aria-expanded": open,
          disabled,
          onClick: () => {
            if (open) close();
            else {
              setQuery("");
              setOpen(true);
            }
          },
          style: triggerStyle
        },
        selected === void 0 ? placeholder : selected.label
      );
      return h(
        "div",
        { style: fieldStyle, "data-searchable-select": true },
        h("span", { style: labelStyle }, label),
        h(Menu, {
          open,
          anchor,
          items,
          selectedId: selected === void 0 ? void 0 : String(selected.value),
          onSelect: (id) => {
            const next = options.find((option) => String(option.value) === id);
            if (next !== void 0) onChange(next.value);
            close();
          },
          onClose: close,
          search: {
            label: searchLabel,
            value: query,
            onChange: setQuery,
            clearLabel,
            emptyMessage
          },
          maxVisibleRows: 10,
          portal,
          align: "start",
          side: "bottom"
        })
      );
    }
    return SearchableSelect;
  }
  var fieldStyle = { display: "flex", flexDirection: "column", gap: 4 };
  var labelStyle = { fontSize: 12.5, color: "var(--dsw-alias-label-secondary)" };
  var triggerStyle = {
    minWidth: 160,
    width: "100%",
    minHeight: 32,
    height: 32,
    padding: "6px 10px",
    justifyContent: "flex-start",
    textAlign: "left",
    color: "var(--dsw-alias-label-primary)",
    borderRadius: "var(--dsw-radius-md)"
  };

  // client/src/searchable-multi-select.js
  function filterOptions2(options, query) {
    const needle = normalize2(query);
    if (needle === "") return options;
    return options.filter((option) => normalize2(option.label).includes(needle));
  }
  function normalize2(value) {
    return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  }
  function createSearchableMultiSelect({ React, Input, Checkbox, Button }) {
    const h = React.createElement;
    function SearchableMultiSelect({
      label,
      values,
      options,
      onChange,
      summary,
      placeholder,
      searchLabel,
      emptyMessage,
      clearLabel,
      disabled = false
    }) {
      const [open, setOpen] = React.useState(false);
      const [query, setQuery] = React.useState("");
      const rootRef = React.useRef(null);
      const inputRef = React.useRef(null);
      const selectedSet = new Set(values);
      const selectedOptions = options.filter((option) => selectedSet.has(option.value));
      const visible = filterOptions2(options, query);
      function close() {
        setOpen(false);
        setQuery("");
      }
      React.useEffect(() => {
        if (!open) return void 0;
        function onPointerDown(event) {
          if (rootRef.current !== null && event.target instanceof Node && !rootRef.current.contains(event.target)) {
            close();
          }
        }
        function onKeyDown(event) {
          if (event.key === "Escape") close();
        }
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        inputRef.current?.focus();
        return () => {
          document.removeEventListener("pointerdown", onPointerDown);
          document.removeEventListener("keydown", onKeyDown);
        };
      }, [open]);
      function toggle(optionValue) {
        const next = selectedSet.has(optionValue) ? values.filter((item) => item !== optionValue) : [...values, optionValue];
        onChange(next);
      }
      const trigger = h(
        Button,
        {
          variant: "outline",
          "aria-label": label,
          "aria-haspopup": "true",
          "aria-expanded": open,
          disabled,
          onClick: () => {
            if (open) close();
            else setOpen(true);
          },
          style: triggerStyle2
        },
        selectedOptions.length === 0 ? placeholder : summary(selectedOptions)
      );
      const panel = open ? h(
        "div",
        { role: "group", "aria-label": label, style: panelStyle },
        h(Input, {
          ref: inputRef,
          value: query,
          onChange: (event) => setQuery(event.target.value),
          placeholder: searchLabel,
          "aria-label": searchLabel
        }),
        visible.length === 0 ? h("p", { role: "status", style: emptyStyle }, emptyMessage) : h(
          "div",
          { style: optionsStyle },
          visible.map(
            (option) => h(Checkbox, {
              key: String(option.value),
              label: option.label,
              checked: selectedSet.has(option.value),
              disabled: option.disabled === true,
              onChange: () => toggle(option.value)
            })
          )
        ),
        h(
          "div",
          { style: footerStyle },
          h(
            Button,
            {
              variant: "ghost",
              size: "sm",
              disabled: values.length === 0,
              onClick: () => onChange([]),
              style: clearStyle
            },
            clearLabel
          )
        )
      ) : null;
      return h(
        "div",
        {
          ref: rootRef,
          style: fieldStyle2,
          "data-searchable-multi-select": true
        },
        h("span", { style: labelStyle2 }, label),
        trigger,
        panel
      );
    }
    return SearchableMultiSelect;
  }
  var fieldStyle2 = { position: "relative", display: "flex", flexDirection: "column", gap: 4 };
  var labelStyle2 = { fontSize: 12.5, color: "var(--dsw-alias-label-secondary)" };
  var triggerStyle2 = {
    minWidth: 160,
    width: "100%",
    minHeight: 32,
    height: 32,
    padding: "6px 10px",
    justifyContent: "flex-start",
    textAlign: "left",
    color: "var(--dsw-alias-label-primary)",
    borderRadius: "var(--dsw-radius-md)"
  };
  var panelStyle = {
    position: "absolute",
    top: "calc(100% + 4px)",
    left: 0,
    zIndex: 100,
    display: "flex",
    flexDirection: "column",
    gap: 6,
    width: "min(360px, calc(100vw - 24px))",
    maxHeight: 320,
    overflow: "auto",
    padding: 8,
    background: "var(--dsw-alias-bg-layer-3)",
    border: "1px solid var(--dsw-alias-border-l2)",
    borderRadius: "var(--dsw-radius-md)",
    boxShadow: "var(--dsw-elevation-prominent)"
  };
  var optionsStyle = { display: "flex", flexDirection: "column", gap: 6, padding: "2px 0" };
  var emptyStyle = { margin: 0, padding: "8px 2px", color: "var(--dsw-alias-label-tertiary)", fontSize: 12.5 };
  var footerStyle = { display: "flex", justifyContent: "flex-end", paddingTop: 2 };
  var clearStyle = {
    color: "var(--dsw-alias-state-business-primary)",
    height: "auto"
  };

  // client/src/open-plugin-settings.js
  function openPluginSettings(ctx, packageName, options = {}) {
    try {
      const navigation = ctx && typeof ctx.get === "function" ? ctx.get("pluginNavigation") : void 0;
      if (navigation === void 0 || navigation === null || typeof navigation.openBundle !== "function") return false;
      const result = navigation.openBundle(packageName);
      if (result === false) return false;
      const documentRef = options.document ?? (typeof document === "undefined" ? void 0 : document);
      const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : 3e3;
      scrollToSettings(documentRef, timeoutMs);
      return true;
    } catch {
      return false;
    }
  }
  function scrollToSettings(documentRef, timeoutMs) {
    if (documentRef === void 0 || documentRef === null) return;
    const started = Date.now();
    const step = () => {
      const element = documentRef.querySelector("[data-plugin-settings]");
      if (element !== null) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (Date.now() - started < timeoutMs) setTimeout(step, 150);
    };
    setTimeout(step, 200);
  }

  // client/src/index.js
  window.__ModuleLoader__.load({
    id: "dsh-self-improvement",
    factory(require2) {
      const React = require2("react");
      const h = React.createElement;
      const primitives = require2("@deepseek-ai/dsh-client-ui-primitives/client");
      const { Button, Tooltip, SegmentedTabs, Switch, Checkbox, Input, Menu, IconSettingsOutlineRegular } = primitives;
      const ui = { React, h, Button, Tooltip, SegmentedTabs, Switch, Checkbox, Input, Menu, IconSettingsOutlineRegular };
      const SearchableSelect = createSearchableSelect({ React, Menu, Button });
      const SearchableMultiSelect = createSearchableMultiSelect({ React, Input, Checkbox, Button });
      const Panel = createPanel({ React, h, ui, SearchableSelect, SearchableMultiSelect });
      const PluginSettings = createSettings({ React, h, ui, SearchableSelect });
      function Icon() {
        return h(
          "svg",
          { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" },
          h("path", { d: "M12 3a5 5 0 0 0-5 5v1.2A4 4 0 0 0 5 13a4 4 0 0 0 1.4 3A3.5 3.5 0 0 0 9 21h3" }),
          h("path", { d: "M12 3a5 5 0 0 1 5 5v1.2A4 4 0 0 1 19 13a4 4 0 0 1-1.4 3A3.5 3.5 0 0 1 15 21h-3" }),
          h("path", { d: "M9 9.5h6M9 14h6" })
        );
      }
      function apply(ctx, config) {
        const t = ctx.locale.bind(NS);
        ctx.effect(() => ctx.locale.register(NS, { en, pt, es, zh }), "self-improvement: dictionaries");
        ctx.slots.inject(
          "sidebar.panellist",
          () => ctx.slots.register(
            {
              name: "sidebar.panellist",
              id: PANEL_ID,
              order: 26,
              locale: NS,
              label: () => t("panel")
            },
            Icon
          )
        );
        ctx.slots.inject(
          "plugins.bundle.config",
          () => ctx.slots.register(
            {
              name: "plugins.bundle.config",
              key: PACKAGE_NAME,
              locale: NS
            },
            (props) => h(PluginSettings, props ?? {})
          )
        );
        ctx.slots.inject(
          "main",
          () => ctx.slots.register(
            {
              name: "main",
              key: PANEL_ID,
              locale: NS,
              inject: () => ({
                refreshSeconds: Number(config?.panel?.refreshSeconds) || 30,
                openSettings: () => openPluginSettings(ctx, PACKAGE_NAME)
              })
            },
            Panel
          )
        );
      }
      return { inject: ["slots", "locale"], apply };
    }
  });
})();
