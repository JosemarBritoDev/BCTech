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

## Fluxo recomendado

1. **Entender:** leia este guia, a documentação e o código envolvido.
2. **Desenhar:** consulte `@fullstack-architect` para mudanças de código/dados
   e `@ui-ux-designer` para mudanças visuais.
3. **Integrar:** use `@integration-specialist` quando houver sistemas externos.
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
