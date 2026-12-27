# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Aniquimator é uma ferramenta para jogar Fabula Ultima em grupo: fichas, NPCs, combates, itens, dados e mesas (grupos) com chat. Código, comentários, interface, documentação e mensagens de commit ficam em **português do Brasil**. Os nomes internos herdados do projeto original (chaves das fichas, nomes de classes e habilidades, chaves de tradução) ficam em inglês.

A documentação técnica detalhada está em [`docs/`](docs/README.md). Leia a página do assunto antes de mexer, e atualize-a quando mudar o comportamento que ela descreve:

| Assunto | Página |
|---|---|
| Visão geral, caminho de uma alteração, decisões por causa do plano gratuito | [docs/arquitetura.md](docs/arquitetura.md) |
| `src/local-db`: substituto do Firebase, motores nuvem e local, auto-save, backups | [docs/dados-e-sincronizacao.md](docs/dados-e-sincronizacao.md) |
| Tabelas, coleções, formato de fichas, NPCs e encontros | [docs/modelo-de-dados.md](docs/modelo-de-dados.md) |
| Rotas da API, visibilidade, estado em memória, limites | [docs/api.md](docs/api.md) |
| Neon Auth, sessão, login do app, Discord | [docs/autenticacao.md](docs/autenticacao.md) |
| Grupos, funções do mestre, momentos, chat, ofertas, combate da mesa | [docs/grupos.md](docs/grupos.md) |
| Rotas do site, shell, tema, ficha, NPCs, simulador, tradução | [docs/frontend.md](docs/frontend.md) |
| `src/libs`: catálogos, contas da ficha, erratas | [docs/regras-fabula-ultima.md](docs/regras-fabula-ultima.md) |
| App Electron e lançamento | [docs/desktop.md](docs/desktop.md) |
| Ambiente, variáveis, testes, deploy | [docs/desenvolvimento-e-deploy.md](docs/desenvolvimento-e-deploy.md) |
| Segurança: proteções, riscos conhecidos | [docs/seguranca.md](docs/seguranca.md) |

## Como trabalhar neste repositório

Fluxo de cada mudança: conferir o build (`npx vite build --outDir /tmp/build`), commit, push para `aniquimator-sqlite-autosave` e `main`, confirmar o deploy no Render e dizer, em português, o que mudou e o que conferir.

- **Sem conferência no navegador** (capturas, Playwright) depois das mudanças: quem confere é o dono do projeto. Só quando ele pedir.
- **Testes na medida:** ajuste visual, só o build. Mudança na API, nos dados, nas contas da ficha, em segurança ou em várias telas, também `npm test` na raiz e em `server/`.
- **Pedidos pequenos seguidos** vão num commit e deploy só.
- **Use sempre o Graphify** para buscar informação do código (onde algo é definido, quem chama, o que muda se eu mexer, testes ligados): `graphify_find`, `query_graph`, `graphify_callers`, `graphify_impact`, `graphify_tests_for`, `graphify_file_neighbors`. Só use `grep` ou leitura direta quando o Graphify não achar.
- **Leitura enxuta:** ache o trecho com o Graphify (o índice pode estar atrasado: leia o arquivo atual antes de editar) e leia só ele.
- **Respostas curtas**, em português do Brasil. Relatório longo só se pedido.
- **Segredos nunca entram em commit:** ficam nas variáveis do Render ou em `.env` (no `.gitignore`).
- **Precisam de aprovação explícita:** mudanças na segurança do Neon ou do login, qualquer ação destrutiva no banco e excluir serviços do Render (inclusive o `aniquimator-teste`).
- **Janelas:** nada de `alert`/`confirm`/`prompt` do navegador; use `appConfirm`, `appAlert` e `appPrompt` de `@/components/shell/appDialog`.

## Estrutura

Quatro projetos independentes, cada um com o seu `package.json` e lockfile:

- `/` (raiz): o site. Vite 6 + React 19, publicado como site estático.
- `server/`: a API. Node 20 puro (`node:http`, sem framework). Única dependência: `pg`.
- `desktop/`: app Electron para Windows. Abre o site publicado numa janela própria e cuida da atualização automática, do Discord Rich Presence e do login pelo navegador (`aniquimator://`). Não empacota o frontend.
- `desktop-tauri/`: o mesmo app em Tauri (Rust), lançado só como beta, com Releases no repositório `PauloGabrielSS/aniquimator-beta`. Instala ao lado do app em Electron (`aniquimator-beta://`). Detalhes em `docs/desktop.md`.

## Comandos

```bash
# Site (raiz)
npm install            # .npmrc liga legacy-peer-deps (React 19 com libs que declaram React 18)
npm start              # Vite em http://localhost:3000, modo local (sem login)
npm run build          # vite build e copia dist/index.html para dist/404.html
npm test               # Vitest: testes do site em tests/
VITE_API_URL=http://localhost:10000 VITE_NEON_AUTH_URL=<url do neon auth> npm start   # site usando a API

# API (server/)
npm start              # precisa de DATABASE_URL, NEON_AUTH_URL, ALLOWED_EMAILS, SESSION_SECRET (≥16 caracteres); porta 10000
npm test               # node --test (todos os arquivos de server/test/; não precisa de banco)
node --test test/groups.test.js   # um arquivo só
DATABASE_URL=<postgres local> node scripts/pior-caso.js --dono <uid> [--grupo <id>]   # fichas de pior caso (nomes enormes, 999, "Jo"); --apagar tira

# App (desktop/)
npm start                                  # abre o site publicado
ANIQ_SITE=http://localhost:3000 npm start  # abre o site local
npm test                                   # node --test test/*.test.cjs (também roda com node puro, sem node_modules)

# Classes do Codex Extra
python3 scripts/codex_classes.py           # regrava o bloco gerado em src/libs/classes.js e as traduções
```

`npm test` (raiz) roda os testes do site em Vitest (`tests/`), inclusive a conferência das regras duplicadas com a API. Não há script de lint.

## Arquitetura

### Dados: API estilo Firestore sobre dois motores

O app nasceu em Firebase. As telas continuam importando `collection`, `doc`, `setDoc`, `onSnapshot`, `where`, `useDocumentData` etc., mas nada fala com o Firebase:

- `src/firebase.js` e os módulos `@local-db/*` reimplementam `firebase/firestore`, `firebase/auth` e `react-firebase-hooks` com os mesmos nomes.
- `src/local-db/engine.js` escolhe o motor conforme `CLOUD` em `src/local-db/config.js`:
  - **Nuvem** (`engine-cloud.js`): build com `VITE_API_URL` e a pessoa não escolheu "usar sem conta". Mantém uma cópia em memória. As gravações vão para uma fila salva no `localStorage` (`aniquimator.pending`) e são enviadas ~600 ms depois da última alteração, com novas tentativas enquanto a API do Render acorda. A cada 5 s chama `GET /api/changes?since=<seq>` e ignora o eco das próprias gravações.
  - **Local** (`engine-local.js`): SQLite (sql.js) no IndexedDB, sem login, com sincronização entre abas por `BroadcastChannel`.
- Toda consulta lê a coleção inteira e filtra em memória (`query.js`).
- `src/hooks/useAutoSave.js` liga a ficha ou o NPC aberto ao banco. O rascunho (`draft`) acompanha a versão salva, e o hook ignora o eco das próprias gravações para não perder o que foi digitado nesse meio-tempo. Só grava quando `enabled` (normalmente: a pessoa é a dona).
- Para ler e gravar documentos, use a API estilo Firestore (`@local-db/firestore`, `src/firebase.js`), não chamadas diretas à API. Grupos, combate da mesa, chat, ofertas, presença, quem está na ficha, histórico e perfil só existem no modo nuvem, em módulos próprios de `src/local-db/` que chamam `api()` de `session.js`.

### API (`server/src`)

- `index.js` lê as variáveis, cria o pool do `pg`, aplica o esquema e chama `createApp`. `app.js` tem todas as rotas, num roteador escrito à mão (`route` e `groupRoutes`).
- `store.js`: tabela genérica `docs` (collection, id, owner_uid, data JSONB, exclusão lógica, `seq` global para sincronizar). O esquema é criado com `CREATE/ALTER … IF NOT EXISTS` quando a API sobe, sem pasta de migrações: mudanças de esquema precisam ser idempotentes.
- **Visibilidade** (`visibleSql` em `store.js`): `SHAREABLE` = `player-personal`, `npc-personal`; `OWNER_ONLY` = `encounters`, `rolls-prepared`, `pc-folders`, `gm-tools`.
  - Uma ficha ou NPC é visível para o dono e para o **mestre** dos grupos em que foi colocado (campo `groups` da ficha).
  - Os outros membros recebem só o resumo (roster) pela API de grupos, filtrado pelas funções do grupo (`features.js`).
  - NPCs com `published: true` são visíveis para todos.
  - `PUBLIC_READ` (`rolls`) é legível por qualquer pessoa logada. A API só aceita gravar coleções de `COLLECTIONS` (as três listas): coleções pessoais novas vão em `OWNER_ONLY`.
  - Só o dono grava e apaga. Exceção: em `player-personal`, o mestre de um grupo da ficha também grava (`putAsMaster`), sem mudar dono nem grupos. As gravações levam `base` (seq de origem); se a ficha mudou, a API devolve 409 e o site junta as edições (`src/local-db/merge.js`).
- `auth.js`: confere o JWT EdDSA do Neon Auth, exige e-mail confirmado e presente em `ALLOWED_EMAILS` (`*` = qualquer um) e emite uma sessão própria (HMAC, 30 dias). A lista é conferida a cada requisição, então tirar um e-mail derruba a sessão na hora.
- Outros módulos: `groups`, `battles` (combate aberto para a mesa), `chat`, `offers`, `history`, `charstate`, `presence`, `views`, `moments`, `features`, `bot` (DRolling), `desktop-login`. As funções `create*` recebem as dependências (`pool`, `now`, `fetchImpl`), o que permite testar com pools falsos.
- **Plano gratuito:** muito do desenho existe para o Neon poder desligar. Consultas periódicas (`/api/changes`, resumo do chat, presença, combate da mesa) respondem da memória quando nada mudou (`seqHint`, `groupsRev`, caches). O estado efêmero (presença, quem está na ficha, resumo dos personagens, fila do bot) vive só em memória. Não acrescente idas ao banco em rotas chamadas periodicamente.

### Regras duplicadas: mude junto

- Duração dos efeitos: `server/src/moments.js` ↔ `src/libs/moments.js`.
- Funções do grupo: `server/src/features.js` (`FEATURE_DEFAULTS`) ↔ `src/routes/groups/GroupFeatures.tsx`.
- Link do Spotify: `server/src/spotify.js` ↔ começo de `src/libs/spotify.js`. O do YouTube: `server/src/youtube.js` ↔ começo de `src/libs/youtube.js`.
- Regras opcionais da mesa: `server/src/rules.js` (`RULE_DEFAULTS`) ↔ `src/libs/tableRules.js`.
- Campos da ficha lidos pelo servidor (`groups`, `groupHidden`, `statuses`, `stats`, `selfEffects`, `mood`, `spotify`, `youtube`, `portraitFrame`, `themeStyle`, `palette`, `info.banner`, `sheetPrefs.hideMood`/`hideMusic`, `classes[].spells`): alimentam `charstate.js` e o roster em `groups.js`.
- Combate da mesa: o que sai para os jogadores é montado por `src/libs/liveBattle.js` e conferido campo a campo por `cleanBattle` em `server/src/battles.js`.
- Paletas: `src/theme/palettes.ts` ↔ `PALETTES` em `server/src/groups.js`.
- Contrato site ↔ app (`window.aniqDesktop`, `/#/desktop-login?c=`, `aniquimator://login?code=`, `public/desktop.json`): apps instalados ficam com o código antigo até atualizar. Vale para os dois apps: `desktop/src/preload.cjs` e `desktop-tauri/src-tauri/src/bridge.js` (o beta usa `&app=beta` e `aniquimator-beta://`).

### Frontend

- `src/index.jsx` monta um `HashRouter` com rotas carregadas sob demanda. `LoginGate` envolve o app no modo nuvem. As telas de ficha, NPC e combate são montadas com `key={id}`.
- O visual está em transição. As telas antigas usam MUI 5. O visual novo usa Tailwind 4 + shadcn/Animate UI (`src/components/ui/`, `src/components/shell/`), e telas novas e reformas seguem esse estilo. `cn()` fica em `src/lib/utils.ts`.
- Tema: `src/theme/palettes.ts` (8 paletas, mais a `custom`) e `build.ts` (gera as variáveis CSS do Tailwind e o tema MUI). Fichas e grupos podem ter paleta própria.
- `src/libs/`: catálogos e contas de Fabula Ultima em JS puro. Os textos de regras são **resumos próprios** com `book` e `page`, nunca cópia dos livros. Catálogos são copiados para as fichas, então correções em itens já usados entram nas erratas (`spellErrata.js`, `rareErrata.js`, `savedTexts.js`). O bloco do Codex Extra em `classes.js` é gerado pelo script: não edite à mão.
- Tradução: `src/translation/data.json` + `t()`, com idioma fixo em `pt-BR`. Os catálogos usam chaves em inglês. Textos novos da interface costumam ir direto em português.
- O formato real da ficha está em `src/libs/newPlayer.js` e `character_model.md` (os tipos antigos de `src/types/` foram removidos).
- Componentes globais montados em `src/index.jsx` entram no primeiro carregamento: importe deles só arquivos pequenos (veja "Carregamento inicial" em `docs/frontend.md`).
- O build põe uma política de segurança (CSP) no `index.html` (`sitePolicy` em `vite.config.js`): endereço de fora novo (API, player, script) precisa entrar lá. Nada de `onclick=""` no HTML.
- A API tem limite de requisições em memória (`server/src/limits.js`); rota nova que pode ser abusada ganha uma regra lá.
- Markdown com HTML passa por `rehypeSafeHtml`; a API só grava coleções de `COLLECTIONS` e só serve imagens raster (veja `docs/seguranca.md`).
- Aliases: `@` → `src`, `@routes`, `@local-db`.

## Deploy

- API: Blueprint do Render (`render.yaml`, `rootDir: server`, health check `/health`). Site: Static Site do Render a partir da branch `aniquimator-sqlite-autosave`, com rewrite `/* → /index.html`. Postgres e login no Neon.
- As variáveis `VITE_*` entram no build: trocar uma exige gerar o site de novo.
- Beta em Tauri: aumente `version` em `desktop-tauri/src-tauri/tauri.conf.json` e faça push; `.github/workflows/desktop-beta.yml` monta e testa, e o repositório do beta publica.
- App para Windows: aumente `version` em `desktop/package.json` e faça push para `aniquimator-sqlite-autosave`. O `.github/workflows/desktop.yml` testa, monta o instalador NSIS, instala e abre com `--smoke-test`, passa o Defender, publica o Release e testa a atualização a partir da versão anterior.
- O Application ID do Discord fica em `public/desktop.json`, servido pelo site: trocar não exige versão nova do app.
