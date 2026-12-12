# BCTech — Guia do Repositório

Este arquivo é a fonte oficial de contexto e delegação para agentes de IA que
atuam no repositório **BCTech**. Leia também `docs/ARQUITETURA.md`,
`docs/DATABASE_SCHEMA.md` e `docs/INTEGRACAO-ATOSOFFICE.md` antes de mudanças
estruturais.

## Contexto do projeto

O **BCTech** é o hub de sistemas da **BritosCode.Tech**. Ele reúne o catálogo
público, o formulário de leads, o backoffice administrativo e a integração de
clientes e assinaturas dos sistemas:

- **Atos Office** — igrejas e ministérios.
- **BritosCode Health** — clínicas e consultórios.
- **BCModas** — lojas de moda.
- **MatCom** — materiais de construção.

O BCTech também desenvolve **sistemas sob medida** para empresas que não se
encaixam apenas em um produto pronto.

O BCTech também abriga o módulo de **prospecção B2B** dentro do painel privado
`/bc-core`, com catálogo dinâmico de sistemas, campanhas, fila assíncrona,
conversas de WhatsApp e operação de SDR.

## Marca

1. A marca oficial é sempre **BritosCode.Tech**.
   - Nunca use a marca com a palavra "Tecnologia", com "Tech" separado ou com
     ".tech" minúsculo no final.
2. O hub se chama **BCTech**.
3. Os produtos mantêm os nomes próprios: Atos Office, BritosCode Health,
   BCModas e MatCom.
4. A assinatura oficial é **BritosCode.Tech · Josemar Brito**.
5. Toda comunicação e documentação é em **português do Brasil**.

## Stack

- Next.js 15 (App Router, React Server Components).
- React 19 e TypeScript estrito.
- Tailwind CSS 4 e `lucide-react`.
- Prisma 7 com `@prisma/adapter-pg` e Supabase PostgreSQL.
- Zod para validação.
- Server Actions para mutações internas e Route Handlers para webhooks.

## Subagentes especialistas

Os perfis operacionais ficam em `.opencode/agents/`. Acione cada um pelo nome
com `@nome-do-agente` ou delegue explicitamente pela descrição.

| Agente | Arquivo | Acione quando |
| --- | --- | --- |
| `@ui-ux-designer` | `.opencode/agents/ui-ux-designer.md` | Criar ou revisar telas, componentes, responsividade, acessibilidade, temas claro/escuro, hierarquia visual, micro-interações e copy de conversão. |
| `@fullstack-architect` | `.opencode/agents/fullstack-architect.md` | Projetar ou revisar código Next.js, Server Actions, tipagem, Prisma/PostgreSQL, queries, transações, camadas de domínio e decisões de arquitetura. |
| `@integration-specialist` | `.opencode/agents/integration-specialist.md` | Evoluir o webhook `/api/webhooks/sync-client`, conectar Atos Office, BritosCode Health, BCModas e MatCom, tratar idempotência, autenticação Bearer, Zod e falhas de integração. |
| `@security-lgpd` | `.opencode/agents/security-lgpd.md` | Revisar OWASP Top 10, LGPD, proteção de dados pessoais, autenticação e sessão, rate limiting, cabeçalhos HTTP, robots/noindex e exposição de segredos em logs ou variáveis `NEXT_PUBLIC_*`. |
| `@qa-reviewer` | `.opencode/agents/qa-reviewer.md` | Antes de concluir qualquer entrega: revisar responsividade, segredos, fluxos críticos e rodar `prisma generate`, `lint`, `typecheck` e `build`. |
| `@prospeccao-architect` | `.opencode/agents/prospeccao-architect.md` | Projetar o módulo de prospecção B2B: schema Prisma dinâmico, QStash, filas com jitter, blacklist, circuit breaker, Serper.dev/BrasilAPI e arquitetura serverless. |
| `@sdr-copywriter-engineer` | `.opencode/agents/sdr-copywriter-engineer.md` | Construir prompts de SDR com Gemini, injetar `ProspeccaoSistema` em runtime, operar a máquina de estados do webhook e alertar o gestor sobre intenção de proposta. |
| `@bc-core-ui-builder` | `.opencode/agents/bc-core-ui-builder.md` | Construir telas do painel privado `/bc-core` com Next.js, Tailwind e Shadcn/UI, identidade preto/roxo, `noindex`, sessão e navegação com Meu Escritório e Monitoramento. |

### `@ui-ux-designer`

Acione para:

- redesenhar a home, páginas de sistema, acesso, login ou backoffice;
- corrigir espaçamento, alinhamento, contraste ou comportamento mobile;
- padronizar a marca e a copy;
- revisar estados de hover, foco, loading, vazio e erro;
- validar tema claro e escuro.

Entregáveis esperados: diagnóstico visual curto, mudanças aplicadas e checklist
de responsividade/acessibilidade.

### `@fullstack-architect`

Acione para:

- criar ou refatorar páginas, Server Actions, rotas e serviços;
- modelar dados, índices, relações e migrations no Prisma;
- revisar tipagem, separação de camadas e performance de queries;
- decidir entre produto pronto, configuração e desenvolvimento sob medida;
- investigar erros de build, runtime ou acesso a dados.

Entregáveis esperados: desenho da solução, arquivos alterados, validações e
riscos.

### `@integration-specialist`

Acione para:

- adicionar um novo sistema ao contrato de sincronização;
- evoluir eventos, status, payload ou respostas do webhook;
- investigar duplicidade de clientes, conflitos de documento/e-mail ou
  reentregas;
- revisar autenticação Bearer, `timingSafeEqual` e validação Zod;
- documentar integração e roteiro de testes com `curl`.

Entregáveis esperados: contrato atualizado, testes manuais e confirmação de
idempotência.

### `@security-lgpd`

Acione para:

- revisar OWASP Top 10 e conformidade com a LGPD;
- impedir CPF, e-mail, telefone e segredos em logs, erros e variáveis
  `NEXT_PUBLIC_*`;
- validar `timingSafeEqual`, cookies `HttpOnly`/`Secure`/`SameSite` e rate
  limiting de 5 tentativas por minuto no login;
- garantir aviso de privacidade e consentimento no formulário público de leads;
- revisar cabeçalhos HTTP, `robots.ts`, `noindex` e 404 das rotas antigas do
  backoffice;
- auditar dependências e superfícies de ataque antes de releases.

Entregáveis esperados: riscos classificados, correções aplicadas e checklist de
segurança/LGPD.

### `@qa-reviewer`

Acione ao final de qualquer mudança, especialmente antes de commit, PR ou
deploy. O aceite exige:

```bash
npx prisma generate
npm run lint
npm run typecheck
npm run build
```

Além dos comandos, o revisor valida:

- responsividade em 375 px, 768 px, 1024 px e 1440 px;
- acessibilidade e contraste WCAG AA;
- ausência de segredos e dados sensíveis;
- fluxos de login, CRUDs, leads e webhook;
- consistência da marca **BritosCode.Tech** e do hub **BCTech**;
- ausência de dados fictícios em seeds e produção.

### `@prospeccao-architect`

Acione para:

- modelar `ProspeccaoSistema`, ofertas, campanhas, leads, conversas, mensagens,
  fila, blacklist e alertas;
- desenhar outbox + Upstash QStash com jitter de 8 a 16 minutos em horário
  comercial;
- garantir idempotência, retries, DLQ e circuit breaker por instância;
- integrar Serper.dev e BrasilAPI com cache, normalização e tratamento de quota;
- revisar aderência a Vercel + Supabase PostgreSQL e gateway externo
  (WPPConnect no Render ou Z-API/UaZapi).

Entregáveis esperados: schema/migração, fluxo assíncrono, regras anti-banimento,
testes e riscos.

Restrições: nunca VPS dedicada, worker permanente ou processo em background
próprio; nada de envio em massa sem opt-out e limites.

### `@sdr-copywriter-engineer`

Acione para:

- montar prompt dinâmico a partir de `ProspeccaoSistema` (nome, URL,
  público-alvo, dores, pitch e oferta);
- manter o foco inicial no **Atos Office** — membros, escalas de voluntários,
  células e financeiro com Pix — sem impedir novos sistemas cadastrados;
- implementar a máquina de estados `IA` / `PAUSED_HUMAN`, opt-out e handoff;
- detectar intenção de proposta/negociação e alertar o WhatsApp do gestor
  (Josemar);
- revisar guardrails, prompt injection, saída estruturada e versionamento.

Entregáveis esperados: prompt versionado, schema de saída, máquina de estados,
testes com dry-run e riscos.

Restrições: nunca inventar preço, prazo ou funcionalidade; proposta comercial é
sempre humana; nenhum disparo para lead real sem dry-run e aprovação.

### `@bc-core-ui-builder`

Acione para:

- criar ou ajustar telas em `/bc-core/*`, incluindo o módulo de prospecção;
- manter a identidade dark preto/roxo com os tokens do projeto;
- preservar `requireAdmin`, `noindex`, `X-Robots-Tag` e o bloqueio do
  `robots.ts`;
- integrar sidebar, menu mobile e menu superior com **Meu Escritório** e
  **Monitoramento**;
- revisar responsividade, estados, acessibilidade e performance.

Entregáveis esperados: telas, componentes reutilizáveis, checklist visual e
validações.

Restrições: sem regra de negócio em componente, sem schema Prisma, sem cor
hardcoded, sem link público para o painel e sem dados fictícios.

## Fluxo recomendado

1. **Entender:** leia este guia, a documentação e o código envolvido.
2. **Desenhar:** consulte `@fullstack-architect` para código/dados,
   `@prospeccao-architect` para o módulo de prospecção e
   `@ui-ux-designer`/`@bc-core-ui-builder` para interfaces.
3. **Integrar:** use `@integration-specialist` para sistemas externos e
   `@sdr-copywriter-engineer` para prompts, webhook conversacional e alertas.
4. **Blindar:** acione `@security-lgpd` para mudanças de autenticação, dados
   pessoais, rotas privadas ou configuração de rede.
5. **Implementar:** mudanças pequenas, tipadas e revisáveis.
6. **Validar:** acione `@qa-reviewer` e corrija todos os achados.
7. **Entregar:** resumo objetivo, arquivos alterados, comandos executados e
   riscos residuais.

## Regras invioláveis

- Nunca versionar `.env` ou segredos.
- Nunca usar `any` para contornar tipagem.
- Nunca colocar regra de negócio em componente de apresentação.
- Nunca usar dados fictícios em seeds, produção ou telas públicas.
- Nunca remover ou alterar campos do webhook sem compatibilidade e aprovação.
- Nunca executar operação destrutiva em banco sem backup e aprovação humana.
- Nunca registrar CPF, e-mail, telefone ou segredos em logs e mensagens de erro.
- Nunca aprovar entrega com `lint`, `typecheck` ou `build` falhando.
- Nunca sugerir VPS dedicada: prospecção 100% Vercel + Supabase + QStash, com
  gateway de WhatsApp externo.
- Nunca disparar em massa: respeitar blacklist, opt-out, horário comercial,
  jitter de 8 a 16 minutos e limites por instância.
- Nunca inventar preço, prazo ou funcionalidade em prompt ou mensagem; os dados
  vêm de `ProspeccaoSistema` e a proposta comercial é humana.
- Manter a marca **BritosCode.Tech** em todo o projeto.

## Handoff mínimo

```text
Agente de origem:
Objetivo:
Contexto e arquivos relevantes:
O que foi feito:
O que falta:
Riscos e pontos de atenção:
Validações executadas:
Critérios de aceite:
```
