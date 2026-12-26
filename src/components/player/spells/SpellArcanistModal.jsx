import React, { useMemo } from "react";
import { Input } from "@/components/ui/input";
import MarkdownField from "@/components/shell/MarkdownField";
import { useTranslate } from "../../../translation/translate";
import { useBooks } from "../../../libs/tableBooks";
import arcanaCatalog, { arcanaBooks } from "../../../libs/arcana";
import ClassSpellSettings from "./ClassSpellSettings";
import { Field, NativeSelect } from "../../npc/forms/NpcBasicsForm";

/** Editar um Arcano (Arcanista ou Arcanista revisado, com pulso). Pode partir de um Arcano dos livros. */
export default function SpellArcanistModal({ open, onClose, onSave, onDelete, spell, isRework, playtest = false }) {
  const { t } = useTranslate();
  const allowed = useBooks();
  // Os Arcanos com pulso são do Arcanista revisado; para ele, vêm primeiro. Os outros pedem um pulso inventado.
  const options = useMemo(() => {
    const list = arcanaCatalog.filter((a) => allowed(a.book) || a.name === spell?.name);
    const withPulse = list.filter((a) => a.pulseDesc);
    const others = list.filter((a) => !a.pulseDesc && (playtest || isRework || a.book !== "playtest"));
    return isRework ? [...withPulse, ...others] : others;
  }, [isRework, playtest, allowed, spell?.name]);
  const groups = useMemo(() => {
    const g = {};
    options.forEach((a, i) => (g[arcanaBooks[a.book] || a.book] ||= []).push([a, i]));
    return Object.entries(g);
  }, [options]);
  const fromBook = (a) => ({
    name: a.name,
    domain: a.domain,
    description: `${a.description} (${arcanaBooks[a.book]}, p. ${a.page})`,
    domainDesc: "",
    merge: a.merge || "Fundir",
    mergeDesc: a.mergeDesc,
    ...(isRework && { pulse: a.pulse || "Pulsar", pulseDesc: a.pulseDesc || "" }),
    dismiss: a.dismiss || "Dispensar",
    dismissDesc: a.dismissDesc,
  });
  const line = (d, patch, key, label, max = 50) => (
    <Field label={label}>
      <Input value={d[key] || ""} maxLength={max} onChange={(e) => patch({ [key]: e.target.value })} />
    </Field>
  );
  const text = (d, patch, key, label) => <MarkdownField label={label} value={d[key] || ""} onChange={(v) => patch({ [key]: v })} maxLength={1500} minRows={3} />;
  return (
    <ClassSpellSettings wide open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={spell} title={t("Edit Arcana")} deleteLabel={t("Delete Arcana")} showDefault description="Fundir, dispensar e o domínio do Arcano.">
      {(d, patch) => (
        <>
          <Field label="Arcano dos livros" hint={isRework ? "Os do material de teste já vêm com pulso. Ao usar um Arcano dos livros, crie um pulso para ele e tire 10 do dano de dispensar." : "Escolha um Arcano para preencher os campos abaixo. Você ainda pode editar tudo."}>
            <NativeSelect value="" onChange={(v) => v !== "" && patch(fromBook(options[Number(v)]))}>
              <option value="">Escolher…</option>
              {groups.map(([book, list]) => (
                <optgroup key={book} label={book}>
                  {list.map(([a, i]) => <option key={i} value={i}>{a.name} — {a.domain}</option>)}
                </optgroup>
              ))}
            </NativeSelect>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            {line(d, patch, "name", t("Arcana Name"))}
            {line(d, patch, "domain", t("Domain"))}
          </div>
          {line(d, patch, "description", t("Arcana Description"), 300)}
          {text(d, patch, "domainDesc", t("Domain Description"))}
          {line(d, patch, "merge", t("Merge Name"))}
          {text(d, patch, "mergeDesc", t("Merge Description"))}
          {isRework && (
            <>
              {line(d, patch, "pulse", t("Pulse Name"))}
              {text(d, patch, "pulseDesc", t("Pulse Benefit"))}
            </>
          )}
          {line(d, patch, "dismiss", t("Dismiss Name"))}
          {text(d, patch, "dismissDesc", t("Dismiss Description"))}
        </>
      )}
    </ClassSpellSettings>
  );
}
