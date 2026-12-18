import React, { useEffect, useState } from "react";
import { Check, ChevronDown, Coins, Shuffle, Sparkles, Trash2, Wand2, Wrench } from "lucide-react";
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
import { customDefense } from "../../../../libs/customWeaponForm";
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
const checkKey = (c) => `${c?.att1}_${c?.att2}`;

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

function CustomizationPicker({ form, onToggle, second, t }) {
  const used = form.customizations.reduce((s, c) => s + (c.customCost || 0), 0);
  return (
    <Section title="Personalizações" right={<span className={cn("text-[11px] font-semibold tabular-nums", used > MAX_POINTS ? "text-rose-500" : "text-muted-foreground")}>{used}/{MAX_POINTS} pontos</span>}>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {customizations.map((c) => {
          const on = has(form.customizations, c.name);
          const locked = second && c.name === TRANSFORMING;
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
                <span className="block text-[11px] text-muted-foreground">
                  {HINTS[c.name]}
                  {c.martial ? " · Marcial" : ""}
                </span>
              </span>
              <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">{c.customCost} pt{c.customCost > 1 ? "s" : ""}</span>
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
function FormFields({ form, setForm, second, namePlaceholder, children, t }) {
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
      <Section title={second ? "Nome da segunda forma" : "Nome"}>
        <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={namePlaceholder} />
      </Section>
      <div className="grid gap-4 sm:grid-cols-2">
        <Section title="Categoria">
          <select value={form.category} onChange={(e) => set("category", e.target.value)} aria-label="Categoria" className="h-9 w-full rounded-md border bg-background px-2 text-sm outline-none focus:border-primary">
            {categories.map((c) => (
              <option key={c} value={c}>
                {t(c)}
              </option>
            ))}
          </select>
        </Section>
        <Section title="Alcance">
          <Segmented value={form.range} onChange={(v) => set("range", v)} options={range.map((r) => [r, t(r)])} />
        </Section>
      </div>
      <Section title="Atributos de precisão">
        <Segmented
          value={checkKey(form.accuracyCheck)}
          onChange={(v) => set("accuracyCheck", accuracyChecks.find((c) => checkKey(c) === v))}
          options={accuracyChecks.map((c) => [checkKey(c), `${attrShort(c.att1)} + ${attrShort(c.att2)}`])}
        />
      </Section>
      <CustomizationPicker form={form} onToggle={toggle} second={second} t={t} />
      <Section title="Tipo de dano" hint={typeEnabled ? (!form.overrideDamageType && form.type === "physical" ? "Elemental pede um tipo que não seja físico. Escolha um." : null) : "Físico. Escolha Elemental, ou substitua o tipo nos modificadores extras, para mudar."}>
        {typeEnabled && (
          <TypePills noPhysical={!form.overrideDamageType} value={form.overrideDamageType ? form.customDamageType : form.type} onChange={(v) => set(form.overrideDamageType ? "customDamageType" : "type", v)} />
        )}
      </Section>
      {children}
      {doubled.length > 0 && (
        <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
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

function FormPreview({ weapon, quality, label, t }) {
  const d = customDefense(weapon.original);
  const type = DAMAGE_TYPES.find((d) => d.key === weapon.type);
  return (
    <div className="space-y-3 rounded-2xl border bg-gradient-to-b from-primary/10 to-transparent p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          {weapon.isSecondaryForm ? <Shuffle className="size-5" /> : <Wrench className="size-5" />}
        </span>
        <div className="min-w-0">
          {label && <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>}
          <p className="truncate text-base font-bold leading-tight">{weapon.name || "Sem nome"}</p>
          <p className="text-xs text-muted-foreground">
            {t(weapon.category)}
            {weapon.martial ? " · Marcial" : ""}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5 text-center">
        <Big label="Precisão" value={`${attrShort(weapon.att1)}+${attrShort(weapon.att2)}`} sub={weapon.prec ? signed(weapon.prec) : ""} />
        <Big label="Dano" value={`RA ${signed(weapon.damage)}`} sub={type?.label} color={type?.color} />
        <Big label="Mãos" value="Duas" />
        <Big label="Alcance" value={weapon.melee ? "Corpo a corpo" : "Distância"} />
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
});

/** Conteúdo da janela: montado a cada abertura, então começa sempre do item. */
function EditorBody({ item, onClose, onSave, onAskDelete }) {
  const { t } = useTranslate();
  const [f, setF] = useState(() => initialState(item));
  const [tab, setTab] = useState("first");
  const transforming = has(f.first.customizations, TRANSFORMING);
  const current = transforming ? tab : "first";

  useEffect(() => {
    if (!transforming) setTab("first");
  }, [transforming]);

  const setForm = (which) => (fn) => setF((s) => ({ ...s, [which]: fn(s[which]) }));
  const second = transforming ? withTransforming(f.second) : f.second;
  const cost = 300 + (transforming ? 100 : 0) + num(f.qualityCost);

  // Parte do item salvo para não perder a forma ativa, a ordem etc.
  const draft = {
    ...item,
    ...writeForm(f.first, "first"),
    ...writeForm(second, "second"),
    quality: f.quality,
    qualityCost: num(f.qualityCost),
    selectedQuality: f.selectedQuality,
    cost,
    hands: 2,
    isEquipped: !!item?.isEquipped,
    dataType: "weapon",
  };
  draft.martial = normalizeCustom({ ...draft, activeForm: "primary" }).martial;

  const save = () => onSave({ ...draft, name: draft.name.trim() || "Arma personalizada" });

  return (
    <>
      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-5 p-5">
          {transforming && <Segmented value={current} onChange={setTab} options={[["first", "Forma principal"], ["second", "Segunda forma"]]} />}
          {current === "first" ? (
            <FormFields key="first" form={f.first} setForm={setForm("first")} namePlaceholder="Nome da arma" t={t}>
              <Section title="Qualidade" hint={transforming ? "Vale para as duas formas." : null}>
                <QualityField
                  list={qualities}
                  selected={f.selectedQuality}
                  quality={f.quality}
                  cost={f.qualityCost}
                  onPick={(q) => setF((s) => ({ ...s, selectedQuality: q?.name || "", quality: q ? q.quality : s.quality, qualityCost: q ? q.cost : s.qualityCost }))}
                  onText={(v) => setF((s) => ({ ...s, quality: v }))}
                  onCost={(v) => setF((s) => ({ ...s, qualityCost: v }))}
                />
              </Section>
            </FormFields>
          ) : (
            <FormFields key="second" second form={second} setForm={(fn) => setForm("second")((s) => fn(withTransforming(s)))} namePlaceholder={`${f.first.name || "Arma"} (forma 2)`} t={t} />
          )}
        </div>
        <aside className="border-t bg-muted/20 p-5 md:border-l md:border-t-0">
          <div className="space-y-3 md:sticky md:top-0">
            <FormPreview weapon={normalizeCustom({ ...draft, activeForm: "primary" })} quality={f.quality} label={transforming ? "Forma principal" : null} t={t} />
            {transforming && <FormPreview weapon={normalizeCustom({ ...draft, activeForm: "secondary" })} quality={f.quality} label="Segunda forma" t={t} />}
            <div className="flex items-center justify-between rounded-lg bg-amber-500/10 px-3 py-2">
              <span className="text-xs font-semibold uppercase text-amber-700 dark:text-amber-300">Custo</span>
              <span className="flex items-center gap-1 text-lg font-black tabular-nums text-amber-700 dark:text-amber-300">
                <Coins className="size-4" /> {cost} z
              </span>
            </div>
          </div>
        </aside>
      </div>
      <DialogFooter className="flex-row items-center gap-2 border-t px-5 py-3">
        {onAskDelete && (
          <Button variant="ghost" className="mr-auto text-muted-foreground hover:text-red-500" onClick={onAskDelete}>
            <Trash2 /> Excluir
          </Button>
        )}
        <Button variant="ghost" onClick={onClose} className={cn(!onAskDelete && "ml-auto")}>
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
