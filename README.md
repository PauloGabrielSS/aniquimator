# Aniquimator

Versão do [Fultimator](https://github.com/fultimator/fultimator) para o nosso grupo, com **auto-save a cada alteração** e dois modos de armazenamento:

| Modo | Quando | Onde ficam as fichas | Login |
|---|---|---|---|
| **Nuvem** | site publicado com `VITE_API_URL` | Postgres no [Neon](https://neon.com), compartilhado pelo grupo | Conta Google (só e-mails liberados) |
| **Local** | sem `VITE_API_URL` | SQLite no navegador de cada pessoa | Sem login |

O auto-save funciona assim:
- Cada alteração aparece na tela na hora e é enviada ao servidor cerca de 0,6 s depois.
- Se o servidor estiver "acordando" (plano gratuito) ou sem internet, as alterações ficam guardadas no aparelho e são reenviadas sozinhas.
- O aviso no canto inferior esquerdo mostra o estado: *Salvando…*, *Salvo* ou *Aguardando servidor…*.

O menu ☰ tem:
- **Exportar backup**: arquivo `.sqlite` com as suas fichas.
- **Importar backup**: envia as fichas de um `.sqlite` para a nuvem. Serve também para subir o que foi criado no modo local.
- **Sair**.

---

## Deploy no Render (plano gratuito)

### 1. Criar o login do Google (uma vez)

1. Acesse <https://console.cloud.google.com> e crie um projeto (ex.: `aniquimator`).
2. Vá em **Google Auth Platform**. Se aparecer, abra **OAuth consent screen**.
   - **Branding:** nome do app e seu e-mail.
   - **Audience:** *External*. Em **Test users**, adicione os e-mails do grupo. Enquanto o app estiver em modo de teste, só eles conseguem entrar.
3. Vá em **Clients** → **Create client** → *Web application*.
   - Em **Authorized JavaScript origins**, adicione `https://aniquimator.onrender.com` (troque pelo endereço real do seu site, que aparece no Render) e `http://localhost:3000`.
   - Não precisa de *redirect URI*.
4. Copie o **Client ID** (termina em `.apps.googleusercontent.com`).

### 2. Criar o banco no Neon (uma vez)

1. Crie uma conta em <https://neon.com> (plano Free, sem cartão).
2. Crie um projeto (ex.: `aniquimator`) na região **AWS US East 1 (N. Virginia)**. É a mesma região da API no Render (`virginia`). O Render não tem servidores no Brasil, e manter os dois juntos deixa cada consulta rápida.
3. No painel do projeto, clique em **Connect** e copie a **connection string**. Ela começa com `postgresql://` e termina com `?sslmode=require...`.

Não é preciso criar tabelas: a API cria tudo sozinha na primeira vez que liga.

### 3. Criar os serviços no Render

1. No Render, vá em **New** → **Blueprint** → escolha este repositório.
2. O `render.yaml` cria dois serviços:
   - `aniquimator`: o site (estático);
   - `aniquimator-api`: a API (Node, gratuita).
3. Preencha o que o Render pedir:
   - `DATABASE_URL`: a connection string do Neon;
   - `GOOGLE_CLIENT_ID` e `VITE_GOOGLE_CLIENT_ID`: o Client ID do passo 1 (o mesmo nos dois);
   - `ALLOWED_EMAILS`: e-mails do grupo separados por vírgula, por exemplo `eu@gmail.com, amigo@gmail.com`.
4. Clique em **Apply**. O `VITE_API_URL` e o `SESSION_SECRET` são preenchidos automaticamente.
5. Se o endereço final do site for diferente do que você pôs no Google, volte ao passo 1.3 e adicione o endereço certo.

Para liberar alguém novo, edite `ALLOWED_EMAILS` na API (e os *Test users* no Google). Para tirar alguém, apague o e-mail da lista: a sessão da pessoa cai na hora.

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
DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require GOOGLE_CLIENT_ID=... ALLOWED_EMAILS=eu@gmail.com \
SESSION_SECRET=um-segredo-com-mais-de-16-letras npm start
npm test

# Site usando a API local
VITE_API_URL=http://localhost:10000 VITE_GOOGLE_CLIENT_ID=... npm start
```

### Organização do código

| Arquivo | Função |
|---|---|
| `server/src/` | API: login Google, sessão, fichas (com dono), sincronização, importação e exportação |
| `src/local-db/firestore.js` | A mesma API do Firebase que as telas já usavam, sobre o motor escolhido |
| `src/local-db/engine-cloud.js` | Modo nuvem: cópia em memória, fila de envio persistente, sincronização a cada 5 s |
| `src/local-db/engine-local.js` | Modo local: SQLite (sql.js) no IndexedDB |
| `src/local-db/backup.js` | Exportar e importar `.sqlite` |
| `src/components/auth/LoginGate.jsx` | Tela de entrada com Google |
| `src/hooks/useAutoSave.js` | Auto-save das fichas de personagem e NPC |

Regras da API:
- Todos do grupo **leem** tudo: fichas compartilhadas, compêndio e rolagens.
- Cada pessoa só **altera e apaga** o que é seu.

---

*Abaixo, o README original do Fultimator.*

![alt text](https://github.com/fultimator/fultimator/blob/main/public/fultimatorlogo.webp)
# Fultimator

## Introduction

An unofficial Fabula Ultima Tool

- Fabula Ultima: https://www.needgames.it/fabula-ultima-en/
- Fultimator: https://fultimator.com/
- Backup Fultimator (used if the main site is down): https://fultimator-backup.web.app/

It contains multiple tools to manage a game of Fabula Ultima.

Fultimator is an independent production by the [Fultimator Dev Team](https://github.com/fultimator) and is not affiliated with Need Games or Rooster Games. Supplied game rules in the system compendium adhere to and are published under the [Fabula Ultima Third Party Tabletop License 1.0](https://need.games/wp-content/uploads/2024/06/Fabula-Ultima-Third-Party-Tabletop-License-1.0.pdf). We adhere to RoosterEma's guidelines, ensuring that the core book and its supplements remain integral to your experience. To fully utilize this system, you will need the [Fabula Ultima Core Rulebook](https://www.needgames.it/fabula-ultima-en/).

This repository's source code is subject to the terms of the [MIT License](https://github.com/fultimator/fultimator/blob/main/LICENSE.md). For further details, please refer to the [LICENSE](https://github.com/fultimator/fultimator/blob/main/LICENSE.md) file included in this repository.

Welcome to the contribution guidelines for Fultimator! We appreciate your interest in improving our web app. Please follow the guidelines below for code and content contributions.

## Communication Channels

If you have any questions or concerns, feel free to reach out to us through the following channels:

- Developer Discord: [Fultimator](https://discord.gg/aNEgvHm3Re) - `#development` channel
- Discord: [Rooster Games](https://discord.gg/ZSjM6yFUPx) - `#bot-and-tool-discussion` channel

## Submitting Issues

Issues reported on [GitHub](https://github.com/greg-argulla/fultimator/issues) and support channels will be reviewed. Please follow the guidelines below for different types of issues.

### Bugs

Before submitting a bug report, ensure the following:

- Bugs are reproducible, do note if the issue is due to web browser configuration or third party extensions.
- Include clear instructions on reproducing the issue and the expected vs actual outcome.

## Tooling and Setup

Fultimator uses [React](https://react.dev/) for building dynamic user interfaces, ultizes [Firebase](https://firebase.google.com/) for its backend infrastructure, and [Material UI](https://mui.com/material-ui/) for it's React component UI library.

### Branches

- **main:** The mainline branch intended for deployment to Firebase.
- **dev:** The primary development branch for most features.

When opening a pull request (PR), ensure it goes into the most relevant branch.


### Prerequisite Software

- [Git](https://git-scm.com/)
- [Node v16.16.0 (LTS)](https://nodejs.org/en/blog/release/v16.16.0)
- Code editor (recommended: [Visual Studio Code](https://code.visualstudio.com/))

## Setup

Clone the repository using the following command in your terminal:

```bash
git clone https://github.com/greg-argulla/fultimator.git
```

Then, navigate to the project folder and use npm to download dependencies locked in `package-lock.json`

```bash
npm ci
```

### Building from Source

To start the application locally you can run:

```bash
npm run start
```

To create an optimized production build:

```bash
npm run build
```

This will help you visualize and test your changes locally.

## Deploy

The app is hosted by firebase.

To deploy you need to have firebase installed. 
See [firebase - npm](https://www.npmjs.com/package/firebase)

You also need to have the proper permissions. 
See [Firebase IAM permissions](https://firebase.google.com/docs/projects/iam/permissions).

```bash
$ npm run deploy
```

This command will build a production version of the app, and upload it to firebase.

## Project Contributors

Major thanks to the following contributors:

- Triex ([matteosuppo](https://github.com/matteosuppo)) - The original creator of the fultimator webapp. The repository can be found here: [Fultimator](https://github.com/codeclysm/fultimator)
- [Alyx](https://github.com/greg-argulla) - For prolonging the project, providing useful features such as localization, adversary compendium and improving overall functionality of the webapp. 
- [spyrella](https://github.com/spyrella) - For ongoing updates to the system and maintainence of the project.
- [acinoroc](https://github.com/acinoroc) - Another active maintainer, lead developer of the Character Designer.

Special thanks to the following contributors found here: [Contributors Link](https://github.com/fultimator/fultimator/graphs/contributors)
