import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Pencil, ChevronDown, Coins, Shuffle, Sparkles, Sprout, Trash2, Wand2, Wrench } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { WEAPON_ICONS, weaponIcon } from "../../../../libs/weaponIcons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../../translation/translate";
import qualities from "../../../../routes/equip/weapons/qualities";
import { accuracyChecks, categories, customizations, range } from "../../../../routes/equip/customWeapons/libs";
import { DAMAGE_TYPES } from "../../../../libs/damageTypes";
import { attrShort, normalizeCustom } from "../../../../libs/playerEquipment";
import { customDefense, spellsOf } from "../../../../libs/customWeaponForm";
import { Markdown } from "../../../shell/MarkdownField";
import { Big, ModGrid, QualityField, Section, Segmented, Toggle } from "../GearEditor";

const ELEMENTAL = "weapon_customization_elemental";
const POWERFUL = "weapon_customization_powerful";
const QUICK = "weapon_customization_quick";
const DEF_BOOST = "weapon_customization_defenseboost";
const MDEF_BOOST = "weapon_customization_magicdefenseboost";
const TRANSFORMING = "weapon_customization_transforming";
const MAX_POINTS = 3;
const MOD_KEYS = ["precModifier", "damageModifier", "defModifier", "mDefModifier"];

const HINTS = {
  weapon_customization_accurate: "+2 de precisão",
  weapon_customization_defenseboost: "+2 na DEF · conta como escudo para poderes",
  weapon_customization_elemental: "+2 de dano e libera o tipo de dano",
  weapon_customization_magicdefenseboost: "+2 na DEF M",
  weapon_customization_powerful: "+5 de dano (+7 em armas pesadas)",
  weapon_customization_quick: "Não combina com Poderosa",
  weapon_customization_transforming: "Tem uma segunda forma · +100 z",
};

const num = (v) => parseInt(v, 10) || 0;
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);
const has = (list, name) => list.some((c) => c.name === name);
// Atributos da precisão: qualquer um dos quatro (VON é guardado como "willpower").
const ATTS = ["dexterity", "insight", "might", "willpower"];
const attKey = (a) => (a === "will" ? "willpower" : ATTS.includes(a) ? a : "dexterity");

// Nome de cada campo salvo, na forma principal e na segunda forma.
const FIELDS = {
  first: {
    name: "name", category: "category", range: "range", accuracyCheck: "accuracyCheck", type: "type", customizations: "customizations",
    overrideDamageType: "overrideDamageType", customDamageType: "customDamageType",
    precModifier: "precModifier", damageModifier: "damageModifier", defModifier: "defModifier", mDefModifier: "mDefModifier",
  },
  second: {
    name: "secondWeaponName", category: "secondSelectedCategory", range: "secondSelectedRange", accuracyCheck: "secondSelectedAccuracyCheck", type: "secondSelectedType", customizations: "secondCurrentCustomizations",
    overrideDamageType: "secondOverrideDamageType", customDamageType: "secondCustomDamageType",
    precModifier: "secondPrecModifier", damageModifier: "secondDamageModifier", defModifier: "secondDefModifier", mDefModifier: "secondMDefModifier",
  },
};

function readForm(item, which) {
  const k = FIELDS[which];
  const form = {
    name: item?.[k.name] || "",
    category: item?.[k.category] || categories[0],
    range: item?.[k.range] || range[0],
    accuracyCheck: item?.[k.accuracyCheck] || accuracyChecks[0],
    type: item?.[k.type] || "physical",
    customizations: item?.[k.customizations] || [],
    overrideDamageType: !!item?.[k.overrideDamageType],
    customDamageType: item?.[k.customDamageType] || "physical",
  };
  MOD_KEYS.forEach((m) => (form[m] = num(item?.[k[m]])));
  return form;
}

function writeForm(form, which) {
  const k = FIELDS[which];
  const out = {};
  Object.keys(k).forEach((f) => (out[k[f]] = MOD_KEYS.includes(f) ? num(form[f]) : form[f]));
  // Sem Elemental o dano é físico (a substituição de tipo é guardada à parte).
  if (!has(form.customizations, ELEMENTAL)) out[k.type] = "physical";
  return out;
}

const withTransforming = (form) =>
  has(form.customizations, TRANSFORMING) ? form : { ...form, customizations: [customizations.find((c) => c.name === TRANSFORMING), ...form.customizations] };

const hasMods = (form) => form.overrideDamageType || MOD_KEYS.some((k) => num(form[k]) !== 0);

function CustomizationPicker({ form, onToggle, second, noTransform, t }) {
  const used = form.customizations.reduce((s, c) => s + (c.customCost || 0), 0);
  return (
    <Section title="Personalizações" right={<span className={cn("text-[0.6875rem] font-semibold tabular-nums", used > MAX_POINTS ? "text-rose-500" : "text-muted-foreground")}>{used}/{MAX_POINTS} pontos</span>}>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {customizations.map((c) => {
          const on = has(form.customizations, c.name);
          const locked = (second || noTransform) && c.name === TRANSFORMING;
          const blocked =
            !on &&
            (used + c.customCost > MAX_POINTS ||
              (c.name === POWERFUL && (has(form.customizations, QUICK) || ["weapon_category_arcane", "weapon_category_dagger"].includes(form.category))) ||
              (c.name === QUICK && has(form.customizations, POWERFUL)));
          return (
            <button
              key={c.name}
              type="button"
              aria-pressed={on}
              disabled={locked || blocked}
              onClick={() => onToggle(c)}
              className={cn("flex min-w-0 items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors", on ? "border-primary bg-primary/10" : "hover:bg-muted", blocked && "opacity-45", locked && "opacity-70")}
            >
              <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded border", on && "border-primary bg-primary text-primary-foreground")}>{on && <Check className="size-3" />}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{t(c.name)}</span>
                <span className="block text-[0.6875rem] text-muted-foreground">
                  {HINTS[c.name]}
                  {c.martial ? " · Marcial" : ""}
                </span>
              </span>
              <span className="text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">{c.customCost} pt{c.customCost > 1 ? "s" : ""}</span>
            </button>
          );
        })}
      </div>
    </Section>
  );
}

function TypePills({ value, onChange, noPhysical }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {DAMAGE_TYPES.filter((d) => !noPhysical || d.key !== "physical").map((d) => (
        <button
          key={d.key}
          type="button"
          aria-pressed={value === d.key}
          onClick={() => onChange(d.key)}
          className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors", value !== d.key && "opacity-60 hover:opacity-100")}
          style={value === d.key ? { color: d.color, borderColor: d.color, background: d.color + "1f" } : undefined}
        >
          {d.label}
        </button>
      ))}
    </div>
  );
}

/** Campos de uma forma da arma (a principal e a segunda usam os mesmos). */
function FormFields({ form, setForm, second, noTransform, namePlaceholder, children, t }) {
  const [showMods, setShowMods] = useState(() => hasMods(form));
  const set = (k, v) => setForm((s) => ({ ...s, [k]: v }));
  const toggle = (c) =>
    setForm((s) => {
      const on = has(s.customizations, c.name);
      return {
        ...s,
        customizations: on ? s.customizations.filter((x) => x.name !== c.name) : [...s.customizations, c],
        // Elemental nunca é físico: começa em fogo e a pessoa troca.
        ...(!on && c.name === ELEMENTAL && s.type === "physical" ? { type: "fire" } : {}),
      };
    });
  const doubled = [
    has(form.customizations, DEF_BOOST) && num(form.defModifier) > 0 && "DEF",
    has(form.customizations, MDEF_BOOST) && num(form.mDefModifier) > 0 && "DEF M",
  ].filter(Boolean);
  const typeEnabled = form.overrideDamageType || has(form.customizations, ELEMENTAL);
  return (
    <div className="min-w-0 space-y-5">
      <div data-cw="name">
        <Section title={second ? "Nome da segunda forma" : "Nome"}>
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={namePlaceholder} />
        </Section>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div data-cw="category" className="min-w-0">
        <Section title="Categoria">
          <select value={form.category} onChange={(e) => set("category", e.target.value)} aria-label="Categoria" className="h-9 w-full rounded-md border bg-background px-2 text-sm outline-none focus:border-primary">
            {categories.map((c) => (
              <option key={c} value={c}>
                {t(c)}
              </option>
            ))}
          </select>
        </Section>
        </div>
        <div data-cw="range" className="min-w-0">
          <Section title="Alcance">
            <Segmented value={form.range} onChange={(v) => set("range", v)} options={range.map((r) => [r, t(r)])} />
          </Section>
        </div>
      </div>
      <div data-cw="acc">
      <Section title="Atributos de precisão" hint="Qualquer combinação, inclusive o mesmo atributo duas vezes. O padrão do livro é DES + AST ou DES + VIG.">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented value={attKey(form.accuracyCheck?.att1)} onChange={(v) => set("accuracyCheck", { ...form.accuracyCheck, att1: v })} options={ATTS.map((a) => [a, attrShort(a)])} />
          <span className="text-sm font-semibold text-muted-foreground">+</span>
          <Segmented value={attKey(form.accuracyCheck?.att2)} onChange={(v) => set("accuracyCheck", { ...form.accuracyCheck, att2: v })} options={ATTS.map((a) => [a, attrShort(a)])} />
        </div>
      </Section>
      </div>
      <div data-cw="mods">
        <CustomizationPicker form={form} onToggle={toggle} second={second} noTransform={noTransform} t={t} />
      </div>
      <Section title="Tipo de dano" hint={typeEnabled ? (!form.overrideDamageType && form.type === "physical" ? "Elemental pede um tipo que não seja físico. Escolha um." : null) : "Físico. Escolha Elemental, ou substitua o tipo nos modificadores extras, para mudar."}>
        {typeEnabled && (
          <TypePills noPhysical={!form.overrideDamageType} value={form.overrideDamageType ? form.customDamageType : form.type} onChange={(v) => set(form.overrideDamageType ? "customDamageType" : "type", v)} />
        )}
      </Section>
      {children}
      {doubled.length > 0 && (
        <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          A personalização já soma +2 em {doubled.join(" e ")}. Se você tinha colocado esse bônus à mão em Modificadores extras, tire-o de lá para não contar duas vezes.
        </p>
      )}
      <section className="rounded-xl border">
        <button type="button" aria-expanded={showMods} onClick={() => setShowMods((v) => !v)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold">
          <Wand2 className="size-4 text-primary" /> Modificadores extras
          <ChevronDown className={cn("ml-auto size-4 transition-transform", showMods && "rotate-180")} />
        </button>
        {showMods && (
          <div className="space-y-3 border-t p-3">
            <ModGrid mods={form} set={set} keys={MOD_KEYS} />
            <Toggle checked={form.overrideDamageType} onChange={(v) => set("overrideDamageType", v)} label="Substituir o tipo de dano" hint="Libera a escolha do tipo sem precisar de Elemental." />
          </div>
        )}
      </section>
    </div>
  );
}

/** Grade de ícones para a arma (libs/weaponIcons.js). */
function IconPicker({ value, onChange, children }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" className="tw z-[1600] w-72 p-2">
        <p className="mb-1.5 px-1 text-xs font-semibold">Ícone da arma</p>
        <div className="grid grid-cols-7 gap-1">
          <button type="button" onClick={() => (onChange(""), setOpen(false))} aria-pressed={!value} title="Padrão" className={cn("grid aspect-square place-items-center rounded-md border hover:bg-muted", !value && "border-primary bg-primary/10")}>
            <Wrench className="size-4" />
          </button>
          {WEAPON_ICONS.map(([key, label, I]) => (
            <button key={key} type="button" onClick={() => (onChange(key), setOpen(false))} aria-pressed={value === key} title={label} aria-label={label} className={cn("grid aspect-square place-items-center rounded-md border hover:bg-muted", value === key && "border-primary bg-primary/10 text-primary")}>
              <I className="size-5" />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Pré-visualização: cada parte é clicável e leva ao campo dela; o ícone abre a escolha de ícone. */
function FormPreview({ weapon, quality, label, t, onJump, icon, onIcon }) {
  const Jump = ({ field, children }) =>
    onJump ? (
      <button type="button" onClick={() => onJump(field)} title="Editar" className="block min-w-0 rounded-lg text-left outline-none transition-transform hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-ring [&>div]:h-full [&>div]:hover:border-primary">
        {children}
      </button>
    ) : (
      children
    );
  const Custom = weaponIcon(icon);
  const d = customDefense(weapon.original);
  const type = DAMAGE_TYPES.find((d) => d.key === weapon.type);
  return (
    <div className="space-y-3 rounded-2xl border bg-gradient-to-b from-primary/10 to-transparent p-4">
      <div className="flex items-start gap-3">
        {onIcon ? (
          <IconPicker value={icon} onChange={onIcon}>
            <button type="button" title="Escolher o ícone" className="group/icon relative grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring">
              {Custom ? <Custom className="size-6" /> : weapon.isSecondaryForm ? <Shuffle className="size-5" /> : <Wrench className="size-5" />}
              <Pencil className="absolute -bottom-1 -right-1 size-4 rounded-full border-2 border-card bg-card p-px text-foreground opacity-80 group-hover/icon:opacity-100" />
            </button>
          </IconPicker>
        ) : (
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            {Custom ? <Custom className="size-6" /> : weapon.isSecondaryForm ? <Shuffle className="size-5" /> : <Wrench className="size-5" />}
          </span>
        )}
        <div className="min-w-0">
          {label && <p className="text-[0.625rem] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>}
          {onJump ? (
            <button type="button" onClick={() => onJump("name")} title="Editar o nome" className="block max-w-full truncate text-left text-base font-bold leading-tight hover:underline">
              {weapon.name || "Sem nome"}
            </button>
          ) : (
            <p className="truncate text-base font-bold leading-tight">{weapon.name || "Sem nome"}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {onJump ? (
              <button type="button" onClick={() => onJump("category")} className="hover:underline">
                {t(weapon.category)}
              </button>
            ) : (
              t(weapon.category)
            )}
            {weapon.martial ? " · Marcial" : ""}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5 text-center">
        <Jump field="acc"><Big label="Precisão" value={`${attrShort(weapon.att1)}+${attrShort(weapon.att2)}`} sub={weapon.prec ? signed(weapon.prec) : ""} /></Jump>
        <Jump field="mods"><Big label="Dano" value={`RA ${signed(weapon.damage)}`} sub={type?.label} color={type?.color} /></Jump>
        <Jump field="hands"><Big label="Mãos" value={weapon.hands === 1 ? "Uma" : "Duas"} /></Jump>
        <Jump field="range"><Big label="Alcance" value={weapon.melee ? "Corpo a corpo" : "Distância"} /></Jump>
        {d.def !== 0 && <Big label="DEF" value={signed(d.def)} />}
        {d.mdef !== 0 && <Big label="DEF M" value={signed(d.mdef)} />}
      </div>
      {quality && (
        <div className="flex gap-1.5 rounded-lg bg-muted/50 px-2 py-1.5 text-xs">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" /> <Markdown className="min-w-0 text-xs">{quality}</Markdown>
        </div>
      )}
    </div>
  );
}

const initialState = (item) => ({
  first: readForm(item, "first"),
  second: readForm(item, "second"),
  quality: item?.quality || "",
  qualityCost: item?.qualityCost || 0,
  selectedQuality: item?.selectedQuality || "",
  hands: Number(item?.hands) === 1 ? 1 : 2,
  icon: item?.icon || "",
  secondIcon: item?.secondIcon || "",
  // Segunda forma: mãos e qualidade próprias (0 / vazio = igual à forma principal).
  secondHands: [1, 2].includes(Number(item?.secondHands)) ? Number(item.secondHands) : 0,
  secondQuality: item?.secondQuality || "",
  secondQualityCost: item?.secondQualityCost || 0,
  secondSelectedQuality: item?.secondSelectedQuality || "",
  spells: spellsOf(item, false),
  secondSpells: spellsOf(item, true),
  formCost: { amount: Number(item?.formCost?.amount) || 0, kind: item?.formCost?.kind || "mp" },
});

const cleanSpell = (sp) => (sp ? { ...sp, name: (sp.name || "").trim() || "Feitiço da arma", maxTargets: 1, spellType: "default" } : undefined);

/** Recurso pago para entrar na segunda forma (mesmos nomes em libs/customWeaponForm.js). */
const FORM_COSTS = [
  { id: "mp", label: "PM" },
  { id: "hp", label: "PV" },
  { id: "ip", label: "PI" },
  { id: "fabula", label: "Pontos de Fabula" },
];

const SPELL_ATTRS = ["dexterity", "insight", "might", "will"];
const EMPTY_SPELL = { name: "", mp: 10, crisisMp: "", isOffensive: false, attr1: "insight", attr2: "will", damage: "", damageType: "", targetDesc: "Uma criatura", maxTargets: 1, duration: "Instantânea", description: "" };

/** Campos de um feitiço da arma (formato dos feitiços comuns: o CastPanel lança direto da ficha). */
function SpellFields({ s, onChange, onRemove }) {
  const set = (k, v) => onChange({ ...s, [k]: v });
  return (
    <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_90px_110px]">
                <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
                  Nome
                  <Input value={s.name} maxLength={60} onChange={(e) => set("name", e.target.value)} placeholder="Ex.: Pressão Espiritual" />
                </label>
                <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
                  PM
                  <Input type="number" min={0} value={s.mp} onChange={(e) => set("mp", e.target.value === "" ? "" : Number(e.target.value))} />
                </label>
                <label className="grid gap-1 text-xs font-semibold text-muted-foreground" title="Custo enquanto o personagem está em Crise (vazio = o mesmo)">
                  PM em Crise
                  <Input type="number" min={0} value={s.crisisMp ?? ""} placeholder="igual" onChange={(e) => set("crisisMp", e.target.value === "" ? "" : Number(e.target.value))} />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
                  Alvo
                  <Input value={s.targetDesc || ""} maxLength={100} onChange={(e) => set("targetDesc", e.target.value)} placeholder="Ex.: Todos na cena" />
                </label>
                <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
                  Duração
                  <Input value={s.duration || ""} maxLength={50} onChange={(e) => set("duration", e.target.value)} placeholder="Ex.: Instantânea" />
                </label>
              </div>
              <Toggle checked={!!s.isOffensive} onChange={(v) => set("isOffensive", v)} label="Ofensivo" hint="Pede um teste de magia contra a DEF M do alvo." />
              {s.isOffensive && (
                <div className="space-y-3 rounded-lg bg-muted/30 p-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Teste</span>
                    <Segmented value={s.attr1} onChange={(v) => set("attr1", v)} options={SPELL_ATTRS.map((a) => [a, attrShort(a)])} />
                    <span className="text-sm font-semibold text-muted-foreground">+</span>
                    <Segmented value={s.attr2} onChange={(v) => set("attr2", v)} options={SPELL_ATTRS.map((a) => [a, attrShort(a)])} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Dano 【RA +</span>
                    <Input type="number" value={s.damage ?? ""} placeholder="sem" onChange={(e) => set("damage", e.target.value === "" ? "" : Number(e.target.value))} className="h-8 w-20" />
                    <span className="text-xs font-semibold text-muted-foreground">】</span>
                  </div>
                  {s.damage !== "" && s.damage != null && <TypePills value={s.damageType || "physical"} onChange={(v) => set("damageType", v)} />}
                </div>
              )}
              <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
                Efeito
                <Textarea value={s.description || ""} maxLength={1500} onChange={(e) => set("description", e.target.value)} placeholder="O que o feitiço faz" className="min-h-20 text-sm font-normal text-foreground" />
              </label>
      <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-red-500" onClick={onRemove}>
        <Trash2 /> Tirar este feitiço
      </Button>
    </div>
  );
}

/** Feitiços presos à arma (um ou vários), no mesmo visual dos Modificadores extras. */
function WeaponSpells({ spells, onChange, second }) {
  const [open, setOpen] = useState(spells.length > 0);
  const [editing, setEditing] = useState(spells.length === 1 ? 0 : null);
  const add = () => {
    onChange([...spells, { ...EMPTY_SPELL }]);
    setEditing(spells.length);
  };
  return (
    <section className="rounded-xl border">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold">
        <Sparkles className="size-4 text-primary" /> {second ? "Feitiços da segunda forma" : "Feitiços da arma"}
        {spells.length > 0 && <span className="rounded-full bg-primary/10 px-1.5 text-[0.6875rem] font-semibold tabular-nums text-primary">{spells.length}</span>}
        <ChevronDown className={cn("ml-auto size-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-2 border-t p-3">
          {spells.length === 0 && (
            <p className="m-0 text-xs text-muted-foreground">
              {second ? "Na segunda forma, a arma lança estes feitiços no lugar dos da forma principal." : "A arma pode lançar feitiços próprios, um ou vários. Na ficha de combate cada um aparece com o botão Lançar, com custo, teste e dano."}
            </p>
          )}
          {spells.map((sp, i) => (
            <div key={i} className="rounded-lg border">
              <button type="button" aria-expanded={editing === i} onClick={() => setEditing(editing === i ? null : i)} className="flex w-full items-center gap-2 px-2.5 py-2 text-left text-sm">
                <Sparkles className="size-3.5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate font-medium">{sp.name || "Feitiço sem nome"}</span>
                <span className="shrink-0 text-[0.6875rem] tabular-nums text-muted-foreground">
                  {Number(sp.mp) || 0} PM{sp.isOffensive ? " · ofensivo" : ""}
                </span>
                <ChevronDown className={cn("size-4 shrink-0 transition-transform", editing === i && "rotate-180")} />
              </button>
              {editing === i && (
                <div className="border-t p-2.5">
                  <SpellFields
                    s={sp}
                    onChange={(next) => onChange(spells.map((x, k) => (k === i ? next : x)))}
                    onRemove={() => {
                      onChange(spells.filter((_, k) => k !== i));
                      setEditing(null);
                    }}
                  />
                </div>
              )}
            </div>
          ))}
          <Button size="sm" variant="secondary" onClick={add}>
            <Sparkles /> {spells.length ? "Adicionar outro feitiço" : "Adicionar feitiço"}
          </Button>
        </div>
      )}
    </section>
  );
}

/** A arma montada a partir de uma página do editor (a atual ou a evolução). */
function buildDraft(state, base) {
  const transforming = has(state.first.customizations, TRANSFORMING);
  const second = transforming ? withTransforming(state.second) : state.second;
  const draft = {
    ...base,
    ...writeForm(state.first, "first"),
    ...writeForm(second, "second"),
    quality: state.quality,
    qualityCost: num(state.qualityCost),
    selectedQuality: state.selectedQuality,
    spells: state.spells.map(cleanSpell),
    // Feitiços da segunda forma (arma mutável): valem quando ela está nessa forma.
    secondSpells: transforming ? state.secondSpells.map(cleanSpell) : [],
    // Custo para entrar na segunda forma (cobrado na ficha ao trocar).
    formCost: transforming && Number(state.formCost?.amount) > 0 ? { amount: Number(state.formCost.amount), kind: state.formCost.kind || "mp" } : undefined,
    spell: undefined,
    secondSpell: undefined,
    cost: 300 + (transforming ? 100 + num(state.secondQualityCost) : 0) + num(state.qualityCost),
    hands: state.hands === 1 ? 1 : 2,
    icon: state.icon || undefined,
    secondIcon: transforming ? state.secondIcon || undefined : undefined,
    secondHands: transforming && state.secondHands ? state.secondHands : undefined,
    secondQuality: transforming ? state.secondQuality : undefined,
    secondQualityCost: transforming ? num(state.secondQualityCost) : undefined,
    secondSelectedQuality: transforming ? state.secondSelectedQuality : undefined,
    dataType: "weapon",
  };
  draft.martial = normalizeCustom({ ...draft, activeForm: "primary" }).martial;
  return { draft, transforming };
}

/** Uma página do editor: a arma (com a segunda forma, se for mutável) e a qualidade. */
function WeaponPage({ state, setState, evolution, t, jump }) {
  const [tab, setTab] = useState("first");
  const box = React.useRef(null);
  // Clique na pré-visualização: abre a forma certa e leva ao campo, com um destaque rápido.
  useEffect(() => {
    if (!jump) return;
    setTab(jump.which);
    const id = window.setTimeout(() => {
      const el = box.current?.querySelector(`[data-cw="${jump.field}"]`);
      if (!el) return;
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      el.querySelector("input, select, textarea, button")?.focus({ preventScroll: true });
      el.classList.remove("aq-jump");
      void el.offsetWidth;
      el.classList.add("aq-jump");
    }, 60);
    return () => window.clearTimeout(id);
  }, [jump]);
  const transforming = has(state.first.customizations, TRANSFORMING);
  const current = transforming ? tab : "first";
  useEffect(() => {
    if (!transforming) setTab("first");
  }, [transforming]);
  const setForm = (which) => (fn) => setState((s) => ({ ...s, [which]: fn(s[which]) }));
  return (
    <div ref={box} className="space-y-5">
      {transforming && <Segmented value={current} onChange={setTab} options={[["first", "Forma principal"], ["second", "Segunda forma"]]} />}
      {current === "first" ? (
        <FormFields key="first" form={state.first} setForm={setForm("first")} noTransform={evolution} namePlaceholder={evolution ? "Nome da arma evoluída" : "Nome da arma"} t={t}>
          <div data-cw="hands"><Section title="Mãos" hint={transforming ? "A segunda forma pode ter outra escolha, na aba dela." : "O padrão do livro é duas mãos; escolha uma se a mesa combinar."}>
            <Segmented value={state.hands} onChange={(v) => setState((s) => ({ ...s, hands: v }))} options={[[1, "Uma mão"], [2, "Duas mãos"]]} />
          </Section></div>
          <Section title="Qualidade" hint={transforming ? "A segunda forma usa esta, a não ser que tenha uma própria." : null}>
            <QualityField
              list={qualities}
              selected={state.selectedQuality}
              quality={state.quality}
              cost={state.qualityCost}
              onPick={(q) => setState((s) => ({ ...s, selectedQuality: q?.name || "", quality: q ? q.quality : s.quality, qualityCost: q ? q.cost : s.qualityCost }))}
              onText={(v) => setState((s) => ({ ...s, quality: v }))}
              onCost={(v) => setState((s) => ({ ...s, qualityCost: v }))}
            />
          </Section>
        </FormFields>
      ) : null}
      {current !== "first" && (
        <FormFields key="second" second form={withTransforming(state.second)} setForm={(fn) => setForm("second")((s) => fn(withTransforming(s)))} namePlaceholder={`${state.first.name || "Arma"} (forma 2)`} t={t}>
          <div data-cw="hands"><Section title="Mãos">
            <Segmented value={state.secondHands} onChange={(v) => setState((s) => ({ ...s, secondHands: v }))} options={[[0, "Igual à principal"], [1, "Uma mão"], [2, "Duas mãos"]]} />
          </Section></div>
          <Section title="Qualidade da segunda forma" hint="Vazio = usa a qualidade da forma principal.">
            <QualityField
              list={qualities}
              selected={state.secondSelectedQuality}
              quality={state.secondQuality}
              cost={state.secondQualityCost}
              onPick={(q) => setState((s) => ({ ...s, secondSelectedQuality: q?.name || "", secondQuality: q ? q.quality : s.secondQuality, secondQualityCost: q ? q.cost : s.secondQualityCost }))}
              onText={(v) => setState((s) => ({ ...s, secondQuality: v }))}
              onCost={(v) => setState((s) => ({ ...s, secondQualityCost: v }))}
            />
          </Section>
        </FormFields>
      )}
      {current === "first" ? (
        <WeaponSpells key="spell1" spells={state.spells} onChange={(spells) => setState((s) => ({ ...s, spells }))} />
      ) : (
        <>
          <Section title="Custo para entrar na segunda forma" hint="Cobrado na ficha ao trocar para esta forma. Zero = sem custo.">
            <div className="flex flex-wrap items-center gap-2">
              <Input type="number" min={0} value={state.formCost.amount} onChange={(e) => setState((s) => ({ ...s, formCost: { ...s.formCost, amount: e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)) } }))} className="h-9 w-24" aria-label="Custo" />
              <Segmented value={state.formCost.kind} onChange={(kind) => setState((s) => ({ ...s, formCost: { ...s.formCost, kind } }))} options={FORM_COSTS.map((c) => [c.id, c.label])} />
            </div>
          </Section>
          <WeaponSpells key="spell2" second spells={state.secondSpells} onChange={(secondSpells) => setState((s) => ({ ...s, secondSpells }))} />
        </>
      )}
    </div>
  );
}

/** Conteúdo da janela: montado a cada abertura, então começa sempre do item. */
function EditorBody({ item, onClose, onSave, onAskDelete }) {
  const { t } = useTranslate();
  const [f, setF] = useState(() => initialState(item));
  // Evolução: a arma em que esta se transforma (outra página do editor).
  const [evo, setEvo] = useState(() => (item?.evolution ? { ...initialState(item.evolution), when: item.evolution.evolveWhen || "" } : null));
  const [page, setPage] = useState("base");
  const [jump, setJump] = useState(null);
  const jumpTo = (which) => (field) => setJump({ which, field, n: Date.now() });
  const scroller = React.useRef(null);
  const go = (p) => {
    setPage(p);
    scroller.current?.scrollTo({ top: 0 });
  };

  const { draft, transforming } = buildDraft(f, { ...item, isEquipped: !!item?.isEquipped });
  const evoBuilt = evo ? buildDraft(evo, {}) : null;
  const onEvo = page === "evo" && evo;

  const startEvo = () => {
    // Começa da arma atual, com outro nome, para só mudar o que evolui.
    if (!evo) setEvo({ ...JSON.parse(JSON.stringify(f)), first: { ...f.first, name: "", customizations: f.first.customizations.filter((c) => c.name !== TRANSFORMING) }, when: "" });
    go("evo");
  };

  const save = () => {
    const out = { ...draft, name: draft.name.trim() || "Arma personalizada" };
    if (evoBuilt) {
      const { isEquipped: _e, evolution: _n, evolvedFrom: _f, activeForm: _a, ...e } = evoBuilt.draft;
      out.evolution = { ...e, name: e.name.trim() || `${out.name} evoluída`, evolveWhen: (evo.when || "").trim() };
    } else delete out.evolution;
    onSave(out);
  };

  const shown = onEvo ? evoBuilt : { draft, transforming };
  // A página aberta (arma atual ou evolução), para a pré-visualização editar a certa.
  const cur = onEvo ? evo : f;
  const setCur = (fn) => (onEvo ? setEvo((s) => fn(s)) : setF((s) => fn(s)));
  const quality = onEvo ? evo.quality : f.quality;

  return (
    <>
      <div ref={scroller} className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-5 p-5">
          {onEvo ? (
            <div key="evo" className="aq-page-in space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => go("base")}>
                  <ArrowLeft /> {f.first.name || "Arma atual"}
                </Button>
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Página 2 · Evolução</span>
              </div>
              <p className="rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary">
                Monte a arma em que <b>{f.first.name || "esta arma"}</b> se transforma. Na ficha, o botão <b>Evoluir</b> troca uma pela outra, e dá para voltar.
              </p>
              <Section title="Quando evolui" hint="Opcional: a condição combinada com o mestre (ex.: ao derrotar o dragão, no nível 20).">
                <Textarea value={evo.when} maxLength={300} onChange={(e) => setEvo((s) => ({ ...s, when: e.target.value }))} placeholder="Ex.: quando a lâmina beber o sangue do Rei Cinzento" className="min-h-16" />
              </Section>
              <WeaponPage state={evo} setState={(fn) => setEvo((s) => fn(s))} evolution t={t} jump={jump} />
              <Button
                variant="ghost"
                className="text-muted-foreground hover:text-red-500"
                onClick={() => {
                  setEvo(null);
                  go("base");
                }}
              >
                <Trash2 /> Remover a evolução
              </Button>
            </div>
          ) : (
            <div key="base" className="space-y-5">
              <WeaponPage state={f} setState={(fn) => setF((s) => fn(s))} t={t} jump={jump} />
              <section className="rounded-xl border border-dashed p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <Sprout className="size-5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-sm font-semibold">{evo ? `Evolui para ${evoBuilt.draft.name || "outra arma"}` : "Evolução da arma"}</p>
                    <p className="m-0 text-xs text-muted-foreground">{evo ? evo.when || "A arma pode se transformar nessa outra." : "A arma pode mudar e se tornar outra, com nome, atributos e personalizações próprios."}</p>
                  </div>
                  <Button variant={evo ? "outline" : "secondary"} size="sm" onClick={startEvo}>
                    {evo ? "Editar evolução" : "Configurar evolução"} <ArrowRight />
                  </Button>
                </div>
              </section>
            </div>
          )}
        </div>
        <aside className="border-t bg-muted/20 p-5 md:border-l md:border-t-0">
          <div className="space-y-3 md:sticky md:top-0">
            <FormPreview
              weapon={normalizeCustom({ ...shown.draft, activeForm: "primary" })}
              quality={quality}
              label={onEvo ? "Evolução" : shown.transforming ? "Forma principal" : null}
              t={t}
              onJump={jumpTo("first")}
              icon={cur.icon}
              onIcon={(icon) => setCur((s) => ({ ...s, icon }))}
            />
            {shown.transforming && (
              <FormPreview
                weapon={normalizeCustom({ ...shown.draft, activeForm: "secondary" })}
                quality={cur.secondQuality || quality}
                label="Segunda forma"
                t={t}
                onJump={jumpTo("second")}
                icon={cur.secondIcon || cur.icon}
                onIcon={(secondIcon) => setCur((s) => ({ ...s, secondIcon }))}
              />
            )}
            <div className="flex items-center justify-between rounded-lg bg-amber-500/10 px-3 py-2">
              <span className="text-xs font-semibold uppercase text-amber-700 dark:text-amber-300">{onEvo ? "Custo da evolução" : "Custo"}</span>
              <span className="flex items-center gap-1 text-lg font-black tabular-nums text-amber-700 dark:text-amber-300">
                <Coins className="size-4" /> {shown.draft.cost} z
              </span>
            </div>
            {!onEvo && evoBuilt && (
              <button type="button" onClick={() => go("evo")} className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs hover:bg-muted">
                <Sprout className="size-4 text-primary" />
                <span className="min-w-0 flex-1 truncate">
                  Evolui para <b>{evoBuilt.draft.name || "outra arma"}</b>
                </span>
                <ArrowRight className="size-3.5" />
              </button>
            )}
          </div>
        </aside>
      </div>
      <DialogFooter className="flex-row items-center gap-2 border-t px-5 py-3">
        {onAskDelete && page === "base" && (
          <Button variant="ghost" className="mr-auto text-muted-foreground hover:text-red-500" onClick={onAskDelete}>
            <Trash2 /> Excluir
          </Button>
        )}
        <Button variant="ghost" onClick={onClose} className={cn((!onAskDelete || page !== "base") && "ml-auto")}>
          Cancelar
        </Button>
        <Button onClick={save}>
          <Check /> {item ? "Salvar" : "Adicionar"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Janela de arma personalizada/mutável, no mesmo visual do GearEditor. */
export default function CustomWeaponEditor({ open, item, onClose, onSave, onDelete }) {
  const [askDelete, setAskDelete] = useState(false);
  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="border-b px-5 py-4">
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="size-5 text-primary" /> {item ? "Editar arma personalizada" : "Nova arma personalizada"}
            </DialogTitle>
            <DialogDescription>Distribua até 3 pontos de personalização e veja o resultado ao lado.</DialogDescription>
          </DialogHeader>
          <EditorBody item={item} onClose={onClose} onSave={onSave} onAskDelete={item && onDelete ? () => setAskDelete(true) : undefined} />
        </DialogContent>
      </Dialog>

      <AlertDialog open={askDelete} onOpenChange={setAskDelete}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {item?.name || "arma personalizada"}?</AlertDialogTitle>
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
