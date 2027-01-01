import React, { useState } from "react";
import { Plus } from "lucide-react";
import { spellSlots } from "../../../libs/spellSlots";
import { useTranslate } from "../../../translation/translate";
import SpellBookPicker, { bookSpellsFor } from "../spells/SpellBookPicker";
import SpellDefaultModal from "../spells/SpellDefaultModal";

const BLANK = { spellType: "default", name: "", mp: 0, maxTargets: 1, targetDesc: "", duration: "", description: "", isOffensive: false, attr1: "insight", attr2: "will", showInPlayerSheet: true };

/** O "+" de cada classe com feitiço por aprender, com a quantidade que falta. */
export default function SpellSlots({ player, setPlayer }) {
  const { t } = useTranslate();
  const [picking, setPicking] = useState(null); // nome da classe
  const [draft, setDraft] = useState(null); // classe sem lista no livro: { cls, spell }
  const slots = spellSlots(player);
  const open = (name) => (bookSpellsFor(name).length ? setPicking(name) : setDraft({ cls: name, spell: { ...BLANK } }));
  const add = (name, spell) => setPlayer((p) => ({ ...p, classes: p.classes.map((c) => (c.name === name ? { ...c, spells: [...(c.spells || []), spell] } : c)) }));
  const left = slots.find((s) => s.name === picking)?.left;

  return (
    <>
      {slots.length > 0 && (
        <ul aria-label="Feitiços por aprender" className="tw m-0 flex list-none flex-wrap gap-3 rounded-2xl border border-dashed border-primary/50 bg-card p-3">
          {slots.map((s) => (
            <li key={s.name}>
              <button type="button" aria-haspopup="dialog" onClick={() => open(s.name)} className="group flex items-center gap-2.5 rounded-full pr-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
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
      {picking && (
        <SpellBookPicker
          open
          onOpenChange={(v) => !v && setPicking(null)}
          className={picking}
          owned={(player.classes.find((c) => c.name === picking)?.spells || []).map((s) => s.name)}
          onAdd={(s) => {
            add(picking, { spellType: "default", name: t(s.name), mp: s.mp, maxTargets: s.maxTargets, targetDesc: t(s.targetDesc), duration: t(s.duration), description: t(s.description), isOffensive: s.isOffensive, attr1: s.attr1, attr2: s.attr2, isMagisphere: s.isMagisphere || false, showInPlayerSheet: true });
            if (left <= 1) setPicking(null); // era a última vaga
          }}
        />
      )}
      {draft && (
        <SpellDefaultModal
          isEditMode
          open
          cls={draft.cls}
          spell={draft.spell}
          onClose={() => setDraft(null)}
          onSave={(_i, spell) => {
            add(draft.cls, { ...spell, spellType: "default" });
            setDraft(null);
          }}
        />
      )}
    </>
  );
}
