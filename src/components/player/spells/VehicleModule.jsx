import { memo, useState } from "react";
import { ChevronDown, Copy, Settings2, Shield, Trash2, TriangleAlert } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import MarkdownField from "@/components/shell/MarkdownField";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import attributes from "../../../libs/attributes";
import weaponCategories from "../../../libs/weaponCategories";
import { moduleTypes } from "../../../libs/pilotVehicleData";
import ModuleDropdown from "./ModuleDropdown";
import { Field, NativeSelect } from "../../npc/forms/NpcBasicsForm";
import { Toggle } from "../equipment/GearEditor";
import { typeLabel } from "@/libs/damageTypes";

const DAMAGE = ["Physical", "Air", "Bolt", "Dark", "Earth", "Fire", "Ice", "Light", "Poison"];

/** Um módulo do veículo: equipar, mão (armas), e os números (editáveis só nos personalizados). */
const VehicleModule = memo(({ module, moduleIndex, vehicleIndex, canEquip, blockReason, onModuleChange, onDeleteModule, onCloneModule, vehicle }) => {
  const { t } = useTranslate();
  const [open, setOpen] = useState(false);
  const set = (field, value) => onModuleChange(vehicleIndex, moduleIndex, field, value);
  const custom = ["pilot_custom_armor", "pilot_custom_weapon", "pilot_custom_support"].includes(module.name);
  const weapon = module.type === "pilot_module_weapon";
  const armor = module.type === "pilot_module_armor";
  const support = module.type === "pilot_module_support";
  const num = (field, label) => (
    <Field label={label}>
      <Input type="number" value={module[field] || 0} disabled={!custom} onChange={(e) => set(field, parseInt(e.target.value, 10) || 0)} />
    </Field>
  );
  const slot = module.equippedSlot || (module.isShield ? "off" : "main");
  const offHandShield = vehicle.modules.some((m) => m !== module && m.equipped && m.isShield && (m.equippedSlot === "off" || !m.equippedSlot));
  const hands = weapon && module.equipped && (
    module.cumbersome ? (
      <span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold">{t("mo_abbr")}</span>
    ) : (
      <div role="radiogroup" aria-label={t("Hand")} className="inline-flex rounded-lg border p-0.5" onClick={(e) => e.stopPropagation()}>
        {[["main", t("m_abbr"), module.isShield && !offHandShield], ["off", t("o_abbr"), !module.isShield && vehicle.modules.some((m) => m.equipped && m.isShield && m.equippedSlot === "off")]].map(([v, label, dis]) => (
          <button key={v} type="button" role="radio" aria-checked={slot === v} disabled={dis} title={v === "main" ? t("main_hand") : t("off_hand")} onClick={() => set("equippedSlot", v)} className={cn("min-h-7 min-w-8 rounded-md px-2 text-xs font-semibold disabled:opacity-40", slot === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {label}
          </button>
        ))}
      </div>
    )
  );

  return (
    <div className={cn("rounded-xl border", module.equipped ? "border-emerald-500/40 bg-emerald-500/5" : "bg-background")}>
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <Button size="sm" variant={module.equipped ? "default" : "outline"} className={module.equipped ? "bg-emerald-600 text-white hover:bg-emerald-700" : undefined} disabled={!module.equipped && !canEquip} onClick={() => set("equipped", !module.equipped)}>
          {module.equipped ? t("Equipped") : t("Equip")}
        </Button>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 truncate text-sm font-semibold">
              {custom ? module.customName || t("pilot_custom") : t(module.name)}
              {module.cumbersome && <TriangleAlert className="size-3.5 text-amber-600" aria-label={t("pilot_cumbersome")} />}
              {module.isShield && <Shield className="size-3.5 text-sky-600" aria-label={t("pilot_shield")} />}
              {module.isComplex && <Settings2 className="size-3.5 text-violet-600" aria-label={t("pilot_complex")} />}
            </span>
            <span className="block text-xs text-muted-foreground">
              {typeLabel(t, module.type)}
              {weapon && module.equipped && <> · {module.cumbersome ? t("both_hand") : slot === "main" ? t("main_hand") : t("off_hand")}</>}
            </span>
          </span>
          <ChevronDown className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
        {hands}
        <Button size="icon" variant="ghost" onClick={() => onDeleteModule(vehicleIndex, moduleIndex)} aria-label="Remover módulo"><Trash2 /></Button>
      </div>
      {blockReason && <p className="-mt-1 px-3 pb-2 text-xs text-muted-foreground">{blockReason}</p>}
      {open && (
        <div className="flex flex-col gap-3 border-t px-3 py-3">
          {!custom && (weapon || armor || support) && <p className="m-0 text-xs text-muted-foreground">Os números deste módulo vêm do livro. Para mudá-los, use “{t("Clone to Custom")}” no fim do bloco.</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={t("Module")}><ModuleDropdown value={module.name} onChange={(e) => set("name", e.target.value)} /></Field>
            {custom && (
              <>
                <Field label={t("pilot_custom")}><Input value={module.customName || ""} maxLength={60} onChange={(e) => set("customName", e.target.value)} /></Field>
                <Field label={t("Type")}>
                  <NativeSelect value={module.type || ""} onChange={(v) => set("type", v)}>
                    {moduleTypes.map((ty) => <option key={ty} value={ty}>{t(ty)}</option>)}
                  </NativeSelect>
                </Field>
              </>
            )}
          </div>
          {custom ? (
            <MarkdownField label={t("Description")} value={module.description || ""} onChange={(v) => set("description", v)} maxLength={1500} minRows={2} />
          ) : (
            module.description && <div className="rounded-lg bg-muted/40 px-3 py-2 text-sm [&_p]:m-0"><ReactMarkdown>{t(module.description)}</ReactMarkdown></div>
          )}
          {weapon && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Toggle checked={!!module.isShield} onChange={(v) => set("isShield", v)} label={t("pilot_shield")} hint={t("pilot_defensive_equipment")} />
                <Toggle checked={!!module.cumbersome} onChange={(v) => set("cumbersome", v)} label={t("pilot_cumbersome")} hint={t("pilot_prevents_other_weapons")} />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label={t("Category")}>
                  <NativeSelect value={module.category || ""} disabled={!custom} onChange={(v) => set("category", v)}>
                    <option value="">—</option>
                    {weaponCategories.map((c) => <option key={c} value={c}>{t(c)}</option>)}
                  </NativeSelect>
                </Field>
                {[["att1", "might"], ["att2", "dexterity"]].map(([k, d]) => (
                  <Field key={k} label={k === "att1" ? "Atributo 1" : "Atributo 2"}>
                    <NativeSelect value={module[k] || d} disabled={!custom} onChange={(v) => set(k, v)}>
                      {Object.keys(attributes).map((a) => <option key={a} value={a}>{t(attributes[a].long)}</option>)}
                    </NativeSelect>
                  </Field>
                ))}
                <Field label={t("Range")}>
                  <NativeSelect value={module.range || "Melee"} disabled={!custom} onChange={(v) => set("range", v)}>
                    <option value="Melee">{t("Melee")}</option>
                    <option value="Ranged">{t("Ranged")}</option>
                  </NativeSelect>
                </Field>
                {num("prec", t("Precision Modifier"))}
                {num("damage", t("Damage Modifier"))}
                <Field label={t("Damage Type")}>
                  <NativeSelect value={module.damageType || "Physical"} disabled={!custom} onChange={(v) => set("damageType", v)}>
                    {DAMAGE.map((d) => <option key={d} value={d}>{typeLabel(t, d)}</option>)}
                  </NativeSelect>
                </Field>
                {num("cost", t("Cost"))}
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
                <Field label={t("Quality")}><Input value={module.quality || ""} disabled={!custom} onChange={(e) => set("quality", e.target.value)} /></Field>
                {num("qualityCost", t("Cost of Quality"))}
              </div>
            </>
          )}
          {armor && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="col-span-2 sm:col-span-1"><Toggle checked={!!module.martial} disabled={!custom} onChange={(v) => set("martial", v)} label={t("Martial")} /></div>
              {num("def", t("Defense"))}
              {num("mdef", t("M. Defense"))}
              {num("cost", t("Cost"))}
            </div>
          )}
          {support && <Toggle checked={!!module.isComplex} disabled={!custom} onChange={(v) => set("isComplex", v)} label={t("pilot_complex")} hint={t("pilot_takes_two_slots")} />}
          {!custom && onCloneModule && (
            <Button variant="outline" size="sm" className="self-start" onClick={() => onCloneModule(vehicleIndex, moduleIndex)}><Copy /> {t("Clone to Custom")}</Button>
          )}
        </div>
      )}
    </div>
  );
});
VehicleModule.displayName = "VehicleModule";
export default VehicleModule;
