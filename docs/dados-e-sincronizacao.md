# Dados e sincronização (`src/local-db`)

O Aniquimator nasceu de um projeto em Firebase. As telas continuam chamando `collection`, `doc`, `setDoc`, `onSnapshot`, `useDocumentData` e afins, mas nada disso fala mais com o Firebase. A pasta `src/local-db` reimplementa essas APIs sobre dois motores próprios.

## Camadas

```mermaid
flowchart TB
  Telas["Telas e componentes"] --> FB["src/firebase.js<br/>(firestore, auth)"]
  Telas --> Hooks["hooks-firestore.js<br/>hooks-auth.js"]
  FB --> FS["firestore.js<br/>(API estilo Firestore)"]
  Hooks --> FS
  FS --> Q["query.js<br/>(where/orderBy/limit em memória)"]
  FS --> E["engine.js<br/>(escolhe o motor)"]
  E -->|CLOUD| EC["engine-cloud.js"]
  E -->|local| EL["engine-local.js"]
  EC --> S["session.js<br/>(api(), sessão)"]
  S --> API[(API)]
  EL --> IDB[(IndexedDB)]
```

| Arquivo | Substitui | Função |
|---|---|---|
| [`firebase.js`](../src/firebase.js) | `src/firebase.js` antigo | Exporta `firestore`, `auth` e `googleAuthProvider` com os mesmos nomes |
| [`app.js`](../src/local-db/app.js) | `firebase/app` | `initializeApp` vazio |
| [`firestore.js`](../src/local-db/firestore.js) | `firebase/firestore` | Referências, consultas, leitura, escrita, `onSnapshot`, `writeBatch`, `Timestamp` |
| [`hooks-firestore.js`](../src/local-db/hooks-firestore.js) | `react-firebase-hooks/firestore` | `useCollectionData`, `useDocumentData` e variantes `Once` |
| [`auth.js`](../src/local-db/auth.js) / [`hooks-auth.js`](../src/local-db/hooks-auth.js) | `firebase/auth` e seus hooks | Usuário atual. No modo local é um usuário fixo `local-user` |
| [`query.js`](../src/local-db/query.js) | — | Avalia `where`, `orderBy`, `limit`, `startAt`/`startAfter` em memória |
| [`serialize.js`](../src/local-db/serialize.js) | — | JSON com datas (`{ "__ts": ms }`) e a classe `Timestamp` |
| [`engine.js`](../src/local-db/engine.js) | — | Repassa para `engine-cloud` ou `engine-local` |
| [`config.js`](../src/local-db/config.js) | — | Decide `CLOUD`, `GUEST`, `API_URL`, `NEON_AUTH_URL` |
| [`session.js`](../src/local-db/session.js) | — | Sessão (`localStorage` `aniquimator.session`) e `api(method, path, body)` |

## A API estilo Firestore

O que existe em [`firestore.js`](../src/local-db/firestore.js):

- **Referências:** `collection(db, nome)`, `doc(db, nome, id)`, `doc(collectionRef)` (gera id aleatório de 20 caracteres).
- **Consultas:** `query`, `where` (`==`, `!=`, `<`, `<=`, `>`, `>=`, `in`, `not-in`, `array-contains`, `array-contains-any`), `orderBy`, `limit`, `startAt`, `startAfter`, `documentId()`.
- **Leitura:** `getDoc`, `getDocs` e as variantes `FromServer`/`FromCache`, que são iguais.
- **Escrita:** `setDoc` (com `{ merge: true }` faz mescla profunda), `updateDoc` (aceita caminhos com ponto, como `"info.zenit"`), `addDoc`, `deleteDoc`, `writeBatch` (executa em sequência, sem atomicidade) e `serverTimestamp()` (hora do aparelho).
- **Tempo real:** `onSnapshot` assina mudanças na coleção e reexecuta a consulta inteira a cada aviso.

Limitações que importam:

- **Toda consulta lê a coleção inteira.** `getDocs(query(...))` carrega todos os documentos visíveis da coleção e filtra em memória. Com os volumes do app isso funciona, mas não há índice.
- **Os ids ficam fora dos dados.** `writeDoc` remove o campo `id` antes de gravar, e os hooks o reinserem com `{ idField: "id" }`.
- **`undefined` é descartado** ao salvar, como no Firestore.
- **Datas** (`Date` ou `Timestamp`) viram `{ "__ts": ms }` no JSON e voltam como `Timestamp` (com `.toDate()`, `.toMillis()` e `valueOf()`, o que permite comparar com `<`).

Os hooks calculam uma chave estável da consulta (`targetKey`) para não reassinar a cada render, mesmo que a tela recrie o objeto da consulta.

## Motor local (`engine-local.js`)

- Banco SQLite inteiro em memória (sql.js/WebAssembly), com uma tabela `docs (collection, id, data TEXT, created_at, updated_at)`.
- Depois de cada alteração, o arquivo `.sqlite` completo é exportado e salvo no IndexedDB (banco `aniquimator`, store `sqlite`, chave `main`), com 250 ms de espera. A gravação também acontece na hora ao ocultar ou fechar a página.
- Pede `navigator.storage.persist()` para o navegador não apagar os dados quando faltar espaço.
- **Várias abas:** depois de salvar, avisa as outras pelo `BroadcastChannel("aniquimator-db")`. As outras recarregam o banco do IndexedDB e atualizam as telas.
- Usuário fixo `uid = "local-user"`. O nome fica em `aniquimator.playerName`.

## Motor nuvem (`engine-cloud.js`)

### Leitura

- Na primeira leitura de uma coleção, faz `GET /api/docs/:coleção` e guarda tudo num `Map` em memória (id → JSON). A partir daí, leituras e consultas usam essa cópia.
- Se o servidor está acordando (status 0, 502, 503 ou 504), tenta de novo por até 2 minutos, com espera crescente, e muda o status para `offline` (*Aguardando servidor…*).
- Alterações ainda não enviadas são aplicadas por cima do que veio do servidor (`applyPendingTo`).

### Escrita e fila

1. `writeDoc` atualiza a cópia em memória e avisa as telas na hora.
2. O item vai para a fila `pending` (chave `coleção/id`, então só a última versão de cada documento fica), que é salva no `localStorage` `aniquimator.pending`.
3. 600 ms depois da última alteração, `flush()` envia os itens um a um com `PUT` ou `DELETE`.
4. Resultado de cada envio:

| Resposta | O que acontece |
|---|---|
| Sucesso | Guarda o `seq` devolvido em `ackSeq` (para reconhecer o eco depois) |
| 400, 403 ou 413 | Não adianta repetir: status `error` com a mensagem, e o documento volta ao que está no servidor |
| 401 | Sessão vencida: o item volta para a fila e o envio para até entrar de novo |
| Sem conexão ou 5xx | O item volta para a fila e o envio é repetido com espera de 2 s, dobrando até 30 s |

A fila também é enviada quando a aba volta a ficar visível, quando a conexão volta (`online`), quando a sessão muda e meio segundo depois de a página abrir.

`settle(ms)` espera a fila esvaziar. O histórico o usa antes de pedir ao servidor que guarde a versão atual da ficha ([`local-db/history.js`](../src/local-db/history.js)).

### Sincronização

- A cada 5 s (só com a aba visível e depois da primeira leitura), `GET /api/changes?since=<lastSeq>`. Repete enquanto a resposta trouxer `more: true` (lotes de 500).
- Uma mudança é ignorada quando:
  - há edição local pendente ou em envio para o mesmo documento;
  - o `seq` é menor ou igual ao confirmado no nosso `PUT` (é o eco);
  - a tela atual nunca leu aquela coleção.
- **`groupsKey`:** toda resposta de `/api/changes` traz uma chave que muda quando a pessoa entra ou sai de um grupo, ou quando um grupo dela é editado. Se a chave mudou, o motor recarrega todas as coleções abertas (`resyncAll`), porque mudar de grupo altera quais fichas antigas a pessoa pode ver, e avisa quem assinou `subscribeGroups`. As telas de grupo chamam `groupsChanged()` depois de entrar, sair ou editar.
- Ao sair da conta, a cópia em memória é apagada. A fila fica guardada até a pessoa entrar de novo.

### Sem internet

O modo nuvem continua abrindo e aceitando edições quando a API não responde. O site em si abre pelo service worker (veja [frontend.md](frontend.md#sem-internet)); os dados vêm daqui:

- **Coleções:** cada coleção aberta tem uma cópia no IndexedDB ([`offline-store.js`](../src/local-db/offline-store.js), banco `aniquimator-offline`, chave `docs|<uid>|<coleção>`), gravada até 5 s depois de cada mudança e ao esconder a aba. Na primeira leitura, se a API falhar ou passar de 4 s, vale a cópia. O pedido continua tentando e, quando responde, `putFresh` troca a coleção inteira, mantendo o que está na fila.
- **Versão de partida:** a cópia de `player-personal` guarda o `seq` de cada ficha. Uma edição feita sem internet ainda é juntada com a do mestre quando a conexão volta.
- **Baixar antes:** 20 s depois de abrir, `warmCopies` carrega as coleções pessoais que não têm cópia do último dia, para as telas nunca abertas também funcionarem.
- **Grupos:** `api()` guarda as leituras de `KEPT` (lista de grupos, classes e diário) e devolve a cópia quando não há resposta. Mesa, combate, chat e presença ficam de fora: uma cópia velha enganaria.
- **Fila grande:** se `aniquimator.pending` não couber no `localStorage`, vai inteira para o IndexedDB (chave `pending`).
- **Sair da conta** apaga as cópias. A fila fica até a pessoa entrar de novo.

[`connection.js`](../src/local-db/connection.js) resume o estado em `null`, `"net"` (sem internet) ou `"server"` (há internet, a API não responde), a partir das chamadas de `api()`. Só enquanto está em `"server"`, consulta `/health` a cada 15 s (não vai ao banco). `onBack` avisa quando a conexão volta.

### Status de salvamento

Os dois motores expõem `getSaveStatus()` e `subscribeSaveStatus(fn)` com `{ state, savedAt, error }`. `state` vale `idle`, `saving`, `saved`, `offline` ou `error`. O indicador [`SaveStatus.tsx`](../src/components/shell/SaveStatus.tsx) mostra isso no canto da tela.

## Auto-save das fichas (`useAutoSave`)

[`src/hooks/useAutoSave.js`](../src/hooks/useAutoSave.js) liga uma ficha (ou NPC) aberta ao banco:

```js
const [player] = useDocumentData(ref, { idField: "id" });      // saved
const [playerTemp, setPlayerTemp] = useState(player);           // draft
const { isUpdated } = useAutoSave(ref, player, playerTemp, setPlayerTemp, isOwner);
```

- **Tela → banco:** quando `draft` difere da última versão gravada, chama `setDoc(ref, draft)`. Só grava se `enabled` for verdadeiro (normalmente: a pessoa é a dona).
- **Banco → tela:** quando `saved` muda por fora (outra aba, outro aparelho, importação), substitui o rascunho.
- **Eco:** a comparação usa uma "impressão digital" (o JSON serializado sem o `id`). Se a versão que voltou do banco é a que acabamos de gravar, o rascunho é mantido, para não perder o que foi digitado nesse meio-tempo.

As duas telas que usam o hook são [`player-edit.jsx`](../src/routes/player-edit/player-edit.jsx) e [`npc-edit.jsx`](../src/routes/npc-edit/npc-edit.jsx). O simulador de combate tem um auto-save próprio para encontros, com desfazer.

## Backups

| Onde | Como | Arquivo |
|---|---|---|
| Arquivo `.sqlite` | Menu ☰ → Exportar/Importar backup | [`local-db/backup.js`](../src/local-db/backup.js) |
| Google Drive | Diálogo de backup no Drive; automático a cada 5 min e ao ocultar a aba, se algo mudou | [`lib/googleDrive.js`](../src/lib/googleDrive.js) |
| Para o Fultimator (`.zip`) | Menu ☰ → Baixar para o Fultimator; e no Drive, junto com o backup | [`lib/fultimator.js`](../src/lib/fultimator.js) |

**Exportar:**
- no modo local, o arquivo é o próprio banco do navegador;
- no modo nuvem, o site busca `GET /api/export` (só os documentos da pessoa) e monta um `.sqlite` com a mesma tabela `docs`.

**Importar:**
- no modo local, `mergeDatabase` junta os dois bancos. Quando a mesma ficha existe nos dois, fica a de `updated_at` mais recente. `restoreBackup` troca o banco inteiro;
- no modo nuvem, os documentos do arquivo vão para `POST /api/import` em lotes de 25 e passam a ser da pessoa que importou (o campo `uid` é reescrito). Documentos cujo id já pertence a outra pessoa são ignorados.

**Google Drive:**
- precisa de `VITE_GOOGLE_CLIENT_ID` no build. Sem ele, a opção não aparece;
- usa o escopo `drive.file`, que só dá acesso aos arquivos criados pelo próprio app;
- guarda dois arquivos, "Aniquimator - backup.sqlite" e "Aniquimator - para o Fultimator.zip", marcados com `appProperties`. Se o segundo falhar, o backup continua valendo;
- o token de acesso fica no `sessionStorage`;
- o envio vai direto do navegador ao Google, sem passar pela API.

**Para o Fultimator:** um JSON por personagem e NPC, no formato que o projeto de origem importa (`src/utility/validateJson.js` de lá, conferido em 12/2026). Só os campos que ele conhece vão. `pronouns` vai vazio, porque é obrigatório; os aumentos de atributo viram verdadeiro ou falso; as classes e habilidades que só existem aqui vão com o texto em português; itens, medidas e Poder Zero viram anotação; cada fase de NPC vira uma ficha. O Firestore recusa lista dentro de lista e documento de 1 MB: a lista de dentro vira objeto, e a imagem embutida sai se não couber. Não serve para restaurar o Aniquimator.

## Do modo sem conta para a conta

Quem usou o site sem conta e depois entra recebe a oferta de enviar as fichas locais ([`AccountMode.tsx`](../src/components/shell/AccountMode.tsx), `LocalUploadPrompt`). `uploadLocalData()` lê o banco local e manda para `/api/import` as coleções `player-personal`, `npc-personal`, `encounters`, `rolls-prepared`, `pc-folders` e `gm-tools`. A resposta da pessoa (enviado ou "não perguntar de novo") fica em `aniquimator.localUpload`.

## Outros módulos de `local-db`

Estes só funcionam no modo nuvem e chamam a API diretamente com `api()`:

| Arquivo | Assunto |
|---|---|
| [`groups.js`](../src/local-db/groups.js) | Lista de grupos com cache compartilhada (`useGroups`, `useGroup`), criar/editar/entrar/sair, convites, efeitos, momentos, rolagens no Discord, chat, presença do grupo |
| [`battles.js`](../src/local-db/battles.js) | Combate da mesa: publicar, encerrar, responder ações e golpes, acompanhar (`useBattle`, uma consulta por grupo dividida entre as telas) |
| [`table.js`](../src/local-db/table.js) | Mesa fora do combate: relógios e itens que o mestre mostra (`useTable`), buscados quando a versão muda |
| [`presence.js`](../src/local-db/presence.js) | Batida de presença (online, ausente após 5 min parado, offline ao fechar) |
| [`views.js`](../src/local-db/views.js) | Quem mais está com a ficha aberta |
| [`offers.js`](../src/local-db/offers.js) | Ofertas de itens e zênites |
| [`history.js`](../src/local-db/history.js) | Versões anteriores da ficha |
| [`profile.js`](../src/local-db/profile.js) | Nome e foto da conta, vínculo com o Discord |
| [`chatDock.js`](../src/local-db/chatDock.js) | Quais mini chats estão abertos (só no aparelho) |
| [`neon-auth.js`](../src/local-db/neon-auth.js) | Cliente do Neon Auth e mensagens de erro em português |

## Chaves do `localStorage`

| Chave | Conteúdo |
|---|---|
| `aniquimator.session` | `{ token, user }` da sessão da API |
| `aniquimator.pending` | Fila de envio do modo nuvem |
| `aniquimator.guest` / `aniquimator.wasGuest` | Escolheu usar sem conta / já usou sem conta neste navegador |
| `aniquimator.playerName` | Nome no modo local |
| `aniquimator.localUpload` | `done` ou `dismissed` para o envio das fichas locais |
| `aniquimator.drive.*` | Estado do backup no Google Drive |
| `aniq.charTabs` | Abas abertas (personagens, NPCs, combates) |
| `aniq.compactSheet` | Ficha completa ou compacta |
