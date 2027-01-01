import React from "react";
import { removeAt } from "@/lib/undoRemove";
import { AnimatePresence, motion } from "motion/react";
import { Link2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { SectionCard } from "./EditPlayerBasics";
import ImagePicker from "../../shell/ImagePicker";
import BondNameInput, { useBondSuggestions } from "./BondNameInput";
import { SPRING } from "@/lib/motion";

export const MAX_BONDS = 6;

/** Os três pares de sentimentos de um Laço: no máximo um de cada par. */
export const BOND_AXES = [
  {
    positive: { key: "admiration", label: "Admiração" },
    negative: { key: "inferiority", label: "Inferioridade" },
  },
  {
    positive: { key: "loyality", label: "Lealdade" },
    negative: { key: "mistrust", label: "Desconfiança" },
  },
  {
    positive: { key: "affection", label: "Afeição" },
    negative: { key: "hatred", label: "Ódio" },
  },
];

export const bondStrength = (bond) =>
  BOND_AXES.reduce((n, a) => n + (bond[a.positive.key] || bond[a.negative.key] ? 1 : 0), 0);

export const EMPTY_BOND = {
  name: "",
  admiration: false,
  loyality: false,
  affection: false,
  inferiority: false,
  mistrust: false,
  hatred: false,
};

export function AxisPicker({ axis, bond, onPick, disabled }) {
  const value = bond[axis.positive.key] ? "positive" : bond[axis.negative.key] ? "negative" : "none";
  const options = [
    { id: "positive", label: axis.positive.label, tone: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40" },
    { id: "none", label: "—", tone: "bg-background text-muted-foreground border-border" },
    { id: "negative", label: axis.negative.label, tone: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40" },
  ];
  return (
    <div
      role="radiogroup"
      aria-label={`${axis.positive.label} ou ${axis.negative.label}`}
      className="grid grid-cols-[1fr_2.25rem_1fr] gap-1 rounded-xl bg-muted/60 p-1"
    >
      {options.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.id === "none" ? "Nenhum" : o.label}
            disabled={disabled}
            onClick={() => onPick(o.id === value ? "none" : o.id)}
            className={cn(
              "relative min-w-0 truncate rounded-lg border px-2 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
              active ? o.tone : "border-transparent text-muted-foreground",
              !active && !disabled && "hover:bg-background/70 hover:text-foreground",
              disabled && !active && "opacity-50"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function StrengthDots({ value }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="flex shrink-0 cursor-help items-center gap-1.5 rounded-full border px-2 py-1 text-xs font-semibold">
          <span className="flex gap-0.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className={cn("size-1.5 rounded-full transition-colors", i < value ? "bg-primary" : "bg-muted-foreground/25")} />
            ))}
          </span>
          Força {value}
        </span>
      </TooltipTrigger>
      <TooltipContent>Força do laço = quantos sentimentos ele tem (0 a 3). Bônus ao invocá-lo.</TooltipContent>
    </Tooltip>
  );
}

export default function EditPlayerBonds({ player, setPlayer, isEditMode }) {
  const bonds = player.info?.bonds || [];
  const suggestions = useBondSuggestions(player);

  const updateBond = (index, patch) =>
    setPlayer((p) => ({
      ...p,
      info: { ...p.info, bonds: (p.info.bonds || []).map((b, i) => (i === index ? { ...b, ...patch } : b)) },
    }));

  const pick = (index, axis, choice) =>
    updateBond(index, {
      [axis.positive.key]: choice === "positive",
      [axis.negative.key]: choice === "negative",
    });

  const addBond = () =>
    setPlayer((p) => {
      const list = p.info.bonds || [];
      if (list.length >= MAX_BONDS) return p;
      return { ...p, info: { ...p.info, bonds: [...list, { ...EMPTY_BOND }] } };
    });

  const removeBond = (index) =>
    removeAt(setPlayer, ["info", "bonds"], index, player.info?.bonds?.[index]?.name || "laço");

  return (
    <SectionCard
      icon={Link2}
      title="Laços"
      subtitle={`${bonds.length}/${MAX_BONDS} · escolha até um sentimento de cada par`}
      action={
        isEditMode && (
          <Button type="button" variant="outline" size="sm" onClick={addBond} disabled={bonds.length >= MAX_BONDS}>
            <Plus /> Novo laço
          </Button>
        )
      }
    >
      {bonds.length === 0 ? (
        <div className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          Nenhum laço ainda. Laços ligam seu personagem a pessoas, grupos ou ideais.
          {isEditMode && (
            <div className="mt-3">
              <Button type="button" size="sm" onClick={addBond}>
                <Plus /> Criar primeiro laço
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <AnimatePresence initial={false}>
            {bonds.map((bond, index) => (
              <motion.div
                key={index}
                layout
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                transition={{ ...SPRING }}
                className="flex flex-col gap-3 rounded-xl border bg-background/40 p-3"
              >
                <div className="flex items-center gap-2">
                  <BondNameInput
                    value={bond.name || ""}
                    readOnly={!isEditMode}
                    suggestions={suggestions}
                    onChange={(name) => updateBond(index, { name })}
                    onPick={(s) => updateBond(index, { name: s.name.slice(0, 50), ...(s.img ? { image: s.img } : {}) })}
                  />
                  <StrengthDots value={bondStrength(bond)} />
                  {isEditMode && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Remover laço"
                      onClick={() => removeBond(index)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
                <div className="space-y-1.5">
                  {BOND_AXES.map((axis) => (
                    <AxisPicker
                      key={axis.positive.key}
                      axis={axis}
                      bond={bond}
                      disabled={!isEditMode}
                      onPick={(choice) => pick(index, axis, choice)}
                    />
                  ))}
                </div>
                {/* O mesmo do painel do Laço na ficha: descrição rápida (até 400) e imagem. */}
                {isEditMode ? (
                  <div className="grid gap-3">
                    <label className="block min-w-0">
                      <span className="mb-1 flex justify-between text-xs font-semibold text-muted-foreground">
                        Descrição rápida <span className="font-normal tabular-nums">{(bond.note || "").length}/400</span>
                      </span>
                      <textarea
                        value={bond.note || ""}
                        onChange={(e) => updateBond(index, { note: e.target.value.slice(0, 400) })}
                        rows={3}
                        placeholder="Quem é, como vocês se conheceram, o que pesa nesse laço…"
                        className="w-full resize-y rounded-lg border bg-background px-3 py-2 font-sans text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <div className="min-w-0">
                      <span className="mb-1 block text-xs font-semibold text-muted-foreground">Imagem</span>
                      <ImagePicker preset="bond" compact value={bond.image || ""} onChange={(v) => updateBond(index, { image: v || "" })} />
                    </div>
                  </div>
                ) : (
                  (bond.note || bond.image) && (
                    <div className="flex items-start gap-3">
                      {bond.image && <img src={bond.image} alt="" className="size-14 shrink-0 rounded-lg object-cover" />}
                      {bond.note && <p className="m-0 whitespace-pre-wrap text-sm text-foreground/90">{bond.note}</p>}
                    </div>
                  )
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </SectionCard>
  );
}
