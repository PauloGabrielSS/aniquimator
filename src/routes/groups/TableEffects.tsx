import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Hourglass, LayoutGrid, List, Sparkles, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { initials } from "@/components/shell/AccountMenu";
import { useReducedMotion } from "@/lib/motionPref";
import { cn } from "@/lib/utils";

const OPEN_KEY = "aniq.tableEffects";
const VIEW_KEY = "aniq.tableEffects.view";
const VIEWS = [["grid", LayoutGrid, "Galeria"], ["list", List, "Lista"]] as const;

/** Efeitos ativos na mesa, em lista ou em galeria (com o retrato de quem está sob o efeito). */
export default function TableEffects({ effects, characters, canRemove, onRemove }: {
  effects: any[];
  characters: any[];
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
              <ul className="m-0 mt-2 grid grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {effects.map((e) => {
                  const img = characters.find((c) => c.id === e.targetId)?.info?.imgurl;
                  return (
                    <li key={e.id} className="flex list-none flex-col gap-2.5 rounded-xl border bg-muted/40 p-3 text-sm">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-11 shrink-0 rounded-xl">
                          {img && <AvatarImage src={img} alt="" className="object-cover" />}
                          <AvatarFallback className="rounded-xl text-xs font-semibold">{initials(e.targetName)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <h3 className="m-0 break-words text-sm font-semibold leading-tight">{e.title}</h3>
                          <p className="m-0 break-words text-xs text-muted-foreground">em {e.targetName}</p>
                        </div>
                        {canRemove(e) && <Button variant="ghost" size="icon-sm" className="shrink-0 self-start text-muted-foreground hover:text-destructive" title="Remover" aria-label={`Remover ${e.title} de ${e.targetName}`} onClick={() => onRemove(e)}><Trash2 /></Button>}
                      </div>
                      {e.text && <p className="m-0 line-clamp-4 break-words text-xs leading-relaxed" title={e.text}>{e.text}</p>}
                      <p className="m-0 mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        {e.duration && <span className="inline-flex items-center gap-1 font-medium text-foreground"><Hourglass className="size-3" /> {e.duration}</span>}
                        <span>por {e.fromName}</span>
                      </p>
                    </li>
                  );
                })}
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
