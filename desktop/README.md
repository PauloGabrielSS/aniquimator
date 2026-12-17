# Aniquimator para Windows

App em Electron que abre https://aniquimator.onrender.com numa janela própria. O conteúdo é sempre o do site; aqui ficam só a janela, a atualização, o Discord e o login pelo navegador.

- **Lançar versão:** aumente `version` em `package.json` e faça push. O GitHub Actions (`.github/workflows/desktop.yml`) testa, instala num Windows, passa o Defender e publica em *Releases*.
- **Atualização:** o app baixa a versão nova sozinho e instala ao fechar.
- **Discord Rich Presence:** o Application ID (público) fica em `public/desktop.json`. Trocar ali não exige versão nova do app.
- **Login:** o app abre o navegador, que devolve um código de uso único por `aniquimator://` (veja `server/src/desktop-login.js`).
- **Assinatura:** o instalador não é assinado, então o SmartScreen avisa que o editor é desconhecido.

Rodar daqui: `npm install`, depois `npm start`. Outro site: `ANIQ_SITE=http://localhost:3000 npm start`.
