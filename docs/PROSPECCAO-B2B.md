# Prospecção B2B — Operação Serverless

Módulo de prospecção do painel `/bc-core`. O catálogo de sistemas é dinâmico
(tabela `ProspeccaoSistema`, não enum), e toda a operação roda em **Vercel +
Supabase PostgreSQL + Upstash QStash + gateway externo de WhatsApp**. Não existe
VPS dedicada, worker permanente nem processo em background próprio.

## Visão geral

```text
Painel /bc-core
   │  POST /api/bc-core/prospeccao/garimpar   (sessão ADMIN + Origin)
   ▼
Supabase PostgreSQL
   │  lead NA_FILA
   ▼
POST /api/bc-core/prospeccao/agendar          (cron diário / painel)
   │  lead AGENDADO + agendadoPara + jitter
   ▼
Upstash QStash  ── dedupe prospeccao:<leadId>:initial ──►  POST /disparar
   │                                                        │
   └── fallback: cron GET /disparar a cada 5 min            ├── Gemini (SDR)
                                                            ├── blacklist + janela
                                                            └── gateway de WhatsApp

Gateway de WhatsApp ── webhook ──► POST /api/webhooks/prospeccao-whatsapp
                                      ├── opt-out → blacklist
                                      ├── resposta da IA (máx. 3/dia)
                                      └── intenção comercial → handoff + alerta
```

Princípios:

1. **Banco como fonte da verdade.** Leads, mensagens, blacklist e agenda vivem
   no PostgreSQL. O QStash é transporte, não estado.
2. **Sem outbox dedicado.** O lead é marcado `AGENDADO` com `agendadoPara` e o
   job é publicado em seguida. Se a publicação falhar, o lead continua
   `AGENDADO` e o cron de `/disparar` o processa quando vencer.
3. **Idempotência em todas as bordas.** Dedupe no QStash, unique constraint em
   `ProspeccaoMensagem.idempotencyKey` e reserva condicional de slot.
4. **Falha explícita.** Nenhum erro de banco, gateway ou provedor de busca é
   convertido em sucesso fictício.

## Rotas

Todas as rotas são `force-dynamic`, `runtime = "nodejs"` e `maxDuration = 60`.

| Rota | Método | Autenticação | Função |
| --- | --- | --- | --- |
| `/api/bc-core/prospeccao/garimpar` | `POST` | Sessão `ADMIN` + `Origin` | Busca e grava leads |
| `/api/bc-core/prospeccao/agendar` | `POST` | Sessão `ADMIN` + `Origin` | Agenda leads `NA_FILA` |
| `/api/bc-core/prospeccao/agendar` | `GET` | Token interno | Cron diário / QStash Schedule |
| `/api/bc-core/prospeccao/disparar` | `POST` | Token interno | Job de um lead (QStash) ou lote |
| `/api/bc-core/prospeccao/disparar` | `GET` | Token interno | Cron de fallback (lote) |
| `/api/webhooks/prospeccao-whatsapp` | `POST` | Segredo do gateway | Recebe mensagens, opt-out, respostas e handoff |

### Autenticação

- **Painel:** cookie `bctech_admin_api_session` (`Path=/api/bc-core`), com
  fallback para o cookie de página `bctech_admin_session`. A rota valida
  `Origin` contra `x-forwarded-host`/`host` e responde **403** se divergir.
  Sem sessão: **401** em JSON (nunca redirect).
- **Jobs e cron:** `Authorization: Bearer <token>` ou `x-internal-token`.
  Tokens aceitos: `PROSPECCAO_INTERNAL_TOKEN` e `CRON_SECRET`, comparados com
  `timingSafeEqual` sobre digest SHA-256. Sem nenhum token configurado, a rota
  responde **503**; token inválido responde **401**.
- **Webhook:** `WHATSAPP_WEBHOOK_SECRET` em `x-webhook-token`,
  `Authorization: Bearer` ou `?token=`, também com `timingSafeEqual`. Sem o
  segredo configurado, responde **503**; segredo inválido, **401**. Corpo
  limitado a 1 MiB (**413**).

## Garimpo

`POST /api/bc-core/prospeccao/garimpar`

```json
{
  "campanhaId": "cm...",
  "fonte": "GOOGLE_MAPS",
  "uf": "SP",
  "cnae": "9491000",
  "cnpjs": ["12345678000199"]
}
```

- `campanhaId` e `fonte` são obrigatórios (`GOOGLE_MAPS` ou
  `RECEITA_FEDERAL`).
- `uf`, `cnae` e `cnpjs` são opcionais e dependem da fonte.
- A campanha precisa existir e estar `ATIVA` (404/409).
- Limite de **20 leads por execução** e respeito ao `limiteDiario` da campanha
  (contagem de leads criados no dia em `America/Sao_Paulo`).

### Fonte `GOOGLE_MAPS`

Usa Serper.dev (`https://google.serper.dev/maps`) com consulta em `pt-br`,
região Brasil, montada como `<nichoBusca> em <cidade>`. Extrai apenas dados
públicos: nome, telefone, endereço e site. Exige `SERPER_API_KEY`; erros de
quota/rede viram **502/429**, nunca lista vazia silenciosa.

### Fonte `RECEITA_FEDERAL`

1. Resolve o município no IBGE pelo nome e UF. Sem UF e com mais de um
   resultado, responde **422** (`IBGE_CITY_AMBIGUOUS`).
2. Com `CNPJ_WS_API_TOKEN`, pesquisa o CNPJ.ws comercial por CNAE + município,
   situação `Ativa` e janela de abertura (`PROSPECCAO_DIAS_ABERTURA`, padrão
   180 dias).
3. Sem o token, a BrasilAPI não faz busca por município/CNAE; a rota exige uma
   lista explícita de `cnpjs` (**422** sem ela).
4. Enriquece cada CNPJ pela BrasilAPI (`/api/cnpj/v1/{cnpj}`), com concorrência
   5, filtrando situação `ATIVA`, data de abertura e dados mínimos de contato.
   `404`, `429`, timeout e `5xx` são contabilizados em `ignorados.enriquecimento`.

O CNAE pode ser informado no corpo. Sem ele, o módulo infere pelo nicho da
campanha (igrejas → `9491000`; clínicas → `8630504`; materiais de construção →
`4744099`; moda → `4781400`).

### Normalização e deduplicação

- Telefone sempre normalizado para `55DDDNUMERO` (E.164 sem `+`).
- Duplicados no lote, no banco (`telefone @unique`) e na blacklist são
  contabilizados em `ignorados`.
- `createMany({ skipDuplicates: true })` cobre corrida entre execuções.
- Cada lead recebe `ganchoAbordagem` determinístico (`buildGancho`) e status
  `NA_FILA`.

### Checagem no gateway

Se `WHATSAPP_GATEWAY_URL` estiver configurada, os telefones são validados no
gateway antes da gravação (concorrência 3, timeout de 8 s). Qualquer falha de
rede, HTTP ou payload **aborta o garimpo com 502** (fail closed). Números
inexistentes são omitidos e contados em `ignorados.gateway`.

Sem gateway configurado, os leads são gravados com `gatewayValidado: false` —
útil apenas para testes locais; a resposta deixa isso explícito.

### Resposta

```json
{
  "ok": true,
  "fonte": "GOOGLE_MAPS",
  "campanha": { "id": "cm...", "nome": "Igrejas SP" },
  "sistema": { "id": "cm...", "nome": "Atos Office", "slug": "atos-office" },
  "encontrados": 20,
  "salvos": 12,
  "ignorados": {
    "semTelefone": 3,
    "telefoneInvalido": 1,
    "duplicados": 2,
    "blacklist": 0,
    "gateway": 2,
    "limiteDiario": 0,
    "enriquecimento": 0
  },
  "gatewayValidado": true,
  "leads": [{ "id": "cm...", "nomeEmpresa": "Igreja X", "telefone": "5511..." }]
}
```

## Agendamento

`POST /api/bc-core/prospeccao/agendar` (painel) ou
`GET /api/bc-core/prospeccao/agendar` (cron/job).

Regras:

- Campanhas `ATIVA` cujo sistema também está ativo.
- Leads `NA_FILA` em ordem de criação.
- **Jitter de 8 a 16 minutos** calculado no servidor com `crypto.randomInt`.
- Janela **segunda a sexta, 08:30–17:30** em `America/Sao_Paulo`.
- Sábado, domingo e datas em `PROSPECCAO_FERIADOS` ficam fora da janela.
- Se o slot cair fora da janela, vai para 08:30 do próximo dia útil + novo
  jitter.
- Limite diário por campanha considera leads já com `agendadoPara` ou
  `ultimaInteracao` no dia.
- Horizonte de **7 dias**; o que não couber permanece `NA_FILA`.
- Máximo de **50 agendamentos por execução**.
- Reserva atômica: `updateMany` com `status = NA_FILA`; se outro processo
  reservou, o lead é pulado.
- Após agendar, publica um job por lead no QStash com
  `notBefore = agendadoPara`, `retries = 3` e dedupe
  `prospeccao:<leadId>:initial`.

Resposta inclui `leadsAgendados`, `porDia`, `jobsPublicados`, `jobsFalhos`,
`modoJobs` (`qstash` ou `cron`), `dryRun`, `skips` e um `motivo` quando o
QStash não está configurado.

## Disparo

`POST /api/bc-core/prospeccao/disparar` com `{ "leadId": "cm..." }` processa um
único job. Corpo vazio processa até **5 leads vencidos** (modo cron). `GET`
sempre processa o lote vencido.

Revalidações antes de qualquer envio:

1. Lead existe e está `AGENDADO` com `agendadoPara <= agora` (tolerância de
   60 s).
2. Campanha `ATIVA` e sistema ativo.
3. `modoAtendimento = IA`; `HUMANO` não recebe mensagem da IA.
4. `pausadoAte` no futuro reagenda o lead e não envia.
5. Janela comercial válida; fora dela o lead é reagendado.
6. Blacklist global consultada por telefone; se bloqueado, o lead vira
   `BLACKLIST`.
7. Idempotência: se já existe mensagem com `initial:<leadId>`, o lead é marcado
   `ABORDADO` e nada é reenviado.

Fluxo de envio:

```text
gera mensagem (Gemini ou fallback)
→ grava ProspeccaoMensagem (idempotencyKey unique)
→ chama o gateway (timeout 10 s)
→ falha: remove o placeholder e responde 500 (QStash tenta de novo)
→ sucesso: grava messageIdExterno e marca lead ABORDADO
```

O lead **não** é marcado `ABORDADO` em falha de gateway. O placeholder remove a
mensagem para que o retry não encontre histórico falso.

### Ciclo de vida do lead

```text
NA_FILA → AGENDADO → ABORDADO → EM_CONVERSA → QUENTE_PROPOSTA
                    ├── BLACKLIST
                    └── DESCARTADO
```

`AGENDADO` também pode voltar para si mesmo quando o disparo é reagendado por
janela, pausa humana ou limite.

## Webhook de entrada

`POST /api/webhooks/prospeccao-whatsapp`

O payload é normalizado por `webhook-payload.ts`, que aceita **WPPConnect**
(`onmessage`, `onmessage_create`, `message`) e **Evolution API**
(`MESSAGES_UPSERT`). A saída é sempre a mesma:

```ts
{
  provedor: "WPPCONNECT" | "EVOLUTION";
  fromMe: boolean;
  telefone: string;      // 55DDDNUMERO
  texto: string | null;  // null para mídia sem legenda
  messageId: string;
  timestamp: Date | null;
}
```

Eventos de grupo, status, broadcast, newsletter e canais são descartados. JIDs
`@lid` só são aceitos quando há um `remoteJidAlt` individual válido.

Fluxo para mensagens recebidas:

1. Lead desconhecido é ignorado — o sistema nunca inicia conversa com número
   fora da base.
2. Deduplica por `messageIdExterno @unique`.
3. Detecta opt-out por frases fortes ("sair", "parar", "não quero mais",
   "descadastrar", "remover", "cancelar contato") e frases suaves ("não tenho
   interesse"), preservando contraste com intenção positiva.
4. Opt-out grava a blacklist global, marca o lead `BLACKLIST` e encerra.
5. Blacklist existente bloqueia qualquer resposta.
6. `modoAtendimento = HUMANO` ou `pausadoAte` futuro apenas registra a mensagem
   e não responde.
7. Campanha/sistema inativos não recebem resposta.
8. **Limite anti-banimento:** no máximo **3 mensagens da IA por conversa/dia**.
   Ao atingir, a conversa é pausada por 24h e o gestor recebe alerta.
9. **Anti-loop:** mais de 20 mensagens recebidas em 1 hora pausam a IA por 24h.
10. A IA gera a resposta com histórico recente (até 30 mensagens) e fallback
    determinístico.
11. Intenção comercial (`DEMONSTRACAO`, `ORCAMENTO`, `PROPOSTA`) dispara
    handoff: o lead vira `QUENTE_PROPOSTA`, a IA é pausada, uma mensagem avisa
    que o especialista assume e o gestor recebe alerta em
    `GESTOR_WHATSAPP_NUMBER`.

Mensagens `fromMe` que não são eco de uma mensagem recente da IA são tratadas
como intervenção humana: ficam registradas como `HUMANO` e pausam a IA por 24h.
O eco da própria IA é reconhecido por texto nos últimos 3 minutos e apenas
vincula o `messageIdExterno`.

Resposta HTTP: `{ "ok": true, "acao": "..." }` com `respondido`, `ignorado`,
`optout`, `manual`, `handoff` ou `duplicado`.

## QStash

Configuração:

| Variável | Uso |
| --- | --- |
| `QSTASH_TOKEN` | Publicação de jobs |
| `QSTASH_URL` | Base da API (padrão `https://qstash.upstash.io`) |
| `APP_URL` | URL pública do app (fallback: `VERCEL_URL`) |
| `PROSPECCAO_INTERNAL_TOKEN` | Token encaminhado ao destino |
| `CRON_SECRET` | Alternativa aceita pelas rotas GET |

Cada publicação usa:

- destino `POST {APP_URL}/api/bc-core/prospeccao/disparar`;
- `Upstash-Not-Before` em epoch seconds;
- `Upstash-Retries: 3`;
- `Upstash-Deduplication-Id: prospeccao:<leadId>:initial`;
- `Upstash-Forward-Authorization: Bearer <token interno>`;
- timeout de 10 s e concorrência máxima de 5 publicações.

Sem `QSTASH_TOKEN`, `APP_URL` ou token interno, o publish é desabilitado e o
modo Cron/DB assume. O cron também funciona como fallback quando o QStash
entrega mas o handler falha depois do envio.

### Cron

`vercel.json` declara:

- `GET /api/bc-core/prospeccao/agendar` — `0 11 * * 1-5` (08:00 BRT);
- `GET /api/bc-core/prospeccao/disparar` — `*/5 11-20 * * 1-5`
  (08:00–17:55 BRT).

A Vercel envia `Authorization: Bearer <CRON_SECRET>` quando a variável existe.
Planos que não aceitam cron subdiário podem usar **Upstash Schedules** para os
mesmos endpoints com o mesmo header. O handler não depende do agendador.

## Anti-banimento

Implementado neste módulo:

- Intervalo de 8–16 minutos com jitter criptográfico (média ~5 envios/hora).
- Janela comercial seg–sex 08:30–17:30 BRT; feriados configuráveis.
- Um job por mensagem/lead; nada de varredura da base inteira.
- Limite diário por campanha e horizonte de 7 dias.
- Blacklist consultada no enfileiramento (garimpo) e imediatamente antes do
  envio.
- Pausa humana (`modoAtendimento = HUMANO`) impede envio da IA.
- Primeiro contato apenas texto, sem link, preço, prazo, desconto ou garantia.
- Mensagem com no máximo 600 caracteres e exatamente uma pergunta.
- Dedupe e idempotência impedem mensagem duplicada.
- Opt-out automático no webhook grava a blacklist global e encerra a conversa.
- No máximo **3 mensagens da IA por conversa/dia**, com pausa e alerta ao
  gestor ao atingir o limite.
- Anti-loop de 20 mensagens recebidas por hora e pausa de 24h em intervenção
  humana.
- Intenção comercial dispara handoff para `QUENTE_PROPOSTA` e alerta o gestor.
- Grupos, status, broadcast, canais e newsletter são ignorados.

Ainda pendente para a próxima iteração (não simulado neste código):

- Circuit breaker por instância/gateway (`CLOSED`/`OPEN`/`HALF_OPEN`) e tabela
  `ProspeccaoGateway`.
- Contador por hora/instância (o jitter atual limita, mas não bloqueia uma
  rajada máxima teórica de 7 envios em uma hora).
- Aquecimento configurável por instância (10–15, 20–30 e 30–40 contatos/dia).
- Tabela `ProspeccaoAlerta` com histórico de alertas e confirmação de envio.
- Painel de métricas de fila, resposta, opt-out e bloqueio.

Enquanto esses itens não existem, a operação deve rodar com `PROSPECCAO_DRY_RUN`
ou com número de teste até aprovação humana.

## Escopo comercial

Até segunda ordem, **apenas o Atos Office (`atos-office`) prospecta**. O seed
mantém os demais sistemas cadastrados como `ativo: false` e desativa qualquer
outro sistema de prospecção já existente no banco, inclusive registros criados
manualmente no painel.

A trava é aplicada em camadas:

- `garimpar.ts` recusa campanhas de sistemas fora do escopo.
- `agendar.ts` só distribui leads de campanhas cujo sistema é o Atos Office.
- `disparar.ts` ignora leads fora do escopo, inclusive no modo Cron.
- `sdr.ts` e `conversa.ts` recusam gerar mensagens para outros sistemas.
- O webhook de WhatsApp ignora respostas de campanhas fora do escopo.
- As Server Actions bloqueiam criar ou ativar sistemas e campanhas fora do
  escopo; o formulário do painel mantém o checkbox desabilitado.

Para reativar outro sistema no futuro, altere
`SISTEMA_PROSPECCAO_PERMITIDO` em `src/lib/prospeccao/escopo.ts` e o campo
`ativo` no seed. A mudança é intencionalmente centralizada.

## SDR (Gemini)

O SDR opera em **duas etapas explícitas**:

1. **Primeira abordagem (`initial`)** — mensagem fria, humana e consultiva.
   Cita a empresa, uma ou duas dores reais do segmento e no máximo dois
   módulos-chave do sistema. É **proibido** incluir link, URL, domínio ou convite
   para acessar site. Termina com uma pergunta curta e aberta.
2. **Conversa (`EM_CONVERSA`)** — depois que o lead responde, a IA reconhece o
   que ele contou, adapta a explicação à dor mencionada e envia a URL oficial do
   `ProspeccaoSistema` **uma única vez**. Se o link já estiver no histórico, não
   repete.

Regras técnicas:

- `GEMINI_API_KEY` e `GEMINI_MODEL` são opcionais. Sem eles, usa fallback
  determinístico.
- Timeout de 15 s, `temperature = 0.6`, `maxOutputTokens = 320`.
- O prompt injeta `ProspeccaoSistema` em runtime: nome, URL oficial,
  público-alvo, dores resolvidas, módulos-chave e instruções, além dos dados
  públicos do lead.
- A saída passa por sanitização: remove markdown, exige uma pergunta, limita a
  600 caracteres e rejeita link na primeira abordagem, `R$`, preço, valor,
  desconto, promoção, garantia e promessas.
- Se o Gemini falhar, vier vazio ou violar as regras, o fallback local assume.
- O fallback usa `ganchoAbordagem` gravado no garimpo e o catálogo do sistema.
- Nas respostas de conversa (`conversa.ts`), o histórico recente é injetado no
  prompt e a saída também passa por sanitização. Sem `GEMINI_MODEL`, usa
  `gemini-2.5-flash`; sem chave ou em falha, o fallback local responde.
- **Classificação:** respostas sobre a rotina, curiosidade e pedido de link
  permanecem `EM_CONVERSA` e são conduzidas pela IA. Pedido explícito de
  demonstração, orçamento, proposta, reunião, preço ou contato humano vira
  `QUENTE_PROPOSTA` com handoff e alerta ao gestor.
- Opt-out tem precedência sobre qualquer estado e grava a blacklist global.
- Conteúdo de conversa nunca é logado.

## Gateway de WhatsApp

Contrato mínimo do adapter:

```ts
type WhatsAppGateway = {
  sendText(input: { phone: string; message: string }): Promise<{ messageId: string | null }>;
};
```

Implementação atual:

- `src/lib/prospeccao/whatsapp.ts` — checagem de número (`/check-number`).
- `src/lib/prospeccao/gateway.ts` — envio (`/send-text`).
- Caminhos configuráveis por `WHATSAPP_GATEWAY_CHECK_PATH` e
  `WHATSAPP_GATEWAY_SEND_PATH`.
- `Authorization: Bearer <WHATSAPP_GATEWAY_TOKEN>` quando o token existe.
- URL base vem apenas de `WHATSAPP_GATEWAY_URL` (nunca da entrada do usuário,
  evitando SSRF).
- Timeout de 8 s na checagem e 10 s no envio.
- HTTP não-2xx, timeout ou `ok: false` viram erro explícito; nunca `SENT`.

Provedores suportados pela interface: WPPConnect no Render, Z-API e UaZapi.
Trocar de provedor exige apenas ajustar URL, token e caminhos (ou criar um novo
adapter se o payload divergir).

## Blacklist

- Tabela `ProspeccaoBlacklist` com `telefone @unique` e motivo textual.
- Consultada no garimpo (não grava lead bloqueado) e antes de cada envio.
- Alimentada automaticamente pelo webhook quando o lead pede para sair; o
  motivo gravado é `Opt-out via WhatsApp` e o lead vira `BLACKLIST`.
- Motivos esperados na operação: `OPT_OUT`, `MANUAL`, `COMPLAINT`, `INVALID`,
  `BOUNCE`, `LEGAL`.
- Remoção apenas manual, com auditoria humana.
- Normalize o telefone antes de inserir: `5511999999999`.

## Dry run

```env
PROSPECCAO_DRY_RUN="true"
```

Efeitos:

- `/agendar` agenda os leads, mas **não publica jobs no QStash**.
- `/disparar` valida janela, blacklist, campanha e idempotência, gera a
  mensagem, reagenda o lead e **não envia, não grava histórico e não marca
  `ABORDADO`**.
- A resposta inclui `dryRun: true` e `previews` (quantidade de prévias).

Use um número de teste e confira `previews`, `erros`, `ignorados` e a agenda
antes de desligar o dry run.

## Variáveis de ambiente

Todas ficam no servidor. Nenhuma usa `NEXT_PUBLIC_*`.

```env
SERPER_API_KEY=""
CNPJ_WS_API_TOKEN=""
CNPJ_WS_API_URL="https://comercial.cnpj.ws/v2/pesquisa"
PROSPECCAO_DIAS_ABERTURA="180"

WHATSAPP_GATEWAY_URL=""
WHATSAPP_GATEWAY_TOKEN=""
WHATSAPP_GATEWAY_CHECK_PATH="/check-number"
WHATSAPP_GATEWAY_SEND_PATH="/send-text"
WHATSAPP_GATEWAY_STATUS_PATH="/status"
WHATSAPP_GATEWAY_QR_PATH="/qrcode"
WHATSAPP_WEBHOOK_SECRET=""
GESTOR_WHATSAPP_NUMBER="5511925191453"

APP_URL=""
QSTASH_TOKEN=""
QSTASH_URL="https://qstash.upstash.io"
PROSPECCAO_INTERNAL_TOKEN=""
CRON_SECRET=""

GEMINI_API_KEY=""
GEMINI_MODEL=""
PROSPECCAO_FERIADOS=""
PROSPECCAO_DRY_RUN="false"
```

## Operação e testes

1. `npx prisma migrate deploy` (migrations
   `20261212024824_prospeccao_b2b` e `20261212030149_prospeccao_agendamento`).
2. `npx prisma generate`.
3. Configure as variáveis na Vercel e no ambiente local.
4. Rode `npm run lint`, `npm run typecheck` e `npm run build`.
5. Ative `PROSPECCAO_DRY_RUN=true` e um gateway/número de teste.
6. Garimpe uma campanha pequena, confira os leads `NA_FILA`.
7. Agende e valide `porDia`, jitter e janela.
8. Dispare um lead de teste e confira o histórico em `ProspeccaoMensagem`.
9. Só depois desligue o dry run, com aprovação humana.

Testes rápidos de borda:

```bash
# 401 sem sessão
curl -i -X POST http://localhost:3000/api/bc-core/prospeccao/garimpar \
  -H 'Content-Type: application/json' -d '{}'

# 503/401 no disparo sem token válido
curl -i -X GET http://localhost:3000/api/bc-core/prospeccao/disparar

# 503 sem WHATSAPP_WEBHOOK_SECRET ou 401 com segredo inválido
curl -i -X POST http://localhost:3000/api/webhooks/prospeccao-whatsapp \
  -H 'Content-Type: application/json' -d '{}'

# 400 com JSON válido e payload inválido (exige sessão)
curl -i -X POST http://localhost:3000/api/bc-core/prospeccao/garimpar \
  -H 'Content-Type: application/json' -d '{"campanhaId":"x"}'
```

## Riscos conhecidos

- Gateway não oficial de WhatsApp pode bloquear o número; o módulo reduz o
  risco, mas não elimina. Circuit breaker e aquecimento ainda são pendências.
- O contrato da pesquisa comercial do CNPJ.ws pode variar por plano; confirme os
  nomes dos parâmetros (`atividade_principal_id`, `cidade_id`,
  `situacao_cadastral`, `data_inicio_atividade_de`) antes de produção.
- A BrasilAPI não faz busca por município/CNAE; sem `CNPJ_WS_API_TOKEN` a fonte
  `RECEITA_FEDERAL` depende de lista explícita de CNPJs.
- A Vercel pode limitar a frequência de cron conforme o plano; use Upstash
  Schedules como alternativa.
- Sessões antigas (anteriores ao cookie de API) não têm
  `bctech_admin_api_session`; o fallback para o cookie de página cobre chamadas
  feitas pelo servidor, mas o navegador precisa de novo login para chamar
  `/api/bc-core/*` diretamente.
- O webhook cobre WPPConnect e Evolution API. Z-API/UaZapi só funcionam se o
  payload for compatível ou se um normalizador dedicado for adicionado em
  `webhook-payload.ts`.
- O gateway precisa estar configurado para entregar mensagens em
  `/api/webhooks/prospeccao-whatsapp` com o `WHATSAPP_WEBHOOK_SECRET`. Sem isso,
  não há opt-out automático nem handoff.

## Arquivos principais

```text
prisma/schema.prisma
prisma/migrations/20261212024824_prospeccao_b2b/
prisma/migrations/20261212030149_prospeccao_agendamento/
src/app/api/bc-core/prospeccao/garimpar/route.ts
src/app/api/bc-core/prospeccao/agendar/route.ts
src/app/api/bc-core/prospeccao/disparar/route.ts
src/app/api/webhooks/prospeccao-whatsapp/route.ts
src/lib/prospeccao/
  agendar.ts      alertas.ts      conversa.ts
  disparar.ts     errors.ts       gancho.ts
  garimpar.ts     gateway.ts      http.ts
  internal-auth.ts optout.ts      painel-data.ts
  phone.ts        processar-webhook.ts        qstash.ts
  receita.ts      schedule.ts     schemas.ts
  sdr.ts          serper.ts       webhook-payload.ts
  webhook-schemas.ts              whatsapp.ts
vercel.json
```
