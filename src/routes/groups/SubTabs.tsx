import React from "react";
import { Popover as Primitive } from "radix-ui";
import { Backpack, BookOpen, GraduationCap, HeartHandshake, Info, MapPin, NotebookPen, ScrollText, Settings2, Skull, Store, Swords, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { TAB_LABEL } from "./groupTabs";

// Subabas da mesa num balão de fala que sai da própria aba (PC e celular).
// "Membros e ajustes" não tem aba de onde sair: as páginas ficam num painel igual, sem ponta.

const ICON: Record<string, React.ElementType> = { roteiro: ScrollText, combates: Swords, npcs: Skull, lojas: Store, bau: Backpack, wiki: BookOpen, mapas: MapPin, lacos: HeartHandshake, classes: GraduationCap, diario: NotebookPen, membros: UsersRound, info: Info, ajustes: Settings2 };

type Props = { tabs: readonly string[]; tab: string; count: Record<string, number>; requests?: number; onPick: (tab: string) => void };

const Extra = ({ k, count, requests = 0 }: { k: string; count: Record<string, number>; requests?: number }) => (
  <>
    {count[k] > 0 && <span className="text-xs font-normal tabular-nums opacity-75">{count[k]}</span>}
    {k === "membros" && requests > 0 && <span role="img" className="size-2 rounded-full bg-primary" aria-label={`${requests} querem entrar`} />}
  </>
);

const press = "cursor-pointer touch-manipulation outline-none select-none transition-[scale,background-color] duration-100 active:scale-97 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:active:scale-100";

const shell = "grid gap-1 rounded-[1.25rem] border border-(--traco) bg-popover p-2 text-popover-foreground [--traco:color-mix(in_srgb,var(--foreground)_24%,var(--popover))]";
const columns = (n: number) => ({ gridTemplateColumns: `repeat(${Math.min(4, n)}, minmax(0, 1fr))`, width: `min(${Math.min(4, n) * 5.75 + 1}rem, 100vw - 1.5rem)` });

function Pages({ tabs, tab, count, requests, onPick, current }: Props & { current?: React.Ref<HTMLButtonElement> }) {
  return tabs.map((k) => {
    const Icon = ICON[k];
    return (
      <button key={k} ref={k === tab ? current : undefined} type="button" aria-current={k === tab ? "page" : undefined} onClick={() => onPick(k)} className={cn("flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-[0.875rem] px-0.5 text-xs", press, k === tab ? "bg-primary/12 font-semibold text-primary" : "font-medium hover:bg-muted")}>
        {Icon && <Icon className="size-5" />}
        <span className="inline-flex items-center gap-1">{TAB_LABEL[k]} <Extra k={k} count={count} requests={requests} /></span>
      </button>
    );
  });
}

export function SubPanel({ label, ...pages }: Props & { label: string }) {
  return <nav aria-label={label} className={cn("mt-3 max-w-full", shell)} style={columns(pages.tabs.length)}><Pages {...pages} /></nav>;
}

export function SubBalloon({ tabs, tab, count, requests, onPick, label, open, onClose, anchor }: Props & { label: string; open: boolean; onClose: () => void; anchor: React.RefObject<HTMLElement | null> }) {
  const current = React.useRef<HTMLButtonElement>(null);
  return (
    <Primitive.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Primitive.Anchor virtualRef={anchor as React.RefObject<HTMLElement>} />
      <Primitive.Portal>
        <Primitive.Content
          aria-label={label}
          side="bottom"
          sideOffset={1}
          collisionPadding={12}
          arrowPadding={20}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            current.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            // Tocar fora pode ter levado o foco a outro campo: só devolve se ele se perdeu.
            if (!document.activeElement || document.activeElement === document.body) anchor.current?.focus({ preventScroll: true });
          }}
          // O toque na própria aba já abre e fecha: aqui ele reabriria.
          onInteractOutside={(e) => anchor.current?.contains(e.target as Node) && e.preventDefault()}
          className={cn("tw relative z-[1200] origin-(--radix-popover-content-transform-origin) shadow-lg outline-none transition-[opacity,scale] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100", shell)}
          style={columns(tabs.length)}
        >
          <Pages tabs={tabs} tab={tab} count={count} requests={requests} onPick={(k) => (onPick(k), onClose())} current={current} />
          <Primitive.Arrow asChild width={20} height={10}>
            <svg viewBox="0 0 20 10" className="block overflow-visible"><path d="M0 0 L10 10 L20 0" className="fill-popover stroke-(--traco)" strokeWidth="1" strokeLinejoin="round" /></svg>
          </Primitive.Arrow>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
