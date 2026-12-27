import React, { useState } from "react";
import { ChevronsDownUp, ChevronsUpDown, ChevronUp, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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

const FOLD_KEY = "aniq.effectsFolded";
/** Retraído ou não: lembrado neste aparelho. */
function useFolded() {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(FOLD_KEY) === "1";
    } catch {
      return false;
    }
  });
  return [
    on,
    (v) => {
      setOn(v);
      try {
        localStorage.setItem(FOLD_KEY, v ? "1" : "0");
      } catch {
        /* só não lembra */
      }
    },
  ];
}

/**
 * Efeitos que outros personagens do grupo aplicaram nesta ficha (feitiços,
 * danças, símbolos…). Quem aplicou, o dono da ficha e o mestre podem remover.
 */
export default function ReceivedEffects({ effects = [], uid, player, setPlayer, isEditMode, compact = false }) {
  const { t } = useTranslate();
  const [confirm, setConfirm] = useState(null); // efeito a remover
  const [folded, fold] = useFolded();
  // Efeitos no estado contrário ao geral (abertos com tudo retraído, e vice-versa).
  const [flipped, setFlipped] = useState(() => new Set());
  const flip = (k) => setFlipped((s) => (s.has(k) ? new Set([...s].filter((x) => x !== k)) : new Set(s).add(k)));
  const mine = player ? selfStatusList(player, t) : [];
  if (!effects.length && !mine.length) return null;
  const total = effects.length + mine.length;
  const rows = [
    ...mine.map((e) => {
      const k = SELF_KIND[e.kind] || SELF_KIND.other;
      return {
        key: `s:${e.key}`, raw: { ...e, self: true }, title: e.title, text: e.text, duration: e.duration, icon: e.icon || k.icon, cls: k.cls, color: e.color,
        info: `${k.label} em si mesmo${e.duration ? ` · ${e.duration}` : ""}`,
        style: e.color ? { borderColor: e.color + "80", background: e.color + "14" } : undefined,
        can: isEditMode && !!setPlayer,
      };
    }),
    ...effects.map((e) => ({
      key: `g:${e.id}`, raw: e, title: e.title, text: e.text, duration: e.duration, icon: Sparkles, cls: "border-violet-500/40 bg-violet-500/5 text-violet-700 dark:text-violet-300",
      info: `de ${e.fromName}${e.duration ? ` · ${e.duration}` : ""} · ${e.groupName}`,
      can: e.isMaster || e.fromUid === uid || e.targetOwner === uid,
    })),
  ];
  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Sparkles}
        title="Efeitos ativos"
        action={
          compact ? null : (
            <Button variant="ghost" size="sm" aria-pressed={folded} onClick={() => (fold(!folded), setFlipped(new Set()))}>
              {folded ? <ChevronsUpDown /> : <ChevronsDownUp />} {folded ? "Expandir" : "Retrair"}
            </Button>
          )
        }
        subtitle={[mine.length ? `${mine.length} em si mesmo` : "", effects.length ? `${effects.length} vindo${effects.length === 1 ? "" : "s"} da mesa` : ""].filter(Boolean).join(" · ") || `${total}`}
      >
        {compact ? (
          // Coluna estreita (visual em abas): só os ícones; clicar mostra o que o efeito faz.
          <ul className="m-0 flex flex-wrap gap-2 p-0">
            {rows.map((e) => {
              const Icon = e.icon;
              return (
                <li key={e.key} className="list-none">
                  <Popover>
                    <PopoverTrigger asChild>
                      <button type="button" aria-label={`${e.title}${e.duration ? `, ${e.duration}` : ""}: ver o efeito`} title={e.title}
                        className={cn("grid size-11 place-items-center rounded-xl border outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring", e.cls)} style={e.style}>
                        <Icon className="size-5" style={e.color ? { color: e.color } : undefined} />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent side="left" align="start" className="tw w-72 p-3">
                      <p className="m-0 font-semibold">{e.title}</p>
                      <p className="m-0 text-xs text-muted-foreground">{e.info}</p>
                      {e.text && <p className="m-0 mt-2 whitespace-pre-line text-sm">{e.text}</p>}
                      {e.can && (
                        <Button variant="ghost" size="sm" onClick={() => setConfirm(e.raw)} className="mt-2 -ml-2 text-muted-foreground hover:text-destructive">
                          <Trash2 className="size-3.5" /> Remover (acabou)
                        </Button>
                      )}
                    </PopoverContent>
                  </Popover>
                </li>
              );
            })}
          </ul>
        ) : (
        <ul className="m-0 flex flex-wrap gap-2 p-0">
          {rows.map((e) => {
            const open = folded === flipped.has(e.key);
            const Icon = e.icon;
            if (!open)
              return (
                <li key={e.key} className="max-w-full list-none">
                  <button type="button" aria-expanded={false} title="Mostrar o efeito" onClick={() => flip(e.key)} className={cn("flex min-h-9 max-w-full items-center gap-2 rounded-full border py-1 pl-2 pr-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", e.cls)} style={e.style}>
                    <Icon className="size-4 shrink-0" style={e.color ? { color: e.color } : undefined} />
                    <span className="min-w-0 truncate text-sm font-semibold text-foreground">{e.title}</span>
                    {e.duration && <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{e.duration}</span>}
                  </button>
                </li>
              );
            return (
              <li key={e.key} className={cn("flex w-full list-none items-start gap-3 rounded-xl border p-3", e.cls)} style={e.style}>
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-background/70" style={e.color ? { color: e.color } : undefined}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1 text-foreground">
                  <button type="button" aria-expanded={true} title="Retrair o efeito" onClick={() => flip(e.key)} className="flex w-full flex-wrap items-baseline gap-x-2 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="font-bold">{e.title}</span>
                    <span className="text-xs text-muted-foreground">{e.info}</span>
                    <ChevronUp className="ml-auto size-4 shrink-0 self-center text-muted-foreground" />
                  </button>
                  {e.text && <p className="m-0 mt-1 whitespace-pre-line text-sm text-foreground/85">{e.text}</p>}
                </div>
                {e.can && (
                  <Button variant="ghost" size="sm" onClick={() => setConfirm(e.raw)} className="shrink-0 text-muted-foreground hover:text-destructive" title="Remover efeito (acabou)">
                    <Trash2 className="size-3.5" /> <span className="max-sm:sr-only">Remover</span>
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        )}
      </SectionCard>
      <AlertDialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>Remover “{confirm?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.self
                ? "O efeito sai da sua ficha e dos ícones de status da mesa. Use quando ele tiver acabado."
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
