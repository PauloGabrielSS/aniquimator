# Desenvolvimento e deploy

## Requisitos

- Node 18+ para o site, Node 20+ para a API. O workflow do app usa Node 22.
- Para a API, um Postgres. Pode ser um projeto Neon ou um Postgres local.
- Para o modo nuvem completo, um projeto Neon com o Neon Auth ligado.
- Python 3, só para regenerar as classes do Codex Extra.

## Site

```bash
npm install          # .npmrc liga legacy-peer-deps (React 19 com libs que declaram React 18)
npm start            # Vite em http://localhost:3000, modo local (sem login)
npm run build        # gera dist/ e copia index.html para 404.html
npm run serve        # serve dist/ para conferir o build
```

Para usar a API, copie [`.env.example`](../.env.example) para `.env.local`, ou passe as variáveis na linha de comando:

```bash
VITE_API_URL=http://localhost:10000 VITE_NEON_AUTH_URL=https://...neonauth.../neondb/auth npm start
```

| Variável | Efeito |
|---|---|
| `VITE_API_URL` | Liga o modo nuvem. Sem ela, o site fica só no modo local. Um nome interno do Render (`aniquimator-api`) é completado com `.onrender.com` |
| `VITE_NEON_AUTH_URL` | Endereço do Neon Auth (obrigatório com `VITE_API_URL`) |
| `VITE_GOOGLE_CLIENT_ID` | Opcional: liga o backup no Google Drive |

As variáveis `VITE_*` entram no build. Trocar uma exige gerar o site de novo.

`npm test` roda os testes do site (Vitest, pasta `tests/`): utilidades puras, o filtro de HTML das notas e as **regras duplicadas** entre o site e a API (duração dos efeitos, Spotify, regras da mesa, paletas), que falham se um lado mudar sem o outro. Não há script de lint. O `.vscode/launch.json` abre o Chrome em `localhost:3000` para depurar.

## API

```bash
cd server
npm install
DATABASE_URL=postgresql://... NEON_AUTH_URL=https://...neonauth.../neondb/auth \
ALLOWED_EMAILS=eu@gmail.com SESSION_SECRET=um-segredo-com-mais-de-16-letras npm start
```

| Variável | Obrigatória | Efeito |
|---|---|---|
| `DATABASE_URL` | Sim | Conexão do Postgres. Hosts `*.neon.tech` usam SSL com certificado verificado |
| `NEON_AUTH_URL` | Para login | JWKS e conferência do JWT |
| `SESSION_SECRET` | Sim (≥ 16 caracteres) | Assinatura das sessões |
| `ALLOWED_EMAILS` | Para login | E-mails liberados, ou `*` |
| `ALLOWED_ORIGIN` | Não (padrão `*`) | CORS: `*` ou lista de endereços separados por vírgula (o primeiro é o site das prévias de link). Veja [Segurança](seguranca.md) |
| `PORT` | Não (padrão 10000) | Porta |
| `BOT_API_KEY` | Não | Liga o vínculo de contas do Discord pelo bot |
| `PUBLIC_API_URL` | Não | Endereço público da API, para montar os links `/api/img`. No Render, vale `RENDER_EXTERNAL_URL` |
| `PGSSL`, `PGSSL_INSECURE` | Não | Força SSL fora do Neon / desliga a verificação do certificado |

O esquema é criado ou atualizado quando a API sobe (veja [Modelo de dados](modelo-de-dados.md)).

### Testes

```bash
cd server
npm test                          # node --test: todos os arquivos de server/test/
node --test test/groups.test.js   # um arquivo
DATABASE_URL=<postgres local> node scripts/pior-caso.js --dono <uid> [--grupo <id>]   # fichas de pior caso (nomes enormes, 999, "Jo"); --apagar tira
```

Os testes não precisam de banco: usam pools e `fetch` falsos.

`server/test/hardening.test.js` cobre as proteções da [auditoria de segurança](seguranca.md): coleções desconhecidas recusadas e imagens SVG não servidas.

### Testes automáticos no GitHub

O workflow `.github/workflows/testes.yml` roda a cada push e pull request: `npm test` da API, do site e do app, o build do site (conferindo a política de segurança no `index.html`), `npm audit --omit=dev --audit-level=high` nos três e o `gitleaks` no histórico inteiro. Um X vermelho no commit (e o e-mail do GitHub) avisa; o deploy no Render não depende dele. Um falso positivo do gitleaks entra em `.gitleaks.toml`, com o motivo.

### Tamanho do site

O primeiro carregamento é o pedaço `assets/index-*.js` do build. Para medir:

```bash
npx vite build --outDir /tmp/build && ls -S /tmp/build/assets | head
```

Para descobrir por que um arquivo entrou nele, gere o metafile do esbuild a partir de `src/index.jsx` (com os aliases `@`, `@routes` e `@local-db`) e siga os `import` estáticos até o arquivo. Em dezembro de 2026 o pedaço caiu de 4,0 MB (1,1 MB com gzip) para 2,2 MB (0,67 MB): traduções só em pt-BR no build, componentes pequenos separados e o painel da mesa sob demanda.

## App para Windows

```bash
cd desktop
npm install
ANIQ_SITE=http://localhost:3000 npm start
npm test
```

Detalhes e lançamento em [App para Windows](desktop.md).

## Classes do Codex Extra

```bash
python3 scripts/codex_classes.py
```

Regrava o bloco gerado em `src/libs/classes.js` e as traduções em `src/translation/data.json`. Veja [Regras de Fabula Ultima](regras-fabula-ultima.md#como-adicionar-conteúdo).

## Deploy

| Peça | Serviço | Como sobe |
|---|---|---|
| Banco + login | Neon, projeto `aniquimator` (AWS us-east-1) | Criado no painel. O esquema é aplicado pela API |
| API | Render Web Service `aniquimator-api` (virginia) | Blueprint [`render.yaml`](../render.yaml): `rootDir: server`, `npm install`, `npm start`, health check em `/health`. Só faz novo deploy quando muda algo em `server/**` |
| Site | Render Static Site | Branch `aniquimator-sqlite-autosave`, build `npm install --no-audit --no-fund && npm run build`, publica `dist`, rewrite `/*` → `/index.html` |
| App Windows | GitHub Releases | Workflow `desktop.yml` |

Variáveis no Render:

- **API:** `DATABASE_URL` e `ALLOWED_EMAILS` são pedidas na criação do Blueprint (`sync: false`), `SESSION_SECRET` é gerada pelo Render e `NEON_AUTH_URL` e `NODE_VERSION=20` já estão no `render.yaml`.
- **Site:** `NODE_VERSION=20`, `VITE_API_URL` e `VITE_NEON_AUTH_URL`.

Depois do primeiro deploy do site, cadastre o endereço dele em **Trusted domains** do Neon Auth.

### Planos gratuitos

- **Render:** a API dorme depois de 15 minutos sem uso, e a primeira pessoa espera até ~1 minuto. O site mostra *Aguardando servidor…* e guarda as edições na fila até a API acordar.
- **Neon:** 1 GB de armazenamento e 100 horas de processamento por mês. O banco desliga quando ocioso. A API evita acordá-lo nas consultas periódicas (veja [Arquitetura](arquitetura.md#feito-para-o-plano-gratuito)). Se um limite for atingido, o banco pausa até o mês seguinte, sem perder dados.

### Gerenciar acesso

- Liberar alguém: acrescente o e-mail em `ALLOWED_EMAILS` (ou use `*`).
- Tirar alguém: apague o e-mail da lista. A sessão cai na hora, porque a API confere a lista a cada requisição.
- Derrubar todas as sessões: troque `SESSION_SECRET`.

## Antes de publicar uma mudança

- Mudou o formato de `groups`, `groupHidden`, `statuses`, `stats`, `selfEffects` ou dos feitiços na ficha: confira [`server/src/charstate.js`](../server/src/charstate.js) e o roster em [`server/src/groups.js`](../server/src/groups.js).
- Criou uma coleção: decida a visibilidade em `SHAREABLE`/`OWNER_ONLY` ([`store.js`](../server/src/store.js)). Sem isso, qualquer pessoa logada lê a coleção.
- Mudou a regra de duração dos efeitos: altere `src/libs/moments.js` e `server/src/moments.js` juntos.
- Mudou uma função de grupo: `FEATURE_DEFAULTS` no servidor e `GroupFeatures.tsx` no site.
- Mudou o contrato entre o site e o app de computador (`window.aniqDesktop`, o endereço `/#/desktop-login?c=`, o link `aniquimator://login?code=`, `public/desktop.json`): o app instalado nas máquinas continua com o código antigo até atualizar, então o site precisa aceitar as duas versões por um tempo.
- Rode `cd server && npm test` e, se mexeu no app, `cd desktop && npm test`.

## Teste de casos extremos

`server/scripts/pior-caso.js` grava duas fichas no Postgres **local** (recusa endereços do Neon/Render): `pior-caso-a`, com nome de 47 letras, identidade e origem no limite de 50 (uma sem espaços), 9999 anos, PV/PM 999, 9.999.999 zênites, 99 Fabula, as 6 condições, emoção comprida, laços enorme e "Jo" e contadores com nome longo; e `pior-caso-b`, "Jo", sem imagem, sem classes, nível 1 e caído. Com `--grupo` elas entram na mesa. Depois de mexer em layout, abra as duas em 320, 360 e 390 px, no PC e com "Texto: Bem maior", e confira que nenhum botão sai do card. `--apagar` tira as duas.

## Repositório

`PauloGabrielSS/aniquimator` é independente desde 24/12/2026: saiu da rede de forks do projeto de origem ("Leave fork network") e deixou de ter qualquer ligação com ele, como a exportação no formato de lá. O histórico, as branches, as tags e as Releases (de onde o app do Windows tira as atualizações) continuaram iguais, e o Render segue ligado pelo mesmo endereço. A branch `main` aponta para o mesmo código da branch de deploy (`aniquimator-sqlite-autosave`), que é onde se trabalha e de onde o Render publica.
