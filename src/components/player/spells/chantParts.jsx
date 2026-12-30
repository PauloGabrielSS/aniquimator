import React from "react";
import { Anvil, Dice5, Flame, FlaskConical, HeartPulse, Moon, Mountain, Music2, Shapes, Snowflake, Sun, Wind, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { readKey, toneLook, toneName, CUSTOM } from "../../../libs/magichant";
import { SPELL_TILE } from "../../../libs/spellIcons";
import { TypeIcon } from "../stats/types";
import ClassTile from "./ClassTile";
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

const TYPE_ICON = { fire: Flame, ice: Snowflake, bolt: Zap, wind: Wind, earth: Mountain, light: Sun, dark: Moon, physical: Anvil, poison: FlaskConical };

/** Escala num disco, na cor e com o ícone do tipo de dano dela. */
export function KeyBadge({ k, className }) {
  const Icon = TYPE_ICON[k.type] || Music2;
  return <ClassTile shape="disc" color={SPELL_TILE[k.type]} icon={<Icon />} className={className} />;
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
        <ClassTile shape="disc" icon={<Icon />} />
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
