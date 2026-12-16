@AGENTS.md

# Agenda por voz (worker interno)

O subsistema de notas (`/admin/notas` + `/api/notas`) tem um worker interno que
substitui a antiga automação externa (Claude Cowork + Reclaim + Toki):

- `src/lib/interprete.ts` — Gemini (JSON mode) transforma a nota ditada em ação
  estruturada. Datas relativas resolvem pelo `createdAt` DA NOTA, nunca pela
  hora da execução. Não relaxar as regras do prompt: cada uma veio de erro real.
- `src/lib/google-calendar.ts` — Google Calendar via service account (JWT
  assinado com o `jose`; sem dependência nova). Envs: `GOOGLE_SA_EMAIL`,
  `GOOGLE_SA_PRIVATE_KEY_B64`, `GOOGLE_CALENDAR_ID`. Sem elas o worker fica
  inerte e o site se comporta como antes (fila pendente pro Cowork).
- `src/lib/agenda-worker.ts` — pipeline: interpretar → guardas em código
  (horário no passado NUNCA escorrega de dia → "aguardando"; dedup por adoção
  de evento; só marca "processado" depois de reler o evento no Google) →
  3 tentativas → "erro" com aviso. A fila nunca para em silêncio.
- `src/lib/discador.ts` — avisa 15 min antes de evento com `ligar`. Canal
  preferido: Pushover em prioridade emergência (`PUSHOVER_TOKEN` +
  `PUSHOVER_USER`), que repete até ser confirmado e fura o silencioso.
  Alternativa: ligação Twilio (`TWILIO_ACCOUNT_SID/AUTH_TOKEN/FROM` +
  `DISCADOR_PARA`). Dormante sem envs; enquanto dormante, o sufixo
  " - Me Ligue" no título mantém o Toki funcionando.
- `src/lib/agenda-cron.ts` + `src/instrumentation.ts` — setInterval no processo
  (container único): fila 5/5 min, discador 1/1 min. Notas novas também
  disparam a fila na hora via `after()` na rota.
- Estados da nota: `pendente` → `processado`; `aguardando` (precisa do dono;
  reabrir = tentar de novo) e `erro` (3 falhas técnicas). Cair em
  aguardando/erro dispara Pushover normal na hora. O painel pode CORRIGIR o
  texto de uma nota (PATCH com `{text}`, só com sessão — chave não reescreve
  texto), o que a devolve pra fila zerada (limpa interpretação e evento).
- Bancada dev: `GET /api/notas/teste-interpretacao?texto=...&criadaEm=...`
  (404 em produção).
- `src/lib/rotina.ts` — resumo matinal (7h, com clima via Open-Meteo
  CLIMA_LAT/LON default Palmas-TO, e sequência de hábitos âncora), resumo da
  VÉSPERA (21h, só quando amanhã tem evento ou há nota em atenção) e revisão
  semanal (domingo 20h, com lições de curso concluídas na semana + progresso
  do TripleTen) via Pushover, estado em /data/rotina.json. Disparo manual:
  `GET /api/rotina/testar?tipo=resumo|vespera|revisao&key=NOTES_KEY`
  (&seco=1 monta sem enviar).
- Mordomo 2.0 (30/08): o interpretador retorna {itens:[...]} — nota com vários
  compromissos é DIVIDIDA em notas-filhas com interpretação pré-cacheada; ação
  nova "consultar" ("o que tenho amanhã?") responde a agenda via Pushover;
  antecedenciaMin por evento ("me ligue 1h antes"=60, lembrete relativo=0;
  padrão 15 no discador, com tolerância de 30 min pós-janela); sucesso gera
  confirmação silenciosa (prioridade -1 "✓ Na agenda"); o worker usa o Claude
  da assinatura quando ativo, Gemini como reserva. Progresso de lição do LMS
  agora grava completedAt (base da linha de bootcamp na revisão). Página Hoje
  tem ditado por voz embutido.
- `/admin/hoje` — página do dia: agenda (Google), notas em atenção com
  "tentar de novo", hábitos com toggle (API do tracker), botão de ditar.
- Compatibilidade: os endpoints do Cowork (GET com `?key=`, mutação via GET em
  `/processar`) continuam intactos DE PROPÓSITO durante a transição. Não
  remover sem confirmar que a automação externa foi desligada.

# Assistente de IA (reforma da auditoria 2026-08-30)

- lms.ts e chat-history.ts agora usam o json-store (lock + atômico) e uma
  IDENTIDADE FIXA ("aluno") — o cookie anônimo lms_session foi aposentado
  (proxy não o emite mais); a primeira leitura migra e funde os dados das
  sessões antigas automaticamente.
- Chat do tutor: servidor é a única fonte do histórico; só as últimas 12
  mensagens vão pro Gemini; resposta é STREAMING (streamGenerateContent/SSE →
  text/plain); DELETE ?threadKey= limpa a thread; erros usam mapearErroGemini
  (429 = cota diária, mensagem honesta).
- Quiz: resultados persistidos em lms-quiz-results.json (últimas 20 tentativas
  por lição) via /api/assistente/quiz/resultados; página do curso mostra o
  desempenho; a rota do quiz usa getLessonWithCustom (lição personalizada com
  conteúdo também tem quiz).
- Lição personalizada tem editor de conteúdo (PATCH /api/assistente/lessons).
- Cursos padrão do catálogo podem ser OCULTADOS (não apagados): DELETE em
  curso padrão grava em lms-cursos-ocultos.json; restauração via
  POST /api/assistente/courses/restaurar (botão na página do Assistente).
- Motor do Assistente (`lib/claude-cli.ts`): quando CLAUDE_CODE_OAUTH_TOKEN
  (ou CLAUDE_ASSISTENTE=1 em dev) existe, tutor/quiz/criar-curso usam a
  ASSINATURA pessoal do Claude via `claude -p` headless (prompt por STDIN,
  nada de conteúdo do usuário em argv), com fallback automático pro Gemini.
  SÓ o Assistente — a agenda continua no Gemini. Uso pessoal: se o site
  servir terceiros um dia, migrar pra Claude API. O Dockerfile instala o CLI
  no estágio runner.

# Endurecimento (auditoria 2026-08-30)

- `src/proxy.ts` substitui o middleware deprecado do Next 16 (mesma lógica);
  `LMS_SESSION_COOKIE`/`DAILY_LOG_PATH` moraram para `lib/session.ts`.
- Login com freio de força bruta em memória (5 falhas → bloqueio exponencial
  até 15 min por IP). `SESSION_SECRET` ausente em produção derruba a sessão
  com erro em vez de usar o fallback de dev.
- `poweredByHeader: false`; headers de segurança (HSTS etc.) no Caddyfile da
  EC2. Manifest PWA: instalar o site na tela de início abre `/admin/hoje` em
  tela cheia.
- Backup do /data: cron diário na EC2 (`/etc/cron.daily/backup-app-data`)
  guarda 14 dias de tar.gz em /opt/backups — proteção contra corrupção e
  exclusão acidental; ainda não cobre perda da instância (S3 pendente de IAM).

# Treino vocal pelo celular (02/12/2026)

- `/admin/treino` repassa o painel de treino vocal que roda no PC do Murilo
  (`Documents/Claude/Projetos/treino-vocal`, 127.0.0.1:8791). Nada do painel é
  copiado para cá: a página, o JS e a API vêm do PC a cada pedido.
- `src/lib/treino-ponte.ts`: fila em MEMÓRIA. O programa
  `Documents/Claude/murilovaliati/ponte-treino/ponte.py` (no PC) consulta
  `GET /api/treino/ponte` (long-poll, NOTES_KEY) e responde em
  `POST /api/treino/ponte/{id}`. Nenhuma porta aberta no PC.
- Privacidade (autorizado pelo Murilo em 02/12/2026): a gravação dele passa
  pelo servidor, nunca é gravada em disco e sai da memória quando o PC a
  recebe. Áudio do professor NÃO passa: `/api/arquivos/*` e
  `/api/musicas/{id}/audio` estão fora da lista `PERMITIDOS` (no celular o
  original toca como silêncio e a importação é recusada). Não ampliar a lista
  sem autorização dele. `POST /api/diagnostico` (teste de microfone, só a
  voz dele) entrou em 03/12/2026 sob a mesma autorização das tentativas. Em 10/12/2026 ele liberou também
  `GET /api/musicas/{id}/frases`, `POST /api/frases/{id}/nota` e
  `DELETE /api/tentativas/{id}` (apagar uma gravação dele).
- Limites: a consulta (?...) é repassada inteira; corpo até 10 MB (padrão do
  proxy do Next); prazo de 120 s por pedido.

# Guarda-roupa (15/12/2026, fase 1a)

- `/admin/guarda-roupa` (privado, atrás do proxy): acervo, nova peça, ficha da
  peça, perfil (medidas com HISTÓRICO: mudança vira linha nova, nunca
  sobrescreve) e ajustes (importar dados.json, exportar ZIP, apagar tudo
  com "APAGAR"). Plano e decisões: `docs/guarda-roupa/PROPOSTA.md` e
  `MOTORES-IA.md`.
- Dados em `/data/guarda-roupa/*.json` via json-store; fotos em
  `/data/guarda-roupa/fotos`, servidas SÓ por
  `/api/admin/guarda-roupa/fotos/[arquivo]` (proxy + checagem de sessão na
  própria rota). NUNCA usar `/api/uploads` (é pública, cache de 1 ano).
- O navegador reduz e re-codifica a foto antes do upload (apaga EXIF/GPS).
- Cada campo inferível guarda `origem` (eu/etiqueta/ia/loja). Valor "ia" só
  vira "eu" quando o Murilo confirma (fase 1b).
- Compra agrupada (`Compra` com vários itens e um total): NUNCA ratear o
  valor entre as peças; preço individual fica vazio.
- Repositório PÚBLICO: dados pessoais (medidas, inventário, preços) nunca
  entram no código. O cadastro inicial fica fora do Git, em
  `murilovaliati/guarda-roupa-privado/`, e entra por Ajustes → Importar.
- Motor de IA: Gemini Flash, aprovado em 15/12/2026
  (`docs/guarda-roupa/DECISAO-MOTOR.md`). Interface única em
  `src/lib/guarda-roupa/ia/motor.ts`; adaptador em `ia/gemini.ts`.
- Fase 1b (cadastro por foto): botão "Preencher com IA" na ficha. A IA só
  SUGERE (origem "ia" ou "etiqueta"); "Está tudo certo" converte ia → eu.
  Travas no servidor: só liga com `GUARDA_ROUPA_IA_PAGO=1` (chave de projeto
  COM faturamento: no gratuito o Google treina com as fotos) e
  `GUARDA_ROUPA_GEMINI_KEY` (chave própria, separada da agenda). Modelo fixo
  `GUARDA_ROUPA_GEMINI_MODELO` (padrão gemini-3.8-flash). Teto mensal
  `GUARDA_ROUPA_IA_TETO_USD` (padrão 2) contado em `/data/guarda-roupa/ia-uso.json`;
  no teto recusa, sem trocar de provedor. Nada de prompt/foto em log.
  ~US$ 0,005 por leitura (foto + etiqueta).
- Nunca usar "Grounding with Google Search" para achar produtos (termos
  proíbem coleta automática de links).
