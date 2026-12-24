# Aniquimator Beta para Windows

Versão de teste do app do [Aniquimator](https://aniquimator.onrender.com) para Windows, feita em Tauri: instalador bem menor, usa o WebView2 que já vem no Windows 10 e 11.

- **Baixar:** [Releases](../../releases), arquivo `Aniquimator-Beta-Setup.exe`.
- Instala só na sua conta do Windows, ao lado do app normal, e usa a mesma conta do site.
- Atualiza sozinho: baixa a versão nova e instala quando você fecha o app.

O código está em [PauloGabrielSS/aniquimator](https://github.com/PauloGabrielSS/aniquimator), na pasta `desktop-tauri/`. Este repositório só guarda os instaladores: o workflow `publicar.yml` monta e testa o instalador com o workflow de lá e publica aqui.
