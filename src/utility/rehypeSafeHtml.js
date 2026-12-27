// Limpa o HTML cru das notas (Markdown com rehype-raw) antes de virar React.
//
// As notas aparecem para o mestre, para a mesa e em fichas públicas, então o HTML de uma
// pessoa não pode rodar código nem cobrir a página dos outros. Fica só uma lista de tags
// de texto, sem atributos de evento, sem `style` e sem endereços javascript:/data: em links.
// Os ícones [ICON:…] e os destaques {{…}} continuam funcionando (span/div com classe e data-*).
import { visit, SKIP } from "unist-util-visit";

const ALLOWED = new Set([
  "a", "abbr", "b", "blockquote", "br", "code", "del", "details", "div", "em", "h1", "h2", "h3", "h4", "h5", "h6",
  "hr", "i", "img", "ins", "kbd", "li", "mark", "ol", "p", "pre", "s", "small", "span", "strike", "strong", "sub",
  "summary", "sup", "table", "tbody", "td", "tfoot", "th", "thead", "tr", "u", "ul", "input", "section",
]);
// Tags cujo conteúdo também sai (não é texto para mostrar).
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "math", "link", "meta", "base", "form", "textarea", "select", "button", "frame", "frameset", "audio", "video"]);
const SAFE_URL = /^(https?:|mailto:|#|\/(?!\/))/i;

function cleanProps(tag, props = {}) {
  const out = {};
  for (const [k, v] of Object.entries(props)) {
    const key = k.toLowerCase();
    if (key.startsWith("on") || key === "style" || key === "srcdoc" || key === "formaction") continue;
    if (key === "href" || key === "src") {
      const url = String(v || "").trim();
      if (!SAFE_URL.test(url)) continue;
      out[k] = url;
      continue;
    }
    if (key === "classname" || key.startsWith("data") || ["title", "alt", "colspan", "rowspan", "align", "open", "checked", "disabled", "type", "width", "height", "start", "id"].includes(key)) out[k] = v;
  }
  // Inputs só como caixas de tarefa do Markdown (GFM), desativadas.
  if (tag === "input") {
    if (out.type !== "checkbox") return null;
    out.disabled = true;
  }
  if (tag === "a" && out.href && /^https?:/i.test(out.href)) {
    out.target = "_blank";
    out.rel = "noopener noreferrer";
  }
  return out;
}

export default function rehypeSafeHtml() {
  return (tree) => {
    visit(tree, (node, index, parent) => {
      if (!parent || index == null) return;
      if (node.type === "raw" || node.type === "comment" || node.type === "doctype") {
        parent.children.splice(index, 1);
        return [SKIP, index];
      }
      if (node.type !== "element") return;
      const tag = String(node.tagName || "").toLowerCase();
      if (DROP_WITH_CONTENT.has(tag)) {
        parent.children.splice(index, 1);
        return [SKIP, index];
      }
      if (!ALLOWED.has(tag)) {
        // Tag desconhecida: some a tag, fica o texto de dentro.
        parent.children.splice(index, 1, ...(node.children || []));
        return [SKIP, index];
      }
      const props = cleanProps(tag, node.properties);
      if (props === null) {
        parent.children.splice(index, 1);
        return [SKIP, index];
      }
      node.properties = props;
    });
  };
}
