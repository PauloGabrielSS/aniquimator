import React, { useEffect, useMemo, useRef, useState } from "react";
import { Crosshair, Link2, Package, Search, SearchX, ShieldHalf, Shirt, Gem, Sword } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { search } from "@/components/shell/CommandPalette";
import { toast } from "@/components/shell/toast";
import { playSfx } from "@/lib/sfx";
import { jumpTo } from "@/lib/sheetJump";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { classColor } from "../../../libs/classIcons";
import { getEquipment, normalizeCustom } from "../../../libs/playerEquipment";
import { spellMp } from "../../../libs/spellCost";
import { SpellTile, spellTileColor } from "../../../libs/spellIcons";
import { symbolMeta } from "../../../libs/symbolSigils";
import { weaponIcon } from "../../../libs/weaponIcons";
import { allItems, applyEquip, isUnarmed } from "../equipment/EquipmentInventory";
import SymbolSigil from "../spells/SymbolSigil";
import { useAttackRoll } from "./EquipmentPanel";
import { SkillGlyph, skillInfo } from "./PlayerSkills";
import PotionShop, { POTIONS, PotionIcon } from "./PotionShop";
import { canPrepare } from "./SkillPrep";

const PER_SECTION = 6;
const GEAR = { weapon: ["Arma", Sword], custom: ["Arma personalizada", Sword], armor: ["Armadura", Shirt], shield: ["Escudo", ShieldHalf], accessory: ["Acessório", Gem], item: ["Item", Package] };
const visible = (s) => s && s.showInPlayerSheet !== false;

/**
 * Tudo o que dá para achar na ficha, já com o que o Enter faz: { key, section, label, hint, extra, color, art, act, run }.
 * `can`: a pessoa pode jogar com a ficha; `playing`: cadeado fechado (na edição, as abas são formulários e só dá para ir
 * até elas). `go(aba, pedido)` troca de aba e manda o pedido (lib/sheetJump.js).
 */
export function sheetIndex({ player, places, t, can, playing, go, roll, equip, drink }) {
  const has = new Set(places.map((o) => o.key));
  const use = can && playing;
  const out = [];
  const classes = player.classes || [];

  classes.forEach((c) => {
    const own = c.isHomebrew === undefined ? true : c.isHomebrew;
    const skills = (c.skills || []).filter((s) => s.currentLvl > 0).map((s) => ({ ...s, isHomebrew: own }));
    if (c.heroic?.name) skills.push({ skillName: c.heroic.name, description: c.heroic.description, heroic: true, isHomebrew: true });
    skills.forEach((s) => {
      const info = skillInfo(s, t);
      const ready = use && !s.heroic && canPrepare(s, info.desc);
      out.push({ key: `skill:${c.name}:${s.skillName}`, section: "Habilidades", label: info.name, hint: s.heroic ? `Heroica, ${t(c.name)}` : t(c.name), color: s.heroic ? "#d9a11c" : classColor(c.name), art: <SkillGlyph skill={s} className="size-5 !text-current" />, act: ready ? "Preparar" : "Ver", run: () => go("skills", { kind: "skill", name: s.skillName, cls: c.name, act: ready ? "prepare" : "open" }) });
    });
    (c.spells || []).forEach((s, i) => {
      if (!visible(s)) return;
      if (s.spellType === "default" || s.spellType === "gamble") {
        const name = s.spellType === "gamble" ? s.spellName || s.name || "Aposta" : t(s.name || s.spellName || "Feitiço");
        const cost = s.spellType === "gamble" ? Number(s.mp) || 0 : spellMp(s, player).mp;
        out.push({ key: `spell:${c.name}-${i}`, section: "Feitiços", label: name, hint: `${cost} PM, ${t(c.name)}`, color: spellTileColor(s), tile: s.spellType === "default" && <SpellTile spell={s} cls={s.isMagisphere ? "Tinkerer" : c.name} className="size-9 rounded-lg" glyph="size-5" />, act: use ? "Preparar" : "Ver", run: () => go("spells", { kind: "spell", id: `${c.name}-${i}`, act: use ? "prepare" : "open" }) });
      } else if (s.spellType === "symbol") {
        (s.symbols || []).forEach((x, j) => {
          const m = symbolMeta(x);
          const on = (s.active || []).filter((a) => a.name === x.name && (a.customName || "") === (x.customName || "")).map((a) => a.target);
          out.push({ key: `symbol:${c.name}-${i}-${j}`, section: "Símbolos", label: m.title, hint: on.length ? `Ativo em ${on.join(", ")}` : m.prefix, color: m.color, tile: <SymbolSigil meta={m} size={36} />, act: use ? "Preparar" : "Ver", run: () => go("symbols", use ? { kind: "symbol", name: x.name, customName: x.customName } : null) });
        });
      } else if (s.spellType === "arcanist" || s.spellType === "arcanist-rework") {
        out.push({ key: `arcanum:${c.name}-${i}`, section: "Arcanos", label: t(s.name || "Arcano"), hint: t(c.name), color: classColor("Arcanist"), place: "arcana", act: "Ver", run: () => go("arcana") });
      }
    });
  });

  // Armas em uso (com Escudos Gêmeos) rolam; o que está guardado equipa; itens comuns abrem na mochila.
  getEquipment(player).weapons.forEach((w) => {
    const Icon = weaponIcon(w.icon) || (w.melee ? Sword : Crosshair);
    out.push({ key: `attack:${w.key}`, section: "Equipamentos", label: t(w.name), hint: "Arma em uso", art: <Icon className="size-5" />, act: use ? "Preparar" : "Ver", run: () => (use ? roll(w) : go("gear")) });
  });
  allItems(player).forEach((e) => {
    const hand = e.kind === "weapon" || e.kind === "custom";
    if ((e.item.isEquipped && hand) || isUnarmed(e)) return;
    const [kind, Icon] = GEAR[e.kind];
    const label = t(e.kind === "custom" ? normalizeCustom(e.item).name : e.item.name || "") || kind;
    const wear = use && e.kind !== "item" && !e.item.isEquipped;
    out.push({ key: `gear:${e.key}`, section: "Equipamentos", label, hint: e.item.isEquipped ? `${kind} em uso` : e.kind === "item" ? `Item, ×${e.item.quantity ?? 1}` : `${kind} na mochila`, art: <Icon className="size-5" />, act: wear ? "Equipar" : "Ver", run: () => (wear ? equip(e, label) : go("gear", e.item.isEquipped ? null : { kind: "item", name: e.item.name || "" })) });
  });
  if (use) POTIONS.forEach((p) => out.push({ key: `potion:${p.id}`, section: "Poções", label: p.name, hint: `${p.cost} PI. ${p.effect}`, extra: "pocao", color: p.color, art: <PotionIcon color={p.color} className="size-6" />, act: "Preparar", run: () => drink(p.id) }));

  (player.notes || []).forEach((n, i) => out.push({ key: `note:${i}`, section: "Notas", label: n.name || "Sem título", hint: String(n.description || "").replace(/[#*_>`]/g, "").slice(0, 90), place: "notes", act: "Abrir", run: () => go("notes", { kind: "note", index: i }) }));
  (player.info?.bonds || []).forEach((b, i) => b?.name && out.push({ key: `bond:${i}`, section: "Laços", label: b.name, hint: "Laço", art: <Link2 className="size-5" />, act: "Ver", run: () => go("info") }));
  places.forEach((o) => out.push({ key: `place:${o.key}`, section: "Abas", label: o.label, color: o.color, place: o.key, act: "Ir", run: () => go(o.key) }));
  // O que mora numa aba que a ficha não mostra agora vai para Habilidades.
  return out.map((x) => (x.place && !has.has(x.place) ? { ...x, place: null } : x));
}

function Results({ items, places, onClose }) {
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const list = useRef(null);
  const found = useMemo(() => {
    if (!text.trim()) return [...items.filter((x) => x.key.startsWith("attack:")), ...items.filter((x) => x.section === "Poções"), ...items.filter((x) => x.section === "Abas")];
    const hits = search(items, text);
    return [...new Set(hits.map((x) => x.section))].flatMap((s) => hits.filter((x) => x.section === s).slice(0, PER_SECTION));
  }, [items, text]);
  const current = Math.min(at, found.length - 1);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" });
  }, [current, text]);
  const pick = (it) => {
    if (!it) return;
    onClose();
    it.run();
  };
  const onKeyDown = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && found.length) {
      e.preventDefault();
      setAt((current + step + found.length) % found.length);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      pick(found[current]);
    }
  };
  return (
    <>
      <div className="flex items-center gap-2.5 border-b px-4">
        <Search className="size-[18px] shrink-0 text-muted-foreground" />
        <input autoFocus value={text} onChange={(e) => (setText(e.target.value), setAt(0))} onKeyDown={onKeyDown} role="combobox" aria-expanded="true" aria-controls="aq-sheet-search" aria-activedescendant={found.length ? `aq-sheet-search-${current}` : undefined} aria-label="Buscar na ficha" placeholder="Habilidade, feitiço, item, nota…" autoComplete="off" spellCheck={false} className="h-[52px] min-w-0 flex-1 border-0 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground" />
        <button type="button" onClick={onClose} className="shrink-0 rounded border bg-muted px-1.5 py-0.5 text-[0.6875rem] font-medium text-muted-foreground hover:text-foreground">Esc</button>
      </div>
      <div ref={list} id="aq-sheet-search" role="listbox" aria-label="Resultados" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        {found.map((it, i) => {
          const on = i === current;
          const PlaceIcon = it.place && places.find((o) => o.key === it.place)?.icon;
          return (
            <React.Fragment key={it.key}>
              {found[i - 1]?.section !== it.section && <p role="presentation" className="m-0 px-2.5 pb-1 pt-2.5 text-xs font-semibold text-muted-foreground">{it.section}</p>}
              <div
                id={`aq-sheet-search-${i}`}
                role="option"
                aria-selected={on}
                onPointerMove={() => !on && setAt(i)}
                onClick={() => pick(it)}
                style={{ "--cc": it.color || "var(--primary)" }}
                className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1.5", on && "bg-[color-mix(in_oklab,var(--cc)_20%,transparent)]")}
              >
                {it.tile || (
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--cc)_20%,var(--card))] text-[color-mix(in_oklab,var(--cc)_82%,black)] dark:bg-[color-mix(in_oklab,var(--cc)_36%,var(--card))] dark:text-[color-mix(in_oklab,var(--cc)_52%,white)]">
                    {it.art || (PlaceIcon ? <PlaceIcon className="size-5" /> : <Search className="size-4" />)}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{it.label}</span>
                  {it.hint && <span className="block truncate text-xs text-muted-foreground">{it.hint}</span>}
                </span>
                <span className={cn("shrink-0 text-[0.8125rem] font-semibold", on ? "text-foreground" : "text-muted-foreground")}>{it.act}</span>
              </div>
            </React.Fragment>
          );
        })}
        {!found.length && (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-muted-foreground">
            <SearchX className="size-6" />
            Nada na ficha com “{text.trim()}”.
          </div>
        )}
      </div>
    </>
  );
}

/** Busca da ficha inteira (PC): lupa na fila das abas ou a tecla /. Escolher já prepara, rola, equipa ou abre. */
export default function SheetSearch({ open, onOpenChange, player, setPlayer, places, onPlace, can, locked }) {
  const { t } = useTranslate();
  const eq = useMemo(() => getEquipment(player), [player]);
  const { doRoll, dialog } = useAttackRoll(player, setPlayer, can, eq);
  const [ask, setAsk] = useState(null); // poção pedida
  const go = (key, jump) => {
    if (jump && (!can || locked || jump.kind === "note" || jump.kind === "item")) jumpTo(jump);
    onPlace(key);
  };
  const equip = (entry, label) => {
    const { swapped } = applyEquip(player, entry, true);
    playSfx("equip");
    setPlayer((p) => applyEquip(p, entry, true).next);
    toast.success(`${label} equipado${swapped.length ? `. Guardado: ${swapped.filter(Boolean).map((n) => t(n)).join(", ")}` : ""}`);
  };
  const items = open ? sheetIndex({ player, places, t, can, playing: !can || locked, go, roll: doRoll, equip, drink: (id) => setAsk({ id }) }) : [];
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent showCloseButton={false} className="tw flex h-[min(70vh,34rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
          <DialogTitle className="sr-only">Buscar na ficha</DialogTitle>
          <DialogDescription className="sr-only">Digite um nome e escolha com as setas e Enter.</DialogDescription>
          <Results items={items} places={places} onClose={() => onOpenChange(false)} />
        </DialogContent>
      </Dialog>
      {dialog}
      {can && <PotionShop player={player} setPlayer={setPlayer} only={[]} ask={ask} />}
    </>
  );
}
