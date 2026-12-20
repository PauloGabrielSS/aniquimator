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

const Face = ({ img, name, className }: { img?: string; name?: string; className?: string }) =>
  img ? <img src={img} alt="" loading="lazy" className={cn("absolute inset-y-0 h-full object-cover", className)} /> : <span className={cn("absolute inset-y-0 grid place-items-center bg-primary/20 text-xs font-bold text-primary", className)}>{initials(name)}</span>;

/** Retratos de quem aplicou e de quem recebeu, um se desfazendo no outro. */
function Faces({ from, to, names }: { from?: string; to?: string; names: [string, string] | [string] }) {
  return (
    <span aria-hidden="true" className="relative block h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
      {names.length === 1 ? <Face img={to} name={names[0]} className="left-0 w-full" /> : (
        <>
          <Face img={from} name={names[0]} className="left-0 w-[66%]" />
          <span className="absolute inset-y-0 right-0 w-[66%] [mask-image:linear-gradient(100deg,transparent_4%,black_48%)]"><Face img={to} name={names[1]} className="left-0 w-full" /></span>
        </>
      )}
    </span>
  );
}

function EffectCard({ e, characters, members, onRemove }: { e: any; characters: any[]; members: any[]; onRemove?: () => void }) {
  const [open, setOpen] = React.useState(false);
  const target = characters.find((c) => c.id === e.targetId);
  // O efeito guarda o nome de quem aplicou: o personagem da mesma pessoa com esse nome; senão, a foto da conta.
  const caster = characters.find((c) => c.uid === e.fromUid && c.name === e.fromName);
  const self = caster && caster.id === e.targetId;
  const from = caster ? caster.info?.imgurl : members.find((m) => m.uid === e.fromUid)?.picture;
  return (
    <li className="group flex list-none items-start gap-2.5 rounded-xl border bg-muted/30 p-1.5 pr-1">
      <Faces from={from} to={target?.info?.imgurl} names={self ? [e.targetName] : [e.fromName, e.targetName]} />
      <button type="button" aria-expanded={open} disabled={!e.text} onClick={() => setOpen(!open)} className="min-w-0 flex-1 self-center rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className={cn("block text-[13px] font-semibold leading-tight", open ? "break-words" : "truncate")}>{e.title}</span>
        <span className={cn("block text-[11px] leading-snug text-muted-foreground", open ? "break-words" : "truncate")}>{self ? e.targetName : `${e.fromName} em ${e.targetName}`}</span>
        {(e.duration || e.text) && <span className={cn("block text-[11px] leading-snug text-muted-foreground/80", open ? "whitespace-pre-line break-words" : "truncate")}>{[e.duration, e.text].filter(Boolean).join(open ? "\n" : " · ")}</span>}
      </button>
      {onRemove && <Button variant="ghost" size="icon-sm" className="shrink-0 text-muted-foreground/60 hover:text-destructive" title="Remover" aria-label={`Remover ${e.title} de ${e.targetName}`} onClick={onRemove}><Trash2 /></Button>}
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
            <span className="rounded-md bg-muted px-1.5 text-[11px] tabular-nums text-muted-foreground">{effects.length}</span>
            <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
          </button>
        </h2>
        {open && (
          <div className="flex shrink-0 rounded-lg border p-0.5" role="group" aria-label="Exibição">
            {VIEWS.map(([id, Icon, label]) => (
              <button key={id} type="button" aria-pressed={view === id} aria-label={label} title={label} onClick={() => setView(id)} className={cn("flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-md px-2 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", view === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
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
              <ul className="m-0 mt-2 grid grid-cols-1 gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {effects.map((e) => <EffectCard key={e.id} e={e} characters={characters} members={members} onRemove={canRemove(e) ? () => onRemove(e) : undefined} />)}
              </ul>
            ) : (
              <ul className="m-0 mt-2 flex flex-col gap-1.5 p-0">
                {effects.map((e) => (
                  <li key={e.id} className="flex list-none items-start gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold">{e.title}</span>
                      <span className="text-muted-foreground"> em {e.targetName}</span>
                      <span className="text-xs text-muted-foreground"> · por {e.fromName}{e.duration ? ` · ${e.duration}` : ""}</span>
                      {e.text && <p className="m-0 line-clamp-2 text-xs text-muted-foreground">{e.text}</p>}
                    </div>
                    {canRemove(e) && <Button variant="ghost" size="sm" className="h-7 shrink-0 px-2 text-muted-foreground hover:text-destructive" onClick={() => onRemove(e)}><Trash2 /> Remover</Button>}
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
