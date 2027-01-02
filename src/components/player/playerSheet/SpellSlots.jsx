import React, { useState } from "react";
import { BookOpen, PenLine, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { categorySetter, spellOwnersInOrder } from "../../../libs/spellCategories";
import { spellSlots } from "../../../libs/spellSlots";
import { useTranslate } from "../../../translation/translate";
import SpellBookPicker, { bookSpellsFor, isMagisphereClass } from "../spells/SpellBookPicker";
import SpellDefaultModal from "../spells/SpellDefaultModal";

const BLANK = { spellType: "default", name: "", mp: 0, maxTargets: 1, targetDesc: "", duration: "", description: "", isOffensive: false, attr1: "insight", attr2: "will", showInPlayerSheet: true };

/**
 * As duas formas de ganhar um feitiço: do livro (`pick`) ou em branco (`create`). `owner`: classe ou categoria da ficha.
 * `ui` são as janelas, para pôr uma vez na tela.
 */
function useSpellAdder({ player, setPlayer }) {
  const { t } = useTranslate();
  const [picking, setPicking] = useState(null); // { owner, times }: `times`, quantos ainda cabem (só no "por aprender")
  const [draft, setDraft] = useState(null); // { owner, spell }
  const add = (owner, spell) =>
    categorySetter(setPlayer)((p) => ({ ...p, classes: p.classes.map((c) => (c.name === owner.name ? { ...c, spells: [...(c.spells || []), spell] } : c)) }));
  const create = (owner) => setDraft({ owner, spell: { ...BLANK, ...(isMagisphereClass(owner.name) && { isMagisphere: true }) } });
  const pick = (owner, times) => setPicking({ owner, times });
  const now = picking && spellOwnersInOrder(player).find((c) => c.name === picking.owner.name);
  const ui = (
    <>
      {picking && (
        <SpellBookPicker
          open
          onOpenChange={(v) => !v && setPicking(null)}
          className={picking.owner.name}
          anyList={!!picking.owner._category}
          owned={(now?.spells || []).map((s) => s.name)}
          onAdd={(s) => {
            add(picking.owner, { spellType: "default", name: t(s.name), mp: s.mp, maxTargets: s.maxTargets, targetDesc: t(s.targetDesc), duration: t(s.duration), description: t(s.description), isOffensive: s.isOffensive, attr1: s.attr1, attr2: s.attr2, isMagisphere: s.isMagisphere || false, showInPlayerSheet: true });
            if (picking.times) setPicking(picking.times > 1 ? { ...picking, times: picking.times - 1 } : null); // era a última vaga
          }}
        />
      )}
      {draft && (
        <SpellDefaultModal
          isEditMode
          open
          cls={draft.owner.name}
          spell={draft.spell}
          onClose={() => setDraft(null)}
          onSave={(_i, { index: _index, ...spell }) => {
            add(draft.owner, { ...spell, spellType: "default" });
            setDraft(null);
          }}
        />
      )}
    </>
  );
  return { pick, create, ui };
}

/** Quem pode receber um feitiço: classes que lançam feitiços (ou já têm algum) e as categorias do jogador. */
export const spellReceivers = (player) =>
  spellOwnersInOrder(player).filter((c) => c._category || c.benefits?.spellClasses?.includes("default") || (c.spells || []).some((s) => s?.spellType === "default"));

/** "Adicionar", no alto dos Feitiços: a qualquer momento, mesmo sem vaga pelo nível. */
export function AddSpell({ player, setPlayer }) {
  const { t } = useTranslate();
  const { pick, create, ui } = useSpellAdder({ player, setPlayer });
  const owners = spellReceivers(player);
  if (!owners.length) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="outline"><Plus /> Adicionar</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-h-(--radix-dropdown-menu-content-available-height) w-60 overflow-y-auto">
          {owners.map((c, i) => (
            <React.Fragment key={c.id || c.name}>
              {i > 0 && <DropdownMenuSeparator />}
              <DropdownMenuLabel>{t(c.name)}</DropdownMenuLabel>
              {bookSpellsFor(c.name, !!c._category).length > 0 && <DropdownMenuItem onSelect={() => pick(c)}><BookOpen /> Escolher do livro</DropdownMenuItem>}
              <DropdownMenuItem onSelect={() => create(c)}><PenLine /> Criar do zero</DropdownMenuItem>
            </React.Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {ui}
    </>
  );
}

/** O "+" de cada classe com feitiço por aprender, com a quantidade que falta. */
export default function SpellSlots({ player, setPlayer }) {
  const { t } = useTranslate();
  const { pick, create, ui } = useSpellAdder({ player, setPlayer });
  const slots = spellSlots(player);
  const open = (s) => (bookSpellsFor(s.name).length ? pick(s, s.left) : create(s));

  return (
    <>
      {slots.length > 0 && (
        <ul aria-label="Feitiços por aprender" className="tw m-0 flex list-none flex-wrap gap-3 rounded-2xl border border-dashed border-primary/50 bg-card p-3">
          {slots.map((s) => (
            <li key={s.name}>
              <button type="button" aria-haspopup="dialog" onClick={() => open(s)} className="group flex items-center gap-2.5 rounded-full pr-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="relative grid size-11 place-items-center rounded-full border border-dashed border-primary text-primary transition-[background-color,scale] group-hover:bg-primary/15 group-active:scale-95">
                  <Plus className="size-5" />
                  <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] font-bold leading-5 text-primary-foreground">{s.left}</span>
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{t(s.name)}</span>
                  <span className="block text-xs text-muted-foreground">{s.left === 1 ? "1 feitiço por aprender" : `${s.left} feitiços por aprender`}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {ui}
    </>
  );
}
