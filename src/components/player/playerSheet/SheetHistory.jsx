import React, { useCallback, useEffect, useMemo, useState } from "react";
import { History, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { HISTORY_AVAILABLE, keepVersion, listVersions } from "@local-db/history";
import { useTranslate } from "../../../translation/translate";
import { restoreSheet, sheetDiff } from "../../../libs/sheetHistory";

const hour = (ms) => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const day = (ms) => {
  const d = new Date(ms);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Hoje";
  if (d.toDateString() === yesterday.toDateString()) return "Ontem";
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
};

/**
 * Botão "Histórico": o que mudou na ficha, do mais novo ao mais antigo, com a
 * opção de voltar ao que era antes (tudo, ou só uma seção).
 */
export default function SheetHistory({ player, setPlayer, onRestored, open: openProp, onOpenChange, trigger = true }) {
  const { t } = useTranslate();
  // `open`/`onOpenChange`: aberto de fora (menu "⋯" da ficha); `trigger={false}` esconde o botão.
  const [own, setOwn] = useState(false);
  const open = openProp ?? own;
  const setOpen = onOpenChange ?? setOwn;
  const [list, setList] = useState(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ask, setAsk] = useState(null); // { entry, section, label }

  const load = useCallback(
    async (before) => {
      setBusy(true);
      setError("");
      try {
        const r = await listVersions(player.id, before);
        setList((cur) => (before ? [...(cur || []), ...r.versions] : r.versions));
        setMore(r.more);
      } catch (e) {
        setError(e.message || "Não deu para carregar o histórico.");
      } finally {
        setBusy(false);
      }
    },
    [player.id]
  );
  useEffect(() => {
    if (open) load();
    else {
      setList(null);
      setAsk(null);
    }
  }, [open, load]);

  // Cada linha vai de uma versão até a seguinte (a primeira, até a ficha de agora).
  const entries = useMemo(
    () =>
      open
        ? (list || [])
            .map((v, i) => ({ id: v.id, at: v.at, until: i ? list[i - 1].at : null, data: v.data, diff: sheetDiff(v.data, i ? list[i - 1].data : player, t) }))
            .filter((e) => e.diff.length)
        : [],
    [open, list, player, t]
  );

  const restore = async () => {
    const { entry, section, label } = ask;
    setBusy(true);
    try {
      // Espera a ficha de agora chegar ao histórico, para dar para voltar disto também.
      await keepVersion(player.id);
      setPlayer((p) => restoreSheet(p, entry.data, section));
      onRestored?.();
      toast.success(section ? `${label}: restaurado` : "Ficha restaurada");
      setOpen(false);
    } catch {
      toast.error("Sem conexão com o servidor: a ficha não foi alterada. Tente de novo.");
    } finally {
      setBusy(false);
      setAsk(null);
    }
  };

  if (!HISTORY_AVAILABLE) return null;
  let lastDay = "";
  return (
    <>
      {trigger && (
<Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <History /> Histórico
      </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 text-left sm:max-w-xl">
          <header className="border-b px-5 py-4 pr-12">
            <DialogTitle className="text-lg font-bold">Histórico da ficha</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Guarda uma versão a cada 5 minutos de mudanças. Restaurar também entra aqui, então dá para voltar atrás.
            </DialogDescription>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {error && (
              <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-destructive">
                {error}
                <Button size="sm" variant="outline" onClick={() => load()}>Tentar de novo</Button>
              </p>
            )}
            {list === null && !error && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Carregando…</p>}
            {list && !entries.length && !more && !error && (
              <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Nada por aqui ainda. As próximas mudanças na ficha aparecem nesta lista.</p>
            )}
            <ol className="flex flex-col gap-3">
              {entries.map((e) => {
                const when = e.until || Date.now();
                const d = day(when);
                const head = d !== lastDay ? d : null;
                lastDay = d;
                return (
                  <li key={e.id}>
                    {head && <h3 className="mb-2 mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">{head}</h3>}
                    <div className="rounded-xl border bg-card">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
                        <span className="text-sm font-semibold">{e.until ? `Até ${hour(e.until)}` : "Mudanças mais recentes"}</span>
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => setAsk({ entry: e })}>
                          <RotateCcw className="size-3.5" /> Voltar ao que era antes
                        </Button>
                      </div>
                      <ul className="divide-y">
                        {e.diff.map((s) => (
                          <li key={s.key} className="flex items-start gap-2 px-3 py-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-muted-foreground">{s.label}</p>
                              <p className="text-sm [overflow-wrap:anywhere]">
                                {s.changes.slice(0, 8).join(" · ")}
                                {s.changes.length > 8 && ` · e mais ${s.changes.length - 8}`}
                              </p>
                            </div>
                            {e.diff.length > 1 && (
                              <Button size="sm" variant="ghost" className="h-7 shrink-0 px-2 text-xs" disabled={busy} title={`Voltar só: ${s.label}`} onClick={() => setAsk({ entry: e, section: s.key, label: s.label })}>
                                Voltar só isto
                              </Button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ol>
            {more && (
              <Button variant="ghost" className="mt-3 w-full" disabled={busy} onClick={() => load(list[list.length - 1].id)}>
                {busy ? <Loader2 className="animate-spin" /> : null} Mostrar mais antigas
              </Button>
            )}
          </div>
          {ask && (
            <footer className="flex flex-wrap items-center gap-2 border-t bg-muted/50 px-5 py-3" role="alert">
              <p className="min-w-52 flex-1 text-sm">
                {ask.section ? <><b>{ask.label}</b> volta</> : <>A <b>ficha inteira</b> volta</>} ao que era em {new Date(ask.entry.at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}. As mudanças feitas depois disso {ask.section ? "nessa parte " : ""}são desfeitas.
              </p>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => setAsk(null)}>Cancelar</Button>
              <Button size="sm" disabled={busy} onClick={restore}>Restaurar</Button>
            </footer>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
