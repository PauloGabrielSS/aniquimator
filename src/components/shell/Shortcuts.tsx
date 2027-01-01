import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { a11y } from "@/lib/a11y";
import { cn } from "@/lib/utils";

/**
 * Atalhos de teclado. Um botão vira atalho com `data-shortcut="tecla"` (minúscula): a tecla
 * clica no primeiro visível e habilitado. Com uma janela aberta, só valem os de dentro dela.
 * Não valem enquanto se digita. "?" abre a lista. Desliga em Configurações > acessibilidade.
 */
export const SHORTCUTS: { group: string; items: { keys: string[]; label: string; attr?: string }[] }[] = [
  {
    group: "Em qualquer tela",
    items: [
      { keys: ["?"], label: "Ver esta lista" },
      { keys: ["Ctrl", "K"], label: "Busca rápida" },
      { keys: ["Esc"], label: "Fechar a janela aberta" },
      { keys: ["Tab"], label: "Ir para o próximo botão ou campo" },
    ],
  },
  {
    group: "Ficha do personagem",
    items: [
      { keys: ["1"], label: "Aba Ficha", attr: "1" },
      { keys: ["←", "→"], label: "Trocar entre Personagem e Combate", attr: "arrowleft" },
      { keys: ["2", "…", "7"], label: "Informações, Estatísticas, Classes, Feitiços, Equipamento e Notas", attr: "2" },
      { keys: ["/"], label: "Buscar na ficha (no PC)", attr: "/" },
      { keys: ["R"], label: "Rolar os atributos escolhidos", attr: "r" },
    ],
  },
  {
    group: "Combate",
    items: [
      { keys: ["E"], label: "Encerrar o meu turno", attr: "e" },
      { keys: ["P"], label: "Pular o meu turno", attr: "p" },
      { keys: ["N"], label: "Mestre: avançar para o próximo", attr: "n" },
      { keys: ["B"], label: "Mestre: voltar o turno", attr: "b" },
    ],
  },
  {
    group: "Ficha de NPC",
    items: [{ keys: ["Ctrl", "S"], label: "Salvar" }],
  },
];

const typing = (el: EventTarget | null) => {
  const n = el as HTMLElement | null;
  if (!n || !n.tagName) return false;
  return n.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || !!n.closest?.("[contenteditable=''],[contenteditable='true'],[role='textbox']");
};
const visible = (el: HTMLElement) => el.getClientRects().length > 0 && !(el as HTMLButtonElement).disabled && el.getAttribute("aria-disabled") !== "true";
/** Janela aberta por cima (a de cima, se houver várias). */
const topDialog = () => {
  const open = [...document.querySelectorAll<HTMLElement>("[role='dialog'][data-state='open'],[role='alertdialog'][data-state='open']")];
  return open[open.length - 1] || null;
};
function find(key: string, scope: ParentNode = document) {
  return [...scope.querySelectorAll<HTMLElement>(`[data-shortcut="${CSS.escape(key)}"]`)].find(visible) || null;
}

export default function Shortcuts() {
  const [open, setOpen] = React.useState(false);
  const [here, setHere] = React.useState<Set<string>>(new Set());
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!a11y("shortcuts") || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing(e.target)) return;
      if (e.key === "?") {
        e.preventDefault();
        setHere(new Set(SHORTCUTS.flatMap((g) => g.items).filter((i) => i.attr && find(i.attr)).map((i) => i.attr!)));
        setOpen((v) => !v);
        return;
      }
      // Setas só valem fora de controles que já usam as setas (barras de ajuste, menus, listas).
      const arrow = (e.key === "ArrowLeft" || e.key === "ArrowRight") && !(e.target as HTMLElement | null)?.closest?.("[role='slider'],[role='separator'],[role='listbox'],[role='menu'],[role='radiogroup']");
      if (e.shiftKey || (e.key.length !== 1 && !arrow)) return;
      const dialog = topDialog();
      const el = find(e.key.toLowerCase(), dialog || document);
      if (!el) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
      el.click();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return <ShortcutsDialog open={open} onOpenChange={setOpen} here={here} />;
}

export function ShortcutsDialog({ open, onOpenChange, here }: { open: boolean; onOpenChange: (v: boolean) => void; here?: Set<string> }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Atalhos de teclado</DialogTitle>
          <DialogDescription>Não valem enquanto você digita num campo. Aperte ? para abrir esta lista.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {SHORTCUTS.map((g) => (
            <section key={g.group}>
              <h3 className="m-0 mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.group}</h3>
              <ul className="m-0 list-none space-y-1 p-0">
                {g.items.map((i) => (
                  <li key={i.label} className={cn("flex items-center justify-between gap-3 rounded-md px-2 py-1 text-sm", i.attr && here?.has(i.attr) && "bg-primary/10")}>
                    <span className="min-w-0">
                      {i.label}
                      {i.attr && here?.has(i.attr) && <span className="ml-1.5 text-[0.6875rem] font-medium text-primary">nesta tela</span>}
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      {i.keys.map((k) => (k === "…" ? <span key={k} className="text-xs text-muted-foreground">a</span> : <kbd key={k} className="min-w-6 rounded border border-b-2 bg-muted px-1.5 py-0.5 text-center font-mono text-xs">{k}</kbd>))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
