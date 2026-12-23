import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Compass, Crown, Infinity as InfinityIcon, LayoutGrid, Layers, List, RotateCcw, Search, Send, Swords, Undo2, Zap } from "lucide-react";
import AllyPicker, { useGroupAllies, applyToTargets } from "./AllyPicker";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LiquidButton } from "@/components/ui/liquid-button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { SectionCard } from "../informations/EditPlayerBasics";
import { Markdown } from "../../shell/MarkdownField";
import { SkillStars } from "../classes/PlayerClassCard";
import { ClassBadge, classColor } from "../../../libs/classIcons";
import { readableOn } from "@/theme/build";
import DetailPanel from "../../shell/DetailPanel";
import { Presentation } from "lucide-react";
import { GROUPS_AVAILABLE, useGroups } from "@/local-db/groups";
import { showToTable } from "@/local-db/flashes";
import { toast } from "../../shell/toast";
import { SkillIcon } from "../../../libs/skillIcons";
import { skillTargets } from "../../../libs/skillTargets";
import heroicSkills from "../../../libs/heroicSkills";
import { LIMITS, skillLimit } from "../../../libs/skillLimits";
import { canTrack, isUsed, toggleUse } from "../../../libs/moments";
import { Button } from "@/components/ui/button";
import TargetBadges, { LimitLegend } from "../TargetBadges";
import { USE_GROUPS, USE_IDS, useOf } from "../../../libs/skillUse";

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

// Heroicas têm desenho próprio; as criadas pelo grupo ficam com a coroa.
const SkillGlyph = ({ skill, className }) =>
  skill.heroic ? (
    <SkillIcon skillName={skill.skillName} fallback={Crown} className={cn("text-amber-600 opacity-100 dark:text-amber-400", className)} />
  ) : (
    <SkillIcon skillName={skill.skillName} className={cn("text-primary", className)} />
  );

/** Marca a habilidade limitada como usada, ou libera de novo. */
export function UseToggle({ skill, limit, player, setPlayer, full }) {
  if (!canTrack(limit)) return null;
  const used = isUsed(player, skill);
  if (!setPlayer) return used ? <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">Usada</span> : null;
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

function SkillDetail({ skill, info, allies, player, setPlayer }) {
  const { name, desc, targets, limit } = info;
  const shownAllies = targets.ally ? allies || [] : [];
  const canSelf = targets.self && !!setPlayer;
  return (
    <>
      <TargetBadges targets={targets} limit={limit} labeled className="mb-2" />
      {limit?.note && <p className="mb-2 text-xs text-muted-foreground">{limit.note}</p>}
      {desc?.trim() ? <Markdown terms className="text-foreground/90">{desc}</Markdown> : <p className="text-sm text-muted-foreground">Sem descrição.</p>}
      {(canSelf || shownAllies.length > 0) && <SendToAllies skill={skill} name={name} desc={desc} allies={shownAllies} player={player} setPlayer={setPlayer} canSelf={canSelf} />}
    </>
  );
}

const levelText = (s) => (s.heroic ? "Heroica" : `NH ${s.currentLvl}${s.maxLvl ? `/${s.maxLvl}` : ""}`);

const initials = (name) => {
  const w = String(name || "?").trim().split(/\s+/).filter((x) => x.length > 2 || /^\d/.test(x));
  return ((w[0]?.[0] || String(name || "?")[0]) + (w[1]?.[0] || "")).toUpperCase();
};

/** Arte da carta: cor da classe (dourado nas Heroicas) com o ícone da habilidade. */
function SkillArt({ skill, name, cls, className, iconClass = "size-14" }) {
  const color = skill.heroic ? "#d97706" : classColor(cls) || "var(--primary)";
  const Glyph = ({ className: c }) => (skill.heroic ? <SkillIcon skillName={skill.skillName} fallback={Crown} className={cn("opacity-100", c)} /> : <SkillIcon skillName={skill.skillName} className={c} />);
  return (
    <span
      className={cn("relative grid shrink-0 place-items-center overflow-hidden text-white", className)}
      style={{ background: `radial-gradient(circle at 50% 35%, color-mix(in oklab, ${color} 78%, white), ${color} 45%, color-mix(in oklab, ${color} 45%, black))` }}
    >
      {skill.isHomebrew && !skill.heroic ? (
        // Habilidade própria não tem desenho: as iniciais evitam cartas iguais.
        <span className="text-3xl font-black drop-shadow-md">{initials(name)}</span>
      ) : (
        <>
          <Glyph className="absolute -bottom-6 -right-5 size-28 opacity-15" />
          <Glyph className={cn("relative drop-shadow-[0_2px_3px_rgb(0_0_0/0.45)]", iconClass)} />
        </>
      )}
    </span>
  );
}

/** Carta de habilidade: arte, nome, nível, resumo e alvos. Clicar abre a descrição inteira. */
function SkillCard({ skill, info, cls, onOpen, used }) {
  const { name, desc, targets, limit } = info;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group flex h-full w-full flex-col overflow-hidden rounded-2xl border-2 bg-background/60 text-left shadow-sm outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        skill.heroic ? "border-amber-500/70" : "border-border hover:border-primary/60"
      )}
    >
      <span className="relative block w-full">
        <SkillArt skill={skill} name={name} cls={cls} className={cn("h-24 w-full", used && "grayscale")} />
        {used && <span className="absolute inset-0 grid place-items-center bg-black/55 text-sm font-black uppercase tracking-[0.2em] text-white">Usada</span>}
        <span className="absolute left-2 top-2 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">{levelText(skill)}</span>
      </span>
      <span className="flex w-full flex-1 flex-col gap-1.5 p-2.5 sm:p-3">
        <span className="text-sm font-bold leading-tight">{name}</span>
        {!skill.heroic && <LevelPips value={skill.currentLvl} max={skill.maxLvl} />}
        <span className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">{plain(desc) || "Sem descrição."}</span>
        <TargetBadges targets={targets} limit={limit} labeled className="mt-auto pt-1.5" />
      </span>
    </button>
  );
}

/** Habilidades de uma classe em cartas; a escolhida abre numa janela. */
function SkillCards({ skills, cls, t, ...rest }) {
  const [picked, setPicked] = useState(null);
  const open = skills.find((s) => s.skillName === picked);
  const info = open && skillInfo(open, t);
  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] sm:gap-3">
        {skills.map((s, i) => (
          <li key={`${s.skillName}-${i}`}>
            <SkillCard skill={s} info={skillInfo(s, t)} cls={cls} used={isUsed(rest.player, s)} onOpen={() => setPicked(s.skillName)} />
          </li>
        ))}
      </ul>
      <Dialog open={!!open} onOpenChange={(v) => !v && setPicked(null)}>
        {open && (
          <DialogContent className="tw flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 [&>[data-slot=dialog-close]]:text-white">
            <SkillArt skill={open} name={info.name} cls={cls} className="h-28 w-full" iconClass="size-16" />
            <div className="min-h-0 overflow-y-auto p-5">
              <DialogTitle className="text-lg font-bold leading-tight">{info.name}</DialogTitle>
              <DialogDescription asChild>
                <div className="mb-3 mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  {t(cls)} · {levelText(open)}
                  {!open.heroic && <LevelPips value={open.currentLvl} max={open.maxLvl} />}
                </div>
              </DialogDescription>
              <SkillDetail skill={open} info={info} {...rest} />
              <div className="mt-3 flex justify-end empty:hidden">
                <UseToggle skill={open} limit={info.limit} player={rest.player} setPlayer={rest.setPlayer} full />
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

function SkillRow({ skill, t, allies, player, setPlayer, tag, onMove }) {
  const [open, setOpen] = useState(false);
  const info = skillInfo(skill, t);
  const { name, targets, limit } = info;
  const used = isUsed(player, skill);
  return (
    <li className={cn("overflow-hidden rounded-xl border transition-colors", open ? "border-primary/40 bg-background/70" : "bg-background/40")}>
      <div className="flex items-center pr-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn("flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50", used && "opacity-50 grayscale")}
      >
        <SkillGlyph skill={skill} className="size-6" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className="min-w-0 text-sm font-semibold leading-tight [overflow-wrap:anywhere]">{name}</span>
            {tag && <span className="shrink-0 rounded-md bg-muted px-1.5 py-px text-[10px] font-medium text-muted-foreground">{tag}</span>}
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
      <UseToggle skill={skill} limit={limit} player={player} setPlayer={setPlayer} />
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="border-t px-3 py-2.5">
              <SkillDetail skill={skill} info={info} allies={allies} player={player} setPlayer={setPlayer} />
              {onMove && <MoveUse skill={skill} desc={info.desc} onMove={onMove} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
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
      <span className={cn("shrink-0 items-center gap-0.5 rounded bg-amber-500 px-1.5 py-px text-[10px] font-semibold text-amber-950", className)}>
        <Crown className="size-2.5" /> Heroica
      </span>
    );
  if (!tag) return null;
  const color = classColor(cls);
  return (
    <span className={cn("shrink-0 rounded bg-muted px-1.5 py-px text-[10px] font-semibold", className)} style={color ? { background: color, color: readableOn(color) } : undefined}>
      {tag}
    </span>
  );
}

/** "Mostrar à mesa": manda o cartão da habilidade para quem está nas mesas da ficha. */
function ShowToTable({ skill, info, tag, cls, player }) {
  const { groups } = useGroups();
  const [busy, setBusy] = useState(false);
  const mine = (groups || []).filter((g) => (player?.groups || []).includes(g.id));
  if (!GROUPS_AVAILABLE || !mine.length) return null;
  const send = async (g) => {
    setBusy(true);
    try {
      await showToTable(g.id, {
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
      });
      toast(`${info.name} foi mostrada a ${g.name}.`, "success");
    } catch (e) {
      toast(e.message || "Não deu para mostrar agora.", "error");
    } finally {
      setBusy(false);
    }
  };
  return mine.map((g) => (
    <Button key={g.id} type="button" size="sm" variant="outline" disabled={busy} onClick={() => send(g)} title="Todos da mesa recebem um aviso e podem abrir o cartão">
      <Presentation /> {mine.length > 1 ? `Mostrar a ${g.name}` : "Mostrar à mesa"}
    </Button>
  ));
}

/** Janela com tudo da habilidade, no meio da tela. */
function SkillPanel({ open, onOpenChange, skill, info, tag, cls, allies, player, setPlayer, onMove }) {
  const { name, desc, limit } = info;
  const color = skill.heroic ? "#d97706" : classColor(cls) || "var(--primary)";
  const shownAllies = info.targets.ally ? allies || [] : [];
  const canSelf = info.targets.self && !!setPlayer;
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
            {setPlayer && <ShowToTable skill={skill} info={info} tag={tag} cls={cls} player={player} />}
            {onMove && <MoveUse skill={skill} desc={desc} onMove={onMove} className="" />}
            <span className="ml-auto">
              <UseToggle skill={skill} limit={limit} player={player} setPlayer={setPlayer} full />
            </span>
          </>
        )
      }
    >
      <TargetBadges targets={info.targets} limit={limit} labeled className="mb-3" />
      {limit?.note && <p className="mb-3 text-xs text-muted-foreground">{limit.note}</p>}
      {desc?.trim() ? <Markdown terms className="text-foreground/90">{desc}</Markdown> : <p className="text-sm text-muted-foreground">Sem descrição.</p>}
      {(canSelf || shownAllies.length > 0) && <SendToAllies skill={skill} name={name} desc={desc} allies={shownAllies} player={player} setPlayer={setPlayer} canSelf={canSelf} />}
    </DetailPanel>
  );
}

/** Linha da lista "Por uso": nome, estrelas, alvos, uma frase do que faz e a classe. Tocar abre a janela. */
function SkillLine({ skill, t, player, setPlayer, tag, cls, onOpen, active }) {
  const info = skillInfo(skill, t);
  const { name, limit, desc, targets } = info;
  const used = isUsed(player, skill);
  const line = oneLine(desc);
  return (
    <li
      // Ao passar o mouse, a borda ganha a cor da classe (dourada nas Heroicas).
      style={{ "--cls": skill.heroic ? "#d97706" : classColor(cls) || "var(--primary)" }}
      className={cn("overflow-hidden rounded-xl border bg-background/40 transition-colors hover:border-[var(--cls)] hover:bg-muted/50 has-[button:focus-visible]:border-[var(--cls)] has-[button:focus-visible]:bg-muted/50", active && "border-[var(--cls)] bg-muted/40")}
    >
      <div className="flex items-start gap-1 pr-2">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpen}
          className={cn("flex min-w-0 flex-1 items-start gap-3 px-3 py-2.5 text-left outline-none", used && "opacity-50 grayscale")}
        >
          <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg", skill.heroic ? "bg-amber-500/15" : "bg-primary/10")}>
            <SkillGlyph skill={skill} className="size-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="min-w-0 text-sm font-semibold leading-tight [overflow-wrap:anywhere]">{name}</span>
              {!skill.heroic && <LevelPips value={skill.currentLvl} max={skill.maxLvl} />}
              <TargetBadges targets={targets} />
              {limit?.key && <span className="shrink-0 rounded-full bg-amber-500/15 px-1.5 py-px text-[10px] font-semibold text-amber-800 dark:text-amber-300">{shortLimit(limit.key)}</span>}
            </span>
            {line && <span className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted-foreground">{line}</span>}
          </span>
          <ClassTag skill={skill} tag={tag} cls={cls} className="mt-0.5 hidden sm:flex" />
        </button>
        <span className="pt-2.5">
          <UseToggle skill={skill} limit={limit} player={player} setPlayer={setPlayer} />
        </span>
      </div>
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
    <div className="flex flex-wrap gap-1.5 rounded-xl border bg-muted/30 p-2">
      {items.map((x) => {
        const { name } = skillInfo(x.skill, t);
        return (
          <button
            key={x.id}
            type="button"
            aria-haspopup="dialog"
            onClick={() => onOpen(x.id)}
            title={x.tag || "Heroica"}
            className="flex items-center gap-1.5 rounded-full border bg-background/60 px-2.5 py-1 text-xs font-medium text-foreground/85 outline-none transition-colors hover:bg-background focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SkillGlyph skill={x.skill} className="size-3.5" />
            {name}
            {!x.skill.heroic && x.skill.maxLvl > 1 && <span className="tabular-nums text-muted-foreground">{x.skill.currentLvl}</span>}
          </button>
        );
      })}
    </div>
  );
}

const USE_ICONS = { action: Zap, with: Layers, reaction: Undo2, outside: Compass, passive: InfinityIcon };

/**
 * Lista "Por uso": o que dá para fazer agora, em vez de por classe. A janela fica
 * aqui em cima, para não fechar quando a habilidade muda de grupo ("Mostrar em").
 */
function SkillsByUse({ groups, t, allies, player, setPlayer, onMove }) {
  const [openId, setOpenId] = useState(null);
  const all = groups.flatMap((g) => g.skills.map((skill, i) => ({ id: `${g.key}:${skill.skillName}:${i}`, skill, group: g.key, tag: skill.heroic ? null : g.name })));
  const by = Object.fromEntries(USE_GROUPS.map((u) => [u.id, []]));
  all.forEach((x) => by[useOf(x.skill, skillInfo(x.skill, t).desc)].push(x));
  const cur = all.find((x) => x.id === openId);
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
            <ul className="m-0 grid items-start gap-2 p-0 md:grid-cols-2">
              {by[u.id].map((x) => (
                <SkillLine key={x.id} skill={x.skill} t={t} player={player} setPlayer={setPlayer} tag={x.tag} cls={x.group} active={x.id === openId} onOpen={() => setOpenId(x.id)} />
              ))}
            </ul>
          )}
        </section>
      ))}
      {cur && (
        <SkillPanel
          open
          onOpenChange={(v) => !v && setOpenId(null)}
          skill={cur.skill}
          info={skillInfo(cur.skill, t)}
          tag={cur.tag}
          cls={cur.group}
          allies={allies}
          player={player}
          setPlayer={setPlayer}
          onMove={onMove && ((use) => onMove(cur, use))}
        />
      )}
    </div>
  );
}

const VIEW_KEY = "skillsView";
const readView = () => {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    return v === "cards" || v === "list" ? v : "use";
  } catch {
    return "use";
  }
};

/** Habilidades aprendidas (e Heroicas), agrupadas por classe, em lista ou em cartas. */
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
          skills.push({ skillName: c.heroic.name, description: c.heroic.description, currentLvl: 1, heroic: true, use: c.heroic.use, known: HEROIC_NAMES.has(c.heroic.name), isHomebrew: true });
        }
        return { key: c.name, look: c.look, name: t(c.name), lvl: c.lvl, mastered: c.lvl >= 10, skills };
      })
      .filter((g) => g.skills.length > 0);
  }, [player.classes, t]);

  const total = groups.reduce((n, g) => n + g.skills.length, 0);
  if (total === 0) return null;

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
      subtitle={`${total} habilidade${total === 1 ? "" : "s"} · toque numa para ler`}
      action={
        <div className="flex items-center gap-2">
          {total > 6 && (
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
          <div className="flex rounded-lg border p-0.5" role="group" aria-label="Como mostrar as habilidades">
            {[["use", "Por uso", Zap], ["list", "Por classe", List], ["cards", "Cartas", LayoutGrid]].map(([v, label, Icon]) => (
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
        {view === "use" && <SkillsByUse groups={filtered} t={t} allies={allies} player={player} setPlayer={canSelf} onMove={moveUse} />}
        {view !== "use" && filtered.map((g) => (
          <div key={g.name}>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <ClassBadge name={g.key} look={g.look} size="sm" mastered={g.mastered} />
              <span className="text-sm normal-case tracking-normal text-foreground">{g.name}</span>
              <span className="rounded-md bg-muted px-1.5 py-px text-[10px] tabular-nums">Nv. {g.lvl}</span>
              <span className="h-px flex-1 bg-border" />
            </p>
            {view === "cards" ? (
              <SkillCards skills={g.skills} cls={g.key} t={t} allies={allies} player={player} setPlayer={canSelf} />
            ) : (
              <ul className="grid items-start gap-2 md:grid-cols-2">
                {g.skills.map((s, i) => (
                  <SkillRow key={`${s.skillName}-${i}`} skill={s} t={t} allies={allies} player={player} setPlayer={canSelf} />
                ))}
              </ul>
            )}
          </div>
        ))}
        {view === "list" && <LimitLegend keys={limits} />}
        {filtered.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Nada encontrado.</p>}
      </div>
    </SectionCard>
  );
}
