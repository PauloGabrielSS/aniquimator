import React from "react";
import { Sparkles, X } from "lucide-react";
import { SectionCard } from "../informations/EditPlayerBasics";
import { removeGroupEffect } from "@local-db/groups";
import { toast } from "@/components/shell/toast";

/**
 * Efeitos que outros personagens do grupo aplicaram nesta ficha (feitiços,
 * danças, símbolos…). Quem aplicou, o dono da ficha e o mestre podem remover.
 */
export default function ReceivedEffects({ effects = [], uid }) {
  if (!effects.length) return null;
  return (
    <div className="tw mt-3">
      <SectionCard icon={Sparkles} title="Efeitos recebidos" subtitle={`${effects.length} efeito${effects.length === 1 ? "" : "s"} vindo${effects.length === 1 ? "" : "s"} do grupo`}>
        <ul className="flex flex-col gap-2">
          {effects.map((e) => {
            const can = e.isMaster || e.fromUid === uid || e.targetOwner === uid;
            return (
              <li key={e.id} className="flex items-start gap-3 rounded-xl border border-violet-500/40 bg-violet-500/5 p-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-300">
                  <Sparkles className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-bold">{e.title}</span>
                    <span className="text-xs text-muted-foreground">
                      de {e.fromName}
                      {e.duration ? ` · ${e.duration}` : ""} · {e.groupName}
                    </span>
                  </div>
                  {e.text && <p className="mt-1 whitespace-pre-line text-sm text-foreground/85">{e.text}</p>}
                </div>
                {can && (
                  <button
                    type="button"
                    onClick={() => removeGroupEffect(e.groupId, e.id).catch((err) => toast.error(err.message))}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    title="Remover efeito (acabou)"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </SectionCard>
    </div>
  );
}
