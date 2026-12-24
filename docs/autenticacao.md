# Autenticação

Só existe no modo nuvem. No modo local, [`src/local-db/auth.js`](../src/local-db/auth.js) devolve sempre o usuário fixo `local-user`.

## Visão geral

```mermaid
sequenceDiagram
  participant P as Pessoa
  participant S as Site (LoginGate)
  participant NA as Neon Auth
  participant API

  P->>S: Entrar com Google / e-mail e senha
  S->>NA: signIn.social ou signIn.email (@neon/neon-js)
  NA-->>S: sessão do Neon (JWT EdDSA)
  S->>API: POST /api/auth/neon { token }
  API->>NA: GET /.well-known/jwks.json (com cache)
  API->>API: confere assinatura, iss/aud, exp, e-mail confirmado, ALLOWED_EMAILS
  API->>API: upsert em users, aceita convites pendentes
  API-->>S: { token (sessão de 30 dias), user }
  S->>S: guarda em localStorage (aniquimator.session)
```

Duas camadas de sessão:

1. **Neon Auth** cuida da identidade: Google, Discord (ligado por `VITE_DISCORD_LOGIN=1`), e-mail e senha, confirmação do e-mail com código. Quem entra pelo Discord precisa ter o e-mail confirmado no próprio Discord.
2. **A API** emite uma sessão própria, usada em todas as chamadas seguintes. O Neon só é consultado de novo no próximo login.

## No site

[`src/components/auth/LoginGate.jsx`](../src/components/auth/LoginGate.jsx) envolve o app inteiro:

- Ao abrir (inclusive na volta do Google), se já houver sessão no Neon, troca o token por uma sessão da API (`enterApp`).
- Se a API está dormindo, tenta de novo a cada 4 s por até 2 minutos e mostra que está acordando.
- Se a API recusa o e-mail (401/403), faz `signOut` no Neon para a pessoa poder tentar outra conta.
- Google: `signIn.social({ provider: "google", callbackURL: window.location.href })`. O navegador vai ao Google e volta para a mesma página.
- E-mail e senha: cadastro, confirmação por código (OTP) e entrada. Os erros do Neon viram mensagens em português em `authErrorMessage` ([`neon-auth.js`](../src/local-db/neon-auth.js)).
- O botão "usar sem conta" chama `setGuestMode(true)` e recarrega no modo local.

[`session.js`](../src/local-db/session.js) guarda `{ token, user }` e expõe `api()`. Qualquer resposta 401 numa chamada autenticada apaga a sessão e o app volta à tela de entrada. `signOut()` em `auth.js` sai do Neon e da API.

## Várias contas no mesmo aparelho

Menu ☰ → **Trocar de conta** ([`SwitchAccountDialog.tsx`](../src/components/shell/SwitchAccountDialog.tsx)). As sessões da API de até 5 contas ficam em `localStorage` (`aniquimator.accounts`, em [`session.js`](../src/local-db/session.js)); a interface só recebe nome, e-mail e foto.

- **Entrar** numa conta (qualquer forma) põe ela no começo da lista. **Sair** tira só a conta atual; uma sessão vencida (401) também sai da lista.
- **Trocar:** espera as alterações chegarem ao servidor (`settle`), grava a sessão escolhida e recarrega a página, para nada da conta anterior ficar na memória.
- **Adicionar outra conta:** sai do Neon e volta à tela de entrada, mantendo a atual salva (`addAccount` em `auth.js`). A tela de entrada mostra as contas salvas para voltar com um toque.
- **Fila de salvamento por conta:** [`engine-cloud.js`](../src/local-db/engine-cloud.js) guarda de quem é a fila (`aniquimator.pending.owner`). Se entrar outra conta com alterações de alguém ainda na fila, elas vão para uma reserva no IndexedDB (`pending@<uid>`) e só são enviadas quando aquela conta voltar. Assim a alteração de uma conta nunca sai com o login de outra.
- No app para Windows, a página `/#/desktop-login` tem **Usar outra conta**: entra com outra conta no navegador e volta para a confirmação.

## Na API

[`server/src/auth.js`](../server/src/auth.js):

- **JWT do Neon:** algoritmo `EdDSA`, chave buscada no JWKS de `NEON_AUTH_URL` (recarregado quando aparece um `kid` desconhecido, no máximo uma vez por minuto). Confere `iss` e `aud` (a origem do Neon Auth), `exp`, `banned` e `emailVerified === true`.
- **Lista de liberação:** `ALLOWED_EMAILS` separado por vírgula, espaço ou ponto e vírgula. `*` libera qualquer e-mail confirmado.
- **Usuário:** `uid = "neon:" + sub`. Quem entra pelo Google e por e-mail com o mesmo endereço cai na mesma conta (é o Neon que unifica).
- **Sessão própria:** `base64url(JSON { ...user, exp }) + "." + HMAC-SHA256(SESSION_SECRET)`, válida por 30 dias. Não há tabela de sessões.
- **Revogação:** `readSession` confere `ALLOWED_EMAILS` a cada requisição. Tirar um e-mail da lista derruba a sessão na hora. Trocar `SESSION_SECRET` derruba todas.
- `SESSION_SECRET` precisa ter pelo menos 16 caracteres, senão a API não sobe.

## Login do app para Windows

O Google recusa login dentro de aplicativos (webviews). Por isso o app abre o navegador do PC e recebe o resultado por um link `aniquimator://`, num fluxo inspirado no PKCE:

```mermaid
sequenceDiagram
  participant App as App (Electron)
  participant N as Navegador
  participant S as Site /#/desktop-login
  participant API

  App->>App: verifier aleatório; challenge = SHA-256(verifier)
  App->>N: abre SITE/#/desktop-login?c=<challenge>
  N->>S: pessoa já logada (ou entra) e confirma
  S->>API: POST /api/auth/desktop { challenge } (com a sessão do navegador)
  API-->>S: { code } (vale 2 min, uso único)
  S->>App: aniquimator://login?code=<code>
  App->>App: confere que há login pendente (10 min)
  App->>S: (dentro da janela do app) evento login:code { code, verifier }
  S->>API: POST /api/auth/desktop/finish { code, verifier }
  API->>API: SHA-256(verifier) == challenge?
  API-->>S: { token, user }
```

- O link `aniquimator://` sozinho não serve: sem o `verifier`, que nunca sai do app, o código não vira sessão.
- Cada código vale uma tentativa, certa ou errada. Um pedido novo da mesma pessoa cancela o anterior.
- Arquivos: [`desktop/src/login.cjs`](../desktop/src/login.cjs), [`server/src/desktop-login.js`](../server/src/desktop-login.js), [`src/routes/desktop/DesktopLogin.tsx`](../src/routes/desktop/DesktopLogin.tsx) e o trecho `desktop?.onLogin` do `LoginGate`.

## Vínculo com o Discord

São dois vínculos diferentes, os dois por código de 8 caracteres válido por 15 minutos:

| Vínculo | Quem gera o código | Comando no Discord | Resultado |
|---|---|---|---|
| Canal ↔ grupo | Mestre, em `POST /api/groups/:id/discord/code` | `/aniquimator vincular` | O bot recebe um token do canal (a API guarda só o SHA-256). As rolagens do grupo passam a ir para a fila do bot |
| Conta ↔ pessoa | Cada pessoa, em Meu perfil (`POST /api/profile/discord/code`) | `/aniquimator conta` | `users.discord_id`. O bot pode usar o personagem da pessoa. Exige `BOT_API_KEY` na API e no bot |

Um Discord fica ligado a uma única conta: vincular de novo libera o vínculo anterior. O vínculo fica em **Contas conectadas** (menu ☰). Lá, depois de vinculado, dá para desligar a conexão com o DRolling, escolher com qual personagem do DRolling rolar (a lista vem do bot por `/api/bot/characters`; sem escolha, vale o ativo no DRolling) e o que aparece no Discord: foto e nome do personagem, marcar a pessoa (@), detalhe dos dados e texto da ação. **Vincular Discord** mostra um guia em três passos (abrir o Discord onde o DRolling está, mandar o comando com o código, esperar), com o tempo que falta para o código vencer e a confirmação automática (o diálogo consulta o perfil a cada 5 s).

Além do bot, o mestre pode configurar um **webhook** do canal. A API então publica as rolagens direto no Discord, como embed com o nome "DRolling".

## Variáveis

| Variável | Onde | Uso |
|---|---|---|
| `VITE_NEON_AUTH_URL` | Build do site | Cliente do Neon Auth |
| `NEON_AUTH_URL` | API | JWKS e conferência de `iss`/`aud` |
| `ALLOWED_EMAILS` | API | Lista de liberação |
| `SESSION_SECRET` | API | Assinatura das sessões (o Render gera) |
| `BOT_API_KEY` | API (e bot) | Autoriza `/api/bot/account` |

Depois de publicar o site num endereço novo, adicione-o em **Trusted domains** do Neon Auth (*Settings → Auth*). Sem isso, a volta do login do Google é bloqueada.
