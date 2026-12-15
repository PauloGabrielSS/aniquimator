import React, { useState } from "react";
import { Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SectionCard } from "../informations/EditPlayerBasics";
import { removeGroupEffect } from "@local-db/groups";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { SELF_KIND, removeSelfStatus, selfStatusList } from "../../../libs/selfEffects";
import { useTranslate } from "../../../translation/translate";

/**
 * Efeitos que outros personagens do grupo aplicaram nesta ficha (feitiços,
 * danças, símbolos…). Quem aplicou, o dono da ficha e o mestre podem remover.
 */
export default function ReceivedEffects({ effects = [], uid, player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [confirm, setConfirm] = useState(null); // efeito a remover
  const mine = player ? selfStatusList(player, t) : [];
  if (!effects.length && !mine.length) return null;
  const total = effects.length + mine.length;
  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Sparkles}
        title="Efeitos ativos"
        subtitle={[mine.length ? `${mine.length} em si mesmo` : "", effects.length ? `${effects.length} vindo${effects.length === 1 ? "" : "s"} do grupo` : ""].filter(Boolean).join(" · ") || `${total}`}
      >
        {mine.length > 0 && (
          <ul className={cn("flex flex-col gap-2", effects.length && "mb-3")}>
            {mine.map((e) => {
              const k = SELF_KIND[e.kind] || SELF_KIND.other;
              const Icon = k.icon;
              return (
                <li key={e.key} className={cn("flex items-start gap-3 rounded-xl border p-3", k.cls)} style={e.color ? { borderColor: e.color + "80", background: e.color + "14" } : undefined}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-background/70" style={e.color ? { color: e.color } : undefined}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 text-foreground">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-bold">{e.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {k.label} em si mesmo{e.duration ? ` · ${e.duration}` : ""}
                      </span>
                    </div>
                    {e.text && <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-foreground/85">{e.text}</p>}
                  </div>
                  {isEditMode && setPlayer && (
                    <Button variant="ghost" size="sm" onClick={() => setConfirm({ ...e, self: true })} className="shrink-0 text-muted-foreground hover:text-destructive" title="Remover efeito (acabou)">
                      <Trash2 className="size-3.5" /> Remover
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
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
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirm(e)}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                    title="Remover efeito (acabou)"
                  >
                    <Trash2 className="size-3.5" /> Remover
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </SectionCard>
      <AlertDialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>Remover “{confirm?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.self
                ? "O efeito sai da sua ficha e dos ícones de status do grupo. Use quando ele tiver acabado."
                : "O efeito some desta ficha e da lista da mesa para todo mundo. Use quando ele tiver acabado."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                const e = confirm;
                setConfirm(null);
                if (e.self) {
                  removeSelfStatus(setPlayer, e);
                  toast.success("Efeito removido");
                  return;
                }
                removeGroupEffect(e.groupId, e.id)
                  .then(() => toast.success("Efeito removido"))
                  .catch((err) => toast.error(err.message));
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
