# Arquitetura

## Visão geral

```mermaid
flowchart LR
  subgraph Aparelho
    Site["Site (React)<br/>src/"]
    Local[("SQLite no navegador<br/>IndexedDB")]
    Fila[("Fila de envio<br/>localStorage")]
    App["App Windows<br/>(Electron)"]
  end
  subgraph Render
    API["API Node<br/>server/"]
  end
  subgraph Neon
    PG[("Postgres")]
    NA["Neon Auth"]
  end
  Bot["Bot DRolling<br/>(Discord)"]
  Drive[("Google Drive<br/>da pessoa")]

  Site -- "modo local" --> Local
  Site -- "modo nuvem" --> Fila --> API
  Site -- "login" --> NA
  API -- "JWKS" --> NA
  API --> PG
  Bot -- "long polling" --> API
  API -- "webhook" --> Discord[("Canal do Discord")]
  App -- "abre o site" --> Site
  Site -- "backup opcional" --> Drive
```

| Peça | Onde roda | Papel |
|---|---|---|
| Site | Render Static Site | Toda a interface e as regras do jogo. Funciona sozinho no modo local |
| API | Render Web Service (plano gratuito, dorme após 15 min) | Login, guarda de documentos com dono, sincronização, grupos, chat, ofertas, histórico, combate da mesa, ponte com o bot |
| Postgres | Neon (plano gratuito, desliga quando ocioso) | Documentos e dados de grupo |
| Neon Auth | Neon | Login com Google ou e-mail e senha. Emite o JWT que a API confere |
| App Windows | PC da pessoa | Janela própria para o site, atualização automática, Discord Rich Presence, login pelo navegador |
| Bot DRolling | Fora deste repositório | Busca na API as rolagens dos canais vinculados e publica no Discord |

## Dois modos de armazenamento

A escolha acontece uma vez, quando o site carrega ([`src/local-db/config.js`](../src/local-db/config.js)):

| Situação | Modo |
|---|---|
| Build sem `VITE_API_URL` | Local |
| Build com `VITE_API_URL` e a pessoa escolheu "usar sem conta" | Local (chamado de *convidado*; a escolha fica no `localStorage`) |
| Build com `VITE_API_URL` | Nuvem, com tela de login |

As telas não sabem em que modo estão. Elas usam uma API igual à do Firestore e o motor certo cuida do resto. Detalhes em [Dados e sincronização](dados-e-sincronizacao.md).

O modo local não tem grupos, chat, presença, ofertas, histórico nem combate da mesa: tudo isso depende da API. Os módulos desses recursos verificam `CLOUD` e não fazem nada no modo local.

## O caminho de uma alteração

Exemplo: no modo nuvem, alguém muda os PV de um personagem que está num grupo.

```mermaid
sequenceDiagram
  participant Tela as Ficha (player-edit)
  participant AS as useAutoSave
  participant EC as engine-cloud
  participant API
  participant PG as Postgres
  participant Outro as Aparelho do mestre

  Tela->>Tela: setPlayerTemp (rascunho)
  AS->>EC: setDoc → writeDoc
  EC->>EC: atualiza a cópia em memória e avisa as telas
  EC->>EC: põe na fila (localStorage)
  Note over EC: espera ~600 ms sem alterações
  EC->>API: PUT /api/docs/player-personal/:id
  API->>PG: guarda versão anterior (sheet_versions, no máx. 1 a cada 5 min)
  API->>PG: upsert em docs (seq = nextval)
  API->>API: atualiza o resumo do personagem em memória (charstate)
  API-->>EC: { seq }
  EC->>EC: guarda o seq como "eco nosso"
  loop a cada 5 s
    Outro->>API: GET /api/changes?since=N
    API-->>Outro: documentos com seq > N que ele pode ver
  end
  Outro->>Outro: atualiza a cópia e as telas
```

Pontos importantes:

1. **A tela nunca espera o servidor.** A cópia em memória muda na hora; o envio é feito em segundo plano.
2. **A fila sobrevive a fechar a aba.** Ela fica no `localStorage` (`aniquimator.pending`) e é reenviada quando a página abre de novo, a conexão volta ou a sessão é renovada.
3. **O `seq` é global.** Cada gravação no Postgres recebe o próximo número da sequência `docs_seq`. Cada aparelho guarda o último `seq` que viu e pede só o que veio depois.
4. **O eco é ignorado.** Quando o `/api/changes` traz uma gravação feita pelo próprio aparelho, ela é descartada se o `seq` for menor ou igual ao confirmado no `PUT`. Também é descartada se ainda houver edição local pendente para o mesmo documento.
5. **Perder acesso vira exclusão.** Quando uma ficha sai de um grupo, quem deixou de poder vê-la recebe a mudança como `deleted: true` e a ficha some da tela.

## Feito para o plano gratuito

Boa parte do desenho existe para que o Neon possa desligar quando ninguém está jogando e para que a API do Render aguente acordar devagar:

- **Consultas periódicas respondidas da memória.** `/api/changes`, `/api/chat/summary`, `/api/groups/:id/presence`, o resumo do chat e o combate da mesa respondem sem ir ao banco quando nada mudou. A API guarda o maior `seq` conhecido (`seqHint` em `store.js`), contadores de revisão dos grupos e do chat, e caches de membros e permissões.
- **"Visto por último" de carona.** A hora fica em memória e só é gravada quando outra consulta já acordou o banco (`seen.js`), para uma aba esquecida não manter o Neon ligado.
- **Estado efêmero só em memória:** presença, quem está com cada ficha aberta, resumo de condições dos personagens, fila de rolagens do bot. Isso se perde quando a API reinicia, e não tem problema.
- **Imagens servidas à parte.** Imagens em base64 dentro dos documentos saem nas listas como um link curto `/api/img/<tipo>/<id>/<hash>`, servido com cache de 1 ano. Assim a lista de grupos não carrega megabytes de retratos.
- **Esperar o servidor acordar.** O site tenta de novo por até 2 minutos quando a API responde 502/503/504 ou não responde (status 0), e mostra o aviso *Servidor sem resposta*. Quem já usou o site neste aparelho abre na hora com a cópia guardada (veja [dados-e-sincronizacao.md](dados-e-sincronizacao.md#sem-internet)). A tela de login faz o mesmo e "acorda" a API assim que o app abre.
- **Imagens comprimidas no navegador** ([`src/lib/compressImage.js`](../src/lib/compressImage.js)): recorte, redimensionamento e WebP antes de salvar.

## Quem pode ver o quê

Resumo das regras (detalhes em [API](api.md#visibilidade-dos-documentos) e [Grupos](grupos.md#quem-vê-o-quê)):

- Cada documento tem **dono** (`owner_uid`). Só o dono grava e apaga, menos nas fichas de personagem: o mestre de um grupo da ficha também pode gravar.
- Fichas (`player-personal`) e NPCs (`npc-personal`) só aparecem para o dono, com duas exceções:
  - NPCs publicados aparecem para todos.
  - Uma ficha colocada num grupo é aberta também pelo **mestre** daquele grupo. Os outros membros recebem só o resumo (nome, retrato, nível, classes, conforme as funções do grupo) pela rota de grupos.
- `encounters`, `rolls-prepared`, `pc-folders` e `gm-tools` são sempre só do dono.
- Coleções fora dessas listas, como `rolls` (salas de rolagem), são visíveis para qualquer pessoa logada.

## Comunicação em tempo real

Não há WebSocket. Tudo é consulta periódica, com intervalos escolhidos para o custo:

| O quê | Intervalo | Onde |
|---|---|---|
| Mudanças nos documentos | 5 s (pausa com a aba oculta) | `engine-cloud.js` |
| Presença (batida) | 25 s (2 min com a aba oculta), mais a cada mudança de visibilidade | `local-db/presence.js` |
| Presença e estado dos personagens do grupo | 12 s | `useGroupPresence` em `local-db/groups.js` |
| Quem está com a ficha aberta | 10 s | `local-db/views.js` |
| Combate da mesa | 3 s, com versão (`?v=`) para responder `{ same: true }` | `local-db/battles.js` |
| Conversa aberta no chat | 3 s | `routes/groups/GroupChat.tsx` |
| Resumo do chat e sino de avisos | 30 s | `GroupChat.tsx`, `NotificationBell.tsx` |
| Ofertas da ficha | 30 s | `local-db/offers.js` |
| Lista de grupos | só quando muda (`groupsKey`, ou `v` na resposta da presença do grupo) | `local-db/groups.js` |
| Bot DRolling | long polling de até 25 s | `server/src/bot.js` |

Os combates abertos nos grupos da pessoa chegam de carona na resposta da batida de presença. Assim, qualquer tela pode avisar que o mestre abriu um combate sem uma consulta extra.
