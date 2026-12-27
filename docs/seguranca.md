# Segurança

Resumo do que protege o Aniquimator, do que foi corrigido na auditoria de dezembro de 2026 e dos riscos que ficaram conhecidos. Leia antes de mexer em login, rotas da API, imagens ou Markdown.

## Modelo de ameaça

- Qualquer pessoa com conta liberada em `ALLOWED_EMAILS` é tratada como **não confiável** pelos outros: uma ficha, nota, imagem ou NPC dela pode ser vista pelo mestre, pela mesa, por quem tem um link público e por espectadores.
- O login é por token no cabeçalho `Authorization: Bearer` (guardado no `localStorage` do site). A API **não usa cookies**, então CSRF clássico não se aplica: outro site não consegue fazer requisições autenticadas em nome de ninguém.
- O que roda no navegador é público. Segredos (`DATABASE_URL`, `SESSION_SECRET`, `BOT_API_KEY`, token do Discord) ficam só nas variáveis do Render ou no `.env` do bot. As variáveis `VITE_*` entram no site e **não podem** conter segredos.

## Camadas

| Camada | Onde | O que faz |
|---|---|---|
| Login | `server/src/auth.js` | JWT EdDSA do Neon Auth conferido pela chave pública (JWKS), emissor, público, validade, e-mail confirmado e presença em `ALLOWED_EMAILS`. Depois, sessão própria assinada com HMAC-SHA256 (30 dias), comparada em tempo constante |
| Revogação | `readSession` | Tirar um e-mail de `ALLOWED_EMAILS` derruba a sessão na próxima requisição. Trocar `SESSION_SECRET` derruba todas |
| Coleções | `COLLECTIONS` em `server/src/store.js` | A API só grava nas coleções conhecidas. Uma coleção nova precisa entrar em `SHAREABLE`, `OWNER_ONLY` ou `PUBLIC_READ` |
| Visibilidade | `visibleSql` em `store.js` | Fichas e NPCs: dono, mestre dos grupos da ficha e NPCs publicados. Ver [API](api.md#visibilidade-dos-documentos) |
| SQL | todo `server/src` | Só consultas parametrizadas (`$1`, `$2`…). O que entra por interpolação são constantes do código |
| Entrada | `clean*` em `app.js`, `groups.js`, `battles.js`… | Cada rota limpa e limita os campos que aceita (tamanho, formato, listas) |
| Imagens | `/api/img/...` | Só PNG, JPEG, WebP, GIF e AVIF. SVG não é servido (rodaria scripts no endereço da API). Cabeçalhos `nosniff` e `Content-Security-Policy: sandbox` |
| Webhooks | `cleanWebhook` | Só endereços de webhook do próprio Discord, para a API não ser usada para chamar outros sites |
| Markdown | `src/utility/rehypeSafeHtml.js` | O HTML cru das notas passa por uma lista de tags e atributos permitidos: sem `script`, `iframe`, `style`, eventos `on*` nem links `javascript:` |
| Respostas | `send` em `app.js` | JSON com `X-Content-Type-Options: nosniff`. Erros 500 não mostram detalhes para quem chamou; o detalhe vai para o log do Render |

## Corrigido na auditoria (dezembro de 2026)

1. **HTML cru nas notas (XSS).** `NotesMarkdown` usava `rehype-raw` sem limpeza: uma nota com `<iframe>`, `<div style="position:fixed">` ou `<a href="javascript:…">` aparecia para o mestre e em fichas públicas. Agora passa por `rehypeSafeHtml`.
2. **SVG servido pela API (XSS no endereço da API).** `/api/img` aceitava qualquer `image/*`, inclusive `image/svg+xml` gravado numa ficha. Agora só tipos raster.
3. **Coleções inventadas.** Qualquer conta podia gravar em `/api/docs/<qualquer-nome>`, e essas coleções ficavam legíveis por todos (armazenamento público grátis). Agora só as conhecidas.
4. **Dependências.** `npm audit fix` no site (sem mudanças que quebram) e remoção de 11 pacotes sem uso, entre eles `papaparse` (vulnerável). Depois, React Router 6 → 7 (avisos de redirecionamento aberto) e `semver` novo para o `electron-updater` do app (por `overrides` em `desktop/package.json`; entra no próximo lançamento do app). O `npm audit --omit=dev` do site, da API e do app fica sem nenhum aviso.
5. **CORS.** `ALLOWED_ORIGIN` aceita uma lista separada por vírgula e a API devolve a origem só para quem está nela. No Render vale `https://aniquimator.onrender.com,https://aniquimator-teste.onrender.com,https://aniquimator-redesign.onrender.com,http://localhost:3000,http://127.0.0.1:3000` (o site, os dois sites de teste e o modo de desenvolvimento). Os apps de computador abrem o site publicado e o bot fala de servidor para servidor, então não dependem do CORS. Ao criar um site novo que use a API, acrescente o endereço dele.

## Riscos conhecidos

| Risco | Gravidade | Por que ficou | O que fazer |
|---|---|---|---|
| Rolagens (`rolls`) legíveis por todos os logados | Baixa | A sala de rolagens é compartilhada por `scope`, de propósito | Se as salas virarem privadas, filtrar por `scope` no servidor |
| Token da sessão no `localStorage` | Média se houver XSS | Padrão de SPA sem cookies; o XSS conhecido foi fechado | Manter o Markdown e as imagens sob as regras acima; considerar uma CSP no site |
| `MAX_BODY` de 15 MB por documento | Baixa | Fichas antigas guardam imagens em base64 | Baixar quando as imagens saírem dos documentos |
