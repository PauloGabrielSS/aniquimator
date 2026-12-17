import React, { useState } from "react";
import { BookOpen, ShieldCheck, Sparkle, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import MarkdownField from "../../shell/MarkdownField";
import { SectionCard } from "./EditPlayerBasics";
import QuirkPicker from "./QuirkPicker";
import quirks from "../../../libs/quirks";
import { Stepper } from "../../npc/forms/NpcBasicsForm";

export default function EditPlayerQuirk({ player, setPlayer, isEditMode }) {
  const quirk = player.quirk || {};
  const setQuirk = (key, value) => setPlayer((p) => ({ ...p, quirk: { ...(p.quirk || {}), [key]: value } }));
  const [picking, setPicking] = useState(false);
  const book = quirks.find((q) => q.name === quirk.name);
  const pick = (q) =>
    setPlayer((p) => ({ ...p, quirk: { name: q.name, description: q.about, effect: q.effect, max: q.max || {} } }));
  // Afinidades fixas da peculiaridade que ainda não estão na ficha.
  const pendingAff =
    !!book &&
    (Object.entries(book.aff || {}).some(([k, v]) => (player.affinities || {})[k] !== v) ||
      (book.imm || []).some((k) => !(player.immunities || {})[k]));
  const applyAff = () =>
    setPlayer((p) => ({
      ...p,
      affinities: { ...(p.affinities || {}), ...(book.aff || {}) },
      immunities: { ...(p.immunities || {}), ...Object.fromEntries((book.imm || []).map((k) => [k, true])) },
    }));
  const hasAny = !!(quirk.name || quirk.description || quirk.effect);

  return (
    <SectionCard
      icon={Sparkle}
      title="Peculiaridade"
      subtitle="Regra opcional: um detalhe marcante que muda como o personagem joga"
      action={
        isEditMode && (
          <div className="flex items-center gap-1">
            <Button type="button" size="sm" onClick={() => setPicking(true)}>
              <BookOpen /> Escolher do livro
            </Button>
            {hasAny && <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => setPlayer((p) => ({ ...p, quirk: { name: "", description: "", effect: "" } }))}
          >
            <Trash2 /> Limpar
          </Button>}
          </div>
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
          {pendingAff && isEditMode && (
            <Button type="button" variant="outline" size="sm" onClick={applyAff}>
              <ShieldCheck /> Aplicar afinidades e imunidades na ficha
            </Button>
          )}
          {isEditMode && hasAny && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-muted-foreground">Aumento permanente</span>
              {[["hp", "PV"], ["mp", "PM"], ["ip", "PI"]].map(([k, label]) => (
                <span key={k} className="flex items-center gap-1.5 text-xs font-semibold">
                  {label}
                  <Stepper value={Number(quirk.max?.[k]) || 0} min={0} max={99} label={`${label} da peculiaridade`} onChange={(v) => setQuirk("max", { ...(quirk.max || {}), [k]: v })} />
                </span>
              ))}
            </div>
          )}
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
      <QuirkPicker open={picking} onOpenChange={setPicking} current={quirk.name} onPick={pick} />
    </SectionCard>
  );
}
