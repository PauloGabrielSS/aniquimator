import React, { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Coins, Crosshair, Gem, Search, ShieldHalf, Shirt, Sparkles, Sword, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import MarkdownField, { Markdown } from "../../shell/MarkdownField";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import weapons from "../../../libs/weapons";
import armorList from "../../../libs/armor";
import { useBooks } from "../../../libs/tableBooks";
import { isReworkBase } from "../../../libs/playtest";
import shieldList from "../../../libs/shields";
import weaponCategories from "../../../libs/weaponCategories";
import weaponQualities from "../../../routes/equip/weapons/qualities";
import armorQualities from "../../../routes/equip/ArmorShield/qualities";
import accessoryQualities from "../../../routes/equip/Accessories/qualities";
import { DAMAGE_TYPES } from "../../../libs/damageTypes";
import { Stepper } from "../../npc/forms/NpcBasicsForm";

const ATTRS = [
  ["dexterity", "DES"],
  ["insight", "AST"],
  ["might", "VIG"],
  ["will", "VON"],
];
const attrLabel = (k) => ATTRS.find((a) => a[0] === k)?.[1] || k;
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);
const num = (v) => parseInt(v, 10) || 0;

const META = {
  weapon: { icon: Sword, title: "arma", bases: weapons, qualities: weaponQualities },
  armor: { icon: Shirt, title: "armadura", bases: armorList, qualities: armorQualities },
  shield: { icon: ShieldHalf, title: "escudo", bases: shieldList, qualities: armorQualities },
  accessory: { icon: Gem, title: "acessório", bases: null, qualities: accessoryQualities },
};

/* ---------- peças de formulário ---------- */

export function Section({ title, hint, children, className, right }) {
  return (
    <section className={cn("min-w-0 space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">{title}</h4>
        {right}
      </div>
      {hint && <p className="-mt-1 text-xs text-muted-foreground">{hint}</p>}
      {children}
    </section>
  );
}

export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cn("inline-flex rounded-lg border bg-muted/40 p-0.5", className)} role="radiogroup">
      {options.map(([v, label]) => (
        <button
          key={String(v)}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
            value === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-sm", checked && "border-primary/50 bg-primary/5", disabled && "pointer-events-none opacity-50")}>
      <Switch checked={!!checked} onCheckedChange={onChange} disabled={disabled} className="mt-0.5" />
      <span className="min-w-0">
        <span className="font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

/** Lista de bases com busca, agrupada por categoria. */
function BasePicker({ kind, bases, value, onPick, t }) {
  const [q, setQ] = useState("");
  const qq = q.trim().toLowerCase();
  const shown = bases.filter((b) => !qq || t(b.name).toLowerCase().includes(qq) || t(b.category || "").toLowerCase().includes(qq));
  const groups = kind === "weapon" ? [...new Set(shown.map((b) => b.category))] : [null];
  return (
    <div className="space-y-2">
      {bases.length > 6 && (
        <label className="relative block">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar base" className="h-8 pl-8 text-sm" />
        </label>
      )}
      <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
        {groups.map((g) => (
          <div key={g || "all"} className="space-y-1">
            {g && <p className="text-[0.625rem] font-bold uppercase tracking-wide text-muted-foreground">{t(g)}</p>}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-1.5">
              {shown
                .filter((b) => !g || b.category === g)
                .map((b) => {
                  const on = value?.name === b.name;
                  return (
                    <button
                      key={b.name}
                      type="button"
                      onClick={() => onPick(b)}
                      className={cn("flex min-w-0 flex-col items-start rounded-lg border px-2.5 py-1.5 text-left transition-colors", on ? "border-primary bg-primary/10" : "hover:bg-muted")}
                    >
                      <span className="flex w-full items-center gap-1 truncate text-sm font-semibold">
                        {on && <Check className="size-3.5 shrink-0 text-primary" />}
                        <span className="truncate">{t(b.name)}</span>
                      </span>
                      <span className="text-[0.6875rem] text-muted-foreground">
                        {kind === "weapon"
                          ? `${b.prec ? `+${b.prec} prec · ` : ""}RA+${b.damage} · ${b.hands === 2 ? "2 mãos" : "1 mão"}`
                          : `DEF ${kind === "armor" && !b.martial ? `DES+${b.def}` : b.def} · DEF M ${kind === "armor" && !b.martial ? `AST+${b.mdef}` : b.mdef}`}
                        {` · ${b.cost} z`}
                        {b.martial ? " · Marcial" : ""}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
        {!shown.length && <p className="py-3 text-center text-xs text-muted-foreground">Nada encontrado.</p>}
      </div>
    </div>
  );
}

/** Qualidade: modelos prontos do livro (agrupados) ou texto próprio. */
export function QualityField({ list, selected, quality, cost, onPick, onText, onCost }) {
  const cats = [...new Set(list.map((q) => q.category))];
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
        <select
          value={selected || ""}
          onChange={(e) => {
            const q = list.find((x) => x.name === e.target.value);
            onPick(q || null);
          }}
          className="h-9 w-full min-w-0 rounded-md border bg-background px-2 text-sm outline-none focus:border-primary"
        >
          <option value="">Sem modelo (escrever)</option>
          {cats.map((c) => (
            <optgroup key={c} label={c}>
              {list
                .filter((q) => q.category === c)
                .map((q) => (
                  <option key={q.name} value={q.name}>
                    {q.name} · {q.cost} z
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <label className="relative">
          <Coins className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-amber-500" />
          <Input type="number" min={0} value={cost} onChange={(e) => onCost(e.target.value)} className="h-9 pl-7 text-sm" aria-label="Custo da qualidade" />
        </label>
      </div>
      <MarkdownField value={quality} onChange={onText} minRows={2} maxLength={1500} brackets placeholder="Efeito da qualidade (opcional)" />
    </div>
  );
}

export function ModGrid({ mods, set, keys }) {
  const LABEL = {
    precModifier: "Precisão",
    damageModifier: "Dano",
    defModifier: "DEF",
    mDefModifier: "DEF M",
    initModifier: "Iniciativa",
    magicModifier: "Magia",
    damageMeleeModifier: "Dano corpo a corpo",
    damageRangedModifier: "Dano à distância",
    hpModifier: "PV máximos",
    mpModifier: "PM máximos",
    ipModifier: "PI máximos",
  };
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2">
      {keys.map((k) => (
        <label key={k} className="grid min-w-0 gap-1 text-xs font-medium text-muted-foreground">
          {LABEL[k]}
          <Stepper value={num(mods[k])} onChange={(v) => set(k, v)} label={LABEL[k]} className={cn(num(mods[k]) > 0 && "border-emerald-500/60", num(mods[k]) < 0 && "border-rose-500/60")} />
        </label>
      ))}
    </div>
  );
}

/* ---------- cálculo (igual ao das janelas antigas) ---------- */

function weaponCalc(f) {
  const { base } = f;
  let cost = base.cost;
  if (f.type !== "physical") cost += 100;
  if ((base.att1 !== f.att1 || base.att2 !== f.att2) && f.att1 === f.att2) cost += 50;
  if (!f.rework && f.damageBonus) cost += 200;
  if (!f.rework && base.prec !== 1 && f.precBonus) cost += 100;
  else if (f.rework && base.prec <= 1 && f.precBonus) cost += 100;
  cost += num(f.qualityCost);

  const totalBonus = Math.floor(cost / 1000) * 2;
  let damage = base.damage;
  if (base.hands === 1 && f.hands === 2) damage += 4;
  if (base.hands === 2 && f.hands === 1) damage -= 4;
  if (!f.rework && f.damageBonus) damage += 4;
  if (f.rework && f.damageReworkBonus) damage += totalBonus;
  damage += num(f.damageModifier);

  let prec = base.prec;
  if (!f.rework && prec !== 1 && f.precBonus) prec = 1;
  if (f.rework && prec === 1 && f.precBonus) prec = 2;
  else if (f.rework && prec === 0 && f.precBonus) prec = 1;
  prec += num(f.precModifier);
  return { cost, damage, prec, totalBonus };
}

const MOD_KEYS = ["defModifier", "mDefModifier", "initModifier", "magicModifier", "precModifier", "damageMeleeModifier", "damageRangedModifier"];
/** Só em acessórios: valem enquanto ele está equipado. */
const MAX_KEYS = ["hpModifier", "mpModifier", "ipModifier"];
const ACCESSORY_KEYS = [...MAX_KEYS, ...MOD_KEYS];

function initialState(kind, item, t) {
  const bases = META[kind].bases;
  const base = item?.base || bases?.[0] || null;
  const mods = {};
  [...ACCESSORY_KEYS, "damageModifier"].forEach((k) => (mods[k] = num(item?.[k])));
  return {
    base,
    name: item?.name ?? (base ? t(base.name) : ""),
    category: item?.category || base?.category || "",
    type: item?.type || base?.type || "physical",
    hands: item?.hands || base?.hands || 1,
    att1: item?.att1 || base?.att1 || "dexterity",
    att2: item?.att2 || base?.att2 || "dexterity",
    martial: item?.martial ?? base?.martial ?? false,
    init: item?.init ?? base?.init ?? 0,
    damageBonus: !!item?.damageBonus,
    damageReworkBonus: !!item?.damageReworkBonus,
    precBonus: !!item?.precBonus,
    rework: !!item?.rework,
    quality: item?.quality || "",
    qualityCost: item?.qualityCost || 0,
    selectedQuality: item?.selectedQuality || "",
    isEquipped: !!item?.isEquipped,
    ...mods,
  };
}

/**
 * Janela única para criar/editar armas, armaduras, escudos e acessórios.
 * Mantém os mesmos campos salvos pelas janelas antigas.
 */
export default function GearEditor({ kind, open, item, preset, onClose, onSave, onDelete, playtest: wanted = false }) {
  const playtest = useBooks()("playtest") && wanted;
  // Quem já tem a peça com as regras revisadas continua podendo desligá-las.
  const showRework = playtest || !!item?.rework;
  const { t } = useTranslate();
  const meta = META[kind] || META.weapon;
  const [f, setF] = useState(() => initialState(kind, item, t));
  const [showMods, setShowMods] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const editing = !!item;

  useEffect(() => {
    if (!open) return;
    const s = { ...initialState(kind, item, t), ...(item ? {} : preset) };
    setF(s);
    setShowMods([...ACCESSORY_KEYS, "damageModifier"].some((k) => num(s[k]) !== 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, kind, item]);

  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const pickBase = (b) =>
    setF((s) => ({
      ...s,
      base: b,
      name: t(b.name),
      // Armas improvisadas já vêm com o aviso de que quebram.
      ...(b.note ? { quality: b.note } : s.base?.note && s.quality === s.base.note ? { quality: "" } : {}),
      category: b.category || s.category,
      ...(kind === "weapon"
        ? { type: b.type, hands: b.hands, att1: b.att1, att2: b.att2, martial: b.martial, damageBonus: false, damageReworkBonus: false, precBonus: false }
        : { martial: b.martial, init: b.init ?? 0 }),
    }));

  const w = kind === "weapon" && f.base ? weaponCalc(f) : null;
  const cost = kind === "weapon" ? w.cost : kind === "accessory" ? num(f.qualityCost) : (f.base?.cost || 0) + num(f.qualityCost);
  const Icon = kind === "weapon" && f.base?.melee === false ? Crosshair : meta.icon;

  const save = () => {
    const mods = {};
    MOD_KEYS.forEach((k) => (mods[k] = num(f[k])));
    const common = { name: f.name.trim() || (f.base ? t(f.base.name) : "Acessório"), quality: f.quality, qualityCost: f.qualityCost, selectedQuality: f.selectedQuality, cost };
    let out;
    if (kind === "weapon") {
      out = {
        ...common,
        base: f.base,
        category: f.category,
        melee: f.base.melee || false,
        ranged: f.base.ranged || false,
        type: f.type,
        hands: f.hands,
        att1: f.att1,
        att2: f.att2,
        martial: f.martial,
        damageBonus: f.damageBonus,
        damageReworkBonus: f.damageReworkBonus,
        precBonus: f.precBonus,
        rework: f.rework,
        totalBonus: w.totalBonus,
        damage: w.damage,
        prec: w.prec,
        damageModifier: num(f.damageModifier),
        precModifier: num(f.precModifier),
        defModifier: num(f.defModifier),
        mDefModifier: num(f.mDefModifier),
        isEquipped: (item?.hands || weapons[0].hands) !== f.hands || (item?.martial || false) !== f.martial ? false : f.isEquipped,
      };
    } else if (kind === "armor" || kind === "shield") {
      out = {
        ...common,
        ...mods,
        base: f.base,
        martial: f.martial,
        init: f.init,
        rework: f.rework,
        category: kind === "armor" ? "Armor" : "Shield",
        def: f.base.def,
        mdef: f.base.mdef,
        isEquipped: item && f.martial !== item.martial ? false : f.isEquipped,
      };
    } else {
      MAX_KEYS.forEach((k) => (mods[k] = num(f[k])));
      out = { ...common, ...mods, isEquipped: f.isEquipped };
    }
    onSave(out);
  };

  const preview = (
    <div className="space-y-3 rounded-2xl border bg-gradient-to-b from-primary/10 to-transparent p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-base font-bold leading-tight">{f.name || (f.base ? t(f.base.name) : "Sem nome")}</p>
          <p className="text-xs text-muted-foreground">
            {kind === "weapon" ? t(f.category) : kind === "armor" ? "Armadura" : kind === "shield" ? "Escudo" : "Acessório"}
            {f.martial ? " · Marcial" : ""}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5 text-center">
        {kind === "weapon" && (
          <>
            <Big label="Precisão" value={`${attrLabel(f.att1)}+${attrLabel(f.att2)}`} sub={w.prec ? signed(w.prec) : ""} />
            <Big label="Dano" value={`RA ${signed(w.damage)}`} sub={DAMAGE_TYPES.find((d) => d.key === f.type)?.label} color={DAMAGE_TYPES.find((d) => d.key === f.type)?.color} />
            <Big label="Mãos" value={f.hands === 2 ? "Duas" : "Uma"} />
            <Big label="Alcance" value={f.base?.melee === false ? "Distância" : "Corpo a corpo"} />
          </>
        )}
        {(kind === "armor" || kind === "shield") && f.base && (
          <>
            <Big
              label="DEF"
              value={kind === "armor" && !f.martial ? `DES${signed(f.base.def + num(f.defModifier))}` : `${kind === "shield" ? "+" : ""}${f.base.def + num(f.defModifier)}`}
            />
            <Big
              label="DEF M"
              value={kind === "armor" && !f.martial ? `AST${signed(f.base.mdef + num(f.mDefModifier))}` : `${kind === "shield" ? "+" : ""}${f.base.mdef + num(f.mDefModifier)}`}
            />
            <Big label="Iniciativa" value={signed((f.init || 0) + num(f.initModifier))} />
            <Big label="Base" value={t(f.base.name)} small />
          </>
        )}
        {kind === "accessory" &&
          ACCESSORY_KEYS.filter((k) => num(f[k])).map((k) => <Big key={k} label={{ hpModifier: "PV", mpModifier: "PM", ipModifier: "PI", defModifier: "DEF", mDefModifier: "DEF M", initModifier: "Inic.", magicModifier: "Magia", precModifier: "Precisão", damageMeleeModifier: "Dano C/C", damageRangedModifier: "Dano dist." }[k]} value={signed(num(f[k]))} />)}
      </div>
      {f.quality && (
        <div className="flex gap-1.5 rounded-lg bg-muted/50 px-2 py-1.5 text-xs">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" /> <Markdown className="min-w-0 text-xs">{f.quality}</Markdown>
        </div>
      )}
      <div className="flex items-center justify-between rounded-lg bg-amber-500/10 px-3 py-2">
        <span className="text-xs font-semibold uppercase text-amber-700 dark:text-amber-300">Custo</span>
        <span className="flex items-center gap-1 text-lg font-black tabular-nums text-amber-700 dark:text-amber-300">
          <Coins className="size-4" /> {cost} z
        </span>
      </div>
    </div>
  );

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="border-b px-5 py-4">
            <DialogTitle className="flex items-center gap-2">
              <meta.icon className="size-5 text-primary" /> {editing ? `Editar ${meta.title}` : `${kind === "shield" || kind === "accessory" ? "Novo" : "Nova"} ${meta.title}`}
            </DialogTitle>
            <DialogDescription>
              {kind === "accessory" ? "Dê um nome e escolha a qualidade. O custo vem da qualidade." : "Escolha a base, ajuste os detalhes e veja o resultado ao lado."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_280px]">
            <div className="min-w-0 space-y-5 p-5">
              {meta.bases && (
                <Section title="Base" hint={kind === "weapon" ? "Ao trocar a base, tipo, mãos e atributos voltam ao padrão dela." : null}>
                  <BasePicker kind={kind} bases={meta.bases.filter((b) => playtest || !isReworkBase(b) || b.name === item?.base?.name)} value={f.base} onPick={pickBase} t={t} />
                </Section>
              )}

              <Section title="Nome">
                <Input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder={kind === "accessory" ? "Ex.: Anel de prata" : "Nome do item"} />
              </Section>

              {kind === "weapon" && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Section title="Categoria">
                      <select value={f.category} onChange={(e) => set("category", e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-sm outline-none focus:border-primary">
                        {weaponCategories.map((c) => (
                          <option key={c} value={c}>
                            {t(c)}
                          </option>
                        ))}
                      </select>
                    </Section>
                    <Section title="Mãos" right={f.base && f.hands !== f.base.hands ? <span className="text-[0.6875rem] text-muted-foreground">{f.hands === 2 ? "+4 dano" : "−4 dano"}</span> : null}>
                      <Segmented value={f.hands} onChange={(v) => set("hands", v)} options={[[1, "Uma mão"], [2, "Duas mãos"]]} />
                    </Section>
                  </div>
                  <Section title="Tipo de dano" hint="Trocar o tipo físico por outro custa +100 z.">
                    <div className="flex flex-wrap gap-1.5">
                      {DAMAGE_TYPES.map((d) => (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => set("type", d.key)}
                          className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors", f.type !== d.key && "opacity-60 hover:opacity-100")}
                          style={f.type === d.key ? { color: d.color, borderColor: d.color, background: d.color + "1f" } : undefined}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </Section>
                  <Section title="Atributos de precisão" hint="Usar o mesmo atributo duas vezes custa +50 z.">
                    <div className="flex flex-wrap items-center gap-2">
                      <Segmented value={f.att1} onChange={(v) => set("att1", v)} options={ATTRS} />
                      <span className="text-muted-foreground">+</span>
                      <Segmented value={f.att2} onChange={(v) => set("att2", v)} options={ATTRS} />
                    </div>
                  </Section>
                  <Section title="Melhorias">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {((f.rework && f.base?.prec <= 1) || (!f.rework && f.base?.prec === 0)) && (
                        <Toggle checked={f.precBonus} onChange={(v) => set("precBonus", v)} label="+1 de precisão" hint="+100 z" />
                      )}
                      {!f.rework ? (
                        <Toggle checked={f.damageBonus} onChange={(v) => set("damageBonus", v)} label="+4 de dano" hint="+200 z" />
                      ) : (
                        <Toggle checked={f.damageReworkBonus} onChange={(v) => set("damageReworkBonus", v)} label={`+${w.totalBonus} de dano`} hint="+2 a cada 1000 z de custo" />
                      )}
                      <Toggle checked={f.martial} onChange={(v) => set("martial", v)} label="Marcial" hint="Exige a habilidade para usar sem penalidade." />
                      {showRework && <Toggle checked={f.rework} onChange={(v) => set("rework", v)} label="Regras revisadas" hint="Playtest: muda os bônus de precisão e dano." />}
                    </div>
                  </Section>
                </>
              )}

              {(kind === "armor" || kind === "shield") && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Toggle checked={f.martial} onChange={(v) => set("martial", v)} label="Marcial" hint="Normalmente vem da base." />
                  {showRework && <Toggle checked={f.rework} onChange={(v) => set("rework", v)} label="Regras revisadas" hint="Playtest" />}
                </div>
              )}

              <Section title="Qualidade">
                <QualityField
                  list={meta.qualities}
                  selected={f.selectedQuality}
                  quality={f.quality}
                  cost={f.qualityCost}
                  onPick={(q) => setF((s) => ({ ...s, selectedQuality: q?.name || "", quality: q ? q.quality : s.quality, qualityCost: q ? q.cost : s.qualityCost }))}
                  onText={(v) => set("quality", v)}
                  onCost={(v) => set("qualityCost", v)}
                />
              </Section>

              <section className="rounded-xl border">
                <button type="button" onClick={() => setShowMods((v) => !v)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold">
                  <Wand2 className="size-4 text-primary" /> Modificadores extras
                  <span className="text-xs font-normal text-muted-foreground">(bônus de efeitos, encantamentos...)</span>
                  <ChevronDown className={cn("ml-auto size-4 transition-transform", showMods && "rotate-180")} />
                </button>
                {showMods && (
                  <div className="border-t p-3">
                    <ModGrid mods={f} set={set} keys={kind === "weapon" ? ["precModifier", "damageModifier", "defModifier", "mDefModifier"] : kind === "accessory" ? ACCESSORY_KEYS : MOD_KEYS} />
                  </div>
                )}
              </section>
            </div>
            <aside className="border-t bg-muted/20 p-5 md:border-l md:border-t-0">
              <div className="md:sticky md:top-0">{preview}</div>
            </aside>
          </div>

          <DialogFooter className="flex-row items-center gap-2 border-t px-5 py-3">
            {editing && onDelete && (
              <Button variant="ghost" className="mr-auto text-muted-foreground hover:text-red-500" onClick={() => setAskDelete(true)}>
                <Trash2 /> Excluir
              </Button>
            )}
            <Button variant="ghost" onClick={onClose} className={cn(!editing && "ml-auto")}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={kind === "accessory" && !f.name.trim()}>
              <Check /> {editing ? "Salvar" : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={askDelete} onOpenChange={setAskDelete}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {f.name || meta.title}?</AlertDialogTitle>
            <AlertDialogDescription>O item sai da ficha. Dá para desfazer logo em seguida.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() => {
                onDelete();
                onClose();
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function Big({ label, value, sub, color, small }) {
  return (
    <div className="flex min-w-0 flex-col items-center justify-center rounded-lg border bg-background/60 px-1.5 py-2">
      <span className="text-[0.625rem] font-bold uppercase text-muted-foreground">{label}</span>
      <span className={cn("max-w-full truncate font-black tabular-nums", small ? "text-xs" : "text-sm")}>{value}</span>
      {sub && (
        <span className="text-[0.625rem] font-semibold" style={color ? { color } : undefined}>
          {sub}
        </span>
      )}
    </div>
  );
}
