import React, { useMemo, useState } from "react";
import { BookOpenText, Feather, Link2, Minus, Plus, RotateCcw, Shuffle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { chatAllowed, sendChat, useGroups } from "@local-db/groups";
import { useTranslate } from "../../../translation/translate";
import { GAIN, SPEND, fabulaPoints, gainFabula, setSpent, spendFabula, storyIdeas } from "../../../libs/fabula";
import { useTableRules } from "../../../libs/tableRules";
import { simulating } from "@local-db/simulation";
import CastFlash from "../spells/CastFlash";
import { askFabula, confirmAction } from "@/components/shell/ConfirmHost";

const FAIL_USE = "rule:invokeFail"; // fim da cena libera de novo
const ICONS = { story: BookOpenText, trait: RotateCcw, bond: Link2, power: Sparkles };

/** Contar à mesa a mudança na história, com ideias prontas. */
function Story({ player, fp, onSpend }) {
  const { t } = useTranslate();
  const { groups } = useGroups();
  const tables = (simulating() ? [] : groups || []).filter((g) => (player.groups || []).includes(g.id) && chatAllowed(g, null));
  const ideas = useMemo(() => storyIdeas(player, t), [player.info?.origin, player.info?.theme, player.info?.identity]); // eslint-disable-line react-hooks/exhaustive-deps
  const [from, setFrom] = useState(() => Math.floor(Math.random() * ideas.length));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = [0, 1, 2].map((i) => ideas[(from + i * 7) % ideas.length]).filter((x, i, l) => l.indexOf(x) === i);
  const go = async () => {
    const said = text.trim();
    if (!(await confirmAction({ title: "Gastar 1 Ponto de Fabula?", text: "Para mudar a história.", ok: "Gastar" }))) return;
    setBusy(true);
    onSpend();
    setText("");
    // O ponto já foi gasto: o chat é só um aviso, e a falha dele não desfaz nada.
    const sent = await Promise.allSettled(said ? tables.map((g) => sendChat(g.id, `🪶 ${player.name || "Meu personagem"} gasta 1 Ponto de Fabula para mudar a história: ${said}`)) : []);
    if (sent.some((r) => r.status === "rejected")) toast.error("O ponto foi gasto, mas o chat da mesa não recebeu o aviso.");
    else toast.success(sent.length ? "Ponto gasto e mesa avisada" : "Ponto gasto. Conte a mudança ao mestre!");
    setBusy(false);
  };
  return (
    <div className="mt-2 space-y-2 border-t pt-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold">Ideias</span>
        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setFrom((v) => (v + 1 + Math.floor(Math.random() * (ideas.length - 1))) % ideas.length)}><Shuffle /> Outras</Button>
      </div>
      <div className="flex flex-col gap-1">
        {shown.map((x) => (
          <button key={x.text} type="button" onClick={() => setText(x.text)} className="rounded-lg border bg-background px-2.5 py-1.5 text-left text-xs leading-snug outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring">
            <b className="text-primary">{x.kind}.</b> {x.text}
          </button>
        ))}
      </div>
      <Textarea value={text} maxLength={300} rows={2} aria-label="O que muda na história" placeholder="O que passa a ser verdade?" onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 flex-1 text-[0.6875rem] text-muted-foreground">{tables.length ? `O texto vai para o chat da mesa (${tables.map((g) => g.name).join(", ")}).` : "Combine a mudança com o mestre."}</span>
        <Button size="sm" disabled={fp < 1 || busy} onClick={go}><Feather /> Gastar 1</Button>
      </div>
    </div>
  );
}

/**
 * Pontos de Fabula que abrem um card: como gastar, como ganhar e ideias.
 * `children` é o que aparece na ficha (rótulo ou número) e vira o botão.
 */
export default function FabulaCard({ player, setPlayer, can, className, children }) {
  const [open, setOpen] = useState(false);
  const [story, setStory] = useState(false);
  const [flash, setFlash] = useState(0);
  const fp = fabulaPoints(player);
  const spent = (player.fabulaLog || []).length;
  const { tables, on } = useTableRules(player.groups);
  const canFail = tables.length > 0 && on("invokeFail");
  const failed = canFail && !!player.uses?.[FAIL_USE];
  const spendNow = () => {
    if (fp < 1) return;
    setPlayer((p) => spendFabula(p));
    setFlash((n) => n + 1);
  };
  const spend = () => askFabula(spendNow);
  return (
    <>
      <button type="button" title="O que fazer com os Pontos de Fabula" aria-haspopup="dialog" onClick={() => setOpen(true)} className={cn("rounded-md text-left outline-none decoration-dotted underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring", className)}>
        {children}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw max-h-[90vh] gap-3 overflow-y-auto sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Feather className="size-5 text-sky-500" /> Pontos de Fabula</DialogTitle>
            <DialogDescription>Gastar ajuda a mesa toda: no fim da sessão, os pontos de todos viram EXP.</DialogDescription>
          </DialogHeader>
          <div className="relative isolate grid grid-cols-2 gap-2 overflow-hidden rounded-xl border p-3 text-center">
            {flash > 0 && <CastFlash key={flash} kind="arcane" color="#38bdf8" />}
            {[["Você tem", fp, "de pontos", (n) => setPlayer((p) => gainFabula(p, n)), fp], ["Gastos na sessão", spent, "de pontos gastos", (n) => setPlayer((p) => setSpent(p, (p.fabulaLog || []).length + n)), spent]].map(([label, value, name, change, min], i) => (
              <div key={label} className={cn("min-w-0", i && "border-l")}>
                <p className="m-0 text-[0.6875rem] font-semibold text-muted-foreground">{label}</p>
                <div className="flex items-center justify-center gap-1.5">
                  {can && <Button size="icon-sm" variant="ghost" disabled={min < 1} aria-label={`Corrigir total ${name}: menos 1`} onClick={() => change(-1)}><Minus /></Button>}
                  <b key={value} className="aq-pop min-w-8 text-3xl tabular-nums">{value}</b>
                  {can && <Button size="icon-sm" variant="ghost" aria-label={`Corrigir total ${name}: mais 1`} onClick={() => change(1)}><Plus /></Button>}
                </div>
              </div>
            ))}
            {can && <p className="col-span-2 m-0 mt-1 text-[0.6875rem] text-muted-foreground">Estes − e + só corrigem os números. Para usar um ponto, toque em Gastar.</p>}
          </div>
          <section>
            <h3 className="m-0 mb-1.5 text-sm font-semibold">Como gastar</h3>
            <ul className="m-0 space-y-1.5 p-0">
              {SPEND.map((s) => {
                const Icon = ICONS[s.key];
                return (
                  <li key={s.key} className="list-none rounded-xl border p-2.5">
                    <div className="flex items-start gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-400"><Icon className="size-4" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="m-0 text-sm font-semibold">{s.title} <span className="text-[0.6875rem] font-normal text-muted-foreground">p. {s.page}</span></p>
                        <p className="m-0 text-xs leading-snug text-muted-foreground">{s.text}</p>
                      </div>
                      {can && (s.key === "story"
                        ? <Button size="sm" variant={story ? "secondary" : "default"} aria-expanded={story} onClick={() => setStory(!story)}>{story ? "Fechar" : "Ideias"}</Button>
                        : <Button size="sm" variant="outline" disabled={fp < 1} aria-label={`Gastar 1 ponto: ${s.title}`} onClick={spend}>Gastar 1</Button>)}
                    </div>
                    {s.key === "story" && story && <Story player={player} fp={fp} onSpend={spendNow} />}
                  </li>
                );
              })}
            </ul>
          </section>
          <section>
            <h3 className="m-0 mb-1.5 text-sm font-semibold">Como ganhar</h3>
            <ul className="m-0 divide-y rounded-xl border p-0">
              {GAIN.filter((g) => !g.opt || !tables.length || canFail).map((g) => (
                <li key={g.key} className="flex min-h-10 list-none items-center justify-between gap-2 px-3 py-1 text-sm">
                  <span className="min-w-0">{g.title}{g.opt && <span className="text-xs text-muted-foreground"> {canFail ? "(uma vez por cena, no lugar de rolar)" : "(regra opcional)"}</span>}</span>
                  {can ? <Button size="sm" variant="ghost" disabled={g.opt && failed} className="shrink-0 text-emerald-700 dark:text-emerald-300" aria-label={`Ganhar ${g.n}: ${g.title}`} onClick={() => setPlayer((p) => (g.opt && canFail ? { ...gainFabula(p, g.n), uses: { ...(p.uses || {}), [FAIL_USE]: { k: "scene", at: Date.now() } } } : gainFabula(p, g.n)))}>{g.opt && failed ? "Usada nesta cena" : `+${g.n}`}</Button> : <b className="text-emerald-700 dark:text-emerald-300">+{g.n}</b>}
                </li>
              ))}
            </ul>
          </section>
        </DialogContent>
      </Dialog>
    </>
  );
}
