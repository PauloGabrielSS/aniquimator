import * as React from "react";
import { BarChart3, Check, ChevronDown, Dices, Eye, Hand, Lock, Plus, ShieldAlert, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { addSafety, clearXCard, closePoll, removePoll, removeSafety, setSafetyReveal, startPoll, tapXCard, votePoll, useTable } from "@local-db/table";

// Ferramentas que qualquer um da mesa usa, fora e dentro do combate:
// carta X e linhas e véus (segurança), enquete e o registro de rolagens.
// O servidor decide o que cada um vê (quem tocou a carta X, quem votou em quê).

type Member = { uid: string; name?: string };
export interface Poll { id: string; at: number; by: string; question: string; options: string[]; anonymous: boolean; closed: boolean; counts: number[]; total: number; mine: number | null; voters: string[][] | null }
export interface SafetyItem { id: string; kind: "line" | "veil"; text: string; mine: boolean }
export interface TableRoll { id: string; at: number; uid: string; charId: string; who: string; title: string; total: number; dice: string; crit: boolean; fumble: boolean }

const run = (p: Promise<unknown>, ok?: string) => p.then(() => ok && toast.success(ok)).catch((e: Error) => toast.error(e.message));
const nameOf = (members: Member[] | undefined, uid: string) => members?.find((m) => m.uid === uid)?.name || "Alguém";
const ago = (at: number) => {
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? "agora" : m < 60 ? `há ${m} min` : `há ${Math.round(m / 60)} h`;
};

/* ---------- Carta X ---------- */

function XCardBanner({ group, master, xcard }: { group: any; master: boolean; xcard: { at: number; mine: boolean; by: string | null } }) {
  const text = master
    ? `${xcard.by ? `${nameOf(group.members, xcard.by)} tocou` : "Alguém tocou"} a carta X ${ago(xcard.at)}. Corte ou mude o que está acontecendo agora, sem pedir explicação.`
    : xcard.mine
      ? "Você tocou a carta X. Os outros jogadores não sabem que foi você. O mestre vai mudar a cena."
      : "A carta X foi tocada. O mestre vai mudar a cena, e ninguém precisa explicar nada.";
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-rose-500/60 bg-rose-500/10 p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-600 text-lg font-black text-white" aria-hidden="true">X</span>
      <p className="m-0 min-w-48 flex-1 text-sm">{text}</p>
      {(master || xcard.mine) && (
        <Button size="sm" variant="outline" onClick={() => run(clearXCard(group.id), "Carta X fora da mesa")}>
          <Check /> {master ? "Cena ajustada" : "Tirar"}
        </Button>
      )}
    </div>
  );
}

function SafetyDialog({ group, master, open, onClose, items, reveal }: { group: any; master: boolean; open: boolean; onClose: () => void; items: SafetyItem[]; reveal: boolean }) {
  const [kind, setKind] = React.useState<"line" | "veil">("line");
  const [text, setText] = React.useState("");
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    run(addSafety(group.id, { kind, text }).then(() => setText("")));
  };
  const list = (k: "line" | "veil") => items.filter((i) => i.kind === k);
  const Column = ({ k, title, hint }: { k: "line" | "veil"; title: string; hint: string }) => (
    <section className="flex flex-col gap-2 rounded-xl border p-3">
      <h3 className="m-0 text-sm font-semibold">{title}</h3>
      <p className="m-0 text-xs text-muted-foreground">{hint}</p>
      {list(k).length ? (
        <ul className="m-0 flex flex-wrap gap-1.5 p-0">
          {list(k).map((i) => (
            <li key={i.id} className="flex list-none items-center gap-1 rounded-full border bg-muted/50 py-0.5 pl-2.5 pr-1 text-sm">
              {i.text}
              {(master || i.mine) && (
                <button type="button" aria-label={`Tirar “${i.text}”`} onClick={() => run(removeSafety(group.id, i.id))} className="grid size-6 place-items-center rounded-full text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                  <X className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-xs italic text-muted-foreground">Nada ainda.</p>
      )}
    </section>
  );
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Linhas e véus</DialogTitle>
          <DialogDescription>Combinem antes de jogar o que fica de fora. Quem sugere não aparece para ninguém; cada um tira o que sugeriu.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Column k="line" title="Linhas" hint="Não acontecem no jogo, nem fora de cena." />
          <Column k="veil" title="Véus" hint="Podem acontecer, mas fora de cena, sem detalhes." />
        </div>
        <form onSubmit={add} className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-3">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Tipo">
            {(["line", "veil"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn("min-h-8 rounded-md text-xs font-medium", kind === k ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                {k === "line" ? "Linha" : "Véu"}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Input value={text} maxLength={120} placeholder="Ex.: aranhas, tortura, morte de crianças" aria-label="Tema" onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1" />
            <Button type="submit" disabled={!text.trim()}><Plus /> Pôr</Button>
          </div>
        </form>
        {master && (
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-3">
            <span className="min-w-0">
              <span className="block text-sm font-medium">Saber quem tocou a carta X</span>
              <span className="block text-xs text-muted-foreground">Desligado, ninguém sabe, nem você. Ligado, só você vê o nome. Avise a mesa do que escolher.</span>
            </span>
            <Switch checked={reveal} onCheckedChange={(v) => run(setSafetyReveal(group.id, v))} aria-label="Saber quem tocou a carta X" />
          </label>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Enquete ---------- */

function PollForm({ group, open, onClose }: { group: any; open: boolean; onClose: () => void }) {
  const [question, setQuestion] = React.useState("");
  const [options, setOptions] = React.useState(["", ""]);
  const [anonymous, setAnonymous] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!open) return;
    setQuestion("");
    setOptions(["", ""]);
    setAnonymous(true);
  }, [open]);
  const filled = options.map((o) => o.trim()).filter(Boolean);
  const ok = question.trim() && new Set(filled).size >= 2;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    setBusy(true);
    try {
      await startPoll(group.id, { question, options: filled, anonymous });
      toast.success("Enquete na mesa");
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-md">
        <form onSubmit={save} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Nova enquete</DialogTitle>
            <DialogDescription>Aparece para toda a mesa. Dá para mudar o voto enquanto estiver aberta.</DialogDescription>
          </DialogHeader>
          <Input autoFocus value={question} maxLength={160} placeholder="Ex.: Que dia jogamos na semana que vem?" aria-label="Pergunta" onChange={(e) => setQuestion(e.target.value)} />
          <div className="flex flex-col gap-2">
            {options.map((o, i) => (
              <div key={i} className="flex gap-2">
                <Input value={o} maxLength={60} placeholder={`Opção ${i + 1}`} aria-label={`Opção ${i + 1}`} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} className="min-w-0 flex-1" />
                {options.length > 2 && (
                  <Button type="button" variant="ghost" size="icon" aria-label={`Tirar a opção ${i + 1}`} onClick={() => setOptions(options.filter((_, j) => j !== i))}><Trash2 /></Button>
                )}
              </div>
            ))}
            {options.length < 6 && <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => setOptions([...options, ""])}><Plus /> Opção</Button>}
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
            <span>
              Votos secretos
              <span className="block text-xs text-muted-foreground">{anonymous ? "Só aparece quantos votos cada opção teve." : "Todos veem quem votou em quê."}</span>
            </span>
            <Switch checked={anonymous} onCheckedChange={setAnonymous} aria-label="Votos secretos" />
          </label>
          <DialogFooter>
            <Button type="submit" disabled={!ok || busy}><BarChart3 /> Pôr na mesa</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PollCard({ group, poll, me, master }: { group: any; poll: Poll; me?: string; master: boolean }) {
  const mineToEnd = master || poll.by === me;
  const top = Math.max(...poll.counts);
  return (
    <section aria-label="Enquete" className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-start gap-2">
        <BarChart3 className="mt-0.5 size-4 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <h3 className="m-0 break-words text-sm font-semibold">{poll.question}</h3>
          <p className="m-0 text-xs text-muted-foreground">
            {nameOf(group.members, poll.by)} perguntou · {poll.total} {poll.total === 1 ? "voto" : "votos"} · {poll.anonymous ? "votos secretos" : "votos à vista"}
            {poll.closed && " · encerrada"}
          </p>
        </div>
        {mineToEnd && (
          poll.closed ? (
            <Button size="sm" variant="ghost" onClick={() => run(removePoll(group.id))}><Trash2 /> Tirar</Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => run(closePoll(group.id))}><Lock /> Encerrar</Button>
          )
        )}
      </div>
      <ul className="m-0 flex flex-col gap-1.5 p-0">
        {poll.options.map((o, i) => {
          const n = poll.counts[i] || 0;
          const pct = poll.total ? Math.round((n / poll.total) * 100) : 0;
          const chosen = poll.mine === i;
          const lead = poll.closed && n > 0 && n === top;
          const who = poll.voters?.[i]?.map((u) => nameOf(group.members, u)).join(", ");
          return (
            <li key={i} className="list-none">
              <button
                type="button"
                disabled={poll.closed}
                aria-pressed={chosen}
                onClick={() => run(votePoll(group.id, poll.id, i))}
                className={cn(
                  "relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-xl border px-3 py-2 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
                  chosen ? "border-primary" : "hover:border-primary/50"
                )}
              >
                <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 transition-[width] duration-500", chosen || lead ? "bg-primary/20" : "bg-muted")} style={{ width: `${pct}%` }} />
                <span className="relative flex size-4 shrink-0 items-center justify-center rounded-full border">{chosen && <Check className="size-3" />}</span>
                <span className="relative min-w-0 flex-1">
                  <span className={cn("block break-words", lead && "font-semibold")}>{o}</span>
                  {who && <span className="block truncate text-xs text-muted-foreground">{who}</span>}
                </span>
                <span className="relative shrink-0 tabular-nums text-muted-foreground">{n} · {pct}%</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- Rolagens ---------- */

function RollLog({ rolls, me }: { rolls: TableRoll[]; me?: string }) {
  const [all, setAll] = React.useState(false);
  const list = all ? rolls : rolls.slice(0, 6);
  return (
    <section aria-label="Rolagens da mesa" className="flex flex-col gap-2">
      <h3 className="m-0 flex items-center gap-2 text-sm font-semibold"><Dices className="size-4 text-primary" /> Rolagens</h3>
      <ol className="m-0 flex flex-col divide-y rounded-xl border p-0" aria-live="polite">
        {list.map((r) => (
          <li key={r.id} className={cn("flex list-none items-center gap-3 px-3 py-2 text-sm", r.uid === me && "bg-primary/5")}>
            <span className="min-w-0 flex-1">
              <span className="block truncate"><b>{r.who}</b> · {r.title}</span>
              <span className="block truncate text-xs text-muted-foreground">{r.dice && `${r.dice} · `}{ago(r.at)}</span>
            </span>
            {r.crit && <span className="rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[0.6875rem] font-bold text-amber-700 dark:text-amber-300">Crítico</span>}
            {r.fumble && <span className="rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[0.6875rem] font-bold text-rose-700 dark:text-rose-300">Falha crítica</span>}
            <b className="w-10 shrink-0 text-right text-lg tabular-nums">{r.total}</b>
          </li>
        ))}
      </ol>
      {rolls.length > 6 && (
        <Button size="sm" variant="ghost" className="self-start" onClick={() => setAll(!all)}>
          <ChevronDown className={cn("transition-transform", all && "rotate-180")} /> {all ? "Menos" : `Todas (${rolls.length})`}
        </Button>
      )}
    </section>
  );
}

/* ---------- Juntando ---------- */

/** Carta X, linhas e véus, enquete e rolagens de uma mesa. `me`: uid de quem está vendo. */
export default function TableTools({ group, master, me }: { group: any; master: boolean; me?: string }) {
  const t = useTable(group.id) as { poll: Poll | null; xcard: { at: number; mine: boolean; by: string | null } | null; safety: { reveal: boolean; items: SafetyItem[] }; rolls: TableRoll[] };
  const [safetyOpen, setSafetyOpen] = React.useState(false);
  const [asking, setAsking] = React.useState(false);
  // As três funções vêm desligadas; o mestre liga em Funções da mesa.
  const safetyOn = group.features?.safetyTools === true;
  const canPoll = group.features?.polls === true;
  const items = t.safety?.items || [];
  const rolls = t.rolls || [];
  const pollButton = canPoll && (!t.poll || master || t.poll.by === me);
  // Sem nada para mostrar não ocupa lugar: no Painel do mestre isto vira uma célula vazia da grade.
  if (!safetyOn && !pollButton && !t.poll && !rolls.length) return null;
  return (
    <div className="flex flex-col gap-4 lg:col-span-full">
      {safetyOn && t.xcard && <XCardBanner group={group} master={master} xcard={t.xcard} />}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Ferramentas da mesa">
        {safetyOn && (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={!!t.xcard}
              className="border-rose-500/50 text-rose-700 hover:bg-rose-500/10 dark:text-rose-300"
              title="Algo na cena incomoda? Toque e o mestre muda o rumo, sem ninguém precisar explicar."
              onClick={() => run(tapXCard(group.id), t.safety?.reveal ? "Carta X tocada. Só o mestre sabe que foi você." : "Carta X tocada. Ninguém sabe que foi você.")}
            >
              <Hand /> Carta X
            </Button>
            <Button size="sm" variant="outline" onClick={() => setSafetyOpen(true)}>
              <ShieldAlert /> Linhas e véus {items.length > 0 && <span className="rounded-full bg-muted px-1.5 text-[0.6875rem] tabular-nums">{items.length}</span>}
            </Button>
          </>
        )}
        {pollButton && (
          <Button size="sm" variant="outline" onClick={() => setAsking(true)}><BarChart3 /> {t.poll && !t.poll.closed ? "Trocar enquete" : "Enquete"}</Button>
        )}
        {master && safetyOn && t.safety?.reveal && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Eye className="size-3.5" /> Você vê quem toca a carta X</span>}
      </div>
      {t.poll && <PollCard group={group} poll={t.poll} me={me} master={master} />}
      {rolls.length > 0 && <RollLog rolls={rolls} me={me} />}
      {safetyOn && <SafetyDialog group={group} master={master} open={safetyOpen} onClose={() => setSafetyOpen(false)} items={items} reveal={!!t.safety?.reveal} />}
      {canPoll && <PollForm group={group} open={asking} onClose={() => setAsking(false)} />}
    </div>
  );
}
