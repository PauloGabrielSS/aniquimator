// Janela por cima de janela: marca com data-behind as janelas abertas que ficaram
// atrás da mais nova (o CSS recua e escurece). Vale para diálogos, perguntas e
// painéis laterais do Radix, que entram no fim do <body> na ordem em que abrem.

const OPEN = ':is([data-slot="dialog-content"], [data-slot="alert-dialog-content"], [data-slot="sheet-content"])[data-state="open"]';

function mark() {
  const open = [...document.querySelectorAll<HTMLElement>(OPEN)];
  const top = open[open.length - 1];
  document.querySelectorAll<HTMLElement>("[data-behind]").forEach((el) => {
    if (!open.includes(el) || el === top) delete el.dataset.behind;
  });
  open.slice(0, -1).forEach((el) => (el.dataset.behind = ""));
}

let started = false;
export function startDialogStack() {
  if (started || typeof document === "undefined") return;
  started = true;
  let frame = 0;
  new MutationObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(mark);
  }).observe(document.body, { childList: true, subtree: false, attributes: true, attributeFilter: ["data-state"] });
  // As janelas abrem dentro de portais filhos do <body>: o estado muda mais fundo.
  new MutationObserver((list) => {
    if (list.some((m) => m.type === "attributes" && (m.target as HTMLElement).matches?.('[data-slot$="dialog-content"], [data-slot="sheet-content"]'))) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(mark);
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["data-state"], subtree: true });
}
