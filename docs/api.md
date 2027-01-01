# API (`server/`)

Node 20 puro, sem framework. Todas as rotas estão em [`server/src/app.js`](../server/src/app.js), num roteador escrito à mão (`route` e `groupRoutes`). O cabeçalho do arquivo lista as rotas principais.

## Organização

| Arquivo | Responsabilidade |
|---|---|
| [`index.js`](../server/src/index.js) | Lê as variáveis de ambiente, cria o pool do `pg` (máx. 5 conexões), roda as migrações e sobe o servidor HTTP |
| [`app.js`](../server/src/app.js) | Roteamento, validação, caches em memória, CORS, erros |
| [`auth.js`](../server/src/auth.js) | Confere o JWT do Neon Auth e cria/lê a sessão própria |
| [`store.js`](../server/src/store.js) | Tabela `docs`, usuários e perfil, regra de visibilidade, `seqHint` |
| [`groups.js`](../server/src/groups.js) | Grupos, membros, convites, roster, efeitos, momentos, vínculo com o Discord, combate salvo |
| [`features.js`](../server/src/features.js) | Funções que o mestre liga e desliga, e o filtro do que cada jogador vê |
| [`battles.js`](../server/src/battles.js) | Combate da mesa: validação campo a campo, memória + banco, ações e golpes |
| [`chat.js`](../server/src/chat.js) | Mensagens da mesa e particulares |
| [`offers.js`](../server/src/offers.js) | Ofertas de itens e zênites |
| [`history.js`](../server/src/history.js) | Versões anteriores das fichas |
| [`charstate.js`](../server/src/charstate.js) | Resumo em memória do estado dos personagens (condições, efeitos, PV/PM/PI) |
| [`presence.js`](../server/src/presence.js) | Presença em memória |
| [`views.js`](../server/src/views.js) | Quem está com cada ficha aberta, em memória |
| [`moments.js`](../server/src/moments.js) | Quais efeitos acabam em cada momento (mesma regra de `src/libs/moments.js`) |
| [`bot.js`](../server/src/bot.js) | Ponte com o bot DRolling (fila de rolagens, long polling) |
| [`desktop-login.js`](../server/src/desktop-login.js) | Código de uso único para o login do app de computador |
| [`db-config.js`](../server/src/db-config.js) | Converte a URL do Neon em configuração do `pg` com SSL verificado |

As funções `create*` recebem as dependências (`pool`, `now`, `fetchImpl`), o que permite testar sem banco.

## Convenções

- **Autenticação:** `Authorization: Bearer <token da sessão>`. Exceções sem sessão: `/health`, `POST /api/auth/neon`, `POST /api/auth/desktop/finish`, `/api/img/*` e `/api/bot/*`.
- **Corpo:** JSON, até 15 MB (`MAX_BODY`), porque fichas podem levar imagens em base64.
- **Respostas:** JSON com `Cache-Control: no-store`, em gzip a partir de 1 KB para quem aceita. Erro: `{ "error": "mensagem em português" }`. Erros 5xx viram "Erro interno no servidor." e o detalhe vai para o log.
- **Nomes:** coleções e ids precisam casar com `^[A-Za-z0-9_.-]{1,100}$`.
- **CORS:** `ALLOWED_ORIGIN` é `*` (padrão) ou uma lista separada por vírgula; com lista, a API devolve em `Access-Control-Allow-Origin` só a origem de quem pediu, se estiver nela. O primeiro endereço da lista é o site usado nas prévias de link.
- **Limite de requisições:** `limits.js`, só em memória, por sessão ou IP. Acima do limite, 429 com `Retry-After`. Os números estão em [Segurança](seguranca.md).
- **Arquivos:** `http.js` (resposta JSON com gzip e leitura do corpo) e `validate.js` (nomes, coleções, textos, imagens e webhooks) ficam fora do `app.js`, que só tem as rotas.
- **Toda requisição autenticada** marca o "visto por último" em memória ([`seen.js`](../server/src/seen.js)). Ele vai para `users.last_seen` de carona, quando outra consulta já acordou o banco (no máximo a cada 10 min) ou quando a API desliga.
- **Depois de qualquer rota de grupo que não seja GET**, `groupsRev` aumenta. Isso invalida a `groupsKey` em cache e faz os aparelhos ressincronizarem.

## Rotas

### Público e login

| Método | Caminho | Corpo → resposta |
|---|---|---|
| GET | `/health` ou `/` | `{ ok: true, service: "aniquimator-api" }` (health check do Render) |
| POST | `/api/auth/neon` | `{ token }` (JWT do Neon Auth) → `{ token, user }`. Cria/atualiza o usuário e aceita convites pendentes para o e-mail |
| POST | `/api/auth/desktop` | Logado. `{ challenge }` → `{ code }` de uso único (2 min) |
| POST | `/api/auth/desktop/finish` | `{ code, verifier }` → `{ token, user }` |
| GET | `/api/public/sheet/:código` | Ficha do link público (sem login), sem `uid`, mesas, anotações e controles internos ([`shares.js`](../server/src/shares.js)); 404 se o link foi desligado. Cache de 1 min |
| GET | `/api/img/:tipo/:id/:hash` | Imagem embutida (`tipo` = `group`, `user`, `char`, `charcover` (capa da ficha), `npc`, `handout`, `tablepic` ou `encimg` (imagem do combate, `look.img` do encontro); `hash` = 16 primeiros hex do MD5 da data URL). Cache de 1 ano, `immutable` |

### Conta

| Método | Caminho | Observação |
|---|---|---|
| GET | `/api/music/:serviço/:tipo/:id` | Título, autor e capa (`{ title, by, image }`) de uma música do `spotify` ou do `youtube`, pelo oEmbed deles ([`music-preview.js`](../server/src/music-preview.js)). Só em memória (1 dia), sem banco; 60 por minuto |
| GET | `/api/me` | `{ user, seq, groupsKey }` |
| GET / PATCH | `/api/profile` | Nome (até 40) e foto (até 120 KB) escolhidos no Aniquimator. O GET também traz `drolling` (personagens do DRolling enviados pelo bot) e `discordPrefs`; o PATCH aceita `discordPrefs` (`connected`, `character`, `picture`, `mention`, `dice`, `text`; ver `cleanDiscordPrefs` em `store.js`) |
| POST | `/api/profile/discord/code` | Código de 8 caracteres (15 min) para `/aniquimator conta` no Discord |
| DELETE | `/api/profile/discord` | Desvincula a conta do Discord |
| POST | `/api/presence` | `{ state: online\|away\|offline }` → `{ ok, battles }` (combates abertos nos grupos da pessoa, um item por combate, com `encounterId`, `round`, `own`, a imagem (`img`) ou o ícone (`icon`) do combate e os ids de quem está na luta em `chars`) |

### Documentos e sincronização

| Método | Caminho | Observação |
|---|---|---|
| GET | `/api/docs/:coleção` | `{ seq, docs: [{ id, data, seq, owner }] }`, só o que a pessoa pode ver |
| GET | `/api/docs/:coleção/:id` | `{ doc }` ou `{ doc: null }` |
| PUT | `/api/docs/:coleção/:id` | `{ data, base? }` → `{ seq }`. 400 se a coleção não está em `COLLECTIONS` (`store.js`). 403 se o documento é de outra pessoa (em `player-personal`, o mestre de um grupo da ficha também grava). 409 com `{ doc }` se a ficha mudou depois de `base`. Filtra `data.groups` para grupos de que o dono participa. Em `player-personal`, guarda a versão anterior no histórico e atualiza o resumo em memória |
| DELETE | `/api/docs/:coleção/:id` | Exclusão lógica → `{ seq }` |
| GET | `/api/changes?since=N` | `{ seq, changes: [{ collection, id, data, deleted, owner, seq }], more, groupsKey }`, lotes de 500. Documentos que a pessoa deixou de poder ver chegam como `deleted: true`. Sem novidade, responde da memória |
| POST | `/api/import` | `{ docs: [{ collection, id, data }] }` → `{ imported, skipped }`. Reescreve `data.uid` para quem importa |
| GET | `/api/export` | `{ user, docs }` com todos os documentos da pessoa |

### Histórico, fotos e visualização de fichas

| Método | Caminho | Observação |
|---|---|---|
| GET | `/api/history/:ficha?before=id` | `{ versions: [{ id, at, data }], more }`, 10 por página, só o dono |
| POST | `/api/history/:ficha` | Guarda a versão atual agora (usado antes de restaurar) → `{ kept }` |
| GET, POST, DELETE | `/api/share/:ficha` | Link público da ficha, só o dono: `{ token }` atual (ou null), cria (ou devolve o que existe), desliga |
| GET | `/api/photo/:ficha` | `{ url }` pública da foto do personagem (para o Discord Rich Presence), se a pessoa pode ver a ficha |
| POST | `/api/views/:ficha` | Batida "estou com a ficha aberta" → `{ viewers: [{ uid, name, isOwner, isMaster }] }`. `{ leave: true }` avisa a saída |

### Grupos

Todas exigem ser membro do grupo; "mestre" indica as que exigem ser o dono.

| Método | Caminho | Quem | Observação |
|---|---|---|---|
| GET | `/api/groups` | — | `{ groups }` com membros, roster, efeitos, funções, momentos e presença |
| POST | `/api/groups` | — | `{ name, description, theme }`. Até 30 grupos criados por pessoa |
| GET | `/api/groups/join/:código` | — | Prévia `{ group, member }` |
| POST | `/api/groups/join/:código` | — | `{ password? }`. Entra (até 40 membros) ou, com autorização, devolve `{ asked: "pending" }`. DELETE desiste do pedido |
| POST | `/api/groups/:id/requests/:uid` | mestre | `{ accept }`: aprova ou recusa quem pediu para entrar |
| POST, PATCH · PATCH, DELETE | `/api/groups/:id/npcs` · `/:npc` | mestre | `{ npcIds }` ou `{ name }`; PATCH `{ from, cat, ids, hidden }` cria, renomeia, oculta ou exclui uma categoria, `{ order }` muda a ordem · `{ status, shown, alias, note, name, cat }`. Ver [NPCs do grupo](grupos.md#npcs-do-grupo) |
| GET · POST · PUT, DELETE | `/api/groups/:id/classes` · `/:classe` | membro · mestre | Classes da mesa. Jogadores recebem só as publicadas |
| GET | `/api/groups/:id` | membro | `{ group }`. Com `?as=player`, o mestre recebe o que um jogador sem personagens receberia; vale também em `/table`, `/classes`, `/journal` e `/presence` (veja [Ver como jogador](grupos.md#ver-como-jogador)) |
| PATCH | `/api/groups/:id` | mestre | Campos, `image` (banner), `avatar` (perfil), `discordWebhook`, `hideStatuses`, `features`, `spotify` (`{ url }` de playlist ou álbum; `null` remove), `youtube` (`{ url }` de playlist ou vídeo; `null` remove), `discordInvite` (convite do servidor; nome e ícone lidos por [`discord-invite.js`](../server/src/discord-invite.js) ao salvar), `links` (links úteis da mesa: até 30, só `http(s)`, validados por `cleanLinks`), `roll20` (`{ url, name }` ou `null`; convite conferido por [`roll20.js`](../server/src/roll20.js)) |
| DELETE | `/api/groups/:id` | mestre | Exclui e tira o grupo das fichas |
| POST | `/api/groups/:id/code` | mestre | Novo código de convite |
| POST | `/api/groups/:id/invites` | mestre | `{ email }`: adiciona quem já tem conta ou guarda convite (até 40 pendentes) |
| DELETE | `/api/groups/:id/invites/:email` | mestre | Cancela convite |
| DELETE | `/api/groups/:id/members/:uid` | mestre, ou a própria pessoa | Remove ou sai. O mestre não pode sair do próprio grupo |
| POST | `/api/groups/:id/transfer` | mestre | `{ uid }` passa o posto de mestre |
| POST | `/api/groups/:id/effects` | membro | `{ targetId, title, text, duration, fromName }`. Até 60 efeitos |
| DELETE | `/api/groups/:id/effects/:effectId` | quem aplicou, dono do alvo ou mestre | |
| POST | `/api/groups/:id/moment` | mestre | `{ kind: scene\|rest\|session }`. Grava a hora e tira os efeitos que acabam nesse momento |
| POST | `/api/groups/:id/characters/:ficha/remove` | dono da ficha ou mestre | Tira a ficha do grupo e os efeitos sobre ela |
| POST | `/api/groups/:id/offers` | dono da ficha de origem | `{ fromCharId, toCharId, kind, item?, amount? }`. Sem `fromCharId`, o **mestre** entrega uma recompensa (remetente "O mestre") |
| POST | `/api/groups/:id/roll` | membro | Envia uma rolagem ao Discord (webhook e/ou fila do bot). Intervalo mínimo de 800 ms por pessoa |
| GET · POST · DELETE | `/api/groups/:id/check` | membro | Teste em grupo aberto (memória). POST `/support` e `/lead` mandam as rolagens |
| POST | `/api/groups/:id/flash` | membro | "Mostrar à mesa" de uma habilidade (`flashes.js`, só memória). O cartão (`cleanCard`: tipo `reveal` para um personagem revelado no combate, só com nome, `sub`, `by` e `img` https ou base64 de até 160 KB; tipo `roll` com até 4 dados de 1 a 20, `mod`, `total`, `crit`, `fumble`, nome e quem rolou; tipo `react` com `r` em `REACTIONS` (fire, clap, wow, laugh, heart, skull), `to` (chave do cartão: `pc:<id>` ou combatId) e `toName`; tipo `summary` (resumo do fim da luta, mesmo formato de `skill`); ou tipo `skill` ou `spell`, nome, ícone, quem mostrou, classe e cor, estrelas, limite, alvos, ofensivo, até 6 `facts` e texto até 2400 letras) chega aos outros membros por 45 s no campo `flashes` de `/api/changes`. Uma por pessoa a cada 4 s (429); reações têm a sua própria espera, de 1,5 s. Até 8 cartões por grupo |
| GET · POST | `/api/groups/:id/journal` | membro | Diário da campanha; `PUT`/`DELETE /:entrada` para o autor ou o mestre |
| POST | `/api/groups/:id/discord/code` | mestre | Código para `/aniquimator vincular` (15 min) |
| DELETE | `/api/groups/:id/discord` | mestre | Desvincula o bot |
| GET | `/api/groups/:id/presence` | membro | `{ presence, last, states, statesHidden, v }`, sem ir ao banco. `v` muda quando a lista de grupos precisa ser buscada de novo |
| GET | `/api/groups/:id/table` | membro | `{ table: { v, clocks, handouts, shops, next, call, chest, wiki, maps, poll, xcard, safety, rolls } }`, da memória. Jogadores recebem só o que é público; `chest` só com o baú ligado |
| POST · DELETE | `/api/groups/:id/table/chest/deposit` · `/take` · `/zenit` · `/chest/:id` | membro (com personagem seu) · mestre | Baú: guardar `{ charId, who, kind, item, qty }`, pegar `{ charId, who, id, qty }` → `{ taken }`, zênites `{ charId, who, delta }`; o mestre pode mandar sem `charId` e tirar um item (DELETE). 403 com `partyChest` desligado |
| POST · POST · POST · DELETE | `/api/groups/:id/table/poll` · `/poll/close` · `/vote` · `/poll` | membro, com `polls` ligado (encerrar e tirar: quem criou ou o mestre) | Enquete `{ question, options, anonymous }`, só memória, uma por mesa; voto `{ id, option }` (dá para mudar). Na saída: `counts`, `total`, `mine` e `voters` (uids, só se não for anônima) |
| POST, DELETE · POST, DELETE · PATCH | `/api/groups/:id/table/xcard` · `/safety[/:id]` · `/safety` | membro · mestre (PATCH) | Carta X (só memória, some em 20 min; tira o mestre ou quem tocou), linhas e véus `{ kind, text }` (tira quem sugeriu ou o mestre) e `{ reveal }`: o mestre vê quem tocou a carta X. 403 com `safetyTools` desligado |
| POST | `/api/groups/:id/table/rolls` | membro (personagem seu) | Rolagem da ficha `{ charId, who, title, total, dice, crit, fumble }`, só memória (últimas 40). Personagem oculto: só o dono e o mestre veem; com `tableRolls` desligado (padrão), nada é guardado |
| GET, POST, DELETE | `/api/groups/:id/watch` | mestre | Link de espectador: `{ token }` |
| GET | `/s/:token` · `/w/:token` | sem login | Página HTML só com a prévia do link (Open Graph: título, descrição e retrato da ficha pública, ou nome da mesa do link de espectador) e redirecionamento para `#/ficha/:token` ou `#/assistir/:token` no site (`ALLOWED_ORIGIN`). Os links que o site copia usam estes endereços |
| GET | `/api/public/watch/:token` | sem login | `{ name, chars, battle, table: { clocks, handouts }, v }` como um jogador vê, sem ocultos, pedidos nem golpes; `?v=` devolve `{ same }`. Responde da memória; o resumo da mesa é lido de novo só quando algum grupo muda (ou a cada 5 min) |
| POST, PATCH, DELETE | `/api/groups/:id/table/wiki[/:id]` · `/maps[/:id]` | mestre | Páginas e locais. `image` (data URL) junto, e `null` tira a imagem. Em local, `markers` é a lista inteira. POST devolve `{ id, table }` |
| POST, PATCH, DELETE · POST, PATCH, DELETE · PUT · POST, DELETE | `/api/groups/:id/table/shops[/:id]` · `/goods[/:id]` · `/next` · `/call` | mestre | Lojas, mercadorias (`shopId` ao criar), próxima sessão e teste pedido |
| POST | `/api/groups/:id/table/buy` · `/rsvp` · `/roll` | membro | Compra (só com ficha sua no grupo), presença e rolagem do teste pedido |
| GET | `/api/groups/:id/rewards?since=` | mestre | Recompensas entregues, para o resumo da sessão |
| POST, PATCH, DELETE | `/api/groups/:id/table/clocks[/:id]`, `/handouts[/:id]` | mestre | Cria, altera ou exclui; devolve a mesa. Em `handouts`, `show: true` mostra e `false` recolhe |

### Chat

| Método | Caminho | Observação |
|---|---|---|
| GET | `/api/groups/:id/chat?with=<uid>&after=&before=` | Mesa (sem `with`) ou conversa particular. Páginas de 60 |
| POST | `/api/groups/:id/chat` | `{ text, to? }`, até 1000 caracteres, intervalo mínimo de 400 ms |
| DELETE | `/api/groups/:id/chat/:msgId` | Autor; o mestre também apaga mensagens da mesa |
| GET | `/api/groups/:id/chat/summary` | Última mensagem de cada conversa no grupo |
| GET | `/api/chat/summary` | `{ threads, gifts, groupsKey }`: última mensagem de cada conversa em todos os grupos (últimos 30 dias) e os presentes pendentes (`offers.forUser`, em cache), para o sino e os avisos em pop-up |

### Ofertas

| Método | Caminho | Observação |
|---|---|---|
| GET | `/api/offers?charId=` | Só o dono da ficha. Recebidas pendentes e enviadas pendentes ou recusadas |
| POST | `/api/offers/:id/accept` · `/decline` | Quem recebe (`pending` → `accepted`/`declined`) |
| POST | `/api/offers/:id/cancel` | Quem enviou (`pending` → `cancelled`) |
| POST | `/api/offers/:id/returned` | Quem enviou, depois de devolver o item recusado à ficha (`declined` → `returned`) |

### Combate da mesa

| Método | Caminho | Quem | Observação |
|---|---|---|---|
| GET | `/api/groups/:id/battles` | membro | `{ battles: [{ id, title, round, openedAt, roundAt, own, side, party, npcs, watchers, map?, faces?, turn?, calm?, scenario? }] }`: os combates abertos da mesa (até 6), com a prévia do mapa que a mesa vê (`map`, `faces`) de quem é a vez e se está sem combate (`calm`) e se é o cenário da mesa (`scenario`) |
| GET | `/api/groups/:id/battle?encounter=&v=` | membro | `{ battle, v }` ou `{ same: true }` se a versão `v` não mudou. Sem `encounter`, o combate mexido por último. `battle.id` é o encontro, e `own` diz se a pessoa abriu |
| PUT | `/api/groups/:id/battle` | mestre | `{ encounterId, battle, open }`. `open: true` abre mais um combate (409 passando de 6), sem fechar os outros |
| DELETE | `/api/groups/:id/battle?encounter=` | mestre | Encerra esse combate (sem `encounter`, todos da mesa) |
| POST | `/api/groups/:id/battle/vote?encounter=` | quem tem personagem na luta | `{ target }` (id do personagem ou null): voto em quem age na vez dos jogadores |
| POST | `/api/groups/:id/battle/actions?encounter=` | dono do personagem | Pedido do jogador: ataque, feitiço, nota ou fim de turno. `conds` e `mploss` dizem as condições e os PM que o alvo perde se o mestre aceitar. Até 8 pendentes por pessoa |
| POST | `/api/groups/:id/battle/actions/:id` | mestre (`done`/`declined`) ou autor (`cancelled`) | Ao concluir, o jogador só fica sabendo se acertou cada alvo |
| POST | `/api/groups/:id/battle/hits` | mestre | `{ charIds, mode, amount, type, conds, from }`: dano, cura ou condição |
| POST | `/api/groups/:id/battle/hits/:id` | dono do alvo (`accepted`/`declined`) ou mestre (`cancelled`) | |

O fluxo completo está em [Grupos](grupos.md#combate-da-mesa).

### Bot DRolling

Autenticadas pelo token de cada canal (ou pela chave do bot), não pela sessão:

| Método | Caminho | Observação |
|---|---|---|
| POST | `/api/bot/link` | `{ code, guildId, guildName, channelId, channelName }` → `{ token, group }`. Guarda só o hash do token |
| POST | `/api/bot/account` | Cabeçalho `x-bot-key` = `BOT_API_KEY`. `{ code, discordId, discordName }` vincula a conta do Discord a um usuário |
| GET / PUT | `/api/prefs` | Preferências do site guardadas na conta (`src/local-db/prefsSync.js`): `{ prefs: { chave: texto }, at }`. Só chaves `aniq.`, `aniq:` e `aniquimator.` (`cleanPrefs`). O PUT só grava se `at` for mais novo; se não, devolve a versão guardada. Chamada ao abrir o site e no máximo uma vez por minuto ao voltar para a aba, nunca em laço |
| POST | `/api/bot/characters` | Cabeçalho `x-bot-key`. `{ discordId, characters: [{ id, name, color?, image? }] }` (até 50) guarda os personagens do DRolling dessa conta → `{ linked }` |
| POST | `/api/bot/roll` | Cabeçalho `x-bot-key`. `{ discordId, dice: [{ sides, value }], total, crit, fumble, label }`: rolagem feita no DRolling por quem vinculou a conta. Entra no pedido de combate mais novo dessa pessoa que espera "rolar no Discord" (`action.discord === true`, em qualquer combate aberto, só memória): grava `total`, `dice` e crítico ou falha pela regra de Fabula (dois dados iguais, 6 ou mais; dois 1) e, com `base`, o dano (RA + base). A conta do Discord é procurada no banco só na primeira vez e fica em memória por 10 min → `{ matched, title? }` |
| POST | `/api/bot/poll` | `{ tokens, wait }` → `{ rolls: [{ token, roll }], invalid }`. Espera até `wait` segundos (máx. 25) |
| POST | `/api/bot/unlink` | `{ token }` desvincula o canal |

## Visibilidade dos documentos

`visibleSql(n)` em [`store.js`](../server/src/store.js) gera a condição usada nas listas, na leitura de um documento e em `/api/changes`. A pessoa vê um documento quando:

1. é a dona; **ou**
2. a coleção está em `PUBLIC_READ` (hoje só `rolls`). Coleções fora de `COLLECTIONS` não são aceitas na gravação; **ou**
3. é um NPC com `data.published = 'true'`; **ou**
4. a coleção está em `SHAREABLE` e `data.groups` contém um grupo em que a pessoa é **mestre**.

O resultado passa por `COALESCE(..., false)` porque um campo ausente produziria `NULL`, e `NOT NULL` deixaria passar documentos dos outros. Esse caso tem teste em [`server/test/visibility.test.js`](../server/test/visibility.test.js).

Os outros membros do grupo não leem a ficha. Eles recebem o resumo (`rosterOfMyGroups` em `groups.js`), filtrado por `limitForPlayer` conforme as funções do grupo.

## Estado em memória

O que vive só no processo da API e é perdido ao reiniciar (o que é aceitável):

| Estrutura | Onde | Para quê |
|---|---|---|
| `seqHint` | `store.js` | Maior `seq` conhecido: `/api/changes` responde "nada novo" sem consultar o banco |
| `groupsRev` + `keyCache` | `app.js` | `groupsKey` de cada pessoa sem consultar o banco |
| `chatLast`, `chatRev`, `summaryCache` | `app.js` | "Há mensagem nova?" e resumos do chat sem consultar o banco |
| `memberCache`, `hideCache` (até `groupsRev` mudar) | `app.js` | Membros e funções de cada grupo |
| `rosterRev` | `charstate.js` | Versão da lista de personagens e pessoas de cada grupo: muda quando o resumo de uma ficha, um nome ou uma foto muda |
| `imageCache` (300 itens) | `app.js` | Imagens decodificadas de `/api/img` |
| `tables` | `table.js` | Relógios e itens mostrados de cada grupo. Lidos do banco uma vez; as imagens ficam só no banco |
| `seen` | `seen.js` | "Visto por último" ainda não gravado |
| `presence` (100 s sem sinal = offline; 5 min se ausente) | `presence.js` | Online/ausente/offline |
| `views` (30 s) | `views.js` | Quem está com a ficha aberta |
| `charStates` | `charstate.js` | Condições, aumentos, efeitos em si e PV/PM/PI de cada personagem em grupo. Carregado do banco por grupo na primeira consulta e atualizado a cada `PUT` |
| Fila do bot (3 min, 200 itens por grupo) | `bot.js` | Rolagens esperando o bot |
| Códigos do login desktop (2 min) | `desktop-login.js` | |
| Combates abertos | `battles.js` | Lidos do banco uma vez quando a API sobe; cada mudança grava em `groups.battle`. Somem depois de 12 h sem uso |
| Limitadores de taxa | `app.js` | Rolagens (800 ms) e chat (400 ms) por pessoa |

## Validação

As funções `clean*` do `app.js` e do `battles.js` aceitam só campos conhecidos, com tamanho e tipo limitados:

- `cleanImage`: data URL de png/jpeg/webp/gif ou URL https, até `LIMITS.image`.
- `cleanWebhook`: só webhooks do próprio Discord (impede usar a API para chamar outros sites).
- `cleanRoll` e `discordPayload`: montam a rolagem com textos cortados e `allowed_mentions: { parse: [] }`.
- `cleanBattle`, `cleanAction` e `cleanHit`: o combate da mesa só guarda o que os jogadores podem ver.

Limites (`LIMITS` em `groups.js`, `CHAT_LIMITS`, `OFFER_LIMITS`, `HISTORY`):

| Limite | Valor |
|---|---|
| Grupos criados por pessoa | 30 |
| Membros por grupo / convites pendentes | 40 / 40 |
| Nome / descrição do grupo | 60 / 500 caracteres |
| Imagem do grupo | ~600 KB de data URL |
| Efeitos ativos por grupo / texto do efeito | 60 / 800 caracteres |
| Mensagem de chat | 1000 caracteres |
| Ofertas pendentes por pessoa / tamanho do item / zênites | 30 / 20 KB / 10.000.000 |
| Histórico | 1 versão a cada 5 min por ficha; ficam as 40 mais recentes e, das mais antigas, a última de cada dia nos últimos 30 dias |

## Testes

`cd server && npm test` roda `node --test`, que encontra todos os arquivos de [`server/test/`](../server/test). Os testes usam pools e `fetch` falsos, então não precisam de banco. Exemplos de cobertura: regras de visibilidade, cache de `/api/changes`, sessão e JWT, login desktop, histórico, ofertas, combate da mesa, ponte com o bot.

Um arquivo só: `node --test test/battles.test.js`.

### Quem está assistindo ao combate da mesa

Cada `GET /api/groups/:id/battle` de um jogador marca, só em memória, a hora da leitura (`watching` em `app.js`). Para o mestre, a resposta traz `battle.watchers`: os uids que leram nos últimos 20 s, em ordem. Encerrar o combate (`DELETE`) limpa a lista. Não há ida ao banco.
