import React, { useMemo } from "react";
import { BookCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { outdatedRares, updateOldRares } from "../../../libs/rareErrata";

/** Aviso para trocar itens raros copiados antes da correção pelo livro em inglês. */
export default function RareErrataNotice({ player, setPlayer, isEditMode }) {
  const list = useMemo(() => outdatedRares(player), [player]);
  if (!isEditMode || !list.length) return null;
  return (
    <section className="tw mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
      <div className="min-w-56 flex-1">
        <p className="flex items-center gap-2 font-semibold">
          <BookCheck className="size-4 text-amber-600 dark:text-amber-400" /> Itens raros corrigidos pelo livro em inglês
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{list.map((x) => `${x.name} (${x.what})`).join(" · ")}</p>
      </div>
      <Button size="sm" onClick={() => setPlayer((p) => updateOldRares(p))}>
        Atualizar {list.length}
      </Button>
    </section>
  );
}
