import React from "react";
import { EyeOff, Music2, Pencil, Volume, Volume1, Volume2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { VOLUMES, chantLimit } from "../../../libs/magichant";
import { HowItWorks } from "./TinkererParts";
import { KeyCard, ToneCard } from "./chantParts";

export const VOLUME_ICON = { low: Volume, medium: Volume1, high: Volume2 };

function Group({ title, count, onEdit, empty, children }) {
  return (
    <section aria-label={title}>
      <div className="mb-2 flex min-h-8 items-center gap-2">
        <h5 className="m-0 text-sm font-semibold">{title} {count != null && <span className="ml-0.5 rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{count}</span>}</h5>
        {onEdit && count > 0 && <Button size="sm" variant="outline" className="ml-auto" onClick={onEdit}><Pencil /> Escolher</Button>}
      </div>
      {count === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">{empty}{onEdit && <Button size="sm" onClick={onEdit}><Music2 /> Aprender</Button>}</div>
      ) : children}
    </section>
  );
}

/** Magicanto do Virtuoso na aba de feitiços: volumes, escalas e tons aprendidos. */
export default function SpellChanter({ magichant, player, onEditKeys, onEditTones, isEditMode }) {
  const { t } = useTranslate();
  const keys = magichant.keys || [];
  const tones = magichant.tones || [];
  const limit = chantLimit(player);
  const left = limit - keys.length - tones.length;
  return (
    <div className="tw flex flex-col gap-4 text-left">
      <HowItWorks title="Como o magicanto funciona">
        <ReactMarkdown>{`${t("magichant_details_1")}\n\n- ${t("magichant_details_2")}\n- ${t("magichant_details_3")}\n- ${t("magichant_details_4")}`}</ReactMarkdown>
      </HowItWorks>
      {(magichant.showInPlayerSheet === false || (limit > 0 && left !== 0)) && (
        <div className="flex flex-wrap gap-2 text-xs">
          {limit > 0 && left !== 0 && <span className={cn("rounded-lg px-2 py-1 font-semibold", left > 0 ? "bg-primary/12 text-primary" : "bg-amber-500/15 text-amber-700 dark:text-amber-300")}>{left > 0 ? `Você ainda pode aprender ${left} ${left === 1 ? "escala ou tom" : "escalas ou tons"}` : `${-left} a mais do que o seu NH em Magicanto permite`}</span>}
          {magichant.showInPlayerSheet === false && <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-muted-foreground"><EyeOff className="size-3.5" /> Oculto na ficha</span>}
        </div>
      )}
      <Group title="Volumes">
        <ul className="m-0 grid grid-cols-1 gap-2 p-0 sm:grid-cols-3">
          {VOLUMES.map(([k, mp, who]) => {
            const Icon = VOLUME_ICON[k];
            return (
              <li key={k} title={t(`magichant_volume_${k}_target`)} className="flex list-none items-center gap-2.5 rounded-xl border bg-background/40 px-3 py-2">
                <Icon className="size-5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1"><b className="block text-sm leading-tight">{t(`magichant_volume_${k}`)}</b><span className="block text-xs text-muted-foreground">{who}</span></span>
                <span className="shrink-0 rounded-md bg-sky-500/12 px-1.5 py-0.5 text-xs font-bold text-sky-700 dark:text-sky-300">{mp} PM</span>
              </li>
            );
          })}
        </ul>
      </Group>
      <Group title="Escalas" count={keys.length} onEdit={isEditMode ? onEditKeys : null} empty="Nenhuma escala ainda. Ela dá o tipo de dano, a condição, o Atributo e a recuperação do verso.">
        <div className="grid items-start gap-2 sm:grid-cols-2 lg:grid-cols-3">{keys.map((k, i) => <KeyCard key={i} scale={k} />)}</div>
      </Group>
      <Group title="Tons" count={tones.length} onEdit={isEditMode ? onEditTones : null} empty="Nenhum tom ainda. Ele decide o que o verso faz.">
        <div className="grid items-start gap-2 md:grid-cols-2">{tones.map((x, i) => <ToneCard key={i} tone={x} />)}</div>
      </Group>
    </div>
  );
}
