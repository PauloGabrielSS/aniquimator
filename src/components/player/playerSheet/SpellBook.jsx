import React from "react";
import { Clock, Cog, Crosshair, Dices, Droplet, Swords, Target, Zap } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { SPRING } from "@/lib/motion";
import { useReducedMotion } from "@/lib/motionPref";
import attributes from "../../../libs/attributes";
import { ClassBadge } from "../../../libs/classIcons";
import { SpellTile, spellTileColor } from "../../../libs/spellIcons";
import { damageType, spellDamageTypes } from "../../../libs/damageTypes";
import { limitFromText } from "../../../libs/skillLimits";
import { spellTargets } from "../../../libs/skillTargets";
import { inCrisis, spellMp } from "../../../libs/spellCost";
import { useTranslate } from "../../../translation/translate";
import { Markdown } from "../../shell/MarkdownField";
import TargetBadges from "../TargetBadges";
import { GambleTable } from "../spells/SpellEntropistGamble";
import { TypeIcon } from "../stats/types";

const isGamble = (s) => s.spellType === "gamble";
const nameOf = (s, t) => (isGamble(s) ? s.spellName || s.name || "Aposta" : s.name === "New Spell" ? "Novo feitiço" : t(s.name || s.spellName || "Feitiço"));
const shape = (s, cls) => (s.isMagisphere ? "Tinkerer" : cls.name);
const Art = ({ spell, cls, className, glyph }) =>
  isGamble(spell) ? (
    <span className={cn("grid shrink-0 place-items-center bg-purple-600 text-white", className)}><Dices className={glyph} /></span>
  ) : (
    <SpellTile spell={spell} cls={shape(spell, cls)} className={className} glyph={glyph} />
  );

/** Custo em PM: gota e número numa etiqueta; em Crise, o custo cheio riscado; sem PM que chegue, quanto falta. */
function MpCost({ cost, full, have, per }) {
  const lack = cost > have;
  const reduced = full != null && full !== cost;
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span className={cn("text-xs", lack ? "font-semibold text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>{lack ? `faltam ${cost - have}` : per}</span>
      <span
        title={`Custa ${cost} PM${per ? ` ${per}` : ""}${reduced ? `, em vez de ${full}, em Crise` : ""}`}
        className={cn("flex h-5 min-w-11 items-center justify-center gap-1 rounded-full px-1.5 text-xs font-bold tabular-nums", lack ? "bg-muted text-muted-foreground" : reduced ? "bg-rose-600 text-white" : "bg-[color-mix(in_oklab,var(--aq-mp,#0284c7)_80%,black)] text-white")}
      >
        <Droplet aria-hidden="true" className="size-2.5 fill-current" />
        {reduced && <s className="text-[0.6875rem] font-semibold opacity-75">{full}</s>}
        {cost}<span className="sr-only"> PM</span>
      </span>
    </span>
  );
}

/** Índice do grimório: os feitiços de cada classe, com o custo do momento. */
function Index({ groups, selected, onSelect, player }) {
  const reduce = useReducedMotion();
  const { t } = useTranslate();
  const have = player.stats?.mp?.current ?? 0;
  return (
    <div className="max-h-[36rem] min-w-0 overflow-y-auto pr-1 [scrollbar-width:thin]">
      {groups.map(({ cls, spells }) => (
        <section key={cls.name} aria-label={t(cls.name)} className="mb-3 last:mb-0">
          {groups.length > 1 && (
            <p className="m-0 mb-1 flex items-center gap-2 px-2 text-xs font-semibold text-muted-foreground">
              <ClassBadge name={cls.name} look={cls.look} size="xs" /> {t(cls.name)}
            </p>
          )}
          {spells.map((s) => {
            const on = s._key === selected;
            const cost = isGamble(s) ? Number(s.mp) || 0 : spellMp(s, player).mp;
            return (
              <button
                key={s._key}
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(s._key)}
                className={cn("relative flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm outline-none transition-[background-color,translate] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", on ? "translate-x-1 bg-primary/15" : "hover:bg-muted/60")}
              >
                <Art spell={s} cls={cls} className="size-7 rounded-lg" glyph="size-4" />
                <span className={cn("min-w-0 flex-1 truncate", on ? "font-semibold" : "font-medium")}>{nameOf(s, t)}</span>
                {/* Aberto, o custo sobe e some: ele já está na página do feitiço. */}
                <motion.span className="flex shrink-0" aria-hidden={on || undefined} initial={false} animate={on ? { opacity: 0, y: reduce ? 0 : -16 } : { opacity: 1, y: 0 }} transition={{ duration: on ? 0.28 : 0.16, ease: [0.23, 1, 0.32, 1] }}>
                <MpCost cost={cost} full={isGamble(s) ? null : Number(s.mp) || 0} have={have} per={isGamble(s) ? "por dado" : Number(s.maxTargets) !== 1 ? "por alvo" : ""} />
                </motion.span>
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}

const Fact = ({ icon: Icon, label, children }) => (
  <div className="flex min-w-0 items-start gap-2 text-sm leading-5">
    <dt className="flex w-20 shrink-0 items-center gap-1.5 text-muted-foreground"><Icon className="size-3.5" />{label}</dt>
    <dd className="m-0 min-w-0 font-medium">{children}</dd>
  </div>
);

/** Página aberta: o feitiço inteiro, com o preparo embaixo. */
function Page({ spell: s, cls, player, attrs, action, children }) {
  const { t } = useTranslate();
  const gamble = isGamble(s);
  const color = gamble ? "#7c3aed" : spellTileColor(s) || "var(--primary)";
  const a1 = attributes[s.attr1]?.shortcaps;
  const a2 = attributes[s.attr2]?.shortcaps;
  const crisisMp = s.crisisMp === "" || s.crisisMp == null ? null : Number(s.crisisMp);
  const reduced = crisisMp != null && inCrisis(player);
  const cost = gamble ? Number(s.mp) || 0 : reduced ? crisisMp : s.mp ?? 0;
  const dmg = s.damage === "" || s.damage == null ? null : Number(s.damage);
  const types = gamble ? [] : spellDamageTypes(s).map((k) => damageType(k)).filter(Boolean);
  const have = player.stats?.mp?.current ?? 0;
  const size = attrs?.[s.attr];
  const many = gamble || Number(s.maxTargets) !== 1;
  return (
    <article className="flex min-h-full flex-col rounded-xl border p-5" style={{ background: `color-mix(in oklab, ${color} 15%, var(--card))`, borderColor: `color-mix(in oklab, ${color} 30%, var(--border))` }}>
      <div className="flex items-start gap-4">
        <Art spell={s} cls={cls} className="size-14 rounded-2xl" glyph="size-8" />
        <div className="min-w-0 flex-1">
          <h4 className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-xl font-bold leading-tight break-words">
            {nameOf(s, t)}
            {s.isOffensive && !gamble && <Zap className="size-4 shrink-0 fill-red-500 text-red-600" aria-label="Ofensivo" />}
          </h4>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {types.map((d) => <span key={d.label} className="inline-flex items-center gap-1 font-semibold text-foreground"><span className="flex scale-[0.85]"><TypeIcon type={d.key} /></span>{d.label}</span>)}
            {s.isMagisphere && <span className="inline-flex items-center gap-1"><Cog className="size-3.5" /> Magisfera</span>}
            {gamble ? <span>Aposta</span> : <TargetBadges targets={spellTargets({ name: s.name, targetDesc: s.targetDesc, isOffensive: s.isOffensive }, t)} limit={limitFromText(s.description)} />}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end text-right">
          <p className={cn("m-0 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-2xl font-bold leading-none tabular-nums text-white", reduced ? "bg-rose-600" : "bg-[color-mix(in_oklab,var(--aq-mp,#0284c7)_80%,black)]")}>
            <Droplet aria-hidden="true" className="size-4 fill-current" />
            {reduced && <s className="text-base font-semibold opacity-75">{s.mp ?? 0}</s>}{cost}
            <span className="text-sm font-semibold">PM</span>
          </p>
          <p className="m-0 mt-1 text-xs text-muted-foreground">{[many && (gamble ? "por dado" : "por alvo"), reduced ? "em Crise" : crisisMp != null && `em Crise: ${crisisMp}`].filter(Boolean).join(" · ")}</p>
          {cost > have && <p className="m-0 text-xs font-semibold text-amber-700 dark:text-amber-300">Faltam {cost - have} PM</p>}
        </div>
      </div>
      <dl className="m-0 mt-4 flex flex-col gap-1.5">
        {!gamble && s.targetDesc && <Fact icon={Target} label="Alvo">{s.targetDesc}</Fact>}
        {!gamble && s.duration && <Fact icon={Clock} label="Duração">{t(s.duration)}</Fact>}
        {!gamble && s.isOffensive && a1 && a2 && <Fact icon={Crosshair} label="Teste">{t(a1)} + {t(a2)}</Fact>}
        {!gamble && s.isOffensive && dmg != null && <Fact icon={Swords} label="Dano">RA + {dmg}</Fact>}
        {gamble && <Fact icon={Dices} label="Dados">{attributes[s.attr]?.shortcaps}{size ? ` (d${size})` : ""}, até {s.maxTargets || 1}</Fact>}
      </dl>
      {gamble ? <div className="mt-4"><GambleTable gamble={s} size={size} compact /></div> : s.description?.trim() && (
        <div className="mt-4 border-t pt-4 text-[0.9375rem] leading-relaxed text-foreground/90" style={{ borderColor: `color-mix(in oklab, ${color} 25%, var(--border))` }}>
          <Markdown terms>{s.description}</Markdown>
        </div>
      )}
      {action && <div className="mt-auto flex items-center justify-end gap-2 pt-5">{action}</div>}
      {children}
    </article>
  );
}

/**
 * Grimório aberto (Feitiços no PC): o índice à esquerda e a página do feitiço escolhido à direita.
 * `groups`: já filtrados. `attrs`: dados atuais dos atributos. `action` e `footer` recebem o feitiço e a classe (botões e painel de preparo).
 */
export default function SpellBook({ groups, selected, onSelect, player, attrs, action, footer }) {
  const reduce = useReducedMotion();
  const all = groups.flatMap((g) => g.spells.map((s) => ({ s, cls: g.cls })));
  const cur = all.find((x) => x.s._key === selected) || all[0];
  if (!cur) return null;
  return (
    <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-4">
      <Index groups={groups} selected={cur.s._key} onSelect={onSelect} player={player} />
        <motion.div key={cur.s._key} initial={{ opacity: 0, x: reduce ? 0 : 14 }} animate={{ opacity: 1, x: 0 }} transition={{ ...SPRING, opacity: { duration: 0.14 } }} className="min-w-0">
          <Page spell={cur.s} cls={cur.cls} player={player} attrs={attrs} action={action?.(cur.s, cur.cls)}>{footer?.(cur.s, cur.cls)}</Page>
        </motion.div>
    </div>
  );
}
