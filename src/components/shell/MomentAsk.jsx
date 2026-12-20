import React, { useEffect, useState, useSyncExternalStore } from "react";
import { BedDouble, CalendarCheck, ChevronDown, Clapperboard, Info, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { countChanges } from "../../libs/momentDetails";

const ICON = { scene: Clapperboard, rest: BedDouble, session: CalendarCheck, battle: Swords };
let ask = null;
const listeners = new Set();
const set = (next) => {
  ask = next;
  listeners.forEach((fn) => fn());
};

/**
 * Pede confirmação antes de encerrar algo, com o "i" que mostra o que muda em cada ficha.
 * people: [{ id, name, sections }] (momentDetails). Devolve true se a pessoa confirmou.
 */
export const askMoment = ({ icon = "scene", title, text, confirm = "Confirmar", cancel = "Cancelar", people = [] }) =>
  new Promise((resolve) => {
    ask?.resolve(false);
    set({ icon, title, text, confirm, cancel, people, resolve });
  });

const Changes = ({ sections }) =>
  sections.length ? (
    <div className="flex flex-col gap-2.5">
      {sections.map((s) => (
        <div key={s.title}>
          <p className="m-0 text-xs font-semibold text-muted-foreground">{s.title}</p>
          <ul className="m-0 mt-0.5 flex flex-col gap-0.5 p-0 text-sm">{s.items.map((x, i) => <li key={i} className="list-none break-words leading-snug">{x}</li>)}</ul>
        </div>
      ))}
    </div>
  ) : <p className="m-0 text-sm text-muted-foreground">Nada muda agora: não há uso gasto, efeito ou contador para encerrar.</p>;

const total = (n) => (n ? `${n} ${n === 1 ? "mudança" : "mudanças"}` : "nada muda");

/** Botão "i" com o que muda na ficha (ou em cada ficha da mesa). */
export function MomentInfo({ people, className }) {
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState(null);
  if (!people.length) return null;
  const one = people.length === 1;
  const sum = people.reduce((n, p) => n + countChanges(p.sections), 0);
  return (
    <div className={cn("rounded-xl border bg-muted/30", className)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Info className="size-5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1">{one ? `O que muda na ficha${people[0].name ? ` de ${people[0].name}` : ""}` : "O que muda em cada ficha"} <span className="font-normal text-muted-foreground">({total(sum)})</span></span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="max-h-[45vh] overflow-y-auto border-t px-3 py-2.5">
          {one ? <Changes sections={people[0].sections} /> : (
            <ul className="m-0 divide-y p-0">
              {people.map((p) => {
                const on = who === p.id;
                const n = countChanges(p.sections);
                return (
                  <li key={p.id} className="list-none py-1">
                    <button type="button" aria-expanded={on} disabled={!n} onClick={() => setWho(on ? null : p.id)} className="flex min-h-9 w-full items-center gap-2 rounded-md text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="min-w-0 flex-1 break-words font-medium">{p.name || "Sem nome"}</span>
                      <span className="text-xs text-muted-foreground">{total(n)}</span>
                      {n > 0 && <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", on && "rotate-180")} />}
                    </button>
                    {on && <div className="pb-2 pl-1 pt-1"><Changes sections={p.sections} /></div>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** Janela única do site: aparece quando alguém chama askMoment. */
export default function MomentAsk() {
  const now = useSyncExternalStore((fn) => (listeners.add(fn), () => listeners.delete(fn)), () => ask);
  const [shown, setShown] = useState(null); // mantém o texto enquanto a janela fecha
  useEffect(() => {
    if (now) setShown(now);
  }, [now]);
  const a = now || shown;
  const end = (ok) => {
    now?.resolve(ok);
    set(null);
  };
  if (!a) return null;
  const Icon = ICON[a.icon] || Clapperboard;
  return (
    <Dialog open={!!now} onOpenChange={(v) => !v && end(false)}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6"><Icon className="size-5 shrink-0 text-primary" /> {a.title}</DialogTitle>
          <DialogDescription>{a.text}</DialogDescription>
        </DialogHeader>
        <MomentInfo key={a.title + a.people.map((p) => p.id).join()} people={a.people} />
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => end(false)}>{a.cancel}</Button>
          <Button onClick={() => end(true)}>{a.confirm}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
