import React, { useEffect, useMemo, useState } from "react";
import { CalendarCheck, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { auth, firestore } from "@/firebase";
import { collection, query, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { listJournal, markMoment, saveEntry } from "@local-db/groups";
import { sessionExp, spentSince } from "../../libs/fabula";
import { Stepper } from "../../components/npc/forms/NpcBasicsForm";

const Line = ({ label, hint, children }) => (
  <div className="flex items-center justify-between gap-3 px-3 py-2">
    <span className="min-w-0 text-sm">{label}{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
    {children}
  </div>
);

/** Fim da sessão para a mesa: soma os pontos gastos, entrega a EXP e guarda o resumo. */
export default function EndSession({ open, onClose, group, characters }) {
  const [user] = useAuthState(auth);
  const since = Number(group.moments?.session) || 0;
  const [encounters = []] = useCollectionData(useMemo(() => (open && user ? query(collection(firestore, "encounters"), where("uid", "==", user.uid)) : null), [open, user]), { idField: "id" });
  const list = useMemo(() => [...characters].sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR")), [characters]);
  // Só os encontros com personagens deste grupo: o mestre pode ter outras mesas.
  const ids = new Set(list.map((c) => c.id));
  const ultimaFound = (encounters || []).filter((e) => !e.party?.length || e.party.some((m) => ids.has(m.id))).reduce((n, e) => n + spentSince(e.ultimaLog, since), 0);
  const [f, setF] = useState(null); // o que o mestre mudou à mão
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setF({ away: [], bonus: {}, base: 5, ultima: null, fabula: null });
    setNotes("");
    setKeep(true);
    setTitle("Sessão");
    listJournal(group.id).then((l) => setTitle((t) => (t === "Sessão" ? `Sessão ${l.filter((e) => e.kind === "session").length + 1}` : t)), () => {});
  }, [open, group.id]);
  if (!f) return null;
  const here = list.filter((c) => !f.away.includes(c.id));
  const spentOf = (c) => spentSince(c.fabulaLog, since);
  const fabula = f.fabula ?? list.reduce((n, c) => n + spentOf(c), 0);
  const ultima = f.ultima ?? ultimaFound;
  const each = sessionExp({ base: f.base, ultima, fabula, players: here.length });
  const set = (patch) => setF((v) => ({ ...v, ...patch }));
  const expOf = (c) => Math.max(0, each + (f.bonus[c.id] || 0));
  const submit = async () => {
    setBusy(true);
    try {
      await markMoment(group.id, "session", Object.fromEntries(here.map((c) => [c.id, expOf(c)])));
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
      return;
    }
    let text = here.length ? `Sessão encerrada: ${each} EXP para ${here.length === 1 ? "1 personagem" : `${here.length} personagens`}` : "Sessão encerrada";
    if (keep && title.trim()) {
      try {
        await saveEntry(group.id, { kind: "session", title, body: notes, secret: false, data: { exp: each, fabula, ultima, players: here.length } });
        text += ", e o resumo está no diário";
      } catch (e) {
        // A EXP já foi: não se repete. O texto vai para a área de transferência.
        navigator.clipboard?.writeText(notes).catch(() => {});
        toast.error(`A EXP foi entregue, mas o resumo não foi salvo: ${e.message}`);
      }
    }
    toast.success(text);
    setBusy(false);
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw max-h-[92vh] gap-3 overflow-y-auto sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><CalendarCheck className="size-5 text-primary" /> Fim da sessão</DialogTitle>
          <DialogDescription>Encerra a cena, libera as habilidades de uma vez por sessão e entrega a EXP nas fichas.</DialogDescription>
        </DialogHeader>
        <section className="divide-y rounded-xl border">
          <Line label="EXP da sessão" hint="O livro dá 5; com regras opcionais, combine com a mesa"><Stepper className="w-28 shrink-0" label="EXP da sessão" value={f.base} min={0} max={20} onChange={(base) => set({ base })} /></Line>
          <Line label="Pontos de Ultima gastos" hint={`Contei ${ultimaFound} nos seus combates`}><Stepper className="w-28 shrink-0" label="Pontos de Ultima gastos" value={ultima} min={0} max={99} onChange={(v) => set({ ultima: v })} /></Line>
          <Line label="Pontos de Fabula gastos" hint="Pela mesa toda, contados nas fichas"><Stepper className="w-28 shrink-0" label="Pontos de Fabula gastos" value={fabula} min={0} max={200} onChange={(v) => set({ fabula: v })} /></Line>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-primary/10 px-3 py-2.5">
            <span className="text-xs tabular-nums text-muted-foreground">{f.base} + {ultima} + {fabula} ÷ {here.length || 1}</span>
            <span className="text-sm font-semibold">Cada um recebe <b className="text-xl tabular-nums text-primary">{here.length ? each : 0}</b> EXP</span>
          </div>
        </section>
        {list.length > 0 && (
          <section>
            <h3 className="m-0 mb-1.5 text-sm font-semibold">Quem jogou</h3>
            <ul className="m-0 divide-y rounded-xl border p-0">
              {list.map((c) => {
                const on = !f.away.includes(c.id);
                const total = (Number(c.info?.exp) || 0) + expOf(c);
                return (
                  <li key={c.id} className="flex list-none flex-wrap items-center gap-2 px-3 py-2">
                    <label className="flex min-w-32 flex-1 cursor-pointer items-center gap-2.5">
                      <Switch checked={on} onCheckedChange={(v) => set({ away: v ? f.away.filter((x) => x !== c.id) : [...f.away, c.id] })} aria-label={`${c.name || "Personagem"} jogou`} />
                      <span className={cn("min-w-0", !on && "opacity-50")}>
                        <span className="block break-words text-sm font-medium leading-tight">{c.name || "Sem nome"}</span>
                        <span className="flex flex-wrap items-center gap-x-1.5 text-xs tabular-nums text-muted-foreground">
                          {on ? `${Number(c.info?.exp) || 0} → ${total} EXP` : "Não recebe EXP"}
                          {on && total >= 10 && (c.lvl || 0) < 50 && <span className="inline-flex items-center font-semibold text-amber-600 dark:text-amber-400"><ChevronUp className="size-3" /> sobe de nível</span>}
                        </span>
                      </span>
                    </label>
                    {on && <span className="flex items-center gap-1.5 text-xs text-muted-foreground" title="Personificação, destaque ou outro bônus">Bônus <Stepper className="w-24" label={`bônus de ${c.name || "personagem"}`} value={f.bonus[c.id] || 0} min={0} max={20} onChange={(v) => set({ bonus: { ...f.bonus, [c.id]: v } })} /></span>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <section className="space-y-2">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold">Guardar resumo no diário <Switch checked={keep} onCheckedChange={setKeep} aria-label="Guardar resumo no diário" /></label>
          {keep && (
            <>
              <Input value={title} maxLength={120} aria-label="Título do resumo" onChange={(e) => setTitle(e.target.value)} />
              <Textarea value={notes} maxLength={8000} rows={4} aria-label="Resumo da sessão" placeholder="O que aconteceu? O que ficou em aberto? A mesa vai ler." onChange={(e) => setNotes(e.target.value)} />
            </>
          )}
        </section>
        <DialogFooter>
          <Button variant="ghost" disabled={busy} onClick={onClose}>Cancelar</Button>
          <Button disabled={busy} onClick={submit}>{busy ? "Encerrando…" : "Encerrar sessão"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
