// Conferência do que o site manda para os avisos do Windows, o contador no
// ícone e a navegação da janela principal. Sem Electron: dá para testar com node.

const text = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** { key, title, body, picture, flash } limpo, ou null sem título. */
function cleanNotice(n) {
  if (!n || typeof n !== "object") return null;
  const title = text(n.title, 120);
  if (!title) return null;
  const pic = typeof n.picture === "string" && n.picture.length <= 2048 && /^https:\/\/[^\s"'<>]+$/.test(n.picture) ? n.picture : "";
  return { key: text(n.key, 160), title, body: text(n.body, 240), picture: pic, flash: n.flash === true };
}

/** Caminho do site ("/groups/abc"), sem esquema nem host: a janela só troca de tela. */
function cleanRoute(r) {
  return typeof r === "string" && r.length <= 300 && /^\/[A-Za-z0-9/_\-.?=&%]*$/.test(r) && !r.startsWith("//") ? r : "";
}

/** Bolinha do contador desenhada pelo site: só PNG pequeno. */
function badgeImage(url) {
  return typeof url === "string" && url.length <= 20000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(url) ? url : null;
}

module.exports = { cleanNotice, cleanRoute, badgeImage };
