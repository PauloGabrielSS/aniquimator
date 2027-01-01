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
    {k === "membros" && requests > 0 && <span role="img" className="size-2 rounded-full bg-primary" aria-label={`${requests} querem entrar`} />}
  </>
);

const press = "cursor-pointer touch-manipulation outline-none select-none transition-[scale,background-color] duration-100 active:scale-97 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:active:scale-100";

export function SubBubbles({ tabs, tab, count, requests, onPick, label, className }: Props & { label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("mt-3 flex flex-wrap gap-2", className)}>
      {tabs.map((k) => {
        const Icon = ICON[k];
        return (
          <button key={k} type="button" aria-current={k === tab ? "page" : undefined} onClick={() => onPick(k)} className={cn("inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium md:h-9", press, k === tab ? "border-primary bg-primary/12 text-primary" : "bg-card text-foreground/80 hover:bg-muted")}>
            {Icon && <Icon className="size-4" />} {TAB_LABEL[k]} <Extra k={k} count={count} requests={requests} />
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
          sideOffset={2}
          collisionPadding={12}
          arrowPadding={24}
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
          className="tw z-[1200] grid w-[min(23rem,calc(100vw-1.5rem))] origin-(--radix-popover-content-transform-origin) grid-cols-4 gap-1 rounded-3xl border bg-popover p-2 text-popover-foreground shadow-lg outline-none transition-[opacity,scale] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100"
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
          <Primitive.Arrow asChild width={20} height={10}>
            <svg viewBox="0 0 20 10" className="-mt-px block"><path d="M0 0 L10 10 L20 0" className="fill-popover stroke-border" /></svg>
          </Primitive.Arrow>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
