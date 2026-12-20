import React, { useState } from "react";
import { Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { removeGroupEffect, useGroups } from "@local-db/groups";

/** Efeitos aplicados neste NPC nas mesas em que ele está (só o mestre recebe o vínculo com a ficha). */
export function useNpcEffects(npcId) {
  const { groups } = useGroups();
  return (groups || []).flatMap((g) => {
    const here = new Set((g.npcs || []).filter((n) => n.npcId && n.npcId === npcId).map((n) => n.id));
    return here.size ? (g.effects || []).filter((e) => here.has(e.targetId)).map((e) => ({ ...e, groupId: g.id, groupName: g.name, master: g.isOwner })) : [];
  });
}

export default function NpcGroupEffects({ npcId }) {
  const effects = useNpcEffects(npcId);
  const [busy, setBusy] = useState(null);
  if (!effects.length) return null;
  const many = new Set(effects.map((e) => e.groupId)).size > 1;
  const remove = async (e) => {
    setBusy(e.id);
    try {
      await removeGroupEffect(e.groupId, e.id);
      toast.success("Efeito removido");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };
  return (
    <section aria-label="Efeitos aplicados" className="tw mt-3 overflow-hidden rounded-2xl border bg-card">
      <h3 className="m-0 flex items-center gap-2 border-b px-4 py-2.5 text-sm font-semibold">
        <Sparkles className="size-4 text-violet-600 dark:text-violet-300" /> Efeitos aplicados
        <span className="text-xs font-normal text-muted-foreground">{effects.length} na mesa</span>
      </h3>
      <ul className="m-0 flex flex-col gap-2 p-3">
        {effects.map((e) => (
          <li key={e.id} className="flex list-none items-start gap-3 rounded-xl border border-violet-500/40 bg-violet-500/5 p-3">
            <div className="min-w-0 flex-1">
              <p className="m-0 flex flex-wrap items-baseline gap-x-2">
                <b>{e.title}</b>
                <span className="text-xs text-muted-foreground">de {e.fromName}{e.duration ? ` · ${e.duration}` : ""}{many ? ` · ${e.groupName}` : ""}</span>
              </p>
              {e.text && <p className="m-0 mt-1 whitespace-pre-line text-sm text-foreground/85">{e.text}</p>}
            </div>
            {e.master && (
              <Button variant="ghost" size="sm" disabled={busy === e.id} onClick={() => remove(e)} className="shrink-0 text-muted-foreground hover:text-destructive" title="Remover efeito (acabou)">
                <Trash2 className="size-3.5" /> <span className="max-sm:sr-only">Remover</span>
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
