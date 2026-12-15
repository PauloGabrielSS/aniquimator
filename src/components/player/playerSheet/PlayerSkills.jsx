import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Crown, Search, Send, Swords } from "lucide-react";
import AllyPicker, { useGroupAllies, applyToTargets } from "./AllyPicker";
import { LiquidButton } from "@/components/ui/liquid-button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { SectionCard } from "../informations/EditPlayerBasics";
import { Markdown } from "../../shell/MarkdownField";
import { SkillStars } from "../classes/PlayerClassCard";
import { ClassBadge } from "../../../libs/classIcons";
import { SkillIcon } from "../../../libs/skillIcons";

function LevelPips({ value, max }) {
  return <SkillStars current={value} max={Math.min(10, max || value || 1)} size="size-3.5" />;
}

// Habilidades cujo texto fala em aliados podem ser enviadas a eles.
const ALLY_RE = /aliad[oa]s?|companheir[oa]s?/i;
const DURATIONS = ["", "Até o fim da cena", "Até o seu próximo turno", "Instantâneo", "Até ser usado"];

const plain = (md) =>
  String(md || "")
    .replace(/\*\*|__|\*|`|#+\s/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .trim();

/** Enviar o efeito de uma habilidade para aliados do grupo (aparece na ficha deles). */
function SendToAllies({ skill, name, desc, allies, player, setPlayer }) {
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
      <AllyPicker allies={allies} selected={ids} onChange={setIds} label="Aplicar efeito em" self={setPlayer ? { img: player?.info?.imgurl } : undefined} />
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

function SkillRow({ skill, t, allies, player, setPlayer }) {
  const [open, setOpen] = useState(false);
  const name = skill.isHomebrew ? skill.skillName : t(skill.skillName);
  const desc = skill.isHomebrew ? skill.description : t(skill.description);
  // Qualquer habilidade pode ser aplicada em si (dono da ficha); aliados, se o texto fala neles.
  const forAllies = (allies?.length > 0 && ALLY_RE.test(plain(desc))) || !!setPlayer;
  const shownAllies = allies?.length > 0 && ALLY_RE.test(plain(desc)) ? allies : [];
  return (
    <li className={cn("overflow-hidden rounded-xl border transition-colors", open ? "border-primary/40 bg-background/70" : "bg-background/40")}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50"
      >
        {skill.heroic ? (
          <Crown className="size-5 shrink-0 text-amber-500" />
        ) : (
          <SkillIcon skillName={skill.skillName} className="size-6 text-primary" />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold">{name}</span>
            {forAllies && (
              <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-violet-500/15 px-1.5 py-px text-[10px] font-bold text-violet-700 dark:text-violet-300" title="Pode ser enviada a aliados do grupo">
                <Send className="size-3" /> Aliados
              </span>
            )}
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
              {desc?.trim() ? <Markdown className="text-foreground/90">{desc}</Markdown> : <p className="text-sm text-muted-foreground">Sem descrição.</p>}
              {forAllies && <SendToAllies skill={skill} name={name} desc={desc} allies={shownAllies} player={player} setPlayer={setPlayer} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

/** Habilidades aprendidas (e Heroicas), agrupadas por classe, com descrição expansível. */
export default function PlayerSkills({ player, setPlayer, isEditMode }) {
  const canSelf = isEditMode && setPlayer ? setPlayer : undefined;
  const { t } = useTranslate();
  const [query, setQuery] = useState("");
  const allies = useGroupAllies(player?.id);

  const groups = useMemo(() => {
    return (player.classes || [])
      .map((c) => {
        const isHomebrew = c.isHomebrew === undefined ? true : c.isHomebrew;
        const skills = (c.skills || [])
          .filter((s) => s.currentLvl > 0)
          .map((s) => ({ ...s, isHomebrew }))
          .sort((a, b) => a.skillName.localeCompare(b.skillName));
        if (c.heroic?.name) {
          skills.push({ skillName: c.heroic.name, description: c.heroic.description, currentLvl: 1, heroic: true, isHomebrew: true });
        }
        return { key: c.name, name: t(c.name), lvl: c.lvl, mastered: c.lvl >= 10, skills };
      })
      .filter((g) => g.skills.length > 0);
  }, [player.classes, t]);

  const total = groups.reduce((n, g) => n + g.skills.length, 0);
  if (total === 0) return null;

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
      subtitle={`${total} habilidade${total === 1 ? "" : "s"} · clique para ver a descrição`}
      action={
        total > 6 && (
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
        )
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
            <ul className="grid items-start gap-2 md:grid-cols-2">
              {g.skills.map((s, i) => (
                <SkillRow key={`${s.skillName}-${i}`} skill={s} t={t} allies={allies} player={player} setPlayer={canSelf} />
              ))}
            </ul>
          </div>
        ))}
        {filtered.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Nada encontrado.</p>}
      </div>
    </SectionCard>
  );
}
