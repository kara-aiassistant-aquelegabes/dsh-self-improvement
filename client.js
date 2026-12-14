/* Generated from client/src by `npm run build:client`. Edit the source, not this file. */
(() => {
  // client/src/data.js
  var NS = "self-improvement";
  var PANEL_ID = "self-improvement";
  var PACKAGE_NAME = "dsh-self-improvement";
  var BASE = "/self-improvement";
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
    rulesetTitle: "Audit (dsh-ruleset)",
    rulesetIntro: "Last audit from the dsh-ruleset plugin. A rule without a check is unknown, never pass.",
    rulesetMissing: "dsh-ruleset has no audit yet. Install it, run an audit, and export the rules here.",
    rulesetExport: "Export rules",
    rulesetAuditNow: "Re-audit",
    rulesetAudited: "Audit finished.",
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
    judgeFast: "Fast judge",
    judgeFastHint: "A classifier settles the obvious cases before a text model is called. Any decision endpoint or OpenAI-compatible API works.",
    judgeKind: "Protocol",
    judgeBaseURL: "Endpoint",
    judgePath: "Path",
    judgeModel: "Model",
    judgeKeyEnv: "Key env var or credential name",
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
    acceptedStatus: "Accepted by the judge"
  };
  var ptBR = {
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
    rulesetTitle: "Auditoria (dsh-ruleset)",
    rulesetIntro: "\xDAltima auditoria do plugin dsh-ruleset. Regra sem check fica desconhecida, nunca aprovada.",
    rulesetMissing: "O dsh-ruleset ainda n\xE3o tem auditoria. Instale, rode uma auditoria e exporte as regras aqui.",
    rulesetExport: "Exportar regras",
    rulesetAuditNow: "Re-auditar",
    rulesetAudited: "Auditoria conclu\xEDda.",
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
    judgeFast: "Juiz r\xE1pido",
    judgeFastHint: "Um classificador resolve os casos \xF3bvios antes de chamar modelo de texto. Serve qualquer endpoint de decis\xE3o ou API compat\xEDvel com OpenAI.",
    judgeKind: "Protocolo",
    judgeBaseURL: "Endpoint",
    judgePath: "Caminho",
    judgeModel: "Modelo",
    judgeKeyEnv: "Vari\xE1vel da chave ou nome da credencial",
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
    acceptedStatus: "Aceitas pelo juiz"
  };
  function translate(dictionary, key, vars) {
    let text = dictionary[key] ?? en[key] ?? key;
    if (vars !== void 0 && vars !== null && typeof vars === "object") {
      text = text.replace(/\{(\w+)\}/g, (match, name) => vars[name] !== void 0 ? String(vars[name]) : match);
    }
    return text;
  }
  var sidebar = { label: en.panel };
  var TYPE_LABEL = {
    correction: "correction",
    "knowledge-gap": "knowledge gap",
    "best-practice": "best practice",
    "capability-gap": "capability gap",
    environment: "environment",
    "tool-error": "tool error",
    promotion: "promotion"
  };
  var TYPE_LABEL_PT = {
    correction: "corre\xE7\xE3o",
    "knowledge-gap": "lacuna de conhecimento",
    "best-practice": "boa pr\xE1tica",
    "capability-gap": "lacuna de capacidade",
    environment: "ambiente",
    "tool-error": "erro de ferramenta",
    promotion: "promo\xE7\xE3o"
  };
  var STATUS_LABELS = {
    en: {
      pending: "pending",
      approved: "approved",
      resolved: "resolved",
      promoted: "promoted",
      "wont-fix": "wont fix",
      proposed: "proposed",
      applied: "applied",
      rejected: "rejected",
      verified: "verified"
    },
    pt: {
      pending: "pendente",
      approved: "aprovada",
      resolved: "resolvida",
      promoted: "promovida",
      "wont-fix": "n\xE3o corrigir",
      proposed: "proposta",
      applied: "aplicada",
      rejected: "recusada",
      verified: "verificada"
    }
  };
  var TARGET_LABELS = {
    en: { "agents-global": "global rule", "agents-project": "project rule", "agents-scoped": "path rule", skill: "skill" },
    pt: { "agents-global": "regra global", "agents-project": "regra do projeto", "agents-scoped": "regra por caminho", skill: "skill" }
  };
  var MEMORY_LABELS = {
    en: { lesson: "lesson", directive: "directive", failure: "failure", profile: "fact" },
    pt: { lesson: "li\xE7\xE3o", directive: "diretriz", failure: "falha", profile: "fato" }
  };
  var VERDICT_LABELS = {
    en: { helped: "helped", neutral: "neutral", hurt: "hurt" },
    pt: { helped: "ajudou", neutral: "neutra", hurt: "atrapalhou" }
  };
  var JUDGEMENT_LABELS = {
    en: { promote: "promote", keep: "keep", deny: "deny", "needs-evidence": "needs evidence" },
    pt: { promote: "promover", keep: "manter", deny: "recusar", "needs-evidence": "falta evid\xEAncia" }
  };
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
    button: {
      appearance: "none",
      border: "1px solid var(--dsw-alias-border-l1)",
      background: "var(--dsw-alias-bg-layer-1)",
      color: "var(--dsw-alias-label-primary)",
      borderRadius: 8,
      padding: "5px 11px",
      fontSize: 12.5,
      cursor: "pointer"
    },
    buttonSmall: { padding: "3px 9px", fontSize: 12 },
    buttonDanger: { color: "var(--dsw-alias-state-error-primary)", borderColor: "var(--dsw-alias-state-error-primary)" },
    meters: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 18 },
    meter: {
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: "var(--dsw-alias-border-l1)",
      boxShadow: "none",
      borderRadius: 10,
      padding: "10px 12px",
      background: "var(--dsw-alias-bg-layer-1)"
    },
    meterLabel: { fontSize: 11.5, color: "var(--dsw-alias-label-secondary)" },
    meterValue: { fontSize: 20, fontWeight: 600, marginTop: 2 },
    meterActive: { borderColor: "var(--dsw-alias-brand-primary)", boxShadow: "inset 0 0 0 1px var(--dsw-alias-brand-primary)" },
    tabs: { display: "flex", gap: 4, borderBottom: "1px solid var(--dsw-alias-border-l1)", marginBottom: 12, overflowX: "auto" },
    tab: { appearance: "none", border: "none", borderBottom: "2px solid transparent", background: "transparent", color: "var(--dsw-alias-label-secondary)", padding: "7px 10px", fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" },
    tabActive: { color: "var(--dsw-alias-label-primary)", borderBottomColor: "var(--dsw-alias-brand-primary)", fontWeight: 600 },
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
    filters: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12, alignItems: "center" },
    input: {
      border: "1px solid var(--dsw-alias-border-l1)",
      borderRadius: 7,
      background: "var(--dsw-alias-bg-layer-1)",
      color: "var(--dsw-alias-label-primary)",
      padding: "5px 9px",
      fontSize: 12.5,
      minWidth: 200
    },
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
    actions: { display: "flex", gap: 8, alignItems: "center", marginTop: 4 },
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
    modelList: { display: "flex", flexDirection: "column", gap: 2, marginBottom: 6 },
    modelRow: { display: "flex", alignItems: "center", gap: 7, fontSize: 12.5, cursor: "pointer" },
    buttonPrimary: {
      borderColor: "var(--dsw-alias-brand-primary)",
      color: "var(--dsw-alias-brand-primary)",
      fontWeight: 600
    }
  };

  // client/src/shared.js
  function createShared(h) {
    function languageControl(t, summary, current, onChange, saved) {
      const configured = summary?.config?.language ?? "en";
      const value = current ?? configured;
      const known = Array.isArray(summary?.config?.languages) && summary.config.languages.length > 0 ? summary.config.languages : ["en", "pt-BR"];
      const supported = ["en", "pt-BR"];
      const options = [.../* @__PURE__ */ new Set([...known.filter((code) => supported.includes(code)), value])];
      return h(
        "label",
        { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--dsw-alias-label-secondary)" } },
        h("span", null, t("language")),
        select({ ...styles.input, minWidth: 96, width: 108 }, options.map((code) => [code, code]), value, onChange),
        supported.includes(value) ? null : h("span", { style: styles.pill }, t("languageFallback")),
        saved !== void 0 && saved === value ? h("span", { style: styles.pill }, t("languageSaved")) : null
      );
    }
    function modeControl(t, current, onChange, saved) {
      const value = current === "agent" ? "agent" : "manual";
      return h(
        "label",
        { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--dsw-alias-label-secondary)" } },
        h("span", null, t("mode")),
        select({ ...styles.input, minWidth: 96, width: 108 }, [["agent", t("modeAgent")], ["manual", t("modeManual")]], value, onChange),
        saved !== void 0 ? h("span", { style: styles.pill }, t("modeSaved")) : null
      );
    }
    function field2(t, label, control) {
      return h("label", { style: styles.field }, h("span", { style: styles.label }, t(label)), control);
    }
    function textarea2(value, onChange, rows) {
      return h("textarea", {
        style: styles.textarea,
        rows: rows ?? 3,
        value: value ?? "",
        onChange: (event) => onChange(event.target.value)
      });
    }
    function select(style, options, value, onChange, ariaLabel) {
      return h(
        "select",
        { style, value: value ?? "", onChange: (event) => onChange(event.target.value), ...ariaLabel ? { "aria-label": ariaLabel } : {} },
        options.map(([optionValue, label]) => h("option", { key: optionValue, value: optionValue }, label))
      );
    }
    return { select, languageControl, modeControl };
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
  function createPanel({ React, h }) {
    const { select, languageControl, modeControl } = createShared(h);
    function Panel({ t: hostT, refreshSeconds, openSettings }) {
      const [summary, setSummary] = React.useState(void 0);
      const [rows, setRows] = React.useState([]);
      const [error, setError] = React.useState(void 0);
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
      const [language, setLanguage] = React.useState(void 0);
      const [languageSaved, setLanguageSaved] = React.useState(void 0);
      const [modeSaved, setModeSaved] = React.useState(void 0);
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
      const uiLanguage = language ?? summary?.config?.language ?? "en";
      const portuguese = /^pt(-|$)/i.test(String(uiLanguage));
      const dictionary = portuguese ? ptBR : en;
      const t = (key, vars) => translate(dictionary, key, vars);
      const typeLabel = (value) => (portuguese ? TYPE_LABEL_PT : TYPE_LABEL)[value] ?? value;
      const statusLabel = (value) => (portuguese ? STATUS_LABELS.pt : STATUS_LABELS.en)[value] ?? value;
      const verdictLabel = (value) => (portuguese ? VERDICT_LABELS.pt : VERDICT_LABELS.en)[value] ?? value;
      const judgementLabel = (value) => (portuguese ? JUDGEMENT_LABELS.pt : JUDGEMENT_LABELS.en)[value] ?? value;
      const memoryLabel = (value) => (portuguese ? MEMORY_LABELS.pt : MEMORY_LABELS.en)[value] ?? value;
      const targetLabel = (value) => (portuguese ? TARGET_LABELS.pt : TARGET_LABELS.en)[value] ?? value;
      void hostT;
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
            sidebar.label = /^pt(-|$)/i.test(String(nextSummary2?.config?.language ?? "en")) ? ptBR.panel : en.panel;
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
          sidebar.label = /^pt(-|$)/i.test(String(nextSummary?.config?.language ?? "en")) ? ptBR.panel : en.panel;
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
        if (!response.ok) throw new Error(payload?.error?.message ?? "request failed");
        return payload;
      }
      async function get(path) {
        const response = await fetch(`${BASE}${path}`, { headers: { accept: "application/json" } });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error?.message ?? "request failed");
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
            throw new Error(payload?.error?.message ?? `HTTP ${response.status}`);
          }
          setRulesetMessage(t("rulesetAudited"));
          await refreshRuleset();
        } catch (failure) {
          setRulesetError(
            failure?.name === "AbortError" ? "A auditoria demorou mais de 60 segundos e foi cancelada." : String(failure?.message ?? failure)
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
      async function applyLanguage(next) {
        setError(void 0);
        setLanguageSaved(void 0);
        try {
          const payload = await send("/language", { language: next });
          setLanguage(payload.language);
          setLanguageSaved(payload.language);
          await load();
        } catch (failure) {
          setError(String(failure?.message ?? failure));
        }
      }
      async function applyMode(next) {
        setError(void 0);
        setModeSaved(void 0);
        try {
          const payload = await send("/mode", { mode: next });
          setModeSaved(payload.mode);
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
          setJudgeResult({ ok: false, problem: "the judgment is still running; refresh to see the result" });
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
      function toggleModel(provider, id) {
        setJudgeSaved(false);
        setJudgeForm((current) => {
          if (current === void 0) return current;
          const exists = current.models.some((model) => model.provider === provider && model.id === id);
          const models = exists ? current.models.filter((model) => !(model.provider === provider && model.id === id)) : current.models.length >= 3 ? current.models : [...current.models, { provider, id }];
          return { ...current, models };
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
                "button",
                {
                  type: "button",
                  style: {
                    ...styles.pill,
                    ...active ? styles.meterActive : null,
                    cursor: "pointer",
                    color: "inherit",
                    fontFamily: "inherit",
                    background: "transparent"
                  },
                  "aria-pressed": active,
                  onClick: () => active ? applyPromotions() : applyPromotions({ verdict: value })
                },
                `${verdictLabel(value)} ${byVerdict[value] ?? 0}`
              );
            })
          )
        );
      }
      function tabButton(id, label, count) {
        const active = tab === id;
        return h(
          "button",
          {
            type: "button",
            style: { ...styles.tab, ...active ? styles.tabActive : null },
            role: "tab",
            "aria-selected": active,
            "aria-pressed": active,
            onClick: () => switchTab(id)
          },
          label,
          count === void 0 ? null : h("span", { style: { ...styles.pill, marginLeft: 6, ...active ? styles.meterActive : null } }, String(count))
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
            { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
            h("button", { type: "button", style: styles.button, disabled: page <= 1, onClick: () => setPage(page - 1) }, t("previous")),
            select(
              { ...styles.input, minWidth: 82, width: 96 },
              [["25", "25"], ["50", "50"], ["100", "100"]],
              String(pageSize),
              (value) => {
                setPageSize(Number(value));
                setPage(1);
              },
              t("perPage")
            ),
            h("span", { style: styles.note }, t("perPage")),
            h("button", { type: "button", style: styles.button, disabled: page >= pages, onClick: () => setPage(page + 1) }, t("next"))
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
          h("button", { type: "button", style: styles.button, onClick: () => applyEntries({ status: "pending" }) }, t("viewAll")),
          h("h2", { style: styles.sectionTitle }, t("awaitingPromotions")),
          awaitingPromotions.length === 0 ? h("p", { style: styles.note }, t("awaitingEmpty")) : awaitingPromotions.map(compact),
          h("button", { type: "button", style: styles.button, onClick: () => applyPromotions() }, t("viewAll"))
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
      const pendingCount = stats?.byStatus?.pending ?? 0;
      const judgeModels = (judge?.resolved?.models ?? []).map((model) => `${model.provider}/${model.id}`);
      const usingDefault = judge?.resolved?.source === "default";
      const filterInput = narrow ? { ...styles.input, width: "100%", minWidth: 0 } : styles.input;
      const maxBatch = Math.max(1, Number(judge?.limits?.maxEntriesPerRun ?? summary?.config?.judge?.maxEntriesPerRun ?? 5));
      const batchCount = Math.min(pendingCount, maxBatch);
      const judgeRunning = judgeBusy || judge?.running === true;
      const modelCount = Math.max(1, judgeForm?.models?.length ?? 0);
      const fastEnabled = judgeForm?.fast?.enabled === true;
      function fieldRow(label, control) {
        return h("label", { style: styles.field }, h("span", { style: styles.label }, label), control);
      }
      function textInput(value, onChange, placeholder) {
        return h("input", {
          style: styles.input,
          value: value ?? "",
          placeholder: placeholder ?? "",
          onChange: (event) => onChange(event.target.value)
        });
      }
      function judgeSection() {
        if (judge === void 0 || judgeForm === void 0) return null;
        const saved2 = judgeSaved ? h("span", { style: { ...styles.pill, marginLeft: 8 } }, t("judgeSaved")) : null;
        const status = usingDefault ? `${t("judgeDefaultModel")}: ${judgeModels[0] ?? "\u2014"}` : judgeModels.length > 0 ? judgeModels.join(", ") : t("judgeNoModel");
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
              h("p", { style: styles.note }, status, saved2),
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
              { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } },
              h("button", { type: "button", style: styles.button, onClick: () => setJudgeOpen(!judgeOpen) }, judgeOpen ? t("judgeClose") : t("judgeOpen")),
              h(
                "button",
                {
                  type: "button",
                  style: { ...styles.button, ...styles.buttonPrimary },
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
            judgeResult.judging === true ? t("judgeRunning") : judgeResult.ok === false ? judgeResult.problem : (judgeResult.judged ?? []).map((item) => `${item.id}: ${item.verdict} ${item.applied ? "\u2713" : "(not applied)"}`).concat((judgeResult.skipped ?? []).map((item) => `${item.id}: skipped`)).concat((judgeResult.errors ?? []).map((item) => `${item.id}: error (${item.problem})`)).join(" \xB7 ") || "\u2014"
          ),
          judgeOpen ? h(
            "div",
            { style: styles.judgeBody },
            h("h3", { style: styles.judgeSubtitle }, t("judgeModelList")),
            h("p", { style: styles.note }, t("judgeModelHint")),
            h(
              "div",
              { style: styles.modelList },
              h(
                "label",
                { style: styles.modelRow },
                h("input", {
                  type: "checkbox",
                  checked: (judgeForm.models ?? []).length === 0,
                  onChange: () => {
                    setJudgeSaved(false);
                    setJudgeForm({ ...judgeForm, models: [] });
                  }
                }),
                h("span", null, `${t("judgeDefaultModel")}${judge?.defaultModel ? `: ${judge.defaultModel.provider}/${judge.defaultModel.model}` : ""}`)
              ),
              (judge?.providers ?? []).map(
                (provider) => h(
                  "div",
                  { key: provider.id },
                  h("div", { style: { ...styles.label, marginTop: 6 } }, provider.name),
                  provider.problem !== void 0 ? h("div", { style: styles.note }, provider.problem) : null,
                  (provider.models ?? []).map(
                    (model) => h(
                      "label",
                      { key: `${provider.id}/${model.id}`, style: styles.modelRow },
                      h("input", {
                        type: "checkbox",
                        checked: (judgeForm.models ?? []).some((item) => item.provider === provider.id && item.id === model.id),
                        onChange: () => toggleModel(provider.id, model.id)
                      }),
                      h("span", { style: styles.mono }, `${provider.id}/${model.id}`),
                      h("span", { style: { ...styles.note, marginLeft: 6 } }, model.name)
                    )
                  )
                )
              )
            ),
            h("h3", { style: styles.judgeSubtitle }, t("judgeFast")),
            h("p", { style: styles.note }, t("judgeFastHint")),
            h(
              "label",
              { style: { ...styles.modelRow, marginBottom: 8 } },
              h("input", {
                type: "checkbox",
                checked: fastEnabled,
                onChange: () => patchFast({ enabled: !fastEnabled })
              }),
              h("span", null, t("judgeFast"))
            ),
            fastEnabled ? h(
              "div",
              null,
              h(
                "div",
                { style: styles.filters },
                fieldRow(
                  t("judgeKind"),
                  select(styles.input, [["systemone", "systemone"], ["openai", "openai"]], judgeForm.fast.kind, (value) => patchFast({ kind: value }))
                ),
                fieldRow(t("judgeBaseURL"), textInput(judgeForm.fast.baseURL, (value) => patchFast({ baseURL: value }), "https://\u2026")),
                fieldRow(t("judgePath"), textInput(judgeForm.fast.path, (value) => patchFast({ path: value }), "/chat/completions")),
                fieldRow(t("judgeModel"), textInput(judgeForm.fast.model, (value) => patchFast({ model: value })))
              ),
              h(
                "div",
                { style: styles.filters },
                fieldRow(t("judgeKeyEnv"), textInput(judgeForm.fast.apiKeyEnv, (value) => patchFast({ apiKeyEnv: value }), "MY_API_KEY")),
                fieldRow(t("judgeCredential"), textInput(judgeForm.fast.credential, (value) => patchFast({ credential: value }))),
                fieldRow(t("judgeAuthHeader"), textInput(judgeForm.fast.authHeader, (value) => patchFast({ authHeader: value }))),
                fieldRow(t("judgeAuthScheme"), textInput(judgeForm.fast.authScheme, (value) => patchFast({ authScheme: value })))
              ),
              h(
                "div",
                { style: styles.actions },
                h(
                  "button",
                  { type: "button", style: styles.button, onClick: testFast, disabled: probe?.pending === true },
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
              fieldRow(t("escalateBelow"), h("input", {
                style: styles.input,
                type: "number",
                min: 0,
                max: 1,
                step: 0.05,
                value: judgeForm.escalation.escalateBelow,
                onChange: (event) => patchEscalation({ escalateBelow: Number(event.target.value) })
              })),
              fieldRow(t("applyAbove"), h("input", {
                style: styles.input,
                type: "number",
                min: 0,
                max: 1,
                step: 0.05,
                value: judgeForm.escalation.applyAbove,
                onChange: (event) => patchEscalation({ applyAbove: Number(event.target.value) })
              }))
            ),
            h("h3", { style: styles.judgeSubtitle }, t("judgeAuto")),
            h("p", { style: styles.note }, t("judgeAutoHint")),
            h(
              "div",
              { style: styles.filters },
              h(
                "label",
                { style: styles.modelRow },
                h("input", {
                  type: "checkbox",
                  checked: judgeForm.auto?.enabled !== false,
                  onChange: () => patchAuto({ enabled: judgeForm.auto?.enabled === false })
                }),
                h("span", null, t("judgeAuto"))
              ),
              fieldRow(t("judgeAutoLimit"), h("input", {
                style: styles.input,
                type: "number",
                min: 1,
                max: 200,
                step: 1,
                value: judgeForm.auto?.maxPerHour ?? 20,
                onChange: (event) => patchAuto({ maxPerHour: Number(event.target.value) })
              }))
            ),
            h("h3", { style: styles.judgeSubtitle }, t("marks")),
            h("p", { style: styles.note }, t("marksHint")),
            fieldRow(
              "",
              h("textarea", {
                style: { ...styles.textarea, minHeight: 48 },
                placeholder: t("marksPlaceholder"),
                value: (judgeForm.privacy?.markers ?? []).join("\n"),
                onChange: (event) => patchPrivacy({ markers: event.target.value.split("\n").map((line) => line.trim()).filter((line) => line.length > 0) })
              })
            ),
            h(
              "div",
              { style: styles.actions },
              h("button", { type: "button", style: styles.button, onClick: () => setPromptOpen(!promptOpen) }, t("judgePrompt")),
              h("span", { style: styles.pill }, judgeForm.prompt === null ? t("judgePromptDefault") : t("judgePromptCustom")),
              h("button", { type: "button", style: styles.button, onClick: resetPrompt }, t("judgeRestore")),
              h("button", { type: "button", style: { ...styles.button, ...styles.buttonPrimary }, onClick: saveJudge }, t("judgeSave"))
            ),
            promptOpen ? h("textarea", {
              style: { ...styles.textarea, minHeight: 220 },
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
                `${item.target ? targetLabel(item.target) : "\u2014"} ${item.path || "\u2014"}${item.pathInferred ? " (inferred)" : ""}`
              ),
              item.check ? h("div", { style: { ...styles.note, ...styles.mono } }, `check: ${item.check}`) : null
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
            { style: { display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8, alignItems: "center" } },
            h("span", { style: styles.note }, t("reviewDecision")),
            select(
              styles.input,
              [
                ["helped", t("reviewHelped")],
                ["neutral", t("reviewNeutral")],
                ["hurt", t("reviewHurt")]
              ],
              verdict,
              (value) => setReviewVerdicts({ ...reviewVerdicts, [item.id]: value })
            ),
            h(
              "button",
              { type: "button", style: styles.button, disabled: reviewBusy, onClick: () => actOnReview(item, "keep", { verdict }) },
              t("reviewKeep")
            ),
            item.state === "approved" ? h(
              "button",
              { type: "button", style: { ...styles.button, ...styles.buttonPrimary }, disabled: reviewBusy, onClick: () => actOnReview(item, "apply") },
              t("reviewApply")
            ) : null,
            h(
              "button",
              { type: "button", style: { ...styles.button, ...styles.buttonDanger }, disabled: reviewBusy, onClick: () => actOnReview(item, "retire") },
              t("reviewRetire")
            )
          ),
          h(
            "div",
            { style: { marginTop: 6 } },
            h("textarea", {
              style: { ...styles.textarea, minHeight: 54 },
              value: edit,
              onChange: (event) => setReviewEdits({ ...reviewEdits, [item.id]: event.target.value })
            }),
            h(
              "button",
              { type: "button", style: { ...styles.button, marginTop: 4 }, disabled: reviewBusy, onClick: () => actOnReview(item, "revise", { rule: edit }) },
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
              { style: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" } },
              h("span", { style: styles.note }, t("reviewMode")),
              select(
                filterInput,
                [
                  ["manual", t("reviewManual")],
                  ["agent", t("reviewAgent")]
                ],
                reviewMode,
                setReviewMode
              ),
              reviewMode === "agent" ? h(
                "button",
                { type: "button", style: { ...styles.button, ...styles.buttonPrimary }, disabled: reviewBusy, onClick: runAgentReview },
                reviewBusy ? t("reviewRunning") : t("reviewRun")
              ) : null,
              h("button", { type: "button", style: styles.button, onClick: () => setReviewOpen(false) }, t("reviewClose"))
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
                `${result.id}: ${result.decision ?? "error"} ${result.confidence !== void 0 ? result.confidence.toFixed(2) : ""} ${result.applied ? "\u2713" : t("reviewStaged")} ${result.reason ?? result.problem ?? ""}`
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
        const rows2 = Array.isArray(report?.rows) ? report.rows : [];
        const summary2 = report?.summary ?? {};
        const statusLabel2 = (value) => ({ pass: t("rulesetPass"), violation: t("rulesetViolation"), warn: t("rulesetWarn"), stat: t("rulesetStat"), unknown: t("rulesetUnknown") })[value] ?? value;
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
              h("button", { type: "button", style: styles.button, disabled: rulesetBusy, onClick: reAuditRuleset }, t("rulesetAuditNow")),
              h("button", { type: "button", style: styles.button, onClick: refreshRuleset }, t("rulesetRefresh")),
              h(
                "button",
                { type: "button", style: styles.button, disabled: rulesetBusy, onClick: exportRuleset },
                t("rulesetExport")
              )
            )
          ),
          ruleset.available ? h(
            "div",
            { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 } },
            ...["pass", "violation", "warn", "stat", "unknown"].map(
              (status) => h(
                "span",
                { style: { ...styles.pill, color: statusColor(status) } },
                `${statusLabel2(status)}: ${Number(summary2[status] ?? 0)}`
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
          report?.at ? h("div", { style: { ...styles.note, ...styles.mono, marginTop: 6 } }, `${t("rulesetLast")}: ${new Date(report.at).toLocaleString(portuguese ? "pt-BR" : "en")}`) : null,
          rulesetError ? h("div", { style: { ...styles.error, marginTop: 8 } }, rulesetError) : null,
          rulesetMessage ? h("div", { style: { ...styles.banner, marginTop: 8 } }, rulesetMessage) : null,
          rows2.length > 0 ? h(
            "button",
            { type: "button", style: { ...styles.button, ...styles.buttonSmall, marginTop: 8 }, onClick: () => setRulesetOpen((value) => !value) },
            rulesetOpen ? t("rulesetHide") : t("rulesetDetails")
          ) : null,
          rulesetOpen && rows2.length > 0 ? h(
            "div",
            { style: { maxHeight: 360, overflow: "auto", marginTop: 8 } },
            rows2.map(
              (row) => h(
                "div",
                { key: row.id, style: { ...styles.detail, marginBottom: 6 } },
                h(
                  "div",
                  { style: { display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" } },
                  h("strong", { style: { fontWeight: 500 } }, row.title || row.id),
                  h("span", { style: { ...styles.pill, color: statusColor(row.status) } }, statusLabel2(row.status))
                ),
                h(
                  "div",
                  { style: { ...styles.note, ...styles.mono, wordBreak: "break-word" } },
                  `${row.id} \xB7 ${Number(row.hits ?? 0)}/${Number(row.base ?? 0)} \xB7 ${rowDetail(row)}`
                )
              )
            )
          ) : null,
          ruleset.available && rows2.length === 0 ? h("p", { style: styles.note }, t("rulesetNoRules")) : null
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
            h("button", { type: "button", style: styles.button, onClick: () => setConsolidateOpen(false) }, t("consolidateClose"))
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
                  "button",
                  {
                    type: "button",
                    style: { ...styles.button, ...styles.buttonPrimary },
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
            modeControl(t, currentMode, applyMode, modeSaved),
            languageControl(t, summary, language, applyLanguage, languageSaved),
            h(
              "button",
              {
                type: "button",
                style: styles.button,
                onClick: () => {
                  if (typeof openSettings !== "function" || openSettings() !== true) setError(t("settingsUnavailable"));
                }
              },
              t("pluginSettings")
            ),
            h("button", { type: "button", style: styles.button, onClick: load }, t("refresh"))
          )
        ),
        error === void 0 ? null : h(
          "div",
          { style: styles.error },
          h("strong", null, t("errorTitle")),
          h("p", { style: { margin: "4px 0 0" } }, error),
          h("button", { type: "button", style: { ...styles.button, marginTop: 8 }, onClick: load }, t("retry"))
        ),
        stats === void 0 ? null : judgeSection(),
        rulesetSection(),
        stats === void 0 ? null : h("div", { style: styles.meters }, ...meterCards),
        tab !== "promotions" || agentMode || approved.length === 0 ? null : h(
          "div",
          { style: styles.banner },
          `${t("approvedBanner")} ${approved.map((row) => row.id).join(", ")}`
        ),
        h(
          "div",
          { style: styles.tabs, role: "tablist" },
          tabButton("entries", t("entries"), stats?.entriesTotal ?? stats?.total ?? 0),
          tabButton("promotions", t("promotions"), stats?.promotions?.total ?? 0),
          !agentMode && awaitingCount > 0 ? tabButton("awaiting", t("awaiting"), awaitingCount) : null
        ),
        tab === "entries" ? h(
          "div",
          { style: styles.filters },
          h("input", {
            style: filterInput,
            placeholder: t("searchPlaceholder"),
            value: filter.q,
            onChange: (event) => updateFilter({ q: event.target.value }),
            "aria-label": t("search")
          }),
          select(filterInput, [
            ["", t("allTypes")],
            ...["correction", "knowledge-gap", "best-practice", "capability-gap", "environment", "tool-error"].map((value) => [value, typeLabel(value)])
          ], filter.type, (value) => updateFilter({ type: value }), t("type")),
          select(filterInput, [
            ["", t("allMemories")],
            ...["lesson", "directive", "failure", "profile"].map((value) => [value, memoryLabel(value)])
          ], filter.memory, (value) => updateFilter({ memory: value }), t("memory")),
          select(filterInput, [
            ["", t("allStatuses")],
            ...["pending", "approved", "resolved", "promoted", "wont-fix"].map((value) => [value, statusLabel(value)])
          ], filter.status, (value) => updateFilter({ status: value }), t("status")),
          select(filterInput, [
            ["", t("judgeAllVerdicts")],
            ...["promote", "keep", "deny", "needs-evidence"].map((value) => [value, judgementLabel(value)])
          ], filter.judgement, (value) => updateFilter({ judgement: value }), t("judgeVerdict"))
        ) : tab === "promotions" ? h(
          "div",
          { style: styles.filters },
          h("input", {
            style: filterInput,
            placeholder: t("searchPlaceholder"),
            value: filter.q,
            onChange: (event) => updateFilter({ q: event.target.value }),
            "aria-label": t("search")
          }),
          select(filterInput, [
            ["", t("allStates")],
            ...["pending", "proposed", "approved", "applied", "rejected", "verified"].map((value) => [value, statusLabel(value)])
          ], filter.state, (value) => updateFilter({ state: value }), t("status")),
          select(filterInput, [
            ["", t("allPromotionVerdicts")],
            ...["helped", "neutral", "hurt"].map((value) => [value, verdictLabel(value)])
          ], filter.verdict, (value) => updateFilter({ verdict: value }), t("verdict")),
          h(
            "label",
            { style: { ...styles.note, display: "flex", alignItems: "center", gap: 6, margin: 0 } },
            h("input", { type: "checkbox", checked: filter.due === true, onChange: (event) => updateFilter({ due: event.target.checked }) }),
            t("dueOnly")
          )
        ) : null,
        tab === "entries" ? h(
          "div",
          { style: { display: "flex", justifyContent: "flex-end", marginBottom: 8 } },
          h(
            "button",
            { type: "button", style: { ...styles.button, ...narrow ? { width: "100%" } : {} }, onClick: openConsolidate },
            t("consolidateButton")
          )
        ) : null,
        tab === "entries" && consolidateOpen ? consolidateSection() : null,
        tab === "entries" ? entries.length === 0 ? h("p", { style: styles.note }, filter.q.length > 0 || filter.type.length > 0 || filter.memory.length > 0 || filter.status.length > 0 || filter.judgement.length > 0 ? t("emptyFiltered") : t("empty")) : h(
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
                        h("label", { style: styles.label }, t("status")),
                        select(
                          styles.input,
                          ["pending", "approved", "resolved", "promoted", "wont-fix"].map((value) => [value, value]),
                          draft.status,
                          (value) => setDraft({ ...draft, status: value })
                        ),
                        h("label", { style: styles.label }, t("priority")),
                        select(
                          styles.input,
                          ["low", "medium", "high", "critical"].map((value) => [value, value]),
                          draft.priority,
                          (value) => setDraft({ ...draft, priority: value })
                        ),
                        h("label", { style: styles.label }, t("memory")),
                        select(
                          styles.input,
                          ["lesson", "directive", "failure", "profile"].map((value) => [value, memoryLabel(value)]),
                          draft.memory,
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
                        h("button", { type: "button", style: styles.button, onClick: () => save(row.id) }, t("save")),
                        h(
                          "button",
                          {
                            type: "button",
                            style: styles.button,
                            disabled: judgeBusy,
                            onClick: () => runJudge([row.id])
                          },
                          t("judgeThis")
                        ),
                        h(
                          "button",
                          {
                            type: "button",
                            style: { ...styles.button, ...styles.buttonDanger },
                            onClick: () => {
                              if (window.confirm(t("confirmRemove"))) remove(row.id);
                            }
                          },
                          t("remove")
                        ),
                        h(
                          "button",
                          { type: "button", style: styles.button, onClick: () => openRow(row) },
                          t("close")
                        )
                      )
                    )
                  )
                ) : null
              )
            )
          )
        ) : null,
        tab === "entries" ? pagination() : null,
        tab === "promotions" ? h(
          "div",
          { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", ...narrow ? { flexDirection: "column", alignItems: "stretch" } : {} } },
          h("h2", { style: styles.sectionTitle }, t("promotions")),
          stats?.promotions?.total > 0 ? h("button", { type: "button", style: { ...styles.button, ...narrow ? { width: "100%" } : {} }, onClick: openReview }, t("reviewAccepted")) : null
        ) : null,
        tab === "promotions" && reviewOpen ? reviewSection() : null,
        tab === "promotions" && agentMode ? h("p", { style: styles.note }, t("promotionsHint")) : null,
        tab === "promotions" ? promotions.length === 0 ? h("p", { style: styles.note }, t(filter.q || filter.state || filter.verdict || filter.due ? "promotionsEmpty" : agentMode ? "noPromotionsAgent" : "noPromotions")) : h(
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
                    { style: { ...styles.actions, flexWrap: "wrap", marginTop: 6 } },
                    row.state === "pending" || row.state === "proposed" ? h("button", { type: "button", style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, "approve") }, t("approve")) : null,
                    row.state === "pending" || row.state === "proposed" ? h("button", { type: "button", style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, "reject") }, t("reject")) : null,
                    row.state === "applied" ? h("button", { type: "button", style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, "verify", "helped") }, t("verify")) : null
                  ) : null
                ),
                narrow ? null : h(
                  "td",
                  { style: styles.td },
                  row.verdict ? h("span", { style: styles.pill }, verdictLabel(row.verdict)) : null,
                  agentMode ? null : h(
                    "div",
                    { style: { ...styles.actions, flexWrap: "wrap" } },
                    row.state === "pending" || row.state === "proposed" ? h("button", { type: "button", style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, "approve") }, t("approve")) : null,
                    row.state === "pending" || row.state === "proposed" ? h("button", { type: "button", style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, "reject") }, t("reject")) : null,
                    row.state === "applied" ? h("button", { type: "button", style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, "verify", "helped") }, t("verify")) : null
                  )
                )
              )
            )
          )
        ) : null,
        tab === "promotions" ? pagination() : null,
        tab === "awaiting" ? awaitingView() : null,
        h("p", { style: styles.note }, t("privacy")),
        h("p", { style: styles.note }, t("footer"))
      );
    }
    function meter(label, value, options = {}) {
      const active = options.active === true;
      return h(
        "button",
        {
          type: "button",
          style: {
            ...styles.meter,
            ...active ? styles.meterActive : null,
            textAlign: "left",
            cursor: "pointer",
            color: "inherit",
            fontFamily: "inherit"
          },
          "aria-pressed": active,
          onClick: options.onClick
        },
        h("div", { style: styles.meterLabel }, label),
        h("div", { style: styles.meterValue }, String(value ?? 0))
      );
    }
    return Panel;
  }

  // client/src/settings.js
  function createSettings({ React, h }) {
    const { select, languageControl, modeControl } = createShared(h);
    function PluginSettings() {
      const [summary, setSummary] = React.useState(void 0);
      const [draft, setDraft] = React.useState(void 0);
      const [loading, setLoading] = React.useState(true);
      const [saved, setSaved] = React.useState(false);
      const [error, setError] = React.useState(void 0);
      const language = draft?.language ?? summary?.config?.language ?? "en";
      const portuguese = /^pt(-|$)/i.test(String(language));
      const t = (key, vars) => translate(portuguese ? ptBR : en, key, vars);
      const load = React.useCallback(async () => {
        setError(void 0);
        try {
          const response = await fetch(`${BASE}/summary`, { headers: { accept: "application/json" } });
          if (!response.ok) throw new Error(`http ${response.status}`);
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
          if (!response.ok) throw new Error(payload?.error?.message ?? `http ${response.status}`);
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
      function toggle(key, field2, value) {
        setSection(key, { ...section(key), [field2]: value });
      }
      function number(key, field2, value, commit = false) {
        const next = { ...section(key), [field2]: value };
        setDraft((current) => ({ ...current, [key]: next }));
        if (commit) persist({ [key]: next });
      }
      if (loading || draft === void 0) {
        return h("p", { style: styles.note }, t("settingsLoading"));
      }
      const languages = Array.isArray(summary?.config?.languages) && summary.config.languages.length > 0 ? summary.config.languages : ["en", "pt-BR", "es", "fr", "de", "it", "ja", "zh-CN"];
      const recall = section("recall");
      const review = section("review");
      const capture = section("capture");
      const promotion = section("promotion");
      const autoResolve = section("autoResolve");
      const judge = section("judge");
      const consolidate = section("consolidate");
      const scoped = section("scoped");
      const ruleset = section("ruleset");
      const card = (title, children) => h(
        "div",
        { style: { ...styles.detail, marginBottom: 12 } },
        h("h3", { style: { ...styles.judgeSubtitle, margin: "0 0 6px" } }, title),
        ...children
      );
      const toggleRow = (label, checked, onChange) => h(
        "label",
        { style: { display: "flex", alignItems: "center", gap: 8, margin: "7px 0", fontSize: 12.5 } },
        h("input", { type: "checkbox", checked, onChange: (event) => onChange(event.target.checked) }),
        h("span", null, label)
      );
      const numberRow = (label, value, min, max, onChange, onCommit) => h(
        "label",
        { style: styles.field },
        h("span", { style: styles.label }, label),
        h("input", {
          type: "number",
          min,
          max,
          style: { ...styles.input, minWidth: 120, width: 150 },
          value: value ?? "",
          onChange: (event) => onChange(Number(event.target.value)),
          onBlur: (event) => onCommit(Number(event.target.value))
        })
      );
      return h(
        "div",
        { style: { padding: "4px 0 24px", maxWidth: 760 }, "data-self-improvement-settings": true },
        h("h2", { style: { ...styles.sectionTitle, margin: "0 0 4px" } }, t("settingsTitle")),
        h("p", { style: { ...styles.note, marginTop: 0 } }, t("settingsIntro")),
        error ? h("div", { style: { ...styles.error, marginBottom: 10 } }, error) : null,
        saved ? h("div", { style: { ...styles.banner, marginBottom: 10 } }, t("settingsSaved")) : null,
        card(t("settingsAssistant"), [
          h(
            "label",
            { style: styles.field },
            h("span", { style: styles.label }, t("language")),
            select(styles.input, languages.map((code) => [code, code]), language, (value) => setTop("language", value))
          ),
          h(
            "label",
            { style: styles.field },
            h("span", { style: styles.label }, t("mode")),
            select(
              styles.input,
              [
                ["agent", t("modeAgent")],
                ["manual", t("modeManual")]
              ],
              promotion.mode ?? "manual",
              (value) => setSection("promotion", { ...promotion, mode: value })
            )
          )
        ]),
        card(t("settingsMemory"), [
          toggleRow(t("settingsRecall"), recall.enabled !== false, (value) => toggle("recall", "enabled", value)),
          numberRow(t("settingsRecallItems"), recall.maxItems ?? 2, 1, 5, (value) => number("recall", "maxItems", value), (value) => number("recall", "maxItems", value, true)),
          toggleRow(t("settingsReview"), review.enabled !== false, (value) => toggle("review", "enabled", value)),
          toggleRow(t("settingsReviewAuto"), review.autoApply !== false, (value) => toggle("review", "autoApply", value)),
          toggleRow(t("settingsReviewDue"), review.notifyDue !== false, (value) => toggle("review", "notifyDue", value)),
          numberRow(t("settingsReviewBatch"), review.maxPerRun ?? 5, 1, 20, (value) => number("review", "maxPerRun", value), (value) => number("review", "maxPerRun", value, true))
        ]),
        card(t("settingsCapture"), [
          toggleRow(t("settingsCaptureEnabled"), capture.enabled !== false, (value) => toggle("capture", "enabled", value)),
          toggleRow(t("settingsCaptureNudge"), capture.nudge !== false, (value) => toggle("capture", "nudge", value)),
          toggleRow(t("settingsSkipInstructions"), capture.skipAgentInstructions !== false, (value) => toggle("capture", "skipAgentInstructions", value)),
          numberRow(t("settingsRepeat"), capture.repeatThreshold ?? 2, 2, 10, (value) => number("capture", "repeatThreshold", value), (value) => number("capture", "repeatThreshold", value, true))
        ]),
        card(t("settingsPromotion"), [
          toggleRow(t("settingsAutoApply"), promotion.autoApply === true, (value) => toggle("promotion", "autoApply", value)),
          toggleRow(t("settingsAutoResolve"), autoResolve.enabled === true, (value) => toggle("autoResolve", "enabled", value))
        ]),
        card(t("settingsJudge"), [
          toggleRow(t("settingsJudgeEnabled"), judge.enabled !== false, (value) => toggle("judge", "enabled", value)),
          numberRow(t("settingsJudgeBatch"), judge.maxEntriesPerRun ?? 5, 1, 20, (value) => number("judge", "maxEntriesPerRun", value), (value) => number("judge", "maxEntriesPerRun", value, true))
        ]),
        card(t("settingsRuleset"), [
          toggleRow(t("settingsRulesetEnabled"), ruleset.enabled !== false, (value) => toggle("ruleset", "enabled", value)),
          toggleRow(t("settingsRulesetAutoExport"), ruleset.autoExport !== false, (value) => toggle("ruleset", "autoExport", value)),
          toggleRow(t("settingsRulesetOnlyChecked"), ruleset.exportOnlyChecked !== false, (value) => toggle("ruleset", "exportOnlyChecked", value)),
          toggleRow(t("settingsRulesetRemind"), ruleset.remindAfterChange !== false, (value) => toggle("ruleset", "remindAfterChange", value))
        ]),
        card(t("settingsScoped"), [
          toggleRow(t("settingsScopedEnabled"), scoped.enabled !== false, (value) => toggle("scoped", "enabled", value)),
          numberRow(t("settingsScopedRules"), scoped.maxRules ?? 3, 1, 5, (value) => number("scoped", "maxRules", value), (value) => number("scoped", "maxRules", value, true)),
          numberRow(t("settingsScopedChars"), scoped.maxChars ?? 1200, 200, 3e3, (value) => number("scoped", "maxChars", value), (value) => number("scoped", "maxChars", value, true))
        ]),
        card(t("settingsConsolidate"), [
          numberRow(t("settingsThreshold"), consolidate.threshold ?? 0.55, 0.3, 0.95, (value) => number("consolidate", "threshold", value), (value) => number("consolidate", "threshold", value, true)),
          numberRow(t("settingsClusters"), consolidate.maxClusters ?? 20, 1, 50, (value) => number("consolidate", "maxClusters", value), (value) => number("consolidate", "maxClusters", value, true))
        ]),
        card(t("settingsInfo"), [
          h("p", { style: { ...styles.note, marginTop: 0 } }, `${t("settingsStore")}: ${summary?.stats?.dir ?? summary?.config?.dataDir ?? "\u2014"}`),
          h("p", { style: styles.note }, `${t("settingsVersion")}: ${summary?.version ?? "\u2014"}`),
          h("p", { style: { ...styles.note, marginTop: 0 } }, t("settingsProfile"))
        ])
      );
    }
    return PluginSettings;
  }

  // client/src/index.js
  window.__ModuleLoader__.load({
    id: "dsh-self-improvement",
    factory(require2) {
      const React = require2("react");
      const h = React.createElement;
      const Panel = createPanel({ React, h });
      const PluginSettings = createSettings({ React, h });
      function Icon() {
        return h(
          "svg",
          { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" },
          h("path", { d: "M12 3a5 5 0 0 0-5 5v1.2A4 4 0 0 0 5 13a4 4 0 0 0 1.4 3A3.5 3.5 0 0 0 9 21h3" }),
          h("path", { d: "M12 3a5 5 0 0 1 5 5v1.2A4 4 0 0 1 19 13a4 4 0 0 1-1.4 3A3.5 3.5 0 0 1 15 21h-3" }),
          h("path", { d: "M9 9.5h6M9 14h6" })
        );
      }
      function openBundleSettings(ctx) {
        try {
          const navigation = ctx && typeof ctx.get === "function" ? ctx.get("pluginNavigation") : void 0;
          if (navigation && typeof navigation.openBundle === "function") {
            navigation.openBundle(PACKAGE_NAME);
            let tries = 0;
            const find = () => {
              const element = document.querySelector("[data-self-improvement-settings]");
              if (element !== null) {
                element.scrollIntoView({ behavior: "smooth", block: "start" });
                return;
              }
              tries += 1;
              if (tries < 20) setTimeout(find, 150);
            };
            setTimeout(find, 350);
            return true;
          }
        } catch {
        }
        return false;
      }
      function apply(ctx, config) {
        const t = ctx.locale.bind(NS);
        if (/^pt(-|$)/i.test(String(config?.language ?? "en"))) sidebar.label = ptBR.panel;
        ctx.effect(() => ctx.locale.register(NS, { en, "pt-BR": ptBR }), "self-improvement: dictionaries");
        ctx.slots.inject(
          "sidebar.panellist",
          () => ctx.slots.register(
            {
              name: "sidebar.panellist",
              id: PANEL_ID,
              order: 26,
              locale: NS,
              label: () => sidebar.label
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
            (props) => h(PluginSettings, { ...props ?? {}, ctx })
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
                t,
                refreshSeconds: Number(config?.panel?.refreshSeconds) || 30,
                openSettings: () => openBundleSettings(ctx)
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
