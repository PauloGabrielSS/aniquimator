import React, { useEffect, useRef, useState } from "react";
import { Redo2, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

const LINE = 176; // px do alto da janela: a seção que já passou daqui é a atual

/** Id da seção que está sendo lida. */
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join();
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const list = key.split(",");
      const root = document.documentElement;
      const atEnd = window.innerHeight + window.scrollY >= root.scrollHeight - 4 && window.scrollY > 0;
      const passed = list.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= LINE);
      setActive(atEnd ? list[list.length - 1] : passed[passed.length - 1] || list[0]);
    };
    const queue = () => (frame ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [key]);
  return active;
}

/** Atalhos para as seções do editor: destaca onde a pessoa está e mostra quantos itens há em cada uma. */
/** `history`: desfazer e refazer do editor (useEditHistory). */
export default function NpcSectionNav({ sections, history }) {
  const active = useActiveSection(sections.map((s) => s.id));
  const nav = useRef(null);
  // No celular a fileira rola para o lado: a seção atual fica sempre à vista.
  useEffect(() => {
    const box = nav.current;
    const el = box?.querySelector('[aria-current="true"]');
    if (el) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);
  const walk = "grid size-9 place-items-center rounded-lg text-muted-foreground outline-none transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-30";
  return (
    <div className="flex items-stretch gap-1 rounded-xl border bg-background/90 p-1 backdrop-blur">
    <nav ref={nav} aria-label="Seções do NPC" className="relative flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {sections.map((sec) => {
        const on = sec.id === active;
        return (
          <button
            key={sec.id}
            type="button"
            aria-current={on ? "true" : undefined}
            onClick={() => document.getElementById(sec.id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })}
            className={cn("flex min-h-9 flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/50", on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
          >
            <sec.icon className="size-3.5 shrink-0" /> {sec.label}
            {sec.alert && <span title={sec.alert} className="size-2 rounded-full bg-amber-500"><span className="sr-only">{sec.alert}</span></span>}
            {sec.count > 0 && <span className={cn("rounded px-1 text-[0.625rem] font-bold tabular-nums", on ? "bg-primary-foreground/20" : "bg-muted")}>{sec.count}</span>}
          </button>
        );
      })}
    </nav>
      {history && (
        <div className="flex shrink-0 border-l pl-1">
          <button type="button" className={walk} disabled={!history.canUndo} onClick={history.undo} aria-label="Desfazer" title="Desfazer (Ctrl+Z)"><Undo2 className="size-4" /></button>
          <button type="button" className={walk} disabled={!history.canRedo} onClick={history.redo} aria-label="Refazer" title="Refazer (Ctrl+Shift+Z)"><Redo2 className="size-4" /></button>
        </div>
      )}
    </div>
  );
}
