import React, { useEffect, useMemo, useRef, useState } from "react";
import { removeAt } from "@/lib/undoRemove";
import { ArrowLeft, Clock3, Eye, NotebookPen, Pencil, Pin, PinOff, Plus, RotateCcw, Search, StickyNote, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import CastFlash from "../spells/CastFlash";
import useTurnedOn from "../../../hooks/useTurnedOn";
import { cn } from "@/lib/utils";
import NotesMarkdown from "../../common/NotesMarkdown";
import { Stepper } from "../../npc/forms/NpcBasicsForm";

const COLORS = {
  default: { dot: "bg-muted-foreground/40", card: "", bar: "var(--color-muted-foreground)" },
  amber: { dot: "bg-amber-500", card: "bg-amber-500/8", bar: "#f59e0b" },
  rose: { dot: "bg-rose-500", card: "bg-rose-500/8", bar: "#f43f5e" },
  sky: { dot: "bg-sky-500", card: "bg-sky-500/8", bar: "#0ea5e9" },
  emerald: { dot: "bg-emerald-500", card: "bg-emerald-500/8", bar: "#10b981" },
  violet: { dot: "bg-violet-500", card: "bg-violet-500/8", bar: "#8b5cf6" },
};
const MAX_CLOCKS = 4;

const plain = (s) => String(s || "").replace(/[#*_>`~\[\]()-]/g, " ").replace(/\s+/g, " ").trim();
const when = (ts) => {
  if (!ts) return "";
  const d = new Date(ts);
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
};

/** Relógio de progresso clicável (cada fatia marca/desmarca). */
export function ProgressClock({ clock, onChange, onRemove, onReset, editable }) {
  const n = Math.max(2, clock.sections || 4);
  const state = clock.state?.length === n ? clock.state : Array.from({ length: n }, (_, i) => !!clock.state?.[i]);
  const filled = state.filter(Boolean).length;
  const R = 40;
  const slice = (i) => {
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const p = (a) => `${50 + R * Math.cos(a)} ${50 + R * Math.sin(a)}`;
    return `M50 50 L${p(a0)} A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z`;
  };
  // Clicar numa fatia preenche até ela (ou esvazia a partir dela, se já estava cheia).
  const click = (i) => {
    if (!onChange) return;
    const next = state.map((_, j) => (state[i] ? j < i : j <= i));
    onChange(next);
  };
  const done = filled === n;
  const completed = useTurnedOn(done);
  // De quantas fatias a animação parte: as novas entram uma depois da outra.
  const from = useRef(filled);
  useEffect(() => {
    from.current = filled;
  }, [filled]);
  return (
    <div className={cn("group relative isolate flex items-center gap-3 rounded-xl border bg-background/60 p-2.5", done && "border-primary/60 bg-primary/5")}>
      {completed && <CastFlash kind="arcane" strong />}
      <svg viewBox="0 0 100 100" className={cn("size-16 shrink-0", completed && "aq-clock-done")}>
        {state.map((on, i) => (
          <path
            key={i}
            d={slice(i)}
            onClick={() => click(i)}
            className={cn("stroke-background transition-colors", onChange && "cursor-pointer", "fill-muted", !on && "hover:fill-primary/30")}
            strokeWidth="2.5"
          />
        ))}
        {state.map((on, i) => (
          <path key={`f${i}`} d={slice(i)} className="aq-clock-slice" data-on={on ? "" : undefined} strokeWidth="2.5" style={{ transitionDelay: `${(on ? Math.max(0, i - from.current) : Math.max(0, from.current - 1 - i)) * 80}ms` }} />
        ))}
        <circle cx="50" cy="50" r={R} fill="none" className="stroke-border" strokeWidth="2" />
      </svg>
      <div className="min-w-0 flex-1">
        <p className="break-words sm:truncate text-sm font-semibold">{clock.name}</p>
        <p className={cn("text-xs tabular-nums", done ? "font-semibold text-primary" : "text-muted-foreground")}>
          {filled}/{n} {done ? "· completo!" : ""}
        </p>
      </div>
      {editable && (
        <div className="flex flex-col gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
          <button type="button" onClick={onReset} title="Zerar" aria-label="Zerar relógio" className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <RotateCcw className="size-3.5" />
          </button>
          <button type="button" onClick={onRemove} title="Remover" aria-label="Remover relógio" className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-red-500">
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

function ClockDialog({ open, onOpenChange, onAdd }) {
  const [name, setName] = useState("");
  const [sections, setSections] = useState(4);
  useEffect(() => {
    if (open) {
      setName("");
      setSections(4);
    }
  }, [open]);
  const ok = name.trim() && sections >= 2 && sections <= 30;
  const preview = { name: name || "Relógio", sections, state: Array(sections).fill(false) };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock3 className="size-5 text-primary" /> Novo relógio
          </DialogTitle>
          <DialogDescription>Acompanhe o progresso de algo: um ritual, uma ameaça, um plano.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (ok) onAdd({ name: name.trim(), sections, state: Array(sections).fill(false) });
          }}
        >
          <label className="grid gap-1 text-sm font-medium">
            Nome
            <Input autoFocus maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: O culto desperta" />
          </label>
          <div className="grid gap-1 text-sm font-medium">
            Fatias
            <div className="flex flex-wrap items-center gap-1.5">
              {[4, 6, 8, 10, 12].map((v) => (
                <button key={v} type="button" onClick={() => setSections(v)} className={cn("h-8 min-w-9 rounded-md border px-2 text-sm", sections === v && "border-primary bg-primary/10 font-semibold")}>
                  {v}
                </button>
              ))}
              <Stepper value={sections} onChange={setSections} min={2} max={30} label="Fatias" className="w-28" />
            </div>
          </div>
          <ProgressClock clock={preview} />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!ok}>
              Adicionar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Aba Notas: lista com busca, fixar e cores, e um editor com prévia em
 * markdown e relógios de progresso.
 */
export default function EditPlayerNotes({ player, setPlayer, isEditMode }) {
  const notes = player.notes || [];
  const [sel, setSel] = useState(notes.length ? 0 : null);
  const [q, setQ] = useState("");
  const [mode, setMode] = useState("edit"); // edit | preview
  const [clockFor, setClockFor] = useState(null);
  const [askDelete, setAskDelete] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (sel != null && sel >= notes.length) setSel(notes.length ? notes.length - 1 : null);
  }, [notes.length, sel]);
  useEffect(() => {
    if (!isEditMode) setMode("preview");
  }, [isEditMode]);

  const patch = (i, data) =>
    setPlayer((p) => ({ ...p, notes: (p.notes || []).map((n, j) => (j === i ? { ...n, ...data, updatedAt: Date.now() } : n)) }));
  const add = () => {
    setPlayer((p) => ({ ...p, notes: [...(p.notes || []), { name: "", description: "", clocks: [], updatedAt: Date.now() }] }));
    setSel(notes.length);
    setMode("edit");
    setMobileOpen(true);
  };
  const remove = (i) => {
    removeAt(setPlayer, ["notes"], i, notes[i]?.name || "nota");
    setSel((s) => (s === i ? null : s > i ? s - 1 : s));
    setMobileOpen(false);
  };
  const setClocks = (i, fn) => patch(i, { clocks: fn([...(notes[i]?.clocks || [])]) });

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return notes
      .map((n, i) => ({ n, i }))
      .filter(({ n }) => !qq || `${n.name} ${n.description}`.toLowerCase().includes(qq) || (n.clocks || []).some((c) => c.name?.toLowerCase().includes(qq)))
      .sort((a, b) => (b.n.pinned ? 1 : 0) - (a.n.pinned ? 1 : 0) || a.i - b.i);
  }, [notes, q]);

  const note = sel != null ? notes[sel] : null;
  const words = note ? plain(note.description).split(" ").filter(Boolean).length : 0;

  return (
    <section className="tw overflow-hidden rounded-2xl border bg-card">
      <header className="flex items-center gap-2.5 border-b border-primary/20 bg-primary/15 px-4 py-3 sm:px-5">
        <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <NotebookPen className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold leading-tight">Notas</h2>
          <p className="text-xs text-muted-foreground">
            {notes.length} nota{notes.length === 1 ? "" : "s"} · {notes.reduce((s, n) => s + (n.clocks?.length || 0), 0)} relógio(s)
          </p>
        </div>
        {isEditMode && (
          <Button size="sm" onClick={add}>
            <Plus /> Nova nota
          </Button>
        )}
      </header>

      {notes.length === 0 ? (
        <div className="grid place-items-center gap-2 px-6 py-14 text-center">
          <StickyNote className="size-10 text-muted-foreground/50" />
          <p className="font-semibold">Nenhuma nota ainda</p>
          <p className="max-w-sm text-sm text-muted-foreground">Anote pistas, nomes de NPCs, objetivos da campanha e acompanhe ameaças com relógios de progresso.</p>
          {isEditMode && (
            <Button className="mt-2" onClick={add}>
              <Plus /> Criar a primeira nota
            </Button>
          )}
        </div>
      ) : (
        <div className="grid min-h-[28rem] md:grid-cols-[260px_minmax(0,1fr)]">
          {/* Lista */}
          <aside className={cn("border-b md:border-b-0 md:border-r", mobileOpen && "hidden md:block")}>
            <div className="p-2">
              <label className="relative block">
                <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nas notas" className="h-8 pl-8 text-sm" />
              </label>
            </div>
            <ul className="max-h-[32rem] space-y-1 overflow-y-auto px-2 pb-2">
              {list.map(({ n, i }) => {
                const c = COLORS[n.color] || COLORS.default;
                const filled = (n.clocks || []).reduce((s, k) => s + (k.state || []).filter(Boolean).length, 0);
                const total = (n.clocks || []).reduce((s, k) => s + (k.sections || 0), 0);
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => {
                        setSel(i);
                        setMobileOpen(true);
                      }}
                      className={cn("flex w-full gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors", c.card, sel === i ? "border-primary/60 ring-1 ring-primary/30" : "border-transparent hover:bg-muted")}
                    >
                      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", c.dot)} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1">
                          <span className="break-words sm:truncate text-sm font-semibold">{n.name || "Sem título"}</span>
                          {n.pinned && <Pin className="size-3 shrink-0 text-primary" />}
                        </span>
                        <span className="line-clamp-2 text-xs text-muted-foreground">{plain(n.description) || "Vazia"}</span>
                        {(total > 0 || n.updatedAt) && (
                          <span className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                            {total > 0 && (
                              <span className="flex items-center gap-0.5">
                                <Clock3 className="size-3" /> {filled}/{total}
                              </span>
                            )}
                            {n.updatedAt && <span>{when(n.updatedAt)}</span>}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
              {!list.length && <li className="py-6 text-center text-xs text-muted-foreground">Nada encontrado.</li>}
            </ul>
          </aside>

          {/* Editor */}
          <div className={cn("min-w-0 p-4 sm:p-5", !mobileOpen && "hidden md:block")}>
            {!note ? (
              <div className="grid h-full place-items-center text-sm text-muted-foreground">Escolha uma nota na lista.</div>
            ) : (
              <div className="flex h-full flex-col gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button variant="ghost" size="sm" className="md:hidden" onClick={() => setMobileOpen(false)}>
                    <ArrowLeft /> Notas
                  </Button>
                  {isEditMode && (
                    <div className="flex items-center gap-1" role="radiogroup" aria-label="Cor">
                      {Object.entries(COLORS).map(([k, c]) => (
                        <button
                          key={k}
                          type="button"
                          aria-label={`Cor ${k}`}
                          onClick={() => patch(sel, { color: k === "default" ? undefined : k })}
                          className={cn("size-4 rounded-full ring-offset-2 ring-offset-card", c.dot, (note.color || "default") === k && "ring-2 ring-primary")}
                        />
                      ))}
                    </div>
                  )}
                  <div className="ml-auto flex items-center gap-1">
                    {isEditMode && (
                      <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                        {[
                          ["edit", Pencil, "Editar"],
                          ["preview", Eye, "Ler"],
                        ].map(([m, I, label]) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setMode(m)}
                            className={cn("flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold", mode === m ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
                          >
                            <I className="size-3.5" /> {label}
                          </button>
                        ))}
                      </div>
                    )}
                    {isEditMode && (
                      <>
                        <Button variant="ghost" size="icon" className="size-8" title={note.pinned ? "Desafixar" : "Fixar no topo"} onClick={() => patch(sel, { pinned: !note.pinned })}>
                          {note.pinned ? <PinOff /> : <Pin />}
                        </Button>
                        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-red-500" title="Excluir nota" onClick={() => setAskDelete(sel)}>
                          <Trash2 />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {isEditMode && mode === "edit" ? (
                  <>
                    <input
                      value={note.name || ""}
                      maxLength={50}
                      onChange={(e) => patch(sel, { name: e.target.value })}
                      placeholder="Título da nota"
                      className="w-full border-0 bg-transparent text-xl font-bold outline-none placeholder:text-muted-foreground/60"
                    />
                    <Textarea
                      value={note.description || ""}
                      maxLength={5000}
                      onChange={(e) => patch(sel, { description: e.target.value })}
                      placeholder={"Escreva aqui… Aceita markdown: **negrito**, *itálico*, - listas, # títulos"}
                      className="min-h-64 flex-1 resize-y text-sm leading-relaxed [field-sizing:fixed]"
                    />
                    <p className="-mt-1 text-right text-[11px] tabular-nums text-muted-foreground">
                      {words} palavra{words === 1 ? "" : "s"} · {(note.description || "").length}/5000
                    </p>
                  </>
                ) : (
                  <article className="min-h-40 flex-1">
                    <h3 className="mb-2 text-xl font-bold">{note.name || "Sem título"}</h3>
                    {note.description ? (
                      <div className="text-sm leading-relaxed [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
                        <NotesMarkdown>{note.description}</NotesMarkdown>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">Sem texto.</p>
                    )}
                  </article>
                )}

                <div className="space-y-2 border-t pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      <Clock3 className="size-3.5" /> Relógios
                    </h4>
                    {isEditMode && (note.clocks?.length || 0) < MAX_CLOCKS && (
                      <Button variant="outline" size="sm" onClick={() => setClockFor(sel)}>
                        <Plus /> Relógio
                      </Button>
                    )}
                  </div>
                  {note.clocks?.length ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {note.clocks.map((c, ci) => (
                        <ProgressClock
                          key={ci}
                          clock={c}
                          editable={isEditMode}
                          onChange={isEditMode ? (state) => setClocks(sel, (cl) => cl.map((x, j) => (j === ci ? { ...x, state } : x))) : undefined}
                          onReset={() => setClocks(sel, (cl) => cl.map((x, j) => (j === ci ? { ...x, state: Array(x.sections).fill(false) } : x)))}
                          onRemove={() => removeAt(setPlayer, ["notes", sel, "clocks"], ci, c.name || "relógio")}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">Nenhum relógio nesta nota.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ClockDialog
        open={clockFor != null}
        onOpenChange={(v) => !v && setClockFor(null)}
        onAdd={(clock) => {
          setClocks(clockFor, (cl) => [...cl, clock]);
          setClockFor(null);
        }}
      />
      <AlertDialog open={askDelete != null} onOpenChange={(v) => !v && setAskDelete(null)}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{notes[askDelete]?.name || "Sem título"}”?</AlertDialogTitle>
            <AlertDialogDescription>A nota e os relógios dela somem da ficha. Dá para desfazer logo em seguida.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() => {
                remove(askDelete);
                setAskDelete(null);
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
