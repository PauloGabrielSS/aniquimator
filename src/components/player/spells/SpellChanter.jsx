import React from "react";
import { EyeOff, Music2, Pencil, Settings2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { useTranslate } from "../../../translation/translate";
import { HowItWorks } from "./TinkererParts";

const VOLUMES = [
  ["low", 10],
  ["medium", 20],
  ["high", 30],
];
const CUSTOM = "magichant_custom_name";

function Group({ title, empty, children }) {
  return (
    <section>
      <h5 className="m-0 mb-1.5 text-xs font-semibold text-muted-foreground">{title}</h5>
      {empty ? <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">{empty}</p> : children}
    </section>
  );
}

/** Magicanto do Virtuoso: volumes, escalas e tons aprendidos. */
export default function SpellChanter({ magichant, onEditKeys, onEditTones, isEditMode, onEdit }) {
  const { t } = useTranslate();
  const keys = magichant.keys || [];
  const tones = magichant.tones || [];
  const hidden = magichant.showInPlayerSheet === false;
  const card = "rounded-xl border bg-background/40 px-3 py-2.5";
  return (
    <div className="tw flex flex-col gap-3 text-left">
      <HowItWorks title="Como o magicanto funciona">
        <ReactMarkdown>{`${t("magichant_details_1")}\n\n- ${t("magichant_details_2")}\n- ${t("magichant_details_3")}\n- ${t("magichant_details_4")}`}</ReactMarkdown>
      </HowItWorks>
      {isEditMode && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={onEditKeys}><Pencil className="size-4" /> Escalas</Button>
          <Button size="sm" onClick={onEditTones}><Pencil className="size-4" /> Tons</Button>
          <Button size="sm" variant="outline" onClick={onEdit}><Settings2 className="size-4" /> Configurar</Button>
          {hidden && <span className="flex items-center gap-1 text-xs text-muted-foreground"><EyeOff className="size-3.5" /> Oculto na ficha</span>}
        </div>
      )}
      <Group title={t("magichant_volume")}>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {VOLUMES.map(([k, mp]) => (
            <li key={k} className={card}>
              <p className="flex items-center justify-between gap-2 text-sm font-semibold">
                {t(`magichant_volume_${k}`)}
                <span className="rounded-md bg-sky-500/12 px-1.5 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-300">{mp} PM</span>
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">{t(`magichant_volume_${k}_target`)}</p>
            </li>
          ))}
        </ul>
      </Group>
      <Group title={`${t("magichant_key")}s (${keys.length})`} empty={keys.length ? null : t("magichant_empty_keys")}>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {keys.map((k, i) => {
            const own = k.name === CUSTOM;
            return (
              <li key={i} className={card}>
                <p className="flex items-center gap-1.5 break-words text-sm font-semibold"><Music2 className="size-4 shrink-0 text-primary" /> {own ? k.customName : t(k.name)}</p>
                <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                  {["type", "status", "attribute", "recovery"].map((f) => (
                    <div key={f} className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">{t(f === "status" ? "magichant_status_effect" : `magichant_${f}`)}</dt>
                      <dd className="break-words font-medium first-letter:uppercase">{own ? k[f] : t(k[f] || "")}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            );
          })}
        </ul>
      </Group>
      <Group title={`Tons (${tones.length})`} empty={tones.length ? null : t("magichant_empty_tones")}>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {tones.map((tone, i) => {
            const own = tone.name === CUSTOM;
            return (
              <li key={i} className={card}>
                <p className="break-words text-sm font-semibold">{own ? tone.customName : t(tone.name)}</p>
                <div className="mt-0.5 text-sm text-foreground/85 [&_p]:m-0"><ReactMarkdown>{(own ? tone.effect : t(tone.effect || "")) || ""}</ReactMarkdown></div>
              </li>
            );
          })}
        </ul>
      </Group>
    </div>
  );
}
