# Documentação técnica do Aniquimator

Documentação para quem vai mexer no código. O [README da raiz](../README.md) cobre o uso, o login e o deploy em linhas gerais. Aqui está o funcionamento por dentro.

## Índice

| Documento | Assunto |
|---|---|
| [Arquitetura](arquitetura.md) | As peças do sistema e como uma alteração viaja do clique até os outros aparelhos |
| [Dados e sincronização](dados-e-sincronizacao.md) | A camada `src/local-db`: API estilo Firestore, motores nuvem e local, auto-save, backups |
| [Modelo de dados](modelo-de-dados.md) | Tabelas do Postgres, coleções e formato das fichas, NPCs e encontros |
| [API](api.md) | Todas as rotas do servidor, regras de acesso, limites e estado em memória |
| [Autenticação](autenticacao.md) | Neon Auth, sessão própria, login do app de computador, vínculo com o Discord |
| [Grupos](grupos.md) | Mesas: mestre, convites, funções liga/desliga, efeitos, momentos, chat, ofertas, combate da mesa |
| [Frontend](frontend.md) | Rotas, shell, temas, abas, ficha do personagem, NPCs, simulador de combate, tradução |
| [Regras de Fabula Ultima](regras-fabula-ultima.md) | Como `src/libs` modela classes, feitiços, equipamento e contas da ficha |
| [App para Windows](desktop.md) | O app Electron: janela, ponte com o site, atualização, Discord, release |
| [Desenvolvimento e deploy](desenvolvimento-e-deploy.md) | Ambiente local, variáveis, testes, Render, Neon, lançamento |
| [Segurança](seguranca.md) | Modelo de ameaça, proteções por camada, correções da auditoria e riscos conhecidos |

O formato completo da ficha de personagem continua em [`character_model.md`](../character_model.md).

## Mapa do repositório

O repositório tem quatro projetos independentes. Cada um tem o seu `package.json` e o seu lockfile.

| Pasta | O que é | Tecnologia |
|---|---|---|
| `/` (raiz) | O site | Vite 6, React 19, MUI 5, Tailwind 4 + shadcn/Animate UI, sql.js |
| [`server/`](../server) | A API | Node 20 puro (`node:http`, sem framework). Única dependência: `pg` |
| [`desktop/`](../desktop) | App para Windows | Electron + electron-updater |
| [`desktop-tauri/`](../desktop-tauri) | O mesmo app em Tauri (beta) | Rust + Tauri |

Outras pastas:

| Pasta | Conteúdo |
|---|---|
| [`public/`](../public) | Arquivos servidos como estão: ícones, `manifest.json`, `desktop.json` (ID do Discord), páginas de termos e privacidade |
| [`scripts/`](../scripts) | `codex_classes.py`, que gera as classes do Codex Extra em `src/libs/classes.js` e as traduções |
| [`.github/workflows/`](../.github/workflows) | `desktop.yml`, que testa, monta e publica o app para Windows |
| `render.yaml` | Blueprint do Render para a API |

Dentro de `src/`:

| Pasta | Conteúdo |
|---|---|
| `local-db/` | Camada de dados: substitutos do Firebase, motores nuvem/local, sessão, chamadas à API de grupos, chat, presença, combate da mesa |
| `routes/` | Páginas (uma pasta por rota) |
| `components/` | Componentes. `shell/` e `ui/` formam o visual novo; `player/`, `npc/`, `combatSim/` e `battle/` são as telas de jogo |
| `libs/` | Regras e dados de Fabula Ultima, sem React (com poucas exceções `.jsx` para ícones) |
| `lib/` | Utilidades do app: URL, compressão de imagem, ponte com o desktop, backup no Google Drive |
| `hooks/` | `useAutoSave` e utilidades de download/upload |
| `theme/` | Paletas e geração de tema (MUI + variáveis CSS do Tailwind) |
| `translation/` | Textos (`data.json`) e a função `t` |
| `types/` | Só `Theme.d.ts` (tipos do tema MUI). Os tipos antigos das fichas foram removidos; o formato real está em `src/libs/newPlayer.js` e `character_model.md` |
| `stores/` | Um store Zustand (configurações do simulador de combate) |

## Convenções

- Código, comentários, interface e mensagens de commit em **português do Brasil**. Os nomes internos herdados do projeto original (chaves das fichas, nomes de classes e habilidades, chaves de tradução) ficam em inglês.
- Os textos de regras nos catálogos (`src/libs`) são **resumos próprios**, não cópia dos livros. Cada item indica livro e página.
- No servidor e na camada de dados, o cabeçalho de cada arquivo explica o que ele faz. Leia-o antes de mexer.

## Glossário

| Termo | Significado |
|---|---|
| Ficha / personagem / PC | Documento da coleção `player-personal` |
| NPC / adversário | Documento da coleção `npc-personal`. Pode ser **publicado** (`published: true`), e aí todos veem |
| Compêndio | Página `/npc-compedium`: a Biblioteca (consulta dos catálogos) e os NPCs publicados por todos |
| Encontro | Documento de `encounters`: um combate preparado no simulador, com NPCs, rodadas, relógios e registro |
| Grupo / mesa | Grupo de jogo na API (tabela `groups`). Quem cria é o **mestre** (`role = 'master'`); os outros são jogadores (`player`) |
| Colocar a ficha no grupo | Pôr o id do grupo no campo `groups` da ficha. O mestre passa a abrir a ficha e os outros membros veem um resumo |
| Efeito | Algo que um personagem aplicou em outro dentro do grupo (`groups.effects`) |
| Efeito em si mesmo | Feitiço, habilidade, dança, terioforma ou símbolo que o personagem ativou em si (`selfEffects` na ficha) |
| Momento | Fim da cena, descanso ou fim da sessão. O mestre marca para a mesa, e as fichas liberam usos e encerram efeitos |
| Combate da mesa | Encontro que o mestre abriu para os jogadores acompanharem e mandarem ações (`groups.battle`) |
| Oferta | Item ou zênites que um personagem manda para outro do mesmo grupo (tabela `item_offers`) |
| Zênite | A moeda do jogo (`info.zenit` na ficha) |
| Sala de rolagens | Página `/roller/:scope`. As rolagens ficam em `rolls`, separadas pelo campo `scope` |
| Modo nuvem / modo local | Com conta (dados no Postgres via API) ou sem conta (SQLite no navegador). Veja [Dados e sincronização](dados-e-sincronizacao.md) |
| DRolling | Bot do Discord que publica as rolagens do grupo num canal |
