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
import { listJournal, markMoment, rewardsSince, saveEntry, updateGroup } from "@local-db/groups";
import { MomentInfo } from "@/components/shell/MomentAsk";
import { momentDetails } from "../../libs/momentDetails";
import { applyMoment } from "../../libs/moments";
import { useTranslate } from "../../translation/translate";
import { ruleOn } from "../../libs/tableRules";
import { sessionExp, spentSince } from "../../libs/fabula";
import { sessionSummary, summarySince } from "../../libs/sessionSummary";
import { Stepper } from "../../components/npc/forms/NpcBasicsForm";
import { playSfx } from "@/lib/sfx";

const Line = ({ label, hint, children }) => (
  <div className="flex items-center justify-between gap-3 px-3 py-2">
    <span className="min-w-0 text-sm">{label}{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
    {children}
  </div>
);

/** Votação da mesa (Personificação ou Destaque): quem ganhou na última não pode ganhar agora. */
function Vote({ title, list, value, last, other, onChange }) {
  return (
    <div className="px-3 py-2">
      <p className="m-0 text-sm">{title} <span className="text-xs text-muted-foreground">+2 EXP, por votação</span></p>
      <div className="mt-1 flex flex-wrap gap-1.5" role="group" aria-label={title}>
        {list.map((c) => {
          const on = value.includes(c.id);
          const why = last.includes(c.id) ? "ganhou na última" : other.includes(c.id) ? "já tem o outro bônus" : "";
          return <button key={c.id} type="button" aria-pressed={on} disabled={!!why && !on} onClick={() => onChange(on ? value.filter((x) => x !== c.id) : [...value, c.id])} className={cn("min-h-9 rounded-lg border px-2.5 text-xs font-medium disabled:opacity-50", on ? "border-primary bg-primary/12" : "hover:bg-muted")}>{c.name || "Sem nome"}{why && !on && <span className="font-normal text-muted-foreground"> · {why}</span>}</button>;
        })}
      </div>
    </div>
  );
}

/** Fim da sessão para a mesa: soma os pontos gastos, entrega a EXP e guarda o resumo. */
export default function EndSession({ open, onClose, group, characters }) {
  const { t } = useTranslate();
  const [user] = useAuthState(auth);
  const since = Number(group.moments?.session) || 0;
  const [encounters = []] = useCollectionData(useMemo(() => (open && user ? query(collection(firestore, "encounters"), where("uid", "==", user.uid)) : null), [open, user]), { idField: "id" });
  const [npcs = []] = useCollectionData(useMemo(() => (open && user ? query(collection(firestore, "npc-personal"), where("uid", "==", user.uid)) : null), [open, user]), { idField: "id" });
  const [tools = []] = useCollectionData(useMemo(() => (open && user ? query(collection(firestore, "gm-tools"), where("uid", "==", user.uid)) : null), [open, user]), { idField: "id" });
  const list = useMemo(() => [...characters].sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR")), [characters]);
  // Só os encontros com personagens deste grupo: o mestre pode ter outras mesas.
  const ids = new Set(list.map((c) => c.id));
  const fights = (encounters || []).filter((e) => !e.party?.length || e.party.some((m) => ids.has(m.id)));
  const ultimaFound = fights.reduce((n, e) => n + spentSince(e.ultimaLog, since), 0);
  const [f, setF] = useState(null); // o que o mestre mudou à mão
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState(null); // null: ainda o rascunho automático
  const [rewards, setRewards] = useState([]);
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setF({ embodiment: [], mvp: [], away: [], bonus: {}, base: 5, ultima: null, fabula: null });
    setNotes(null);
    setRewards([]);
    rewardsSince(group.id, summarySince(since)).then(setRewards, () => {});
    setKeep(true);
    setTitle("Sessão");
    listJournal(group.id).then((l) => setTitle((was) => (was === "Sessão" ? `Sessão ${l.filter((e) => e.kind === "session").length + 1}` : was)), () => {});
  }, [open, group.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return null;
  const here = list.filter((c) => !f.away.includes(c.id));
  const spentOf = (c) => spentSince(c.fabulaLog, since);
  const fabula = f.fabula ?? list.reduce((n, c) => n + spentOf(c), 0);
  const ultima = f.ultima ?? ultimaFound;
  const each = sessionExp({ base: f.base, ultima, fabula, players: here.length });
  const set = (patch) => setF((v) => ({ ...v, ...patch }));
  // Regras opcionais de avanço que a mesa usa, com o motivo de cada ponto.
  const rule = (key) => ruleOn(group, key);
  const lucky = (c) => fights.flatMap((e) => e.blitzLog || []).filter((x) => x.at > since && x.ids?.includes(c.id)).reduce((n, x) => n + (Number(x.n) || 0), 0);
  const extrasOf = (c) => [
    ["Blitz", rule("blitz") ? lucky(c) : 0],
    ["nível por sessão", rule("booster") && (c.lvl || 0) < 50 ? 10 : 0],
    ["Personificação", rule("embodiment") && f.embodiment.includes(c.id) ? 2 : 0],
    ["Destaque", rule("mvp") && f.mvp.includes(c.id) ? 2 : 0],
  ].filter(([, n]) => n);
  const expOf = (c) => Math.max(0, each + (f.bonus[c.id] || 0) + extrasOf(c).reduce((n, [, v]) => n + v, 0));
  const draft = sessionSummary({
    encounters: fights,
    npcs: npcs || [],
    plans: (tools || []).filter((d) => d.kind === "session" && d.groupId === group.id),
    rewards,
    levels: here.filter((c) => (Number(c.info?.exp) || 0) + expOf(c) >= 10 && (c.lvl || 0) < 50).map((c) => c.name || "Sem nome"),
    since: summarySince(since),
  });
  const text0 = notes ?? draft;
  const submit = async () => {
    setBusy(true);
    try {
      await markMoment(group.id, "session", Object.fromEntries(here.map((c) => [c.id, expOf(c)])));
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
      return;
    }
    // Quem ganhou agora fica de fora da próxima votação. Se isto falhar, a EXP já foi.
    const last = Object.fromEntries(["embodiment", "mvp"].filter(rule).map((k) => [k, f[k].filter((id) => here.some((c) => c.id === id))]));
    if (Object.keys(last).length) await updateGroup(group.id, { rules: { last: { ...group.rules?.last, ...last } } }).catch(() => {});
    let text = here.length ? `Sessão encerrada: ${each} EXP para ${here.length === 1 ? "1 personagem" : `${here.length} personagens`}` : "Sessão encerrada";
    if (keep && title.trim()) {
      try {
        await saveEntry(group.id, { kind: "session", title, body: text0, secret: false, data: { exp: each, fabula, ultima, players: here.length } });
        text += ", e o resumo está no diário";
      } catch (e) {
        // A EXP já foi: não se repete. O texto vai para a área de transferência.
        navigator.clipboard?.writeText(text0).catch(() => {});
        toast.error(`A EXP foi entregue, mas o resumo não foi salvo: ${e.message}`);
      }
    }
    playSfx("quest");
    toast.success(text);
    setBusy(false);
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw max-h-[92vh] gap-3 overflow-y-auto sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><CalendarCheck className="size-5 text-primary" /> Fim da sessão</DialogTitle>
          <DialogDescription>Encerra a cena, libera as habilidades de uma vez por sessão e entrega a EXP. Cada jogador confirma na própria ficha.</DialogDescription>
        </DialogHeader>
        <section className="divide-y rounded-xl border">
          <Line label="EXP da sessão" hint="O livro dá 5"><Stepper className="w-28 shrink-0" label="EXP da sessão" value={f.base} min={0} max={20} onChange={(base) => set({ base })} /></Line>
          <Line label="Pontos de Ultima gastos" hint={`Contei ${ultimaFound} nos seus combates`}><Stepper className="w-28 shrink-0" label="Pontos de Ultima gastos" value={ultima} min={0} max={99} onChange={(v) => set({ ultima: v })} /></Line>
          <Line label="Pontos de Fabula gastos" hint="Pela mesa toda, contados nas fichas"><Stepper className="w-28 shrink-0" label="Pontos de Fabula gastos" value={fabula} min={0} max={200} onChange={(v) => set({ fabula: v })} /></Line>
          {rule("embodiment") && <Vote title="Personificação" list={here} value={f.embodiment} last={group.rules?.last?.embodiment || []} other={f.mvp} onChange={(embodiment) => set({ embodiment })} />}
          {rule("mvp") && <Vote title="Destaque" list={here} value={f.mvp} last={group.rules?.last?.mvp || []} other={f.embodiment} onChange={(mvp) => set({ mvp })} />}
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
                          {on && total >= 10 && (c.lvl || 0) < 50 && <span className="inline-flex items-center font-semibold text-amber-700 dark:text-amber-400"><ChevronUp className="size-3" /> sobe de nível</span>}
                          {on && extrasOf(c).map(([k, n]) => <span key={k}>+{n} {k}</span>)}
                        </span>
                      </span>
                    </label>
                    {on && <span className="flex items-center gap-1.5 text-xs text-muted-foreground" title="Outro bônus combinado com a mesa">Bônus <Stepper className="w-24" label={`bônus de ${c.name || "personagem"}`} value={f.bonus[c.id] || 0} min={0} max={20} onChange={(v) => set({ bonus: { ...f.bonus, [c.id]: v } })} /></span>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {here.length > 0 && (
          <MomentInfo people={here.map((c) => {
            const done = applyMoment(c, "session");
            return { id: c.id, name: c.name, sections: momentDetails(c, "session", { t, effects: (group.effects || []).filter((e) => e.targetId === c.id), after: { ...done, info: { ...done.info, exp: (Number(c.info?.exp) || 0) + expOf(c) } } }) };
          })} />
        )}
        <section className="space-y-2">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold">Guardar resumo no diário <Switch checked={keep} onCheckedChange={setKeep} aria-label="Guardar resumo no diário" /></label>
          {keep && (
            <>
              <Input value={title} maxLength={120} aria-label="Título do resumo" onChange={(e) => setTitle(e.target.value)} />
              <Textarea value={text0} maxLength={8000} rows={Math.min(12, Math.max(4, text0.split("\n").length + 1))} aria-label="Resumo da sessão" placeholder="O que aconteceu? O que ficou em aberto? A mesa vai ler." onChange={(e) => setNotes(e.target.value)} />
              {draft && <p className="m-0 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">{notes === null ? "Preenchido com o que aconteceu no site. Complete com a história; a mesa vai ler." : <button type="button" className="min-h-8 rounded-md font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setNotes(null)}>Voltar ao resumo automático</button>}</p>}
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
