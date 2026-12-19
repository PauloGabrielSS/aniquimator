import React from "react";
import { HeartPulse, Music2, Shapes, Dice5 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { readKey, toneLook, toneName, CUSTOM } from "../../../libs/magichant";
import { TypeIcon } from "../stats/types";
import { CONDITION_ICON } from "../playerSheet/CharacterOverview";
import { Md } from "./TinkererParts";

const Fact = ({ icon, label, children }) => (
  <span className="inline-flex min-w-0 items-center gap-1.5 rounded-lg bg-muted/60 px-2 py-1 text-xs" title={label}>
    <span className="shrink-0 text-muted-foreground [&_svg]:size-3.5">{icon}</span>
    <span className="sr-only">{label}:</span>
    <span className="min-w-0 truncate font-medium first-letter:uppercase">{children || "—"}</span>
  </span>
);

/** O que a escala empresta aos tons: tipo de dano, condição, atributo e recuperação. */
export function KeyFacts({ k, className }) {
  const Cond = CONDITION_ICON[k.cond] || Shapes;
  return (
    <span className={cn("grid grid-cols-2 gap-1", className)}>
      <Fact label="Tipo de dano" icon={k.type ? <TypeIcon type={k.type} /> : <Shapes />}>{k.typeText}</Fact>
      <Fact label="Condição" icon={<Cond />}>{k.status}</Fact>
      <Fact label="Atributo" icon={<Dice5 />}>{k.attribute}</Fact>
      <Fact label="Recuperação" icon={<HeartPulse />}>{k.recovery}</Fact>
    </span>
  );
}

export function KeyBadge({ k, className }) {
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-sm [&_svg]:size-5", className)} style={{ background: `linear-gradient(145deg, ${k.color}, color-mix(in oklab, ${k.color} 50%, black))` }}>
      <Music2 />
    </span>
  );
}

/** Card de escala, na cor do tipo de dano dela. */
export function KeyCard({ scale, active, action }) {
  const { t } = useTranslate();
  const k = readKey(scale, t);
  return (
    <article className="flex flex-col gap-2 rounded-xl border bg-background/40 p-3" style={{ borderColor: `color-mix(in oklab, ${k.color} ${active ? 80 : 35}%, transparent)`, background: active ? `color-mix(in oklab, ${k.color} 9%, transparent)` : undefined }}>
      <div className="flex items-center gap-2.5">
        <KeyBadge k={k} />
        <h4 className="m-0 min-w-0 flex-1 break-words font-bold leading-tight">{k.name}</h4>
        {action}
      </div>
      <KeyFacts k={k} />
    </article>
  );
}

/** Card de tom: ícone, resumo em poucas palavras e o efeito. */
export function ToneCard({ tone, active, action }) {
  const { t } = useTranslate();
  const { icon: Icon, short } = toneLook(tone);
  return (
    <article className={cn("flex flex-col gap-2 rounded-xl border bg-background/40 p-3", active && "border-primary/70 bg-primary/5")}>
      <div className="flex items-center gap-2.5">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", active ? "bg-primary text-primary-foreground" : "bg-primary/12 text-primary")}><Icon className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <h4 className="m-0 break-words font-bold leading-tight">{toneName(tone, t)}</h4>
          {short && <p className="m-0 text-xs text-muted-foreground">{short}</p>}
        </div>
        {action}
      </div>
      <Md>{(tone.name === CUSTOM ? tone.effect : t(tone.effect || "")) || "Sem efeito escrito."}</Md>
    </article>
  );
}
