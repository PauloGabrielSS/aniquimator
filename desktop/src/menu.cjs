// Menu do botão direito. Só monta a lista: quem mostra é o main.cjs.
// Os cartões e as abas do site têm menu próprio; neles, este não aparece.

const SEP = { type: "separator" };

/**
 * `p`: parâmetros do evento context-menu. `s`: { canBack, canForward, fullscreen, online, siteLink }.
 * `on`: o que cada opção faz. Devolve o modelo para Menu.buildFromTemplate.
 */
function contextItems(p, s, on) {
  const link = /^https?:/i.test(p.linkURL || "");
  const image = p.mediaType === "image" && /^(https?|data|blob):/i.test(p.srcURL || "");
  const groups = [
    (p.dictionarySuggestions || []).slice(0, 4).map((w) => ({ label: w, click: () => on.spell(w) })),
    [
      ...(p.isEditable ? [{ role: "undo", label: "Desfazer" }, { role: "cut", label: "Recortar", enabled: !!p.selectionText }] : []),
      ...(p.isEditable || p.selectionText ? [{ role: "copy", label: "Copiar", enabled: !!p.selectionText }] : []),
      ...(p.isEditable ? [{ role: "paste", label: "Colar" }, { role: "selectAll", label: "Selecionar tudo" }] : []),
    ],
    link
      ? [
          // Link do próprio site: dá para abrir numa janela do app (ex.: a ficha num segundo monitor).
          ...(s.siteLink && on.newWindow ? [{ label: "Abrir em outra janela do app", click: () => on.newWindow(p.linkURL) }] : []),
          { label: "Abrir link no navegador", click: () => on.open(p.linkURL) },
          { label: "Copiar link", click: () => on.copy(p.linkURL) },
        ]
      : [],
    image ? [{ label: "Copiar imagem", click: () => on.copyImage(p.x, p.y) }, { label: "Salvar imagem como…", click: () => on.saveImage(p.srcURL) }] : [],
    [
      { label: "Voltar", enabled: !!s.canBack, click: on.back },
      { label: "Avançar", enabled: !!s.canForward, click: on.forward },
      { label: "Recarregar página", accelerator: "F5", registerAccelerator: false, click: on.reload },
    ],
    s.online
      ? [
          ...(on.newWindow ? [{ label: "Abrir esta tela em outra janela", click: () => on.newWindow(p.pageURL) }] : []),
          { label: "Copiar link desta página", click: () => on.copy(p.pageURL) },
          { label: "Abrir esta página no navegador", click: () => on.open(p.pageURL) },
        ]
      : [],
    [
      { label: "Zoom", submenu: [{ role: "zoomIn", label: "Aumentar" }, { role: "zoomOut", label: "Diminuir" }, { role: "resetZoom", label: "Tamanho normal" }] },
      { role: "togglefullscreen", label: s.fullscreen ? "Sair da tela cheia" : "Tela cheia" },
    ],
  ];
  return groups.filter((g) => g.length).flatMap((g, i) => (i ? [SEP, ...g] : g));
}

module.exports = { contextItems };
