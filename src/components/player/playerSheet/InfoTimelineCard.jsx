import React, { useEffect, useRef, useState } from "react";
import { Award, CalendarDays, Flag, GraduationCap, History, Link2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { HISTORY_AVAILABLE, listVersions } from "@local-db/history";
import { KIND_LABEL, TIMELINE_MAX, backfill, mergeTimeline, milestones, summarize, summaryKey } from "../../../libs/timeline";

const ICON = { start: Flag, level: Award, class: GraduationCap, bond: Link2, item: Sparkles, manual: History };
const TONE = { level: "bg-amber-500/15 text-amber-800 dark:text-amber-300", class: "bg-sky-500/15 text-sky-700 dark:text-sky-300", bond: "bg-rose-500/15 text-rose-700 dark:text-rose-300", item: "bg-violet-500/15 text-violet-700 dark:text-violet-300" };
const STABLE_MS = 20_000; // espera a ficha parar de mudar (digitar um nome não vira dez marcos)

/**
 * Anota os marcos na ficha do dono. Na primeira vez, monta o passado com as
 * versões do histórico; depois, compara com o último resumo visto.
 */
export function useTimeline(player, setPlayer, enabled) {
  const sum = player ? summaryKey(summarize(player)) : "";
  const seen = !!player?.timelineSeen;
  const busy = useRef(false);
  useEffect(() => {
    if (!enabled || !player?.id || busy.current) return undefined;
    if (!seen) {
      busy.current = true;
      (async () => {
        const versions = [];
        if (HISTORY_AVAILABLE) {
          try {
            let before;
            for (let i = 0; i < 5; i++) {
              const r = await listVersions(player.id, before);
              versions.push(...r.versions);
              if (!r.more || !r.versions.length) break;
              before = r.versions[r.versions.length - 1].id;
            }
          } catch {
            /* sem histórico: começa a contar daqui */
          }
        }
        setPlayer((p) => {
          if (!p || p.timelineSeen) return p;
          const { events, seen: s } = backfill(versions, p);
          return { ...p, timeline: mergeTimeline(p.timeline, events), timelineSeen: s };
        });
        busy.current = false;
      })();
      return undefined;
    }
    const t = setTimeout(
      () =>
        setPlayer((p) => {
          if (!p?.timelineSeen) return p;
          const now = summarize(p);
          if (summaryKey(now) === summaryKey(p.timelineSeen)) return p;
          return { ...p, timeline: mergeTimeline(p.timeline, milestones(p.timelineSeen, now, Date.now())), timelineSeen: now };
        }),
      STABLE_MS
    );
    return () => clearTimeout(t);
  }, [enabled, player?.id, sum, seen]); // eslint-disable-line react-hooks/exhaustive-deps
}

const fmt = (at) => new Date(at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
const today = () => new Date().toISOString().slice(0, 10);

/** Linha do tempo na ficha (modo Informações). */
export default function InfoTimelineCard({ player, setPlayer, isEditMode }) {
  const list = [...(player.timeline || [])].sort((a, b) => b.at - a.at);
  const [text, setText] = useState(null);
  const [date, setDate] = useState(today);
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, 8);
  const add = (e) => {
    e.preventDefault();
    const t = String(text || "").trim().slice(0, 160);
    if (!t) return;
    const at = new Date(`${date}T12:00:00`).getTime() || Date.now();
    setPlayer((p) => ({ ...p, timeline: mergeTimeline(p.timeline, [{ id: `m${Date.now().toString(36)}`, at, kind: "manual", text: t }]) }));
    setText(null);
    setDate(today());
  };
  const remove = (id) => setPlayer((p) => ({ ...p, timeline: (p.timeline || []).filter((x) => x.id !== id) }));
  return (
    <SectionCard
      icon={History}
      title="Linha do tempo"
      foldKey="aniq.fold.timeline"
      action={isEditMode && text === null && <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setText("")}><Plus /> Marco</Button>}
    >
      {text !== null && (
        <form onSubmit={add} className="mb-3 flex flex-wrap items-end gap-2 rounded-xl border bg-background/40 p-2.5">
          <label className="block min-w-48 flex-1 space-y-1 text-xs font-medium">O que aconteceu
            <Input autoFocus value={text} maxLength={160} placeholder="Derrotou o Rei Dragão na Ponte de Cinzas" onChange={(e) => setText(e.target.value)} />
          </label>
          <label className="block space-y-1 text-xs font-medium">Quando
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />
          </label>
          <Button type="button" variant="ghost" size="sm" onClick={() => setText(null)}>Cancelar</Button>
          <Button type="submit" size="sm" disabled={!text.trim()}>Anotar</Button>
        </form>
      )}
      {list.length === 0 ? (
        <p className="m-0 rounded-xl border border-dashed px-4 py-5 text-center text-sm text-muted-foreground">
          Níveis, classes novas, laços e itens marcantes aparecem aqui sozinhos. {isEditMode && "Anote também os grandes momentos da história."}
        </p>
      ) : (
        <ol className="m-0 flex flex-col p-0">
          {shown.map((ev, i) => {
            const Icon = ICON[ev.kind] || History;
            return (
              <li key={ev.id} className="group relative flex list-none gap-3 pb-3">
                {i < shown.length - 1 && <span aria-hidden className="absolute left-[15px] top-8 bottom-0 w-px bg-border" />}
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground", TONE[ev.kind])} title={KIND_LABEL[ev.kind]}>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1 pt-1">
                  <span className="block break-words text-sm font-medium">{ev.text}</span>
                  <span className="flex items-center gap-1 text-[0.6875rem] text-muted-foreground"><CalendarDays className="size-3" /> {fmt(ev.at)}</span>
                </span>
                {isEditMode && (
                  <Button type="button" size="icon-sm" variant="ghost" aria-label={`Tirar da linha do tempo: ${ev.text}`} className="opacity-60 hover:opacity-100" onClick={() => remove(ev.id)}>
                    <Trash2 />
                  </Button>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {list.length > 8 && (
        <Button type="button" variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={() => setAll(!all)}>
          {all ? "Mostrar menos" : `Ver todos (${list.length}${list.length >= TIMELINE_MAX ? ", os mais antigos saem" : ""})`}
        </Button>
      )}
    </SectionCard>
  );
}
