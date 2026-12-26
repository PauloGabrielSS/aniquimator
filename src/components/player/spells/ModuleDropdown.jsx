import { memo } from "react";
import { useTranslate } from "../../../translation/translate";
import { availableModules } from "../../../libs/pilotVehicleData";
import { NativeSelect } from "../../npc/forms/NpcBasicsForm";

/** Lista de módulos do Piloto (armadura, arma, suporte). `onChange` recebe um evento, como antes. */
const ModuleDropdown = memo(({ value, onChange, disabled }) => {
  const { t } = useTranslate();
  return (
    <NativeSelect value={value} onChange={(v) => onChange({ target: { value: v } })} disabled={disabled} aria-label={t("Module")}>
      <optgroup label={t("pilot_module_armor")}>
        {availableModules.armor.map((m) => <option key={m.name} value={m.name}>{t(m.name)}</option>)}
      </optgroup>
      <optgroup label={t("pilot_module_weapon")}>
        {availableModules.weapon.map((m) => <option key={m.name} value={m.name}>{t(m.name)} ({t(m.category)}){m.cumbersome ? ` · ${t("pilot_cumbersome")}` : ""}</option>)}
      </optgroup>
      <optgroup label={t("pilot_module_support")}>
        {availableModules.support.map((m) => <option key={m.name} value={m.name}>{t(m.name)}{m.isComplex ? ` · ${t("pilot_complex")}` : ""}</option>)}
      </optgroup>
    </NativeSelect>
  );
});
ModuleDropdown.displayName = "ModuleDropdown";
export default ModuleDropdown;
