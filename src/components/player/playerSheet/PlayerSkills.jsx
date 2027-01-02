import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, Compass, Crown, Infinity as InfinityIcon, Layers, Plus, RotateCcw, Search, Swords, Undo2, Zap } from "lucide-react";
import { motion } from "motion/react";
import { SPRING } from "@/lib/motion";
import { useReducedMotion } from "@/lib/motionPref";
import { useMedia } from "@/hooks/useMedia";
import useHold, { HOLD_FILL } from "@/hooks/useHold";
import QuickAddClass, { canAddClass } from "../classes/QuickAddClass";
import SkillPrep, { canPrepare } from "./SkillPrep";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { SectionCard } from "../informations/EditPlayerBasics";
import { Markdown } from "../../shell/MarkdownField";
import { SkillStars } from "../classes/PlayerClassCard";
import { cascade } from "@/lib/moves";
import { TextNumbers, usePlayerNumbers } from "@/components/shell/TextMath";
import { InnerLine } from "@/components/shell/Frames";
import { ClassBadge, classColor } from "../../../libs/classIcons";
import { readableOn } from "@/theme/build";
import DetailPanel from "../../shell/DetailPanel";
import ShowToTable from "../../table/ShowToTable";
import { SkillIcon } from "../../../libs/skillIcons";
import { skillTargets } from "../../../libs/skillTargets";
import heroicSkills from "../../../libs/heroicSkills";
import { LIMITS, skillLimit } from "../../../libs/skillLimits";
import { canTrack, isUsed, toggleUse } from "../../../libs/moments";
import { Button } from "@/components/ui/button";
import ExpandSearch from "@/components/shell/ExpandSearch";
import { useSheetJump } from "@/lib/sheetJump";
import TargetBadges from "../TargetBadges";
import { USE_GROUPS, USE_IDS, useOf } from "../../../libs/skillUse";

function LevelPips({ value, max }) {
  return <SkillStars current={value} max={Math.min(10, max || value || 1)} size="size-3.5" />;
}

const HEROIC_NAMES = new Set(heroicSkills.map((h) => h.name));

const plain = (md) =>
  String(md || "")
    .replace(/\*\*|__|\*|`|#+\s/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .trim();

/** Abre o preparo da habilidade na ilha (o preparo fica no topo do painel, em PlayerSkills). */
function PrepareButton({ skill, desc, onPrepare, className }) {
  if (!onPrepare || !canPrepare(skill, desc)) return null;
  return <Button data-ripple size="sm" className={className} onClick={() => onPrepare(skill)}><Zap className="size-3.5" /> Preparar</Button>;
}

/** Nome, texto, alvos e limite de uso, já traduzidos. */
export function skillInfo(skill, t) {
  const name = skill.isHomebrew ? skill.skillName : t(skill.skillName);
  const desc = skill.isHomebrew ? skill.description : t(skill.description);
  return { name, desc, targets: skillTargets(skill, plain(desc)), limit: skillLimit(skill, desc) };
}

// Heroicas têm desenho próprio; as criadas pelo grupo ficam com a coroa.
export const SkillGlyph = ({ skill, className }) =>
  skill.heroic ? (
    <SkillIcon skillName={skill.skillName} fallback={Crown} className={cn("text-amber-600 opacity-100 dark:text-amber-400", className)} />
  ) : (
    <SkillIcon skillName={skill.skillName} className={cn("text-primary", className)} />
  );

/** Marca a habilidade limitada como usada, ou libera de novo. */
export function UseToggle({ skill, limit, player, setPlayer, full }) {
  if (!canTrack(limit)) return null;
  const used = isUsed(player, skill);
  if (!setPlayer) return used ? <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[0.6875rem] font-semibold text-muted-foreground">Usada</span> : null;
  return (
    <Button
      size="sm"
      variant={used ? "secondary" : "outline"}
      aria-pressed={used}
      title={used ? "Marcar como disponível de novo" : `${LIMITS[limit.key]}: marcar que já usou`}
      className={cn("shrink-0", !full && "h-7 px-2 text-xs")}
      onClick={() => toggleUse(setPlayer, skill, limit)}
    >
      {used ? <RotateCcw className="size-3" /> : <Check className="size-3" />}
      <span className={cn(!full && "max-sm:sr-only")}>{used ? "Usada" : full ? "Marcar como usada" : "Usar"}</span>
    </Button>
  );
}

// Começo do resumo, para a linha fechada. Pula frases que só dizem como o poder é adquirido.
const GENERIC = /^(cada vez que (você )?adquir|ao adquirir|quando você adquire este poder|você aprendeu)/i;
function oneLine(desc) {
  const s = plain(desc).replace(/[【】]/g, " ").replace(/\s+/g, " ").trim();
  const first = s.split(/(?<=[.!?])\s+/)[0] || "";
  if (!GENERIC.test(first)) return first;
  // "Cada vez que adquirir este poder, aprenda um feitiço…" → "Aprenda um feitiço…"
  const rest = first.slice(first.indexOf(",") + 1).trim();
  return first.includes(",") && rest ? rest[0].toUpperCase() + rest.slice(1) : first;
}
const shortLimit = (key) => (LIMITS[key] || "").replace(/^Uma vez por /, "1x ");

/** Selo da classe na cor dela (ou o dourado das Heroicas). */
function ClassTag({ skill, tag, cls, className }) {
  if (skill.heroic)
    return (
      <span className={cn("shrink-0 items-center gap-0.5 rounded bg-amber-500 px-1.5 py-px text-[0.625rem] font-semibold text-amber-950", className)}>
        <Crown className="size-2.5" /> Heroica
      </span>
    );
  if (!tag) return null;
  const color = classColor(cls);
  return (
    <span className={cn("shrink-0 rounded bg-muted px-1.5 py-px text-[0.625rem] font-semibold", className)} style={color ? { background: color, color: readableOn(color) } : undefined}>
      {tag}
    </span>
  );
}

/** "Mostrar à mesa" da habilidade (com confirmação). */
function ShowSkill({ skill, info, tag, cls, player }) {
  return (
    <ShowToTable
      player={player}
      name={info.name}
      card={() => ({
        kind: "skill",
        name: info.name,
        icon: skill.skillName,
        by: player?.name || "",
        cls: tag || "",
        color: classColor(cls) || "",
        heroic: !!skill.heroic,
        lvl: skill.heroic ? 0 : skill.currentLvl || 0,
        max: skill.maxLvl || 0,
        limit: info.limit?.key ? LIMITS[info.limit.key] : "",
        targets: Object.keys(info.targets || {}).filter((k) => info.targets[k]),
        text: info.desc || "",
      })}
    />
  );
}

/** Janela com tudo da habilidade, no meio da tela. */
function SkillPanel({ open, onOpenChange, skill, info, tag, cls, onPrepare, player, setPlayer, onMove }) {
  const { name, desc, limit } = info;
  const color = skill.heroic ? "#d97706" : classColor(cls) || "var(--primary)";
  return (
    <DetailPanel
      open={open}
      onOpenChange={onOpenChange}
      title={name}
      hero={
        <div className="flex items-center gap-3 px-5 pb-4 pt-5 pr-12" style={{ background: `color-mix(in oklab, ${color} 16%, transparent)` }}>
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-background shadow-sm" style={{ color }}>
            <SkillGlyph skill={skill} className="size-8" />
          </span>
          <span className="min-w-0">
            <span className="block text-lg font-semibold leading-tight">{name}</span>
            <span className="mt-1.5 flex flex-wrap items-center gap-2">
              <ClassTag skill={skill} tag={tag} cls={cls} className="flex" />
              {!skill.heroic && (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <LevelPips value={skill.currentLvl} max={skill.maxLvl} /> NH {skill.currentLvl}
                  {skill.maxLvl ? `/${skill.maxLvl}` : ""}
                </span>
              )}
            </span>
          </span>
        </div>
      }
      footer={
        (canTrack(limit) || onMove || setPlayer) && (
          <>
            {setPlayer && <ShowSkill skill={skill} info={info} tag={tag} cls={cls} player={player} />}
            {onMove && <MoveUse skill={skill} desc={desc} onMove={onMove} className="" />}
            <span className="ml-auto flex flex-wrap gap-2">
              <UseToggle skill={skill} limit={limit} player={player} setPlayer={setPlayer} full />
              <PrepareButton skill={skill} desc={desc} onPrepare={onPrepare} />
            </span>
          </>
        )
      }
    >
      <TargetBadges targets={info.targets} limit={limit} labeled className="mb-3" />
      {limit?.note && <p className="mb-3 text-xs text-muted-foreground">{limit.note}</p>}
      {desc?.trim() ? <Markdown terms className="text-foreground/90">{desc}</Markdown> : <p className="text-sm text-muted-foreground">Sem descrição.</p>}
    </DetailPanel>
  );
}

/** Cor da classe (dourada nas Heroicas), para pintar o card; `ink` é ela clareada ou escurecida para o texto. */
const paint = (skill, cls) => ({ "--cls": skill.heroic ? "#d9a11c" : classColor(cls) || "var(--primary)" });
const INK = "text-[color-mix(in_oklab,var(--cls)_82%,black)] dark:text-[color-mix(in_oklab,var(--cls)_52%,white)]";

/** Fundo neutro dos cards: a cor da classe fica na lombada, no texto da classe e na borda do que dá para usar. */
const PLAIN = "bg-[color-mix(in_oklab,var(--foreground)_4%,var(--card))]";

/** Card da visão "Por uso": lombada na cor da classe com o desenho, e o texto em fundo neutro. Clicar abre a janela. */
function SkillLine({ skill, t, player, setPlayer, tag, cls, onOpen, onPrepare, active }) {
  const info = skillInfo(skill, t);
  const { name, limit, desc, targets } = info;
  const used = isUsed(player, skill);
  const line = oneLine(desc);
  const prepares = !!onPrepare && canPrepare(skill, desc);
  const ready = !used && (prepares || canTrack(limit));
  return (
    <li
      data-skill-card
      style={paint(skill, cls)}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-xl border pl-13 transition-[border-color,translate,scale] duration-200 hover:-translate-y-0.5 has-[>button:active]:scale-[0.99] hover:border-[var(--cls)] has-[button:focus-visible]:border-[var(--cls)]",
        PLAIN,
        ready && "border-[color-mix(in_oklab,var(--cls)_42%,var(--border))]",
        active && "border-[var(--cls)]"
      )}
    >
      {/* Presa ao card, não ao botão: o botão encolhe ao ser apertado e levaria a lombada junto. */}
      <span aria-hidden="true" data-spine className={cn("pointer-events-none absolute inset-y-0 left-0 grid w-13 place-items-center bg-[color-mix(in_oklab,var(--foreground)_7%,var(--card))]")}>
        {/* Gasta, a cor escorre; quando volta (novo turno, nova cena…), enche de novo. */}
        <motion.span data-full={!used || undefined} className="absolute inset-0 origin-bottom bg-[color-mix(in_oklab,var(--cls)_22%,var(--card))] dark:bg-[color-mix(in_oklab,var(--cls)_34%,var(--card))]" initial={false} animate={{ scaleY: used ? 0 : 1 }} transition={SPRING} />
        <SkillGlyph skill={skill} className={cn("relative size-7 transition-[color,opacity] duration-300", used ? "text-muted-foreground opacity-60" : INK)} />
      </span>
      <button type="button" data-no-press aria-haspopup="dialog" onClick={onOpen} className={cn("-ml-13 flex min-w-0 flex-1 items-start py-3 pl-[4.125rem] pr-3 text-left outline-none transition-[opacity,filter] duration-300", used && "opacity-50 grayscale")}>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="min-w-0 text-[0.9375rem] font-semibold leading-tight [overflow-wrap:anywhere]">{name}</span>
            {limit?.key && <span className="shrink-0 text-[0.6875rem] font-semibold text-amber-700 dark:text-amber-300">{shortLimit(limit.key)}</span>}
          </span>
          <span className={cn("mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium", INK)}>
            {skill.heroic ? <span className="flex items-center gap-1"><Crown className="size-3" /> Heroica</span> : <SkillStars current={skill.currentLvl} max={Math.min(10, skill.maxLvl || skill.currentLvl || 1)} size="size-3.5" plain />}
            {!skill.heroic && tag && <span>{tag}</span>}
            <TargetBadges targets={targets} />
          </span>
          {line && <span className="mt-1 line-clamp-2 text-[0.8125rem] leading-snug text-foreground/75">{line}</span>}
        </span>
      </button>
      {(prepares || canTrack(limit)) && (
        <span className="flex flex-wrap justify-end gap-1.5 px-3 pb-2.5">
          {prepares && (
            <Button size="sm" variant="outline" className="h-7 bg-background/50 px-2.5 text-xs" aria-label={`Preparar ${name}`} onClick={() => onPrepare(skill)}>
              <Zap className="size-3" /> Preparar
            </Button>
          )}
          <UseToggle skill={skill} limit={limit} player={player} setPlayer={setPlayer} />
        </span>
      )}
    </li>
  );
}

/** Trocar o grupo da lista "Por uso" (vale só para esta ficha). */
function MoveUse({ skill, desc, onMove, className = "mt-3" }) {
  const auto = USE_GROUPS.find((g) => g.id === useOf({ ...skill, use: undefined }, desc));
  const own = USE_IDS.includes(skill.use);
  return (
    <span className={cn("flex flex-wrap items-center gap-2 text-xs text-muted-foreground", className)}>
      <label className="flex items-center gap-2">
        Mostrar em
        <select
          value={own ? skill.use : ""}
          onChange={(e) => onMove(e.target.value || undefined)}
          className="h-7 rounded-md border bg-background px-1.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">Padrão ({auto?.label})</option>
          {USE_GROUPS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </label>
      {own && (
        <button type="button" onClick={() => onMove(undefined)} className="rounded underline-offset-2 hover:text-foreground hover:underline">
          Restaurar padrão
        </button>
      )}
    </span>
  );
}

/** As passivas viram uma faixa de nomes; tocar num nome abre a janela da habilidade. */
function PassiveStrip({ items, t, onOpen }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((x) => {
        const { name } = skillInfo(x.skill, t);
        return (
          <button
            key={x.id}
            type="button"
            aria-haspopup="dialog"
            onClick={() => onOpen(x.id)}
            title={x.tag || "Heroica"}
            style={paint(x.skill, x.group)}
            className="flex items-center gap-1.5 rounded-full border bg-[color-mix(in_oklab,var(--foreground)_4%,var(--card))] px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:border-[var(--cls)] focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SkillGlyph skill={x.skill} className={cn("size-4", INK)} />
            {name}
            {!x.skill.heroic && x.skill.maxLvl > 1 && <span className="tabular-nums text-muted-foreground">{x.skill.currentLvl}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Filtros da busca: o que dá para usar agora e em quem. */
const SKILL_FILTERS = [
  { id: "now", label: "Posso usar agora", test: (s, info, player) => ["action", "with", "reaction"].includes(useOf(s, info.desc)) && !isUsed(player, s) },
  { id: "ally", label: "Em aliados", test: (s, info) => !!info.targets?.ally },
  { id: "enemy", label: "Em inimigos", test: (s, info) => !!info.targets?.enemy },
  { id: "limit", label: "Com limite de uso", test: (s, info) => !!info.limit?.key },
];

// Quando se usa, por forma e cor: dá para reconhecer o grupo sem ler (e sem depender só da cor).
const USE_MARKS = {
  action: ["#10b981", <circle key="m" cx="6" cy="6" r="5" />],
  with: ["#f97316", <path key="m" d="M6 1 11.5 11H.5Z" />],
  reaction: ["#a855f7", <path key="m" d="M6 .3 11.7 6 6 11.7.3 6Z" />],
  outside: ["#64748b", <rect key="m" x="1.5" y="1.5" width="9" height="9" rx="1.5" />],
  passive: ["#0ea5e9", <path key="m" d="M4.3 1h3.4v3.3H11v3.4H7.7V11H4.3V7.7H1V4.3h3.3Z" />],
};
const UseMark = ({ use, className }) => <svg viewBox="0 0 12 12" aria-hidden="true" className={cn("shrink-0", className)} style={{ fill: USE_MARKS[use][0] }}>{USE_MARKS[use][1]}</svg>;

/**
 * Losango da habilidade (a classe é redonda e o feitiço tem formato próprio): fundo na cor da classe e desenho quase
 * branco, tingido dela. Gasta, a cor escorre; quando volta (novo turno, nova cena…), enche de novo.
 */
const Medal = ({ skill, used, className, glyph }) => (
  <span aria-hidden="true" className={cn("relative grid shrink-0 place-items-center", className)}>
    <span className={cn("absolute inset-[14.65%] rotate-45 overflow-hidden rounded-[12%] border bg-[color-mix(in_oklab,var(--foreground)_7%,var(--card))] transition-[border-color] duration-300", used ? "border-border" : "border-[color-mix(in_oklab,var(--cls)_65%,white)]")}>
      {/* Desvira o losango, para a cor escorrer reta, de cima para baixo. */}
      <span className="absolute -inset-1/4 -rotate-45">
        <motion.span data-full={!used || undefined} className="absolute inset-0 origin-bottom bg-[color-mix(in_oklab,var(--cls)_74%,black)]" initial={false} animate={{ scaleY: used ? 0 : 1 }} transition={SPRING} />
      </span>
    </span>
    <SkillGlyph skill={skill} className={cn("relative transition-[color,opacity] duration-300", glyph, used ? "text-muted-foreground opacity-60 dark:text-muted-foreground" : "text-[color-mix(in_oklab,var(--cls)_20%,white)] dark:text-[color-mix(in_oklab,var(--cls)_20%,white)]")} />
  </span>
);

/** Página da habilidade escolhida: o texto inteiro, com o preparo e o uso embaixo. Tem a altura do texto. */
function SkillPage({ x, use, t, player, setPlayer, onPrepare, onMove, noTag }) {
  const { skill, group, tag } = x;
  const info = skillInfo(skill, t);
  const { name, desc, limit, targets } = info;
  const max = Math.min(10, skill.maxLvl || skill.currentLvl || 1);
  const when = USE_GROUPS.find((g) => g.id === use);
  return (
    <article aria-label={name} style={paint(skill, group)} className="relative flex min-w-0 flex-col rounded-xl border border-[color-mix(in_oklab,var(--cls)_60%,var(--border))] bg-[color-mix(in_oklab,var(--cls)_15%,var(--card))] p-4 sm:p-5">
      <InnerLine color="color-mix(in oklab, var(--cls) 30%, var(--border))" />
      <div className="flex items-start gap-4">
        <Medal skill={skill} used={isUsed(player, skill)} className="size-16 max-md:hidden" glyph="size-7" />
        <div className="min-w-0 flex-1">
          <h4 className="m-0 text-xl font-bold leading-tight break-words">{name}</h4>
          <div className={cn("mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-medium", INK)}>
            {skill.heroic ? <span className="flex items-center gap-1"><Crown className="size-3.5" /> Heroica</span> : <SkillStars current={skill.currentLvl} max={max} size="size-4" plain />}
            {!skill.heroic && !noTag && tag && <span>{tag}</span>}
            <TargetBadges targets={targets} />
            {limit?.key && <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">{shortLimit(limit.key)}</span>}
          </div>
          <p className="m-0 mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground"><UseMark use={use} className="size-2.5" /> <span title={when.hint}>{when.label}</span></p>
        </div>
      </div>
      <div className="mt-4 border-t border-[color-mix(in_oklab,var(--cls)_25%,var(--border))] pt-4 text-[0.9375rem] leading-relaxed text-foreground/90">
        {desc?.trim() ? <Markdown terms>{desc}</Markdown> : <p className="m-0 text-sm text-muted-foreground">Sem descrição.</p>}
        {limit?.note && <p className="m-0 mt-3 text-xs text-muted-foreground">{limit.note}</p>}
      </div>
      {setPlayer && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {onMove && <MoveUse skill={skill} desc={desc} onMove={onMove} className="mr-auto" />}
          <ShowSkill skill={skill} info={info} tag={tag} cls={group} player={player} />
          <UseToggle skill={skill} limit={limit} player={player} setPlayer={setPlayer} full />
          <PrepareButton skill={skill} desc={desc} onPrepare={onPrepare} />
        </div>
      )}
    </article>
  );
}

/**
 * Habilidades como um grimório (ficha Moderna): o índice por uso à esquerda e a página da escolhida à direita, que
 * acompanha a rolagem. No celular, a página abre embaixo da linha tocada.
 */
function SkillBook({ by, cur, onSelect, asked, page, t, player }) {
  const reduce = useReducedMotion();
  const narrow = useMedia("(max-width: 767px)");
  const groups = USE_GROUPS.filter((u) => by[u.id].length);
  const shown = cur || (narrow ? null : by[groups[0]?.id]?.[0]);
  const open = useRef(null);
  // A busca da ficha mandou abrir: no celular a linha pode estar lá embaixo.
  useEffect(() => {
    if (asked && narrow) open.current?.scrollIntoView?.({ block: "center" });
  }, [asked, narrow, cur?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!groups.length) return null;
  const index = (
    <div className="min-w-0">
      {groups.map((u) => (
        <section key={u.id} aria-label={u.label} className="mb-4 last:mb-0">
          <p className="m-0 mb-1 flex items-center gap-2 px-2 text-xs font-semibold text-muted-foreground" title={u.hint}>
            <UseMark use={u.id} className="size-2.5" /> {u.label} <span className="font-normal tabular-nums">{by[u.id].length}</span>
          </p>
          <ul className="m-0 list-none p-0">
            {by[u.id].map((x) => {
              const on = x.id === shown?.id;
              const { name } = skillInfo(x.skill, t);
              const used = isUsed(player, x.skill);
              const max = x.skill.maxLvl || 1;
              return (
                <li key={x.id} data-skill-card ref={on ? open : undefined} style={paint(x.skill, x.group)}>
                  <button
                    type="button"
                    {...(narrow ? { "aria-expanded": on } : { "aria-pressed": on })}
                    title={x.tag || "Heroica"}
                    onClick={() => onSelect(narrow && on ? null : x.id)}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm outline-none transition-[background-color,translate] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring max-md:min-h-12", on ? "bg-[color-mix(in_oklab,var(--cls)_30%,var(--card))] md:translate-x-1" : "hover:bg-muted/60")}
                  >
                    <Medal skill={x.skill} used={used} className="-my-0.5 size-9" glyph="size-4" />
                    <span className={cn("min-w-0 flex-1 truncate", on ? "font-semibold" : "font-medium", used && "text-muted-foreground")}>{name}</span>
                    {used ? <span className="shrink-0 text-xs font-medium text-muted-foreground">Usada</span> : x.skill.heroic ? <Crown aria-label="Heroica" className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" /> : max > 1 && <span className="shrink-0 text-xs tabular-nums text-muted-foreground" aria-label={`Nível ${x.skill.currentLvl} de ${max}`}>{x.skill.currentLvl}/{max}</span>}
                  </button>
                  {narrow && on && <div className="mb-2 mt-1">{page(x, u.id)}</div>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
  if (narrow) return index;
  const use = groups.find((u) => by[u.id].some((x) => x.id === shown.id)).id;
  return (
    <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-4">
      {index}
      <div className="min-w-0">
        <motion.div key={shown.id} initial={{ opacity: 0, x: reduce ? 0 : 14 }} animate={{ opacity: 1, x: 0 }} transition={{ ...SPRING, opacity: { duration: 0.14 } }} className="top-[calc(8.75rem+var(--aniq-sheet-head,140px))] [@media(min-height:800px)]:sticky">
          {page(shown, use)}
        </motion.div>
      </div>
    </div>
  );
}

const USE_ICONS = { action: Zap, with: Layers, reaction: Undo2, outside: Compass, passive: InfinityIcon };

/**
 * Lista "Por uso": o que dá para fazer agora, em vez de por classe. A janela fica
 * aqui em cima, para não fechar quando a habilidade muda de grupo ("Mostrar em").
 */
function SkillsByUse({ book = false, asked, groups, t, numbers, noTag = false, onPrepare, player, setPlayer, onMove }) {
  const [openId, setOpenId] = useState(null);
  const all = groups.flatMap((g) => g.skills.map((skill, i) => ({ id: `${g.key}:${skill.skillName}:${skill.at ?? i}`, skill, group: g.key, tag: skill.heroic ? null : g.name })));
  const by = Object.fromEntries(USE_GROUPS.map((u) => [u.id, []]));
  all.forEach((x) => by[useOf(x.skill, skillInfo(x.skill, t).desc)].push(x));
  const cur = all.find((x) => x.id === openId);
  useEffect(() => {
    if (asked) setOpenId(all.find((x) => x.skill.skillName === asked.name && x.group === asked.cls)?.id || null);
  }, [asked]); // eslint-disable-line react-hooks/exhaustive-deps
  if (book)
    return (
      <SkillBook
        by={by}
        cur={cur}
        onSelect={setOpenId}
        asked={asked}
        t={t}
        player={player}
        page={(x, use) => <TextNumbers numbers={numbers} nh={x.skill.heroic ? null : Number(x.skill.currentLvl)}><SkillPage x={x} use={use} t={t} noTag={noTag} player={player} setPlayer={setPlayer} onPrepare={onPrepare && (() => onPrepare(x.skill, x.group))} onMove={onMove && ((v) => (setOpenId(x.id), onMove(x, v)))} /></TextNumbers>}
      />
    );
  return (
    <div className="space-y-4">
      {USE_GROUPS.filter((u) => by[u.id].length).map((u) => (
        <section key={u.id} aria-label={u.label}>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground" title={u.hint}>
            {React.createElement(USE_ICONS[u.id], { className: "size-3.5" })}
            <span className="text-sm text-foreground">{u.label}</span>
            <span className="tabular-nums">{by[u.id].length}</span>
            <span className="hidden font-normal sm:inline">· {u.hint}</span>
            <span className="h-px flex-1 bg-border" />
          </p>
          {u.id === "passive" ? (
            <PassiveStrip items={by[u.id]} t={t} onOpen={setOpenId} />
          ) : (
            <ul className="m-0 grid gap-2.5 p-0 md:grid-cols-2">
              {by[u.id].map((x) => (
                <SkillLine key={x.id} skill={x.skill} t={t} player={player} setPlayer={setPlayer} tag={noTag ? null : x.tag} cls={x.group} active={x.id === openId} onPrepare={onPrepare && (() => onPrepare(x.skill, x.group))} onOpen={() => setOpenId(x.id)} />
              ))}
            </ul>
          )}
        </section>
      ))}
      {cur && (
        <TextNumbers numbers={numbers} nh={cur.skill.heroic ? null : Number(cur.skill.currentLvl)}>
        <SkillPanel
          open
          onOpenChange={(v) => !v && setOpenId(null)}
          skill={cur.skill}
          info={skillInfo(cur.skill, t)}
          tag={cur.tag}
          cls={cur.group}
          onPrepare={onPrepare && (() => (setOpenId(null), onPrepare(cur.skill, cur.group)))}
          player={player}
          setPlayer={setPlayer}
          onMove={onMove && ((use) => onMove(cur, use))}
        />
        </TextNumbers>
      )}
    </div>
  );
}

/** Uma classe da vitrine: clicar filtra, segurar enche o cartão com a cor da classe e abre os detalhes. */
function ShowcaseClass({ c, name, lvl, on, dim, onPick, onHold }) {
  const { filling, props } = useHold(onHold, onPick);
  return (
    <button
      type="button"
      aria-pressed={on}
      title={onHold ? "Clique para filtrar; segure para ver os detalhes" : undefined}
      draggable={false}
      {...props}
      className={cn("group/cls relative isolate flex w-28 touch-manipulation select-none flex-col items-center gap-2 rounded-2xl px-1 py-3 text-center outline-none transition-[background-color,opacity] focus-visible:ring-2 focus-visible:ring-ring", on ? "bg-muted" : "hover:bg-muted/50", dim && "opacity-55 hover:opacity-100")}
    >
      {/* Segurando, a cor da classe sobe por trás do cartão; soltar antes faz descer. */}
      <span data-hold={filling || undefined} aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden rounded-2xl">
        <motion.span className="absolute inset-0 origin-bottom" style={{ background: `color-mix(in oklab, ${classColor(c.name) || "var(--primary)"} 42%, var(--card))` }} initial={false} animate={{ scaleY: filling ? 1 : 0 }} transition={filling ? { duration: HOLD_FILL / 1000, ease: "linear" } : { duration: 0.16, ease: [0.23, 1, 0.32, 1] }} />
      </span>
      <ClassBadge name={c.name} look={c.look} size="lg" level={lvl} mastered={lvl >= 10} className={cn("size-16 transition-transform duration-200", filling ? "scale-95" : "group-hover/cls:-translate-y-1 group-active/cls:scale-95")} />
      <span className="w-full min-w-0">
        <span className="block break-words text-sm font-semibold leading-tight">{name}</span>
        <span className={cn("block text-xs", lvl >= 10 ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>{lvl >= 10 ? "Dominada" : `Nível ${lvl}`}</span>
      </span>
    </button>
  );
}

/**
 * Vitrine: os emblemas das classes em fila, da de maior nível para a de menor; clicar mostra só as habilidades dela e
 * segurar abre os detalhes. O "+" aparece enquanto a ficha pode começar outra classe (`canAddClass`).
 */
function ClassShowcase({ player, setPlayer, selected, onSelect, onOpenClass, onAdded, t }) {
  const [adding, setAdding] = useState(false);
  const canAdd = !!setPlayer && canAddClass(player);
  const list = (player.classes || []).map((c, i) => ({ c, i, name: t(c.name), lvl: parseInt(c.lvl, 10) || 0 })).sort((a, b) => b.lvl - a.lvl);
  return (
    <div role="group" aria-label="Classes" className="flex flex-wrap justify-center gap-x-1 gap-y-2">
      {list.map(({ c, i, name, lvl }) => {
        const on = selected === c.name;
        return <ShowcaseClass key={`${c.name}-${i}`} c={c} name={name} lvl={lvl} on={on} dim={!!selected && !on} onPick={() => onSelect(on ? "" : c.name)} onHold={onOpenClass && (() => onOpenClass(i))} />;
      })}
      {canAdd && (
        <button type="button" aria-haspopup="dialog" onClick={() => setAdding(true)} className="group/cls flex w-28 flex-col items-center gap-2 rounded-2xl px-1 py-3 text-center outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
          <span className="grid size-16 place-items-center rounded-full border-2 border-dashed border-primary/70 text-primary transition-[background-color,translate,scale] duration-200 group-hover/cls:-translate-y-1 group-hover/cls:bg-primary/15 group-active/cls:scale-95"><Plus className="size-7" /></span>
          <span className="w-full min-w-0">
            <span className="block text-sm font-semibold leading-tight">Nova classe</span>
            <span className="block text-xs text-muted-foreground">Há nível livre</span>
          </span>
        </button>
      )}
      {adding && <QuickAddClass player={player} setPlayer={setPlayer} onClose={() => setAdding(false)} onAdded={onAdded} />}
    </div>
  );
}

/**
 * Habilidades aprendidas (e Heroicas), organizadas por uso (ação, reação, passiva…).
 * `showcase` (PC): a vitrine das classes em cima, que também filtra a lista; `onOpenClass` abre os detalhes da classe.
 */
export default function PlayerSkills({ player, setPlayer, isEditMode, showcase = false, onOpenClass, onClassAdded }) {
  const canSelf = isEditMode && setPlayer ? setPlayer : undefined;
  const { t } = useTranslate();
  const [query, setQuery] = useState("");
  const [finding, setFinding] = useState(false); // lupa aberta (PC), com os filtros
  const [only, setOnly] = useState([]);
  const [asked, setAsked] = useState(null); // habilidade que a busca da ficha mandou abrir
  const [picked, setPicked] = useState(""); // classe escolhida na vitrine
  const numbers = usePlayerNumbers(player);
  const list = useRef(null);
  const shownFor = useRef(picked);
  // Trocar de classe na vitrine: as habilidades entram em cascata (só aqui; nas abas, cansaria).
  useLayoutEffect(() => {
    if (shownFor.current === picked) return;
    shownFor.current = picked;
    cascade(list.current?.querySelectorAll("[data-skill-card]") || []);
  }, [picked]);
  const [prep, setPrep] = useState(null); // { skill, cls }: habilidade em preparo na ilha
  const prepare = canSelf ? (skill, cls) => setPrep({ skill, cls }) : undefined;
  useSheetJump("skill", ({ name, cls, act }) => {
    const c = (player.classes || []).find((x) => x.name === cls);
    const skill = act === "prepare" && c?.skills?.find((x) => x.skillName === name);
    setQuery("");
    setOnly([]);
    setPicked("");
    if (skill && prepare) return prepare({ ...skill, isHomebrew: c.isHomebrew === undefined ? true : c.isHomebrew }, cls);
    setAsked({ name, cls });
  });
  const groups = useMemo(() => {
    return (player.classes || [])
      .map((c) => {
        const isHomebrew = c.isHomebrew === undefined ? true : c.isHomebrew;
        const skills = (c.skills || [])
          .filter((s) => s.currentLvl > 0)
          .map((s) => ({ ...s, isHomebrew }))
          .sort((a, b) => a.skillName.localeCompare(b.skillName))
          .map((s, at) => ({ ...s, at })); // `at` mantém a escolhida quando a busca filtra a lista
        if (c.heroic?.name) {
          skills.push({ skillName: c.heroic.name, description: c.heroic.description, currentLvl: 1, heroic: true, use: c.heroic.use, known: HEROIC_NAMES.has(c.heroic.name), isHomebrew: true });
        }
        return { key: c.name, look: c.look, name: t(c.name), lvl: c.lvl, mastered: c.lvl >= 10, skills };
      })
      .filter((g) => g.skills.length > 0);
  }, [player.classes, t]);

  const total = groups.reduce((n, g) => n + g.skills.length, 0);
  const classes = player.classes || [];
  if (total === 0 && !(showcase && (classes.length || (canSelf && canAddClass(player))))) return null;
  const shownIndex = showcase ? classes.findIndex((c) => c.name === picked) : -1;
  const shownClass = classes[shownIndex];

  // Guarda na ficha o grupo escolhido para a habilidade (lista "Por uso").
  const moveUse = canSelf
    ? (x, use) =>
        setPlayer((p) => ({
          ...p,
          classes: (p.classes || []).map((c) =>
            c.name !== x.group
              ? c
              : x.skill.heroic
                ? { ...c, heroic: { ...c.heroic, use } }
                : { ...c, skills: (c.skills || []).map((sk) => (sk.skillName === x.skill.skillName ? { ...sk, use } : sk)) }
          ),
        }))
    : undefined;

  const q = query.trim().toLowerCase();
  const inClass = shownClass ? groups.filter((g) => g.key === shownClass.name) : groups;
  const passes = (s) => {
    const info = skillInfo(s, t);
    return info.name.toLowerCase().includes(q) && only.every((id) => SKILL_FILTERS.find((f) => f.id === id).test(s, info, player));
  };
  const filtered = q || only.length
    ? inClass
        .map((g) => ({
          ...g,
          skills: g.skills.filter(passes),
        }))
        .filter((g) => g.skills.length)
    : inClass;
  const spent = classes.reduce((n, c) => n + (parseInt(c.lvl, 10) || 0), 0);

  return (
    <SectionCard
      icon={Swords}
      className={showcase ? "overflow-clip" : undefined} // `hidden` impediria a página da habilidade de acompanhar a rolagem
      meter={showcase ? { value: spent, max: Number(player.lvl) || 0 } : undefined}
      title={showcase ? "Classes e habilidades" : "Habilidades"}
      subtitle={showcase ? `${spent} de ${player.lvl} ${Number(player.lvl) === 1 ? "nível distribuído" : "níveis distribuídos"} · ${total} habilidade${total === 1 ? "" : "s"}` : `${total} habilidade${total === 1 ? "" : "s"} · toque numa para ler`}
      action={
        <div className="flex items-center gap-2">
          {showcase && total > 3 && <ExpandSearch open={finding} onOpen={(v) => (setFinding(v), !v && setOnly([]))} value={query} onChange={setQuery} label="Buscar habilidade" />}
          {!showcase && total > 6 && (
          <label className="relative block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar"
              aria-label="Buscar habilidade"
              className="h-8 w-28 rounded-lg sm:w-40 border bg-background pl-8 pr-2 text-sm outline-none focus:border-primary"
            />
          </label>
        )}
        </div>
      }
    >
      {prep && <SkillPrep key={`${prep.cls}:${prep.skill.skillName}`} skill={prep.skill} info={skillInfo(prep.skill, t)} cls={prep.cls} player={player} setPlayer={canSelf} onClose={() => setPrep(null)} />}
      <div className="space-y-4">
        {finding && (
          <div role="group" aria-label="Filtros" className="flex flex-wrap gap-2">
            {SKILL_FILTERS.map((f) => {
              const on = only.includes(f.id);
              return (
                <button key={f.id} type="button" aria-pressed={on} onClick={() => setOnly((v) => (on ? v.filter((x) => x !== f.id) : [...v, f.id]))} className={cn("rounded-full px-3 py-1.5 text-[0.8125rem] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground")}>
                  {f.label}
                </button>
              );
            })}
          </div>
        )}
        {showcase && <ClassShowcase player={player} setPlayer={canSelf} selected={shownClass?.name || ""} onSelect={setPicked} onOpenClass={onOpenClass} onAdded={onClassAdded} t={t} />}
        {shownClass && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b pb-3">
            <h4 className="m-0 mr-auto text-lg font-bold leading-tight">{t(shownClass.name)} <span className="text-sm font-normal text-muted-foreground">nível {parseInt(shownClass.lvl, 10) || 0} de 10</span></h4>
            {onOpenClass && <Button size="sm" variant="outline" onClick={() => onOpenClass(shownIndex)}>Detalhes da classe</Button>}
            <Button size="sm" variant="ghost" onClick={() => setPicked("")}>Ver todas</Button>
          </div>
        )}
        <div ref={list}><SkillsByUse numbers={numbers} book={showcase} asked={asked} noTag={!!shownClass} groups={filtered} t={t} onPrepare={prepare} player={player} setPlayer={canSelf} onMove={moveUse} /></div>
        {filtered.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{q || only.length ? "Nada encontrado." : "Nenhuma habilidade aprendida nesta classe."}</p>}
      </div>
    </SectionCard>
  );
}
