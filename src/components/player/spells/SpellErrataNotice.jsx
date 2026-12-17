import React, { useMemo } from "react";
import { BookCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslate } from "../../../translation/translate";
import { outdatedSpells, updateOldSpells } from "../../../libs/spellErrata";

/** Aviso para trocar feitiços copiados antes da revisão pelo Livro Básico. */
export default function SpellErrataNotice({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const { update, edited } = useMemo(() => outdatedSpells(player, t), [player.classes]); // eslint-disable-line react-hooks/exhaustive-deps
  const showEdited = edited.length > 0 && !player.spellErrataSeen;
  if (!isEditMode || (!update.length && !showEdited)) return null;
  return (
    <section className="tw mb-3 flex flex-col gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <BookCheck className="size-4 text-amber-600 dark:text-amber-400" /> Feitiços, módulos e poderes heroicos revisados pelos livros
      </p>
      {update.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-56 flex-1 text-xs text-muted-foreground">
            {update.map((u) => `${u.from}${u.from !== u.next.name ? ` → ${u.next.name}` : ""}${u.rule ? " (regra corrigida)" : ""}`).join(" · ")}
          </p>
          <Button size="sm" onClick={() => setPlayer((p) => updateOldSpells(p, t))}>
            Atualizar {update.length}
          </Button>
        </div>
      )}
      {showEdited && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-56 flex-1 text-xs text-muted-foreground">
            Estes mudaram no livro, mas têm texto editado por você e não serão alterados: {edited.map((e) => e.from).join(", ")}.
          </p>
          <Button size="sm" variant="outline" onClick={() => setPlayer((p) => ({ ...p, spellErrataSeen: true }))}>
            Entendi
          </Button>
        </div>
      )}
    </section>
  );
}
