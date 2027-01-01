import { STATUS_ICON } from "@/libs/statusIcons";
import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Markdown } from "../../shell/MarkdownField";
import { toast } from "@/components/shell/toast";
import { removeGroupEffect } from "@local-db/groups";
import { removeSelfStatus } from "../../../libs/selfEffects";
import BoostChoice from "./BoostChoice";
import { statusInfo } from "../../../libs/statusInfo";

const Glyph = ({ it, className }) => {
  const Icon = it.icon || STATUS_ICON.effect;
  return it.node || <Icon className={className} />;
};

/** Como tirar este status, ou null se a pessoa não pode. */
function remover(raw, setPlayer, uid) {
  const { type, data } = raw || {};
  if (type === "group") {
    if (!data.groupId || !(data.isMaster || data.fromUid === uid || data.targetOwner === uid)) return null;
    return () => removeGroupEffect(data.groupId, data.id);
  }
  if (!setPlayer) return null;
  if (type === "condition" || type === "boost") return () => setPlayer((p) => ({ ...p, statuses: { ...(p.statuses || {}), [data.key]: false } }));
  if (type === "self" && data.remove) return () => removeSelfStatus(setPlayer, data);
  return null;
}

/**
 * Painel com tudo sobre o status clicado. `openKey` é a chave do ícone; os
 * outros status ativos aparecem no topo para trocar sem fechar.
 */
export default function StatusDialog({ items, openKey, onOpenKey, player, setPlayer, uid }) {
  const it = items.find((x) => x.key === openKey);
  const [sure, setSure] = useState(false);
  useEffect(() => setSure(false), [openKey]);
  // O status acabou (ou foi removido) com o painel aberto.
  useEffect(() => {
    if (openKey != null && !it) onOpenKey(null);
  }, [openKey, it, onOpenKey]);
  const info = it && statusInfo(it.raw, player);
  const remove = it && remover(it.raw, setPlayer, uid);
  return (
    <Dialog open={!!it} onOpenChange={(v) => !v && onOpenKey(null)}>
      {it && (
        <DialogContent className="tw flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 text-left sm:max-w-md">
          {items.length > 1 && (
            <div className="flex flex-wrap gap-1.5 border-b bg-muted/40 py-3 pl-4 pr-12" role="group" aria-label="Status ativos">
              {items.map((x) => (
                <button
                  key={x.key}
                  type="button"
                  title={x.label}
                  aria-label={x.label}
                  aria-pressed={x.key === openKey}
                  onClick={() => onOpenKey(x.key)}
                  className={cn("grid size-8 place-items-center rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-ring", x.cls, x.key === openKey ? "ring-2 ring-primary" : "opacity-70 hover:opacity-100")}
                  style={x.style}
                >
                  <Glyph it={x} className="size-4" />
                </button>
              ))}
            </div>
          )}
          <div className="min-h-0 overflow-y-auto p-5">
            <div className="flex items-center gap-3 pr-6">
              <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl border", it.cls)} style={it.style}>
                <Glyph it={it} className="size-6" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-lg font-bold leading-tight">{it.label}</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">{info.kind}</DialogDescription>
              </div>
            </div>
            {info.text ? (
              <Markdown className="mt-4 text-sm text-foreground/90">{info.text}</Markdown>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">Quem aplicou este efeito não escreveu uma descrição.</p>
            )}
            {(it.raw?.type === "self" || it.raw?.type === "group") && <BoostChoice effect={it.raw.data} player={player} setPlayer={setPlayer} className="mt-3" />}
            {info.rows.some(([, v]) => v) && (
              <dl className="mt-4 divide-y rounded-xl border text-sm">
                {info.rows.filter(([, v]) => v).map(([k, v], i) => (
                  <div key={i} className="flex gap-3 px-3 py-2">
                    <dt className="w-28 shrink-0 text-muted-foreground">{k}</dt>
                    <dd className="min-w-0 flex-1 font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {info.end && <p className="mt-3 text-xs text-muted-foreground">{info.end}</p>}
            {remove && (
              <div className="mt-4 flex justify-end gap-2">
                {sure && (
                  <Button size="sm" variant="ghost" onClick={() => setSure(false)}>
                    Cancelar
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={sure ? "destructive" : "outline"}
                  onClick={async () => {
                    if (!sure) return setSure(true);
                    try {
                      await remove();
                      onOpenKey(null);
                      toast.success(`${it.label}: removido`);
                    } catch (e) {
                      toast.error(e.message);
                    }
                  }}
                >
                  <Trash2 className="size-3.5" /> {sure ? "Confirmar" : "Remover (acabou)"}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
