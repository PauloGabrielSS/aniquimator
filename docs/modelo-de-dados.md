# Modelo de dados

## Postgres (modo nuvem)

O esquema é criado quando a API sobe, com `CREATE … IF NOT EXISTS` e `ALTER TABLE … ADD COLUMN IF NOT EXISTS`. Não há pasta de migrações: para mudar o esquema, acrescente comandos idempotentes ao SQL do módulo responsável.

| Onde está o SQL | Tabelas |
|---|---|
| `SCHEMA_SQL` em [`server/src/store.js`](../server/src/store.js) | `users`, `docs`, `groups`, `group_members`, `group_messages`, `group_invites` |
| `OFFERS_SCHEMA` em [`server/src/offers.js`](../server/src/offers.js) | `item_offers` |
| `CLASSES_SCHEMA` em [`server/src/classes.js`](../server/src/classes.js) | `group_classes` e a coluna `groups.classes_rev` |
| `JOURNAL_SCHEMA` em [`server/src/journal.js`](../server/src/journal.js) | `group_journal` |
| `TABLE_SCHEMA` em [`server/src/table.js`](../server/src/table.js) | `group_handouts` e as colunas `groups.table_clocks` e `groups.table_extra` |
| `HISTORY_SCHEMA` em [`server/src/history.js`](../server/src/history.js) | `sheet_versions` |

As datas da aplicação são `BIGINT` em milissegundos (`Date.now()`). Só `users.created_at` e `users.last_login` são `TIMESTAMPTZ`.

### `docs`: a tabela genérica

Todos os dados de jogo (fichas, NPCs, encontros, rolagens…) ficam aqui, como no Firestore.

| Coluna | Tipo | Observação |
|---|---|---|
| `collection` | TEXT | Nome da coleção (PK junto com `id`) |
| `id` | TEXT | Id do documento. Valores aceitos pela API: `[A-Za-z0-9_.-]{1,100}` |
| `owner_uid` | TEXT | Dono. Só ele grava e apaga |
| `data` | JSONB | O documento, sem o campo `id` |
| `deleted` | BOOLEAN | Exclusão lógica: o `data` vira `{}` e a linha continua, para a exclusão chegar aos outros aparelhos pelo `seq` |
| `created_at`, `updated_at` | BIGINT | ms |
| `seq` | BIGINT | `nextval('docs_seq')` a cada gravação, inclusive exclusão e mudanças feitas pela API (tirar ficha de grupo) |

Índices: `docs_seq_idx (seq)` e `docs_owner_idx (owner_uid)`.

Regra de gravação (`upsertDoc`): a linha só é sobrescrita se já for do mesmo dono ou se estiver excluída. Se for de outra pessoa, nenhuma linha volta e a API responde 403.

### `users`

| Coluna | Observação |
|---|---|
| `uid` | `neon:<sub do JWT>` |
| `email`, `name`, `picture` | Vêm do Neon Auth a cada login |
| `display_name`, `avatar` | Nome e foto escolhidos no Aniquimator (têm prioridade) |
| `last_seen` | "Visto por último" (gravado de carona em outras consultas, no máximo a cada 10 min) |
| `discord_id`, `discord_name` | Conta do Discord vinculada |
| `drolling_chars` | JSONB: personagens do DRolling da conta, enviados pelo bot (`/api/bot/characters`) |
| `prefs`, `prefs_at` | JSONB e hora (ms): preferências do site da conta (tema, acessibilidade...), para valerem em todo aparelho |
| `discord_prefs` | JSONB: conexão com o DRolling ligada ou não, personagem escolhido e o que aparece no Discord |
| `discord_code`, `discord_code_expires` | Código temporário para o vínculo |

### Grupos

**`groups`**

| Coluna | Observação |
|---|---|
| `id` | `g` + 12 caracteres base64url |
| `owner_uid` | Mestre atual |
| `name`, `description`, `theme` | `theme` é uma das paletas (`esmeralda`, `safira`, `neon`, `musgo`, `carmesim`, `obscura`, `ambar`, `grafite`) |
| `invite_code` | 8 caracteres sem 0/O/1/I, único |
| `image` | Data URL (até ~600 KB) ou URL https |
| `effects` | JSONB: lista de efeitos entre personagens |
| `features` | JSONB: funções que o mestre liga e desliga (só as alteradas; o resto usa o padrão) |
| `moments` | JSONB: `{ scene, rest, session }` com a hora da última marcação |
| `links` | JSONB: links úteis da mesa, `[{ id, title, url, note }]`, editados só pelo mestre |
| `discord_server` | JSONB: convite do servidor, `{ code, name, icon, expiresAt }` |
| `roll20` | JSONB: convite da campanha, `{ id, code, name }` |
| `avatar`, `image` | Imagem de perfil (quadrada) e banner (5:1): data URL ou link |
| `spotify` | JSONB: playlist ou álbum da mesa, `{ type, id }` |
| `youtube` | JSONB: playlist ou vídeo da mesa no YouTube, `{ type, id }` |
| `hide_statuses` | Esconde os ícones de status dos personagens dos outros (ajuste antigo) |
| `discord_webhook` | Webhook do canal (segredo, só o mestre vê) |
| `discord_code`, `discord_code_expires`, `discord_token_hash`, `discord_channel` | Vínculo com o bot DRolling |
| `battle` | JSONB: combate aberto para a mesa (veja [Grupos](grupos.md#combate-da-mesa)) |
| `created_at`, `updated_at` | `updated_at` entra na `groupsKey` que dispara a ressincronização |

**`group_members`**: `(group_id, uid)` PK, `role` (`master` ou `player`), `joined_at`. Com `ON DELETE CASCADE`.

**`group_invites`**: `(group_id, email)` PK, `invited_by`, `created_at`. Convites para quem ainda não tem conta; viram participação no primeiro login com aquele e-mail.

**`group_messages`**: `id` BIGSERIAL, `group_id`, `from_uid`, `to_uid` (NULL = conversa da mesa), `text`, `created_at`.

**`item_offers`**: `id`, `group_id`, `from_char`/`from_uid`/`from_name`, `to_char`/`to_uid`/`to_name`, `kind` (`weapon`, `custom`, `armor`, `shield`, `accessory`, `item`, `zenit`), `item` JSONB, `amount`, `status` (`pending`, `accepted`, `declined`, `cancelled`, `returned`).

**`group_journal`**: `id`, `group_id`, `kind` (`world`, `place`, `npc`, `villain`, `mystery`, `session`), `title`, `body`, `secret`, `data` (números da sessão), `author_uid`, `created_at`, `updated_at`.

**`groups.npcs`**: `[{ id, npcId, name, alias, note, status, shown, cat, at }]`. `npcId` nulo = sem ficha; com ficha, nome e retrato são lidos dela. **`groups.npc_cats`**: `[{ name, hidden }]`, na ordem do mestre.

**`group_classes`**: `id`, `group_id`, `data` (classe no formato de `classes.js`, com `about`, `look` e `heroics`), `published`, datas. `groups.classes_rev` muda junto.

**`group_requests`**: `group_id`, `uid`, `denied`, `created_at`: pedidos para entrar quando `groups.join_mode = 'approval'`.

**`group_handouts`**: `id`, `group_id`, `title`, `body`, `image` (data URL ou link), `shown_at` (nulo = só o mestre vê), `created_at`. Os relógios da mesa ficam em `groups.table_clocks`: `[{ id, name, sections, filled, public }]`. `groups.table_extra` guarda `{ shops: [{ id, name, open, items: [{ id, kind, name, item, price, stock }], sales }], next: { at, note, rsvp: { uid: resposta } } }` (a chave `shop`, de quando havia uma loja só, é convertida na leitura). `groups.table_chest`: `{ zenit, items: [{ id, kind, name, item, qty }], log: [{ at, who, text }] }`. `groups.table_world`: `{ wiki: [{ id, title, kind, text, revealed, pic: { id, hash }, at }], maps: [{ id, name, desc, revealed, party: { x, y }, markers: [{ id, x, y, label, kind, note, pageId, revealed }], pic, at }] }` (posições de 0 a 1).  `groups.table_safety`: `{ reveal, items: [{ id, kind: "line" | "veil", text, by }] }` (linhas e véus; `by` nunca sai na API). **`group_watch`**: `token`, `group_id` (único), `created_at`, para o link de espectador. **`group_pics`**: `id`, `group_id`, `image` (data URL), `created_at`, para as imagens da wiki e dos mapas.

**`sheet_shares`**: `token` (24 caracteres, aleatório), `char_id` (único), `owner_uid`, `created_at`. O código do link público fica aqui, nunca na ficha.

**`sheet_versions`**: `id`, `char_id`, `owner_uid`, `data` (imagens embutidas trocadas por `"__img__"`), `at` (o `updated_at` da versão), `saved_at`.

## Coleções

| Coleção | Conteúdo | Quem vê | Criada em |
|---|---|---|---|
| `player-personal` | Fichas de personagem | Dono e mestre dos grupos da ficha | Galeria de personagens |
| `npc-personal` | NPCs | Dono; todos se `published: true` | Galeria de NPCs |
| `encounters` | Encontros do simulador de combate | Só o dono | `/combat-sim` |
| `rolls` | Rolagens das salas | Qualquer pessoa logada | `/roller/:scope` |
| `rolls-prepared` | Rolagens guardadas para repetir | Só o dono | Sala de rolagens |
| `pc-folders` | Pastas da galeria de personagens e de NPCs (`{ uid, name, image, kind }`; sem `kind` é de personagens) | Só o dono | Galeria de personagens |
| `gm-tools` | Jornadas, masmorras, roteiros de sessão e criações do mestre | Só o dono | `/gm`, `/generate` |

As listas `SHAREABLE` e `OWNER_ONLY` em [`store.js`](../server/src/store.js) definem as regras. Uma coleção nova que não entrar em nenhuma delas fica **visível para qualquer pessoa logada**. Para dados pessoais, acrescente o nome em `OWNER_ONLY`, e também em `LOCAL_COLLECTIONS` de [`backup.js`](../src/local-db/backup.js) se ela deve ir junto no envio das fichas locais.

O campo `uid` dentro do documento é o dono do ponto de vista das telas (filtros como `where("uid", "==", user.uid)`). Quem garante o acesso na API é a coluna `owner_uid`.

## Ficha de personagem (`player-personal`)

O modelo de uma ficha nova está em [`src/libs/newPlayer.js`](../src/libs/newPlayer.js). A descrição campo a campo, herdada do projeto original, está em [`character_model.md`](../character_model.md).

Campos principais:

| Campo | Conteúdo |
|---|---|
| `uid`, `name`, `lvl`, `folder` | Dono, nome, nível (começa em 5) e pasta da galeria |
| `palette` | Paleta da ficha: id de `PALETTES` ou uma cor `#rrggbb` (muda as cores enquanto ela está aberta) |
| `themeStyle` | Tema visual da ficha: id de `STYLES` em `theme/styles.ts` (ausente = o de quem abre) |
| `spotify` | Playlist ou álbum do personagem, `{ type, id }` (ausente = nenhuma) |
| `youtube` | Playlist ou vídeo do personagem no YouTube, `{ type, id }` (ausente = nenhum) |
| `playtest` | `true` libera o material de teste nos seletores da ficha (ausente = desligado) |
| `info` | Identidade, tema, origem, descrição, idade/altura/peso, `bonds` (laços), `fabulapoints`, `exp`, `zenit`, `imgurl` |
| `attributes` | `dexterity`, `insight`, `might`, `willpower` (dados 6/8/10/12) |
| `stats` | `hp`, `mp`, `ip`, cada um `{ max, current }` |
| `statuses` | Condições (`slow`, `dazed`, `weak`, `shaken`, `enraged`, `poisoned`) e aumentos `dexUp`/`insUp`/`migUp`/`wlpUp`, que podem ser `true` (antigo, vale +1) ou um número de -3 a 3 |
| `immunities`, `affinities` | Imunidades a condições e afinidades por tipo de dano |
| `classes` | Classes com nível, benefícios, habilidades (`skills`), feitiços (`spells`) e poderes heroicos |
| `weapons`, `customWeapons`, `armor`, `shields`, `accessories`, `items` | Equipamento (`isEquipped` marca o que está em uso) |
| `customWeapons[].evolution` / `evolvedFrom` | Evolução da arma personalizada: a arma em que ela se transforma (com `evolveWhen`) e, depois de evoluir, a forma anterior para voltar (`evolveCustom`/`unevolveCustom` em `src/libs/customWeaponForm.js`). `accuracyCheck` aceita qualquer par de atributos, e `hands` (1 ou 2, padrão 2) diz quantas mãos a arma ocupa. `icon` (e `secondIcon`) guarda a chave do ícone escolhido ([`src/libs/weaponIcons.js`](../src/libs/weaponIcons.js)). A segunda forma pode ter `secondHands` e `secondQuality` (com `secondQualityCost`/`secondSelectedQuality`) próprios; vazios, valem os da principal |
| `customWeapons[].spells`, `secondSpells`, `formCost` | Feitiços da arma, um ou vários (e os da segunda forma da arma mutável, que valem quando ela está nessa forma), no formato dos feitiços comuns (`mp`, `crisisMp`, `isOffensive`, `attr1`/`attr2`, `damage`, `damageType`, `targetDesc`, `duration`, `description`); fichas antigas têm um só em `spell`/`secondSpell` (`spellsOf`). A ficha de combate lança pelo `CastPanel`. `formCost` = `{ amount, kind: mp \| hp \| ip \| fabula }`, cobrado ao entrar na segunda forma |
| `portraitFrame`, `diceStyle`, `info.banner` | Identidade visual ([`src/libs/charLook.js`](../src/libs/charLook.js)): moldura do retrato `{ style, color, emblem }` (vai no resumo da mesa, conferida por `cleanFrame` em `server/src/groups.js`), estilo dos dados `{ color, look }` (vai nas rolagens da sala de dados como `skin`) e capa da ficha (imagem 4:1, preset `sheetCover`) |
| `immunities` | Condições a que o personagem é imune (`slow`, `dazed`…). Na ficha, segurar a condição liga ou desliga |
| `modifiers` | Ajustes manuais de PV, PM, PI, Defesa, Def. Mágica, Iniciativa e precisões |
| `notes` | Anotações |
| `quirk`, `zeroPower`, `camp`, `tech`, `magicForms`, `arcanum`, `projects`, `counters`, `locks` | Regras opcionais dos Atlas e do Codex (peculiaridade, poder zero, acampamento, tecnosferas, formas mágicas, arcanos, projetos, contadores de classe) |
| `sheetPrefs` | Configurações da ficha (menu "⋯" → Configurações da ficha, [`SheetSettings.jsx`](../src/components/player/playerSheet/SheetSettings.jsx)). `lockShape: true` esconde a edição da forma de classes e feitiços (`shapeEdit` em `PlayerClassCard` e `EditPlayerSpells`); `noCrisisFx` tira a borda vermelha e o selo de crise e `noBattleIsland` tira o aviso de combate (`StatusIsland`); `luxo` liga o visual beta "Edição de luxo"; `noQuickBar` tira a barra rápida que flutua ao rolar; `hideEmpty` esconde cards vazios (Laços, Classes, Pontos especiais) e o "Sem descrição"; `plainTerms` tira o sublinhado dos termos do glossário; `hideMood` e `hideMusic` não deixam o humor e a música saírem para os outros da mesa (a API confere em `charstate.js` e no roster de `groups.js`). Só as opções ligadas ficam gravadas |
| `info.bonds[].image`, `info.bonds[].note` | Imagem do Laço (data URL de até ~32 KB ou link) e descrição rápida (até 400 letras), editadas no painel do Laço (ficha) e em Informações > Laços (`EditPlayerBonds`) |
| `classes[].skills[].use`, `classes[].heroic.use` | Grupo escolhido para a habilidade na lista "Por uso" (`action`, `with`, `reaction`, `outside`, `passive`). Sem o campo, vale o do catálogo ([`libs/skillUse.js`](../src/libs/skillUse.js)) |
| `uses` | Usos limitados já gastos: `{ "<habilidade>": { k, at } }`, limpos pelos momentos |
| `selfEffects` | Efeitos que o personagem aplicou em si (viram ícones no grupo) |
| `mood` | Emoção do momento, `{ emoji, label }` ([`libs/moods.js`](../src/libs/moods.js)): balão de pensamento no retrato (barra rápida das outras abas da ficha, galeria e mesa; o emoji pode ser qualquer um, pelo seletor do frimousse com os dados do emojibase em `public/emojibase/pt`). O NPC tem o mesmo campo |
| `groups` | Ids dos grupos em que a ficha está. A API remove ids de grupos dos quais o dono não participa |
| `companionCombat` | Companheiro Fiel na luta: `on`, `hp`, `mp`, `conds`, `acted` e `guard` (rodada em que agiu ou guardou), `offer` e `next` (Lado a Lado), `loss` (última perda de PV) e `name`/`maxHp` para o resumo do grupo. `companionBoost` é o Atributo escolhido no Companheiro Heroico. O NPC em si fica em `classes[].companion`. Jogador e mestre gravam no mesmo campo ([`libs/companion.js`](../src/libs/companion.js)) |
| `alchemyLog` | Misturas do Inventor criadas na cena (até 12); some no fim da cena |
| `groupHidden` | A ficha está no grupo mas oculta para os outros jogadores (o mestre vê) |
| `timeline` | Linha do tempo: `[{ id, at, kind, text, auto }]` (`kind`: `start`, `level`, `class`, `bond`, `item`, `manual`), até 200 ([`libs/timeline.js`](../src/libs/timeline.js)) |
| `timelineSeen` | Último resumo comparado pela linha do tempo: `{ lvl, classes, bonds, items }` (fica fora do link público) |

Os campos `groups`, `groupHidden`, `statuses`, `stats`, `selfEffects`, `mood`, `companionCombat`, `themeStyle`, `palette`, `info.banner`, `sheetPrefs.hideMood`/`hideMusic` e `classes[].spells` são lidos também pela API (resumo do grupo, ícones de status, combate da mesa). Mudar o formato deles exige mudar [`server/src/charstate.js`](../server/src/charstate.js) e [`server/src/groups.js`](../server/src/groups.js).

## NPC (`npc-personal`)

Campos mais usados pelas telas e por [`src/libs/npcs.js`](../src/libs/npcs.js):

| Campo | Conteúdo |
|---|---|
| `uid`, `name`, `lvl`, `imgurl`, `description`, `traits`, `tags`, `language` | Identificação |
| `species`, `rank` (`soldier`, `elite`, `champion1`…`champion10` (o livro vai até 6; acima disso, só com "Passar do limite de 6 jogadores" no seletor de patente), `companion`, `groupvehicle`), `villain` (em qualquer patente; dá 5, 10 ou 15 Pontos de Ultima), `phases`, `multipart`, `sizes` | Tipo e escala |
| `attributes` | `dexterity`, `insight`, `might`, `will` |
| `affinities`, `immunities` | Afinidades por tipo de dano e imunidades |
| `attacks`, `weaponattacks`, `spells`, `actions`, `special`, `raregear`, `notes` | Habilidades; nas magias, `type: "offensive"`, `damagetype` e o opcional `damage` (N de【RA + N】; sem ele, o combate lê o dano do texto) |
| `armor`, `shield`, `extra` | Defesas e bônus (`extra.hp`, `extra.def`, `extra.init`, sobrescritas de Defesa…) |
| `companionlvl`, `companionpclvl` | NPCs companheiros |
| `published`, `createdBy` | Publicado no compêndio |

`calcHP(npc)` e as funções vizinhas em `npcs.js` calculam PV, PM, Defesa e Iniciativa a partir desses campos.

`forms`: fases 2 em diante, cada uma `{ id, …ficha }` com os campos próprios da fase (veja [Frontend](frontend.md#fases-do-vilão)). `phases` é o total.

## Encontro (`encounters`)

Gravado por [`combatSimulator.jsx`](../src/routes/combat/combatSimulator.jsx):

- `uid`, `name`, `round`, `private`, `updatedAt`, `lastAutoSaved`
- `selectedNPCs`: NPCs no combate, cada um com `combatId` (único no encontro), o `id` do NPC da galeria e `combatStats` (`currentHp`, `currentMp`, `statusEffects`, `turns`, `combatNotes`, `hidden`, `ultima`). Até 30 NPCs.
- `clocks`: relógios (`name`, `sections`, `state`, `public`)
- `logs`: registro (até 50 entradas)
- `notes`: anotações gerais do encontro
- `party`: personagens de grupos no combate (`{ id, groupId, acted }`)
- `turn`: de quem é a vez (`{ pc }` ou `{ npc }`)
- `live`: o combate está aberto para um grupo (`{ groupId, title, showHp, showConds }`)

`board` é a cena do mapa em foco e `scenes`, as outras (veja "Mapa do combate" em [grupos.md](grupos.md)). `simulation: true` marca um combate só da pessoa, que não abre para uma mesa.

Limite de 50 encontros por pessoa, controlado pela tela.

## Banco local (modo sem conta)

O SQLite do navegador usa a mesma ideia, mais simples: uma tabela `docs (collection, id, data TEXT, created_at, updated_at)`, sem dono, sem `seq` e sem exclusão lógica. O arquivo de backup tem o mesmo formato, o que permite levar um backup de um modo para o outro.

## Tipos TypeScript

As interfaces herdadas do projeto original (`src/types/Players.ts`, `Npcs.ts`, `Equipment.ts`, `Misc.ts`) estavam desatualizadas e sem uso, e foram removidas em dezembro de 2026. Use `newPlayer.js`, os catálogos de `src/libs`, `character_model.md` e o próprio código das telas como referência do formato real.

### Cópia de sessão da ficha

Uma ficha de `player-personal` com `tempUntil` (ms) e `tempOf` (id da original) é uma **cópia de sessão**, criada pela galeria de personagens para jogar uma sessão avulsa noutra mesa ([`src/libs/sessionCopy.js`](../src/libs/sessionCopy.js)). Dura 12 h e começa sem mesas. Depois de vencer, some da galeria e do roster das mesas (filtro em `charStates`, `server/src/groups.js`), e a galeria do dono a apaga. "Manter como ficha" tira os dois campos.
