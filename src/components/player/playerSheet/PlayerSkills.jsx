import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Crown, LayoutGrid, List, Search, Send, Swords } from "lucide-react";
import AllyPicker, { useGroupAllies, applyToTargets } from "./AllyPicker";
import { Tooltip as TooltipPrimitive } from "@animate-ui/react/primitives/radix-ui";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";
import { LiquidButton } from "@/components/ui/liquid-button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { SectionCard } from "../informations/EditPlayerBasics";
import { Markdown } from "../../shell/MarkdownField";
import { SkillStars } from "../classes/PlayerClassCard";
import { ClassBadge } from "../../../libs/classIcons";
import { SkillIcon } from "../../../libs/skillIcons";
import { skillTargets } from "../../../libs/skillTargets";
import heroicSkills from "../../../libs/heroicSkills";
import { skillLimit } from "../../../libs/skillLimits";
import TargetBadges, { LimitLegend, MiniMarks } from "../TargetBadges";

function LevelPips({ value, max }) {
  return <SkillStars current={value} max={Math.min(10, max || value || 1)} size="size-3.5" />;
}

const HEROIC_NAMES = new Set(heroicSkills.map((h) => h.name));
const DURATIONS = ["", "Até o fim da cena", "Até o seu próximo turno", "Instantâneo", "Até ser usado"];

const plain = (md) =>
  String(md || "")
    .replace(/\*\*|__|\*|`|#+\s/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .trim();

/** Aplicar o efeito em si e/ou em aliados do grupo, conforme o alvo da habilidade. */
function SendToAllies({ skill, name, desc, allies, player, setPlayer, canSelf }) {
  const [ids, setIds] = useState([]);
  const [duration, setDuration] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      await applyToTargets({
        allies,
        ids,
        setPlayer,
        kind: "skill",
        effect: {
          title: skill.heroic ? name : `${name}${skill.currentLvl ? ` (NH ${skill.currentLvl})` : ""}`,
          text: plain(desc).slice(0, 780),
          duration,
          fromName: player?.name || "Aliado",
        },
      });
      setIds([]);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-3 space-y-2 rounded-xl border border-violet-500/30 bg-violet-500/5 p-2.5">
      <AllyPicker allies={allies} selected={ids} onChange={setIds} label="Aplicar efeito em" self={canSelf ? { img: player?.info?.imgurl } : undefined} />
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          aria-label="Duração do efeito"
          className="h-8 rounded-lg border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {DURATIONS.map((d) => (
            <option key={d} value={d}>
              {d || "Duração (opcional)"}
            </option>
          ))}
        </select>
        <LiquidButton size="sm" className="ml-auto" disabled={!ids.length || busy} onClick={send}>
          <Send className="size-3.5" /> Aplicar{ids.length > 1 ? ` (${ids.length})` : ""}
        </LiquidButton>
      </div>
    </div>
  );
}

/** Nome, texto, alvos e limite de uso, já traduzidos. */
function skillInfo(skill, t) {
  const name = skill.isHomebrew ? skill.skillName : t(skill.skillName);
  const desc = skill.isHomebrew ? skill.description : t(skill.description);
  return { name, desc, targets: skillTargets(skill, plain(desc)), limit: skillLimit(skill, desc) };
}

const SkillGlyph = ({ skill, className }) =>
  skill.heroic ? <Crown className={cn("shrink-0 text-amber-500", className)} /> : <SkillIcon skillName={skill.skillName} className={cn("text-primary", className)} />;

function SkillDetail({ skill, info, allies, player, setPlayer }) {
  const { name, desc, targets, limit } = info;
  const shownAllies = targets.ally ? allies || [] : [];
  const canSelf = targets.self && !!setPlayer;
  return (
    <>
      <TargetBadges targets={targets} limit={limit} labeled className="mb-2" />
      {limit?.note && <p className="mb-2 text-xs text-muted-foreground">{limit.note}</p>}
      {desc?.trim() ? <Markdown className="text-foreground/90">{desc}</Markdown> : <p className="text-sm text-muted-foreground">Sem descrição.</p>}
      {(canSelf || shownAllies.length > 0) && <SendToAllies skill={skill} name={name} desc={desc} allies={shownAllies} player={player} setPlayer={setPlayer} canSelf={canSelf} />}
    </>
  );
}

const levelText = (s) => (s.heroic ? "Heroica" : `NH ${s.currentLvl}${s.maxLvl ? `/${s.maxLvl}` : ""}`);

const initials = (name) => {
  const w = String(name || "?").trim().split(/\s+/).filter((x) => x.length > 2 || /^\d/.test(x));
  return ((w[0]?.[0] || String(name || "?")[0]) + (w[1]?.[0] || "")).toUpperCase();
};

/** Quadradinho só com o ícone: a descrição aparece ao passar o mouse e abre ao clicar. */
function SkillTile({ skill, info, selected, onSelect }) {
  const { name, desc, targets, limit } = info;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={name}
          aria-expanded={selected}
          onClick={onSelect}
          className={cn(
            "relative grid size-16 place-items-center rounded-xl border pb-3 outline-none transition-colors hover:border-primary/60 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring",
            selected ? "border-primary bg-primary/10" : skill.heroic ? "border-amber-500/50 bg-amber-500/5" : "bg-background/40"
          )}
        >
          {skill.isHomebrew && !skill.heroic ? (
            // Habilidade própria não tem desenho: as iniciais evitam ícones iguais.
            <span className="text-lg font-bold text-primary">{initials(name)}</span>
          ) : (
            <SkillGlyph skill={skill} className="size-8" />
          )}
          {!skill.heroic && <span className="absolute left-1 top-0.5 text-[10px] font-bold tabular-nums text-muted-foreground">{skill.currentLvl}</span>}
          <MiniMarks targets={targets} limit={limit} />
        </button>
      </TooltipTrigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          sideOffset={6}
          collisionPadding={12}
          className={cn("tw z-[1200] w-80 max-w-[90vw] rounded-xl border bg-popover p-3 text-left text-sm text-popover-foreground shadow-lg", selected && "hidden")}
        >
          <p className="flex items-baseline gap-2">
            <b className="min-w-0 flex-1">{name}</b>
            <span className="text-[11px] text-muted-foreground">{levelText(skill)}</span>
          </p>
          <TargetBadges targets={targets} limit={limit} labeled className="my-2" />
          <div className="line-clamp-[14]">{desc?.trim() ? <Markdown className="text-xs text-foreground/90">{desc}</Markdown> : "Sem descrição."}</div>
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </Tooltip>
  );
}

/** Habilidades de uma classe em ícones, com a escolhida aberta embaixo. */
function SkillTiles({ skills, t, ...rest }) {
  const [picked, setPicked] = useState(null);
  const open = skills.find((s) => s.skillName === picked);
  const info = open && skillInfo(open, t);
  return (
    <>
      <div className="flex flex-wrap gap-3">
        {skills.map((s, i) => (
          <SkillTile key={`${s.skillName}-${i}`} skill={s} info={skillInfo(s, t)} selected={s === open} onSelect={() => setPicked((p) => (p === s.skillName ? null : s.skillName))} />
        ))}
      </div>
      {open && (
        <div key={open.skillName} className="mt-3 rounded-xl border border-primary/40 bg-background/70 p-3">
          <div className="mb-2 flex items-center gap-2">
            <SkillGlyph skill={open} className="size-6" />
            <h4 className="min-w-0 flex-1 text-sm font-semibold">{info.name}</h4>
            {open.heroic ? <span className="text-xs text-muted-foreground">Heroica</span> : <LevelPips value={open.currentLvl} max={open.maxLvl} />}
          </div>
          <SkillDetail skill={open} info={info} {...rest} />
        </div>
      )}
    </>
  );
}

function SkillRow({ skill, t, allies, player, setPlayer }) {
  const [open, setOpen] = useState(false);
  const info = skillInfo(skill, t);
  const { name, targets, limit } = info;
  return (
    <li className={cn("overflow-hidden rounded-xl border transition-colors", open ? "border-primary/40 bg-background/70" : "bg-background/40")}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50"
      >
        <SkillGlyph skill={skill} className="size-6" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold">{name}</span>
            <TargetBadges targets={targets} limit={limit} />
            {skill.heroic && (
              <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-px text-[10px] font-bold text-amber-700 dark:text-amber-300">
                <Crown className="size-3" /> Heroica
              </span>
            )}
          </span>
          {!skill.heroic && (
            <span className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
              <LevelPips value={skill.currentLvl} max={skill.maxLvl} />
              <span className="tabular-nums">
                NH {skill.currentLvl}
                {skill.maxLvl ? `/${skill.maxLvl}` : ""}
              </span>
            </span>
          )}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="border-t px-3 py-2.5">
              <SkillDetail skill={skill} info={info} allies={allies} player={player} setPlayer={setPlayer} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

const VIEW_KEY = "skillsView";
const readView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "icons";
  } catch {
    return "icons";
  }
};

/** Habilidades aprendidas (e Heroicas), agrupadas por classe, em ícones ou em lista. */
export default function PlayerSkills({ player, setPlayer, isEditMode }) {
  const canSelf = isEditMode && setPlayer ? setPlayer : undefined;
  const { t } = useTranslate();
  const [query, setQuery] = useState("");
  const [view, setView] = useState(readView);
  const allies = useGroupAllies(player?.id);
  const changeView = (v) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* sem armazenamento: vale só agora */
    }
  };

  const groups = useMemo(() => {
    return (player.classes || [])
      .map((c) => {
        const isHomebrew = c.isHomebrew === undefined ? true : c.isHomebrew;
        const skills = (c.skills || [])
          .filter((s) => s.currentLvl > 0)
          .map((s) => ({ ...s, isHomebrew }))
          .sort((a, b) => a.skillName.localeCompare(b.skillName));
        if (c.heroic?.name) {
          skills.push({ skillName: c.heroic.name, description: c.heroic.description, currentLvl: 1, heroic: true, known: HEROIC_NAMES.has(c.heroic.name), isHomebrew: true });
        }
        return { key: c.name, name: t(c.name), lvl: c.lvl, mastered: c.lvl >= 10, skills };
      })
      .filter((g) => g.skills.length > 0);
  }, [player.classes, t]);

  const total = groups.reduce((n, g) => n + g.skills.length, 0);
  if (total === 0) return null;

  const limits = new Set(groups.flatMap((g) => g.skills.map((s) => skillInfo(s, t).limit?.key)));
  const q = query.trim().toLowerCase();
  const filtered = q
    ? groups
        .map((g) => ({
          ...g,
          skills: g.skills.filter((s) => (s.isHomebrew ? s.skillName : t(s.skillName)).toLowerCase().includes(q)),
        }))
        .filter((g) => g.skills.length)
    : groups;

  return (
    <SectionCard
      icon={Swords}
      title="Habilidades"
      subtitle={`${total} habilidade${total === 1 ? "" : "s"} · ${view === "icons" ? "passe o mouse ou clique" : "clique"} para ver a descrição`}
      action={
        <div className="flex items-center gap-2">
          {total > 6 && (
          <label className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar"
              aria-label="Buscar habilidade"
              className="h-8 w-40 rounded-lg border bg-background pl-8 pr-2 text-sm outline-none focus:border-primary"
            />
          </label>
        )}
          <div className="flex rounded-lg border p-0.5" role="group" aria-label="Como mostrar as habilidades">
            {[["icons", "Só ícones", LayoutGrid], ["list", "Lista", List]].map(([v, label, Icon]) => (
              <button
                key={v}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={view === v}
                onClick={() => changeView(v)}
                className={cn("grid size-7 place-items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {filtered.map((g) => (
          <div key={g.name}>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <ClassBadge name={g.key} size="sm" mastered={g.mastered} />
              <span className="text-sm normal-case tracking-normal text-foreground">{g.name}</span>
              <span className="rounded-md bg-muted px-1.5 py-px text-[10px] tabular-nums">Nv. {g.lvl}</span>
              <span className="h-px flex-1 bg-border" />
            </p>
            {view === "icons" ? (
              <SkillTiles skills={g.skills} t={t} allies={allies} player={player} setPlayer={canSelf} />
            ) : (
              <ul className="grid items-start gap-2 md:grid-cols-2">
                {g.skills.map((s, i) => (
                  <SkillRow key={`${s.skillName}-${i}`} skill={s} t={t} allies={allies} player={player} setPlayer={canSelf} />
                ))}
              </ul>
            )}
          </div>
        ))}
        <LimitLegend keys={limits} />
        {filtered.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Nada encontrado.</p>}
      </div>
    </SectionCard>
  );
}
