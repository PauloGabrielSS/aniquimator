import React, { useEffect, useState } from "react";
import { CalendarClock, CalendarPlus, Check, CircleHelp, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { closeAlert } from "@/components/shell/alertStore";
import { cn } from "@/lib/utils";
import { answerSession, setNextSession, useTable } from "@local-db/table";

const WEEK = 7 * 24 * 3600 * 1000;
const LATE = 6 * 3600 * 1000; // a sessão fica na página até 6 h depois de começar
const ANSWERS = [["yes", "Vou", Check, "border-emerald-600 bg-emerald-600 text-white"], ["maybe", "Talvez", CircleHelp, "border-amber-600 bg-amber-600 text-white"], ["no", "Não vou", X, "border-rose-600 bg-rose-600 text-white"]];
const pad = (n) => String(n).padStart(2, "0");
/** Formato do campo de data e hora, no fuso da pessoa. */
const toField = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const whenText = (at) => {
  const s = new Date(at).toLocaleString("pt-BR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return s[0].toUpperCase() + s.slice(1);
};
function leftText(at, now) {
  if (now >= at) return "já começou";
  const days = Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000);
  return days === 0 ? "hoje" : days === 1 ? "amanhã" : `em ${days} dias`;
}
const calendarUrl = (name, next) => {
  const z = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: `RPG: ${name}`, dates: `${z(next.at)}/${z(next.at + 4 * 3600 * 1000)}`, details: next.note || "" })}`;
};

function Schedule({ group, next, open, onClose }) {
  const [at, setAt] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    // Sugere o mesmo dia e horário da última, na semana que vem.
    let t = next?.at || new Date(Date.now() + WEEK).setHours(19, 0, 0, 0);
    while (t < Date.now()) t += WEEK;
    setAt(toField(t));
    setNote(next?.note || "");
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (body, text) => {
    setBusy(true);
    try {
      await setNextSession(group.id, body);
      toast.success(text);
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const ms = new Date(at).getTime();
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Próxima sessão</DialogTitle>
          <DialogDescription>A mesa recebe um aviso e confirma a presença aqui. Cada um vê no próprio fuso horário.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); save({ at: ms, note }, "Sessão marcada"); }}>
          <label className="block space-y-1 text-sm font-medium">Dia e horário<Input type="datetime-local" required value={at} min={toField(Date.now())} onChange={(e) => setAt(e.target.value)} /></label>
          <label className="block space-y-1 text-sm font-medium">Recado<Input value={note} maxLength={300} placeholder="Online, no Discord da mesa" onChange={(e) => setNote(e.target.value)} /></label>
          {next && Number.isFinite(ms) && ms !== next.at && Object.keys(next.rsvp).length > 0 && <p className="m-0 text-xs text-muted-foreground">Ao mudar a data, todos confirmam de novo.</p>}
          <DialogFooter className="gap-2">
            {next && <Button type="button" variant="ghost" className="sm:mr-auto hover:text-destructive" disabled={busy} onClick={() => save({ at: null }, "Sessão desmarcada")}><Trash2 /> Desmarcar</Button>}
            <Button type="submit" disabled={busy || !Number.isFinite(ms)}>{busy ? "Salvando…" : "Salvar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Data da próxima sessão e quem confirmou, no alto da página do grupo. `empty`: só o botão de marcar, em Preparar › Roteiro. */
export default function NextSession({ group, me, empty = false }) {
  const { next } = useTable(group.id);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const now = Date.now();
  const past = next && now > next.at + LATE;
  const master = group.isOwner;
  const none = !next || past;
  if (none !== empty || (none && !master)) return null;
  const dialog = master && <Schedule group={group} next={next} open={editing} onClose={() => setEditing(false)} />;
  if (none) {
    return (
      <div className="tw mb-4">
        <Button variant="outline" size="sm" onClick={() => setEditing(true)}><CalendarPlus /> Marcar a próxima sessão</Button>
        {dialog}
      </div>
    );
  }
  const players = group.members.filter((m) => m.uid !== group.ownerUid);
  const names = (k) => players.filter((m) => next.rsvp[m.uid] === k).map((m) => m.name);
  const waiting = players.filter((m) => !next.rsvp[m.uid]).map((m) => m.name);
  const answer = (k) => {
    setBusy(true);
    closeAlert(`next:${group.id}`);
    answerSession(group.id, k).catch((e) => toast.error(e.message)).finally(() => setBusy(false));
  };
  return (
    <section aria-label="Próxima sessão" className="tw mb-4 flex flex-col gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><CalendarClock className="size-5" /></span>
        <div className="min-w-48 flex-1">
          <h2 className="m-0 text-base font-semibold leading-tight">{whenText(next.at)}</h2>
          <p className="m-0 break-words text-sm text-muted-foreground">Próxima sessão, {leftText(next.at, now)}{next.note ? ` · ${next.note}` : ""}</p>
        </div>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" asChild><a href={calendarUrl(group.name, next)} target="_blank" rel="noopener noreferrer"><CalendarPlus /> Google Agenda</a></Button>
          {master && <Button size="icon-sm" variant="ghost" aria-label="Mudar a próxima sessão" title="Mudar" onClick={() => setEditing(true)}><Pencil /></Button>}
        </div>
      </div>
      {!master && (
        <div role="group" aria-label="Você vai?" className="grid grid-cols-3 gap-1.5 sm:max-w-sm">
          {ANSWERS.map(([k, label, Icon, cls]) => {
            const on = next.rsvp[me] === k;
            return <button key={k} type="button" aria-pressed={on} disabled={busy} onClick={() => answer(k)} className={cn("flex min-h-10 items-center justify-center gap-1.5 rounded-lg border bg-card text-sm font-medium transition-colors", on ? cls : "hover:border-primary/50")}><Icon className="size-4" /> {label}</button>;
          })}
        </div>
      )}
      {players.length > 0 && (
        <p className="m-0 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {[["Vão", names("yes"), "text-emerald-700 dark:text-emerald-300"], ["Talvez", names("maybe"), "text-amber-700 dark:text-amber-300"], ["Não vão", names("no"), "text-rose-700 dark:text-rose-300"], ["Sem resposta", waiting, ""]].filter(([, l]) => l.length).map(([label, l, cls]) => (
            <span key={label}><b className={cn("font-semibold", cls)}>{label} ({l.length}):</b> {l.join(", ")}</span>
          ))}
        </p>
      )}
      {dialog}
    </section>
  );
}
