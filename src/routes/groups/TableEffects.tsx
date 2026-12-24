import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, LayoutGrid, List, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { initials } from "@/components/shell/AccountMenu";
import { useReducedMotion } from "@/lib/motionPref";
import { cn } from "@/lib/utils";

const OPEN_KEY = "aniq.tableEffects";
const VIEW_KEY = "aniq.tableEffects.view";
const VIEWS = [["grid", LayoutGrid, "Galeria"], ["list", List, "Lista"]] as const;

function Avatar({ img, name, className }: { img?: string; name?: string; className?: string }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary/15 text-[0.625rem] font-bold text-primary ring-2 ring-card", className)}>
      {img ? <img src={img} alt="" loading="lazy" className="size-full object-cover" /> : initials(name)}
    </span>
  );
}

/** Quem aplicou e quem recebeu: o efeito traz o nome de quem aplicou; acha o personagem dele, senão a foto da conta. */
function useParties(e: any, characters: any[], members: any[]) {
  const target = characters.find((c) => c.id === e.targetId);
  const caster = characters.find((c) => c.uid === e.fromUid && c.name === e.fromName);
  const self = !!caster && caster.id === e.targetId;
  const from = caster ? caster.info?.imgurl : members.find((m) => m.uid === e.fromUid)?.picture;
  return { self, from, to: target?.info?.imgurl as string | undefined };
}

const Who = ({ e, self }: { e: any; self: boolean }) => <>{self ? e.targetName : `${e.fromName} → ${e.targetName}`}</>;
const Duration = ({ text }: { text?: string }) => (text ? <span className="inline-flex shrink-0 items-center rounded-md bg-muted px-1.5 py-px text-[0.625rem] font-semibold leading-4 text-foreground/80">{text}</span> : null);

function RemoveButton({ e, onRemove }: { e: any; onRemove?: () => void }) {
  if (!onRemove) return null;
  return (
    <Button variant="ghost" size="icon-sm" className="shrink-0 text-muted-foreground/60 opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100" title="Remover" aria-label={`Remover ${e.title} de ${e.targetName}`} onClick={onRemove}>
      <Trash2 />
    </Button>
  );
}

/** Galeria: retrato de quem recebeu com o de quem aplicou no canto, título, quem → quem, duração e o texto. */
function EffectCard({ e, characters, members, onRemove }: { e: any; characters: any[]; members: any[]; onRemove?: () => void }) {
  const [open, setOpen] = React.useState(false);
  const { self, from, to } = useParties(e, characters, members);
  return (
    <li className="group relative flex list-none flex-col gap-2.5 rounded-xl border bg-card p-3 shadow-xs">
      <div className="flex items-start gap-3">
        <span className="relative shrink-0">
          <Avatar img={to} name={e.targetName} className="size-12 ring-0" />
          {!self && <Avatar img={from} name={e.fromName} className="absolute -bottom-1 -right-1.5 size-6" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-sm font-semibold leading-tight">{e.title}</p>
          <p className="m-0 truncate text-xs text-muted-foreground"><Who e={e} self={self} /></p>
          {e.duration && <div className="mt-1"><Duration text={e.duration} /></div>}
        </div>
        <RemoveButton e={e} onRemove={onRemove} />
      </div>
      {e.text && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn("rounded-md text-left text-xs leading-relaxed text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring", open ? "whitespace-pre-line break-words" : "line-clamp-3")}>
          {e.text}
        </button>
      )}
    </li>
  );
}

/** Lista: os dois retratos lado a lado, título, quem → quem e duração numa linha; o texto abre ao clicar. */
function EffectRow({ e, characters, members, onRemove }: { e: any; characters: any[]; members: any[]; onRemove?: () => void }) {
  const [open, setOpen] = React.useState(false);
  const { self, from, to } = useParties(e, characters, members);
  return (
    <li className="group flex list-none items-start gap-2.5 rounded-xl border bg-card px-3 py-2">
      <span className="mt-0.5 flex shrink-0">
        {!self && <Avatar img={from} name={e.fromName} className="size-7 ring-0" />}
        <Avatar img={to} name={e.targetName} className={cn("size-7", !self && "-ml-2")} />
      </span>
      <button type="button" aria-expanded={open} disabled={!e.text} onClick={() => setOpen(!open)} className="min-w-0 flex-1 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-sm font-semibold">{e.title}</span>
          <span className="text-xs text-muted-foreground"><Who e={e} self={self} /></span>
          <Duration text={e.duration} />
        </span>
        {e.text && <span className={cn("mt-0.5 block text-xs leading-relaxed text-muted-foreground", open ? "whitespace-pre-line break-words" : "truncate")}>{e.text}</span>}
      </button>
      <RemoveButton e={e} onRemove={onRemove} />
    </li>
  );
}

/** Efeitos ativos na mesa, em lista ou em galeria (com os retratos de quem aplicou e de quem recebeu). */
export default function TableEffects({ effects, characters, members, canRemove, onRemove }: {
  effects: any[];
  characters: any[];
  members: any[];
  canRemove: (e: any) => boolean;
  onRemove: (e: any) => void;
}) {
  const calm = useReducedMotion();
  const [open, setOpenState] = React.useState(() => localStorage.getItem(OPEN_KEY) !== "0");
  const [view, setViewState] = React.useState(() => (localStorage.getItem(VIEW_KEY) === "grid" ? "grid" : "list"));
  const setOpen = (v: boolean) => {
    setOpenState(v);
    localStorage.setItem(OPEN_KEY, v ? "1" : "0");
  };
  const setView = (v: string) => {
    setViewState(v);
    localStorage.setItem(VIEW_KEY, v);
  };
  if (!effects.length) return null;
  return (
    <section aria-label="Efeitos ativos na mesa" className="mb-4 rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-2">
        <h2 className="m-0 min-w-0 flex-1 text-sm font-semibold">
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 w-full items-center gap-1.5 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Sparkles className="size-4 shrink-0 text-primary" /> Efeitos ativos na mesa
            <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] tabular-nums text-muted-foreground">{effects.length}</span>
            <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
          </button>
        </h2>
        {open && (
          <div className="flex shrink-0 rounded-lg border p-0.5" role="group" aria-label="Exibição">
            {VIEWS.map(([id, Icon, label]) => (
              <button key={id} type="button" aria-pressed={view === id} aria-label={label} title={label} onClick={() => setView(id)} className={cn("flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-md px-2 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", view === id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="size-3.5" /> <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: calm ? 0 : 0.2, ease: [0.4, 0, 0.2, 1] }}>
            {view === "grid" ? (
              <ul className="m-0 mt-3 grid grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {effects.map((e) => <EffectCard key={e.id} e={e} characters={characters} members={members} onRemove={canRemove(e) ? () => onRemove(e) : undefined} />)}
              </ul>
            ) : (
              <ul className="m-0 mt-3 flex flex-col gap-2 p-0">
                {effects.map((e) => <EffectRow key={e.id} e={e} characters={characters} members={members} onRemove={canRemove(e) ? () => onRemove(e) : undefined} />)}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
