import React from "react";
import { Popover as Primitive } from "radix-ui";
import { Backpack, BookOpen, GraduationCap, HeartHandshake, Info, MapPin, NotebookPen, ScrollText, Settings2, Skull, Store, Swords, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { TAB_LABEL } from "./groupTabs";

// Subabas da mesa em balões. Com mais de duas, no celular, elas ficam num balão
// de fala que sai da própria aba; no resto, são bolhas sempre à vista.

const ICON: Record<string, React.ElementType> = { roteiro: ScrollText, combates: Swords, npcs: Skull, lojas: Store, bau: Backpack, wiki: BookOpen, mapas: MapPin, lacos: HeartHandshake, classes: GraduationCap, diario: NotebookPen, membros: UsersRound, info: Info, ajustes: Settings2 };

type Props = { tabs: readonly string[]; tab: string; count: Record<string, number>; requests?: number; onPick: (tab: string) => void };

/** Largura em que as bolhas aparecem sempre (o `md` do Tailwind). */
export const isWide = () => window.matchMedia("(min-width: 48rem)").matches;

const Extra = ({ k, count, requests = 0 }: { k: string; count: Record<string, number>; requests?: number }) => (
  <>
    {count[k] > 0 && <span className="text-xs font-normal tabular-nums opacity-75">{count[k]}</span>}
    {k === "membros" && requests > 0 && <span role="img" className="size-2 rounded-full bg-amber-500" aria-label={`${requests} querem entrar`} />}
  </>
);

const press = "cursor-pointer touch-manipulation outline-none select-none transition-[scale,background-color] duration-100 active:scale-97 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:active:scale-100";

// Rabicho do balão: cobre a borda de baixo e continua o contorno.
const Tail = () => (
  <svg aria-hidden viewBox="0 0 20 13" className="pointer-events-none absolute top-full left-4 h-[13px] w-5 overflow-visible">
    <path d="M3 0 C3.5 5 2 9 -1 12 C6 11.5 13 8 16 0" className="fill-(--balao) stroke-(--traco)" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export function SubBubbles({ tabs, tab, count, requests, onPick, label, className }: Props & { label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("mt-3 mb-3 flex flex-wrap gap-x-2.5 gap-y-5", className)}>
      {tabs.map((k) => {
        const Icon = ICON[k];
        return (
          <button key={k} type="button" aria-current={k === tab ? "page" : undefined} onClick={() => onPick(k)} className={cn("relative inline-flex h-11 items-center gap-1.5 rounded-[1.15rem] border-2 border-(--traco) bg-(--balao) px-3.5 text-sm font-semibold md:h-10", press, k === tab ? "text-primary-foreground [--balao:var(--primary)] [--traco:var(--primary)]" : "text-foreground/85 [--balao:var(--card)] [--traco:color-mix(in_srgb,var(--foreground)_32%,var(--card))] hover:[--traco:var(--primary)]")}>
            {Icon && <Icon className="size-4" />} {TAB_LABEL[k]} <Extra k={k} count={count} requests={requests} />
            <Tail />
          </button>
        );
      })}
    </nav>
  );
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
          sideOffset={0}
          collisionPadding={12}
          arrowPadding={28}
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
          className="tw relative z-[1200] grid w-[min(23rem,calc(100vw-1.5rem))] origin-(--radix-popover-content-transform-origin) grid-cols-4 gap-1 rounded-[1.75rem] border-2 border-(--traco) bg-popover p-2 [--traco:color-mix(in_srgb,var(--foreground)_32%,var(--popover))] text-popover-foreground shadow-lg outline-none transition-[opacity,scale] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100"
        >
          {tabs.map((k) => {
            const Icon = ICON[k];
            return (
              <button key={k} ref={k === tab ? current : undefined} type="button" aria-current={k === tab ? "page" : undefined} onClick={() => (onPick(k), onClose())} className={cn("relative flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 text-xs font-medium", press, k === tab ? "bg-primary/12 text-primary" : "hover:bg-muted")}>
                {Icon && <Icon className="size-5" />}
                <span className="inline-flex items-center gap-1">{TAB_LABEL[k]} <Extra k={k} count={count} requests={requests} /></span>
              </button>
            );
          })}
          <Primitive.Arrow asChild width={30} height={18}>
            <svg viewBox="0 0 30 18" className="block overflow-visible"><path d="M3 0 C6 8 9 13 15 18 C17 12 22 5 27 0" className="fill-popover stroke-(--traco)" strokeWidth="2" strokeLinejoin="round" /></svg>
          </Primitive.Arrow>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
