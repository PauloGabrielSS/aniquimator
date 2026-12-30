import React, { useMemo, useState } from "react";
import { ChefHat, Info } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SectionCard } from "../informations/EditPlayerBasics";
import { useTranslate } from "../../../translation/translate";
import DishBadge from "../spells/DishBadge";
import CookIsland from "./CookIsland";
import { effectWithChoices } from "../../../libs/gourmetCookingData";

const cap = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : "");

/** Livro de receitas do Gourmet na ficha: as iguarias já descobertas e a despensa. */
export default function PlayerGourmet({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [open, setOpen] = useState(null); // { spell, effect }
  const [cooking, setCooking] = useState(null); // feitiço em preparo: "classe|posição"
  const can = isEditMode && !!setPlayer;

  const books = useMemo(
    () =>
      (player?.classes || [])
        .flatMap((c) => (c.spells || []).map((s, idx) => ({ ...s, className: c.name, _idx: idx })))
        .filter((s) => s && s.spellType === "cooking" && s.showInPlayerSheet !== false)
        .sort((a, b) => (a.spellName || "").localeCompare(b.spellName || "")),
    [player]
  );
  if (!books.length) return null;

  const effectsOf = (s) => {
    const ce = s.cookbookEffects;
    if (!ce) return [];
    if (Array.isArray(ce)) return ce;
    return Object.entries(ce).map(([key, d]) => ({ ...d, key, tasteCombination: d.taste1 && d.taste2 ? `${cap(d.taste1)} + ${cap(d.taste2)}` : key.split("_").map(cap).join(" + ") }));
  };

  const update = (s) => (patch) =>
    setPlayer((p) => ({ ...p, classes: p.classes.map((c) => (c.name === s.className ? { ...c, spells: c.spells.map((x, i) => (i === s._idx ? { ...x, ...patch } : x)) } : c)) }));

  return (
    <div className="tw mt-3">
      <SectionCard icon={ChefHat} title={t("Gourmet")} subtitle="Iguarias descobertas e ingredientes na despensa">
        <div className="flex flex-col gap-4">
          {books.map((s, i) => {
            const effects = effectsOf(s);
            const pantry = (s.ingredientInventory || []).filter((x) => x.quantity > 0);
            return (
              <div key={i} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="m-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{s.spellName || t("Gourmet")} · {t(s.className)}</p>
                  {can && (
                    <Button size="sm" variant={cooking === `${s.className}|${s._idx}` ? "secondary" : "default"} disabled={pantry.reduce((n, x) => n + x.quantity, 0) < 2 && cooking == null} title={pantry.length ? undefined : "A despensa está vazia"} onClick={() => setCooking(cooking === `${s.className}|${s._idx}` ? null : `${s.className}|${s._idx}`)}>
                      <ChefHat /> {cooking === `${s.className}|${s._idx}` ? "Fechar" : "Preparar iguaria"}
                    </Button>
                  )}
                </div>
                {can && cooking === `${s.className}|${s._idx}` && <CookIsland spell={s} player={player} setPlayer={setPlayer} update={update(s)} onClose={() => setCooking(null)} t={t} />}
                {effects.length ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {effects.map((e, j) => (
                      <button key={e.key || j} type="button" onClick={() => setOpen({ spell: s, effect: e })} className="flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3 py-2 text-left hover:bg-accent/60">
                        <DishBadge name={e.tasteCombination} className="size-9" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{e.tasteCombination || t("gourmet_delicacy")}</span>
                        <Info className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="m-0 text-sm italic text-muted-foreground">{t("gourmet_combination_no_defined")}</p>
                )}
                {pantry.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-muted-foreground">{t("gourmet_ingredient_inventory")}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {pantry.map((x, k) => (
                        <span key={k} className="inline-flex items-center gap-1 rounded-full border bg-muted/50 px-2 py-0.5 text-xs">
                          <b className="tabular-nums">{x.quantity}×</b> {x.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SectionCard>
      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="tw sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><DishBadge name={open?.effect?.tasteCombination} /> {open?.effect?.tasteCombination || t("gourmet_delicacy")}</DialogTitle>
            <DialogDescription>{open?.spell?.spellName}</DialogDescription>
          </DialogHeader>
          <div className="text-sm leading-relaxed">
            {open && <ReactMarkdown components={{ p: (props) => <p className="my-1" {...props} /> }}>{effectWithChoices(open.effect, t)}</ReactMarkdown>}
          </div>
          <DialogFooter>
            <Button onClick={() => setOpen(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
