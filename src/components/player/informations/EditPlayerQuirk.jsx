import React from "react";
import { Sparkle, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import MarkdownField from "../../shell/MarkdownField";
import { SectionCard } from "./EditPlayerBasics";

export default function EditPlayerQuirk({ player, setPlayer, isEditMode }) {
  const quirk = player.quirk || {};
  const setQuirk = (key, value) => setPlayer((p) => ({ ...p, quirk: { ...(p.quirk || {}), [key]: value } }));
  const hasAny = !!(quirk.name || quirk.description || quirk.effect);

  return (
    <SectionCard
      icon={Sparkle}
      title="Peculiaridade"
      subtitle="Regra opcional: um detalhe marcante que muda como o personagem joga"
      action={
        isEditMode &&
        hasAny && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => setPlayer((p) => ({ ...p, quirk: { name: "", description: "", effect: "" } }))}
          >
            <Trash2 /> Limpar
          </Button>
        )
      }
    >
      {!isEditMode && !hasAny ? (
        <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">Sem peculiaridade.</p>
      ) : (
        <div className="space-y-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">Nome</span>
            <Input
              value={quirk.name || ""}
              readOnly={!isEditMode}
              maxLength={50}
              placeholder="ex.: Coração de Dragão"
              onChange={(e) => setQuirk("name", e.target.value)}
              className="h-10 font-medium sm:max-w-md"
            />
          </label>
          <div className="grid gap-4 lg:grid-cols-2">
            <MarkdownField
              label="Descrição"
              value={quirk.description || ""}
              onChange={(v) => setQuirk("description", v)}
              readOnly={!isEditMode}
              placeholder="O que é e como aparece na história"
              emptyText="Sem descrição."
            />
            <MarkdownField
              label="Efeito"
              value={quirk.effect || ""}
              onChange={(v) => setQuirk("effect", v)}
              readOnly={!isEditMode}
              placeholder="O que muda nas regras"
              emptyText="Sem efeito descrito."
            />
          </div>
        </div>
      )}
    </SectionCard>
  );
}
