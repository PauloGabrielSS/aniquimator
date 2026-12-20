# Aniquimator

Ferramenta para jogar Fabula Ultima em grupo: fichas de personagem, adversários (NPCs), combates, itens e dados, com **auto-save a cada alteração** e dois modos de armazenamento.

No modo nuvem, a pessoa também pode formar **grupos (mesas)**: o mestre vê as fichas colocadas no grupo, liga e desliga funções, marca momentos (fim da cena, descanso, fim da sessão), abre o **combate para a mesa** e todos usam o chat e enviam itens e zênites uns aos outros. No modo local, só ficam as fichas, NPCs, encontros e dados.


| Modo | Quando | Onde ficam as fichas | Login |
|---|---|---|---|
| **Nuvem** | site publicado com `VITE_API_URL` | Postgres no [Neon](https://neon.com), compartilhado pelo grupo | Cada pessoa com a própria conta: Google, Discord ou e-mail e senha (só e-mails liberados) |
| **Local** | sem `VITE_API_URL` | SQLite no navegador de cada pessoa | Sem login |

O auto-save funciona assim:
- Cada alteração aparece na tela na hora e é enviada ao servidor cerca de 0,6 s depois.
- Se o servidor estiver "acordando" (plano gratuito) ou sem internet, as alterações ficam guardadas no aparelho e são reenviadas sozinhas.
- O aviso no canto inferior esquerdo mostra o estado: *Salvando…*, *Salvo* ou *Aguardando servidor…*.

O menu ☰ tem:
- **Exportar backup**: arquivo `.sqlite` com as suas fichas.
- **Baixar para o Fultimator**: `.zip` com personagens e NPCs em JSON, para importar no Fultimator se o Aniquimator sair do ar.
- **Importar backup**: envia as fichas de um `.sqlite` para a nuvem. Serve também para subir o que foi criado no modo local.
- **Sair**.

---

## App para Windows

Fica na pasta [`desktop/`](desktop/README.md) e é baixado pela página *Baixar para Windows* do site. Abre o site publicado numa janela própria, atualiza sozinho, mostra o Discord Rich Presence e faz o login pelo navegador. Detalhes em [docs/desktop.md](docs/desktop.md).

---

## Login

O login é feito pelo **Neon Auth**, no mesmo projeto do banco:
- **Entrar com Google**: usa as credenciais compartilhadas do Neon, então ninguém precisa configurar nada no Google Cloud. A tela do Google mostra "Neon" como nome do app. Para mostrar "Aniquimator", crie credenciais próprias e cadastre no Neon (*Settings → Auth → OAuth providers*).
- **E-mail e senha**: a pessoa cria a conta e confirma o e-mail com um código, enviado por `auth@mail.myneon.app`.

- **Entrar com Discord**: precisa do Client ID e do Client Secret de um app do Discord, cadastrados no Neon (*Settings → Auth → OAuth providers*), e de `VITE_DISCORD_LOGIN=1` no site. No app do Discord, o redirect é o endereço do Neon Auth + `/callback/discord`.

A API só aceita e-mails confirmados que estejam em `ALLOWED_EMAILS`. Com `ALLOWED_EMAILS=*` (configuração atual), qualquer pessoa com e-mail confirmado pode criar conta. Quem entra pelo Google ou pelo Discord (com e-mail confirmado lá) com o mesmo e-mail cai na mesma conta.

## Deploy

| Peça | Onde | Plano |
|---|---|---|
| Banco + login | Neon, projeto `aniquimator` (AWS us-east-1) | Free |
| API (`server/`) | Render Web Service `aniquimator-api` (virginia) | Free |
| Site | Render Static Site `aniquimator` (https://aniquimator.onrender.com) | Free |

A **API** é criada pelo Blueprint (`render.yaml`): no Render, vá em **New → Blueprint** e escolha este repositório. Preencha:
- `DATABASE_URL`: *connection string* do Neon (painel do projeto → **Connect**);
- `ALLOWED_EMAILS`: e-mails liberados, separados por vírgula, ou `*` para qualquer um.

O `SESSION_SECRET` é gerado automaticamente e o endereço do Neon Auth já está no `render.yaml`.

O **site** é um Static Site criado à parte (New → Static Site), com:
- Branch: `aniquimator-sqlite-autosave`
- Build command: `npm install --no-audit --no-fund && npm run build`
- Publish directory: `dist`
- Variáveis: `NODE_VERSION=20`, `VITE_API_URL=https://aniquimator-api.onrender.com`, `VITE_NEON_AUTH_URL=` (o mesmo do `render.yaml`)
- Redirects/Rewrites: `/*` → `/index.html` (Rewrite)
- Sem regras em *Headers*

Depois do primeiro deploy, adicione o endereço do site (ex.: `https://aniquimator.onrender.com`) em **Trusted domains** do Neon Auth (*Settings → Auth*). Sem isso, a volta do login do Google é bloqueada.

Para liberar alguém novo, edite `ALLOWED_EMAILS` na API. Para tirar alguém, apague o e-mail da lista: a sessão da pessoa cai na hora.

### Limites dos planos gratuitos

- **API no Render:** dorme depois de 15 minutos sem uso. A primeira pessoa a abrir o site espera até ~1 minuto. As edições feitas nesse tempo não se perdem: ficam na fila.
- **Banco no Neon:** **não expira**. O plano Free tem 1 GB de armazenamento e 100 horas de processamento por mês. O banco desliga sozinho quando ninguém usa e só conta horas enquanto está ligado, o que sobra para um grupo. Se um limite for atingido, o banco pausa até o mês seguinte, sem apagar dados.
- Vale exportar um backup pelo menu de vez em quando.

---

## Desenvolvimento

```bash
# Site
npm install
npm start                    # modo local (sem login), em http://localhost:3000

# API (precisa de um Postgres)
cd server
npm install
DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require NEON_AUTH_URL=https://...neonauth.../neondb/auth ALLOWED_EMAILS=eu@gmail.com \
SESSION_SECRET=um-segredo-com-mais-de-16-letras npm start
npm test                     # testes da API (não precisam de banco)

# Site usando a API local
VITE_API_URL=http://localhost:10000 VITE_NEON_AUTH_URL=https://...neonauth.../neondb/auth npm start
```

A documentação técnica completa está em [`docs/`](docs/README.md): arquitetura, dados e sincronização, API, autenticação, grupos, frontend, regras de Fabula Ultima, app para Windows e deploy.

### Organização do código

| Arquivo | Função |
|---|---|
| `server/src/` | API: login do Neon Auth, sessão, fichas (com dono), sincronização, grupos, chat, ofertas, combate da mesa, importação e exportação |
| `src/local-db/firestore.js` | A mesma API do Firebase que as telas já usavam, sobre o motor escolhido |
| `src/local-db/engine-cloud.js` | Modo nuvem: cópia em memória, fila de envio persistente, sincronização a cada 5 s |
| `src/local-db/engine-local.js` | Modo local: SQLite (sql.js) no IndexedDB |
| `src/local-db/backup.js` | Exportar e importar `.sqlite` |
| `src/components/auth/LoginGate.jsx` | Tela de entrada: Google, Discord ou e-mail e senha |
| `src/hooks/useAutoSave.js` | Auto-save das fichas de personagem e NPC |
| `src/libs/` | Catálogos e contas de Fabula Ultima (classes, feitiços, equipamento) |
| `desktop/` | App Electron para Windows |

Regras de acesso da API (detalhes em [docs/api.md](docs/api.md)):
- Cada pessoa só **altera e apaga** o que é seu.
- Fichas e NPCs são vistos pelo dono e pelo mestre dos grupos em que foram colocados. Os outros membros do grupo veem só um resumo, conforme as funções ligadas pelo mestre.
- NPCs publicados (compêndio) são vistos por todos.
- Encontros, rolagens preparadas, pastas e ferramentas do mestre são só do dono.

---

## Créditos e licenças

- O código do Aniquimator começou como uma versão modificada de um projeto de código aberto sob licença MIT. O aviso de copyright exigido por essa licença está em [`LICENSE.md`](LICENSE.md).
- As regras de Fabula Ultima são usadas sob a [Fabula Ultima Third Party Tabletop License 1.0](https://need.games/wp-content/uploads/2024/06/Fabula-Ultima-Third-Party-Tabletop-License-1.0.pdf). Fabula Ultima é © Need Games e Rooster Games. O Aniquimator não é afiliado a eles.
- Os ícones de monstros vêm de [akashics.moe](http://www.akashics.moe/).
