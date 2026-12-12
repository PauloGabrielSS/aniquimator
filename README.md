# Aniquimator

Versão do [Fultimator](https://github.com/fultimator/fultimator) para uso pessoal e do grupo, **sem servidor e sem login**:

- **Banco SQLite no navegador** ([sql.js](https://sql.js.org)), guardado no IndexedDB.
- **Auto-save a cada alteração** nas fichas de personagem, NPCs e no simulador de combate. Um aviso "Salvo" aparece no canto inferior esquerdo.
- **Backup pelo menu (☰):**
  - *Exportar backup*: baixa um arquivo `.sqlite` com todas as fichas.
  - *Mesclar backup*: junta as fichas de outra pessoa do grupo às suas. Se a mesma ficha existir nos dois arquivos, fica a versão editada por último.
  - *Restaurar backup*: substitui todos os seus dados pelo arquivo.
- Interface em português por padrão.

> ⚠️ Os dados ficam **no navegador de cada pessoa**. Limpar os dados do site ou usar uma janela anônima apaga as fichas. Exporte backups de vez em quando.

## Rodar localmente

```bash
npm install
npm start          # http://localhost:3000
npm run build      # gera a pasta dist/
```

Requer Node 18 ou mais recente.

## Deploy no Render (grátis)

1. Entre em <https://dashboard.render.com> → **New** → **Blueprint**.
2. Conecte este repositório. O Render lê o `render.yaml` e cria um **Static Site** chamado `aniquimator`.
3. Clique em **Apply**. A cada push na branch principal, o site é publicado de novo.

Configuração manual equivalente (New → Static Site):
- Build command: `npm install --no-audit --no-fund && npm run build`
- Publish directory: `dist`
- Redirects/Rewrites: `/*` → `/index.html` (Rewrite)
- Variável de ambiente: `NODE_VERSION=20`

## Como funciona o banco local

Tudo fica em `src/local-db/`:

| Arquivo | Função |
|---|---|
| `engine.js` | Abre o SQLite (WebAssembly), grava o arquivo no IndexedDB ~250 ms após cada alteração e ao fechar ou trocar de aba, sincroniza abas abertas, exporta, importa e mescla. |
| `firestore.js` | Mesma API que o app usava do Firebase (`collection`, `doc`, `query`, `where`, `setDoc`…), agora sobre o SQLite. |
| `hooks-firestore.js` / `hooks-auth.js` | Substituem o `react-firebase-hooks`. |
| `auth.js` | Usuário local único (sem login). |

Tabela: `docs(collection, id, data JSON, created_at, updated_at)`.

O auto-save das fichas está em `src/hooks/useAutoSave.js`.

Não funcionam sem servidor: compêndio público de NPCs de outras pessoas, rolagens compartilhadas em tempo real e a lista de recursos da comunidade (Supabase).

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
