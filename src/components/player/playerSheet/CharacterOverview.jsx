import useDerived from "@/hooks/useDerived";
import { affinityBreakdown, originText } from "../../../libs/passives";
import { MoodPicker } from "@/components/shell/ThoughtBubble";
import { Button } from "@/components/ui/button";
import { ChevronDown as Down, ChevronUp as Up, Shirt } from "lucide-react";
import { FrameEditor } from "../informations/CharLookEditor";
import { DieShape } from "@/components/DieShape";
import { CONDITION_GLYPH, COUNTER_GLYPH, STATUS_ICON } from "@/libs/statusIcons";
import { activeArcanum } from "@/libs/arcanaLook";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowUp,
  ChevronDown,
  ArrowDown,
  Minus,
  Plus,
  ShieldCheck,
  Shield,
  Sparkles,
  Zap,
  Dices,
  Heart,
  Droplet,
  Feather,
  Star,
  Coins,
  TriangleAlert,
  Check,
  EyeOff,
  Boxes,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useLuxo } from "@/lib/look";
import { useTranslate } from "../../../translation/translate";
import { Input } from "@/components/ui/input";
import { ThemeInput } from "../informations/EditPlayerTraits";
import { ATTRS, BOOSTS, BOOST_MAX, CONDITIONS, activeBoosts, boostSteps, boostText } from "../../../libs/playerDerived";
import { clampCounter, playerCounters } from "../../../libs/classResources";
import { TypeIcon, TypeName, typeList } from "../stats/types";
import { damageType } from "../../../libs/damageTypes";
import CondIcon from "./CondIcon";
import StatusDialog from "./StatusDialog";
import { SELF_KIND, selfStatusList } from "../../../libs/selfEffects";
import AnimatedStatBar from "./AnimatedStatBar";
import { physicalParts } from "../../../libs/playerInfo";
import ImagePicker from "@/components/shell/ImagePicker";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera, ShieldPlus } from "lucide-react";
import { boostSummary } from "../../../libs/effectBoosts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import SuccessCost from "./SuccessCost";
import { MAX_DICE, RollBar, RollResultDialog, rollDice, rerollDice, addBondToRoll, bondsText, cycleAttr } from "./AttributeRoller";
import { bondStrength } from "../informations/EditPlayerBonds";
import { shareRoll, useGroups, discordGroupsOf } from "@local-db/groups";
import avatar_image from "../../avatar.jpg";
import FabulaCard from "./FabulaCard";
import { DefenseCard, ExpCard, ZenitCard } from "./ResourceInfo";
import ResourceCard from "./ResourceCard";
import { spendFabula } from "../../../libs/fabula";
import { askFabula } from "@/components/shell/ConfirmHost";
import ConditionButton, { toggleImmunity } from "./ConditionButton";
import { counterLook } from "@/libs/counterLooks";
import { frameOf, frameShadow } from "@/libs/charLook";
import { SPRING } from "@/lib/motion";
import { AFFINITY } from "../../../libs/affinity";
import Roll from "@/components/shell/Roll";
import { HIT } from "../../../libs/triggers";
export { AFFINITY };

/** Selo de nível com a barra de EXP contornando a borda (10 EXP por nível). */
// Cores do degradê da borda de EXP: esquenta conforme chega perto dos 10.
const XP_STEPS = [
  [0, ["#94a3b8", "#cbd5e1"]], // cinza azulado
  [4, ["#fcd34d", "#fbbf24"]], // âmbar
  [7, ["#fbbf24", "#f97316"]], // âmbar → laranja
  [9, ["#f97316", "#ef4444"]], // laranja → vermelho
  [10, ["#34d399", "#22d3ee"]], // pronto: verde → ciano
];

function LevelBadge({ level, exp }) {
  const gid = React.useId().replace(/:/g, "");
  const maxed = (level ?? 0) >= 50;
  const xp = Math.max(0, exp || 0);
  const pct = maxed ? 100 : Math.min(100, (xp / 10) * 100);
  const ready = !maxed && xp >= 10;
  const [c1, c2] = (maxed ? XP_STEPS[0] : XP_STEPS.filter(([min]) => xp >= min).pop())[1];
  const opacity = maxed ? 0.5 : 0.45 + Math.min(xp, 10) * 0.055; // mais forte perto do 10
  return (
    <span
      className="relative inline-flex shrink-0 rounded-[11px] p-[3px]"
      title={maxed ? "Nível máximo" : `${xp}/10 EXP${ready ? " — pronto para subir!" : ` · faltam ${10 - xp} para o nível ${(level ?? 0) + 1}`}`}
      role="progressbar"
      aria-label="EXP até o próximo nível"
      aria-valuemin={0}
      aria-valuemax={10}
      aria-valuenow={Math.min(xp, 10)}
    >
      <span className="relative rounded-lg bg-primary px-2.5 py-1 text-sm font-semibold text-primary-foreground">Nível {level}</span>
      {/* Borda de EXP: acompanha o formato da pílula, com um respiro de 3 px. */}
      <svg
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
        aria-hidden
        style={ready ? { filter: "drop-shadow(0 0 3px rgb(52 211 153 / 0.6))" } : xp >= 7 ? { filter: "drop-shadow(0 0 2px rgb(249 115 22 / 0.35))" } : undefined}
      >
        <defs>
          <linearGradient id={`xp-${gid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={c1} />
            <stop offset="100%" stopColor={c2} />
          </linearGradient>
        </defs>
        <rect x="0.75" y="0.75" rx="10.25" style={{ width: "calc(100% - 1.5px)", height: "calc(100% - 1.5px)" }} className="fill-none stroke-muted-foreground/15" strokeWidth="1.5" />
        <rect
          x="0.75"
          y="0.75"
          rx="10.25"
          style={{ width: "calc(100% - 1.5px)", height: "calc(100% - 1.5px)", opacity }}
          pathLength="100"
          strokeDasharray={`${pct} 100`}
          strokeLinecap="round"
          stroke={`url(#xp-${gid})`}
          className={cn("fill-none transition-[stroke-dasharray,opacity] duration-700", ready && "aq-level-ready-stroke")}
          strokeWidth="1.5"
        />
      </svg>
    </span>
  );
}

/** EXP com barra até o próximo nível (10 EXP por nível). */
function ExpPill({ exp, level }) {
  const ready = exp >= 10;
  const pct = Math.min(100, Math.max(0, (exp / 10) * 100));
  const maxed = (level ?? 0) >= 50;
  return (
    <Hint
      title="Experiência"
      lines={[
        maxed ? "Nível máximo alcançado." : ready ? "Pronto para subir de nível! Suba na aba Informações." : `Faltam ${10 - exp} EXP para o nível ${(level ?? 0) + 1}.`,
        "Com 10 EXP você sobe de nível (os 10 são gastos).",
      ]}
    >
      <span
        tabIndex={0}
        className={cn(
          "inline-flex cursor-help items-center gap-1.5 rounded-full border px-2 py-0.5",
          ready && !maxed && "border-amber-500/60 bg-amber-500/10"
        )}
      >
        <Star className={cn("size-3.5", ready && !maxed ? "fill-amber-400 text-amber-500" : "text-muted-foreground")} />
        EXP
        <span
          className="relative h-1.5 w-14 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={10}
          aria-valuenow={Math.min(exp, 10)}
          aria-label="Progresso até o próximo nível"
        >
          <motion.span
            className={cn("absolute inset-y-0 left-0 rounded-full", ready ? "bg-amber-500" : "bg-primary")}
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ ...SPRING }}
          />
        </span>
        <b className="tabular-nums">
          {exp}
          <span className="font-normal text-muted-foreground">/10</span>
        </b>
      </span>
    </Hint>
  );
}

/** Fabula, EXP e zênites empilhados embaixo da foto, com a mesma largura dela. */
/**
 * Número editável no próprio lugar (visual em abas, com o cadeado aberto): − valor +,
 * e o valor também aceita digitar.
 */
function InlineCount({ icon: Icon, iconClass, label, value, onChange, min = 0, max = 9999999, step = 1, wide }) {
  const set = (n) => onChange(Math.max(min, Math.min(max, Math.round(Number(n) || 0))));
  return (
    <div className={cn("flex w-full items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/5 px-1.5 py-1 text-xs", wide && "flex-wrap")}>
      <Icon className={cn("size-3.5 shrink-0", iconClass)} />
      <span className="flex-1 whitespace-nowrap text-muted-foreground">{label}</span>
      <span className="inline-flex items-center rounded-md border bg-background">
        <button type="button" aria-label={`Diminuir ${label}`} onClick={() => set(value - step)} disabled={value <= min} className="grid size-7 place-items-center rounded-l-md hover:bg-muted disabled:opacity-30"><Minus className="size-3" /></button>
        <input
          type="number"
          inputMode="numeric"
          aria-label={label}
          value={value}
          onChange={(e) => set(e.target.value)}
          className="h-7 w-14 border-x bg-transparent text-center text-sm font-semibold tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button type="button" aria-label={`Aumentar ${label}`} onClick={() => set(value + step)} disabled={value >= max} className="grid size-7 place-items-center rounded-r-md hover:bg-muted disabled:opacity-30"><Plus className="size-3" /></button>
      </span>
    </div>
  );
}

function ResourceStack({ info, level, wide = false, player, setPlayer, can, lean = false, editing = false }) {
  if (editing && setPlayer) {
    const setInfo = (k) => (v) => setPlayer((p) => ({ ...p, info: { ...(p.info || {}), [k]: v } }));
    return (
      <div className={cn("grid gap-1", wide && "grid-cols-1 gap-2 min-[420px]:grid-cols-3")}>
        <InlineCount icon={Feather} iconClass="text-sky-500" label="Fabula" value={info.fabulapoints ?? 0} onChange={setInfo("fabulapoints")} max={99} wide={wide} />
        <InlineCount icon={Star} iconClass="text-amber-500" label="EXP" value={info.exp ?? 0} onChange={setInfo("exp")} max={999} wide={wide} />
        <InlineCount icon={Coins} iconClass="text-amber-500" label="Zênites" value={info.zenit ?? 0} onChange={setInfo("zenit")} step={10} wide={wide} />
      </div>
    );
  }
  const exp = info.exp ?? 0;
  const ready = exp >= 10 && (level ?? 0) < 50;
  const pct = Math.min(100, Math.max(0, (exp / 10) * 100));
  const row = cn("flex w-full cursor-help items-center gap-1.5 rounded-lg border bg-muted/30 px-2 py-1 text-[0.6875rem] outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-xs", wide && "flex-wrap content-start gap-y-0.5 text-xs [&>b]:w-full [&>b]:text-sm");
  return (
    <div className={cn("grid gap-1", wide && !lean && "grid-cols-3 gap-2", wide && lean && "gap-2")}>
      {!lean && (
      <FabulaCard player={player} setPlayer={setPlayer} can={can} className={cn(row, "cursor-pointer flex-wrap hover:border-sky-500/60 hover:no-underline")}>
          <Feather className="size-3.5 shrink-0 text-sky-500" />
          <span className="flex-1 whitespace-nowrap text-left text-muted-foreground">Fabula</span>
          <b className="ml-auto tabular-nums">{info.fabulapoints ?? 0}</b>
      </FabulaCard>
      )}
        <ExpCard player={player} setPlayer={setPlayer} can={can} className={cn(row, "cursor-pointer flex-wrap gap-y-1 hover:border-amber-500/60 hover:no-underline", ready && "border-amber-500/60 bg-amber-500/10")}>
          <Star className={cn("size-3.5 shrink-0", ready ? "fill-amber-400 text-amber-500" : "text-amber-500")} />
          <span className="flex-1 whitespace-nowrap text-left text-muted-foreground">EXP</span>
          <b className="tabular-nums">
            {exp}
            <span className="font-normal text-muted-foreground">/10</span>
          </b>
          <span className="relative h-1 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={10} aria-valuenow={Math.min(exp, 10)} aria-label="Progresso até o próximo nível">
            <motion.span
              className={cn("absolute inset-y-0 left-0 rounded-full", ready ? "bg-amber-500" : "bg-primary")}
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ ...SPRING }}
            />
          </span>
        </ExpCard>
      {!lean && (
      // Rótulo nunca corta ("Zênit…"): sem espaço, o número desce para a linha de baixo.
      <ZenitCard player={player} setPlayer={setPlayer} can={can} className={cn(row, "cursor-pointer flex-wrap hover:border-amber-500/60 hover:no-underline")}>
        <Coins className="size-3.5 shrink-0 text-amber-500" />
        <span className="flex-1 whitespace-nowrap text-left text-muted-foreground">Zênites</span>
        <b className="ml-auto tabular-nums">{(info.zenit ?? 0).toLocaleString("pt-BR")}</b>
      </ZenitCard>
      )}
    </div>
  );
}

export const CONDITION_ICON = CONDITION_GLYPH;

/** Ícones do estado atual (condições, aumentos, crise e efeitos recebidos), abaixo das barras. */
/** Ícones que o jogador pode escolher para cada ponto especial (contador de classe). */
export const COUNTER_ICONS = {
  sparkles: { icon: COUNTER_GLYPH.sparkles, label: "Brilho" },
  star: { icon: COUNTER_GLYPH.star, label: "Estrela" },
  flame: { icon: COUNTER_GLYPH.flame, label: "Chama" },
  zap: { icon: COUNTER_GLYPH.zap, label: "Raio" },
  moon: { icon: COUNTER_GLYPH.moon, label: "Lua" },
  sun: { icon: COUNTER_GLYPH.sun, label: "Sol" },
  skull: { icon: COUNTER_GLYPH.skull, label: "Caveira" },
  crown: { icon: COUNTER_GLYPH.crown, label: "Coroa" },
  gem: { icon: COUNTER_GLYPH.gem, label: "Gema" },
  music: { icon: COUNTER_GLYPH.music, label: "Nota" },
};
/** Ícone do contador: o escolhido pela pessoa, senão o próprio da classe (counterLooks.js), senão o brilho. */
export const counterIcon = (player, key) => COUNTER_ICONS[player?.counterIcons?.[key]]?.icon || counterLook(key)?.icon || COUNTER_GLYPH.sparkles;
/** Cor do contador: a própria da classe, ou a da ficha nos contadores personalizados. */
export const counterColor = (key) => counterLook(key)?.color || "var(--brand)";

/** − / + de um ponto especial direto na ficha (os pontos gastos caem da barra). */
function CounterStep({ c, setPlayer }) {
  const step = (d) => (e) => {
    e.stopPropagation();
    setPlayer((p) => ({ ...p, counters: { ...(p.counters || {}), [c.key]: clampCounter((p.counters?.[c.key] ?? c.current) + d, c.max) } }));
  };
  const btn = "grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 sm:size-5";
  return (
    <span className="flex shrink-0 items-center">
      <button type="button" className={btn} aria-label={`Gastar 1 de ${c.name}`} disabled={c.current <= 0} onClick={step(-1)}>
        <Minus className="size-3" />
      </button>
      <button type="button" className={btn} aria-label={`Ganhar 1 de ${c.name}`} disabled={c.max != null && c.current >= c.max} onClick={step(1)}>
        <Plus className="size-3" />
      </button>
    </span>
  );
}

function CounterIconPicker({ value, onChange, Icon, color = "var(--brand)", own }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Trocar ícone"
          title="Trocar ícone"
          onClick={(e) => e.stopPropagation()}
          className="grid size-7 shrink-0 place-items-center rounded-md outline-none ring-1 sm:size-5 ring-transparent hover:bg-muted hover:ring-border focus-visible:ring-ring"
        >
          <Icon className="size-3.5" style={{ color }} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="tw w-auto p-2" align="start">
        <p className="mb-1.5 px-0.5 text-[0.6875rem] font-semibold text-muted-foreground">Ícone do contador</p>
        <div className="grid grid-cols-5 gap-1">
          {own && (
            <button
              type="button"
              title="O da classe"
              aria-label="O da classe"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
              className={cn("grid size-8 place-items-center rounded-lg border hover:bg-muted", !value && "border-primary bg-primary/10")}
            >
              <own.icon className="size-4" style={{ color }} />
            </button>
          )}
          {Object.entries(COUNTER_ICONS).map(([k, { icon: I, label }]) => (
            <button
              key={k}
              type="button"
              title={label}
              aria-label={label}
              onClick={() => {
                onChange(k);
                setOpen(false);
              }}
              className={cn("grid size-8 place-items-center rounded-lg border hover:bg-muted", (value || (own ? null : "sparkles")) === k && "border-primary bg-primary/10")}
            >
              <I className="size-4" style={{ color }} />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

const AFF_CLS = {
  vu: "bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/40",
  rs: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/40",
  im: "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/40",
  ab: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/40",
};
const AFF_ORDER = ["vu", "ab", "im", "rs"];

/** O Arcano fundido como item de status, com o ícone e a cor dele; ou null. */
export function arcanumStatusItem(player) {
  const a = activeArcanum(player);
  if (!a) return null;
  const Icon = a.icon ? (props) => <svg viewBox={a.icon.vb} fill="currentColor" aria-hidden="true" {...props}><path d={a.icon.d} /></svg> : STATUS_ICON.arcanum;
  return {
    key: "arcanum",
    icon: Icon,
    label: a.name,
    hint: "Arcano fundido",
    cls: "",
    style: { color: a.color, borderColor: `color-mix(in oklab, ${a.color} 45%, transparent)`, background: `color-mix(in oklab, ${a.color} 13%, transparent)` },
    raw: { type: "arcanum", data: { ...a.spell, points: a.points } },
  };
}

/** Afinidades de dano da ficha como itens de status (ícone do tipo + sigla). */
export function affinityStatusItems(player, received = [], typeLabel = (x) => damageType(x)?.label || x) {
  const all = affinityBreakdown(player, received);
  return Object.entries(all)
    .map(([type, a]) => [type, a.v])
    .filter(([, v]) => AFFINITY[v])
    .sort((a, b) => AFF_ORDER.indexOf(a[1]) - AFF_ORDER.indexOf(b[1]))
    .map(([type, v]) => ({
      key: `aff-${type}`,
      node: (
        <span className="relative grid place-items-center [&_svg]:!size-3.5 [&_svg]:!text-[0.875rem]">
          <TypeIcon type={type} />
          <span className="absolute -bottom-2 -right-2.5 rounded-sm bg-background px-px text-[0.4375rem] font-black leading-none">{AFFINITY[v].label}</span>
        </span>
      ),
      label: `${AFFINITY[v].name} a ${typeLabel(type)}`,
      hint: `Afinidade: ${AFFINITY[v].effect}. Origem: ${originText(all[type].sources)}.`,
      cls: AFF_CLS[v],
      aff: v,
      raw: { type: "affinity", data: { aff: v, damage: type } },
    }));
}

/** Itens de status dos efeitos em si mesmo (feitiços, habilidades, danças, símbolos). */
export function selfStatusItems(list) {
  return list.map((e) => {
    const k = SELF_KIND[e.kind] || SELF_KIND.other;
    return {
      key: e.key,
      icon: e.icon || k.icon,
      label: e.title,
      hint: [e.boost, `${k.label} em si mesmo`, e.duration].filter(Boolean).join(" · "),
      boost: e.boost,
      cls: k.cls,
      raw: { type: "self", data: e },
      style: e.color ? { color: e.color, borderColor: e.color + "80", background: e.color + "1f" } : undefined,
    };
  });
}

export const crisisStatusItem = () => ({ key: "crisis", icon: STATUS_ICON.crisis, label: "Em crise", cls: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/40", raw: { type: "crisis" } });
/** Condições marcadas (itens de `CONDITIONS`). */
export const conditionStatusItems = (active) =>
  active.map((c) => ({ key: c.key, icon: CONDITION_ICON[c.key], label: c.name, hint: c.effect, cls: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/40", raw: { type: "condition", data: c } }));
/** Atributos aumentados ou diminuídos à mão ou por efeito. */
export const boostStatusItems = (statuses) =>
  activeBoosts(statuses).map((b) => ({
    key: b.key,
    icon: b.up ? STATUS_ICON.up : STATUS_ICON.down,
    label: b.name,
    raw: { type: "boost", data: b },
    hint: b.up ? "Dado do atributo maior (máx. d12)." : "Dado do atributo menor (mín. d6).",
    cls: b.up
      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
      : "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/40",
  }));
/** Efeitos que vieram da mesa. */
export const groupStatusItems = (effects, player) =>
  effects.map((e) => ({ key: e.id, icon: STATUS_ICON.effect, label: e.title, boost: boostSummary(e, player), hint: [boostSummary(e, player), e.fromName, e.duration].filter(Boolean).join(" · "), cls: "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/40", raw: { type: "group", data: e } }));

/** `inline`: sem o título "Status", para caber na linha dos selos do topo (Combate enxuto). */
export function StatusStrip({ active, statuses, effects, crisis, affinities = [], selfItems = [], player, setPlayer, uid, inline = false, hideEmpty = false, row = false }) {
  const [openKey, setOpenKey] = useState(null);
  const arcanum = arcanumStatusItem(player);
  const items = [
    ...(crisis ? [crisisStatusItem()] : []),
    ...conditionStatusItems(active),
    ...boostStatusItems(statuses),
    ...(arcanum ? [arcanum] : []),
    ...selfItems,
    ...groupStatusItems(effects, player),
    ...affinities,
  ];
  // Na faixa do visual em abas, sem nada ativo o Status some (não deixa espaço em branco).
  if (hideEmpty && !items.length) return null;
  return (
    <div className={inline ? "contents" : row ? "flex flex-wrap items-center gap-x-3 gap-y-1.5" : "mt-auto flex flex-col gap-1.5 pt-1"}>
      {!inline && <span className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Status</span>}
      {items.length ? (
        <div className={cn("flex flex-wrap", inline ? "gap-1" : "gap-1.5")}>
          {items.map((it) => {
            const Icon = it.icon || STATUS_ICON.effect;
            return (
              <Hint key={it.key} title={it.label} lines={it.hint ? [it.hint] : []}>
                <button
                  type="button"
                  onClick={() => setOpenKey(it.key)}
                  aria-haspopup="dialog"
                  aria-label={it.hint ? `${it.label}: ${it.hint}` : it.label}
                  className={cn(
                    "grid cursor-pointer place-items-center rounded-full border outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring",
                    inline ? "size-6 [&_svg]:size-3.5" : "size-7",
                    it.cls
                  )}
                  style={it.style}
                >
                  {it.node || <Icon className="size-3.5" />}
                </button>
              </Hint>
            );
          })}
        </div>
      ) : inline ? null : (
        <span className="text-xs text-muted-foreground/70">Nenhum efeito ativo.</span>
      )}
      <StatusDialog items={items} openKey={openKey} onOpenKey={setOpenKey} player={player} setPlayer={setPlayer} uid={uid} />
    </div>
  );
}


const ATTR_USES = {
  DES: "Defesa (sem armadura marcial), Iniciativa e precisão de armas ágeis.",
  AST: "Defesa Mágica, Iniciativa, estudar criaturas e muitos testes de Magia.",
  VIG: "PV máximos (pelo dado base) e precisão de armas pesadas.",
  VON: "PM máximos (pelo dado base) e muitos testes de Magia.",
};

/** Dica padronizada: título + linhas de cálculo. */
export function Hint({ children, title, lines, side = "top", className }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side} className={cn("max-w-72 text-left", className)}>
        <p className="font-semibold">{title}</p>
        {lines?.filter(Boolean).map((l, i) => (
          <p key={i} className="opacity-90">
            {l}
          </p>
        ))}
      </TooltipContent>
    </Tooltip>
  );
}

/** O Sparkles do Lucide para usar cheio: sem a bolinha do canto, que preenchida virava uma mancha redonda. */
const SparklesSolid = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" strokeWidth="0.75" />
    <path d="M20 2v4M22 4h-4M4 18v4M6 20H2" />
  </svg>
);

/** `inline`: ícone ao lado, com o valor grande e o nome embaixo, para as defesas da Principal no PC. */
function Tile({ label, value, sub, icon: Icon, tone, className, badge, badgeClass = "-right-1.5 -top-1.5", aside, inline = false, ref, ...rest }) {
  if (inline)
    return (
      <div ref={ref} tabIndex={0} {...rest} className={cn("relative flex min-w-0 cursor-help items-center gap-3 rounded-xl border bg-background/60 px-2 py-2.5 outline-none @md:px-3.5 transition-[background-color,border-color,scale] hover:border-primary/50 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", className)}>
        {/* Cartão estreito: o ícone vai para o lado do número, e o nome usa a largura toda. */}
        {Icon && <Icon className="hidden size-6 shrink-0 fill-current text-primary @md:block" />}
        <span className="flex min-w-0 flex-col gap-1">
          <b className={cn("flex items-center gap-1.5 text-2xl leading-none tabular-nums", tone)}>{Icon && <Icon className="size-4 shrink-0 fill-current text-primary @md:hidden" />}{value}</b>
          <span className="whitespace-nowrap text-[0.6875rem] leading-tight text-muted-foreground @md:text-xs">{label}</span>
        </span>
        {/* No canto, fora do fluxo: o nome não quebra e os números ficam na mesma altura. */}
        {aside}
      </div>
    );
  return (
    <div
      ref={ref}
      tabIndex={0}
      {...rest}
      className={cn(
        "flex min-w-0 cursor-help flex-col items-center justify-center rounded-xl border bg-background/60 px-2 py-2 text-center outline-none transition-[background-color,border-color,box-shadow,transform] hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      {badge && (
        <span className={cn("absolute grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.625rem] font-bold leading-5 text-primary-foreground", badgeClass)}>
          {badge}
        </span>
      )}
      <span className="flex items-center gap-1 text-[0.6875rem] font-semibold tracking-wide text-muted-foreground">
        {Icon && <Icon className="size-3.5" />}
        {label}
      </span>
      <span className={cn("text-xl font-semibold tabular-nums leading-tight", tone)}>{value}</span>
      {sub && <span className="text-[0.6875rem] text-muted-foreground">{sub}</span>}
    </div>
  );
}

/**
 * Teste de atributos (seleção, modificador, Laços, rolagem e Ponto de Fabula),
 * usado na ficha completa e na compacta. `ui` é a barra e a janela de resultado.
 */
export function useAttributeTest(player, setPlayer, isEditMode, d) {
  // Teste de atributos: clicar seleciona, clicar em outro soma ao teste.
  const [selection, setSelection] = useState([]);
  const [mod, setMod] = useState(0); // modificador escolhido antes de rolar
  const [bondSel, setBondSel] = useState([]); // nomes dos laços que entram no teste
  const bondList = useMemo(
    () =>
      (player.info?.bonds || [])
        .map((b, i) => ({ name: (b.name || "").trim() || `Laço ${i + 1}`, value: bondStrength(b) }))
        .filter((b, i, arr) => arr.findIndex((x) => x.name === b.name) === i),
    [player.info?.bonds]
  );
  const { groups: myGroups } = useGroups();
  const hasDiscord = discordGroupsOf(myGroups, player).length > 0;
  const discordOn = player.discordRolls !== false;
  const [roll, setRoll] = useState(null);
  const sizes = Object.fromEntries(ATTRS.map((a) => [a.short, d.attrs[a.short].current]));
  // `clear` (botão direito): tira o atributo de uma vez, mesmo com dado duplo.
  const toggleAttr = (short, clear = false) => setSelection((sel) => (clear ? sel.filter((s) => s !== short) : cycleAttr(sel, short)));
  const rollText = (r) =>
    [r.mod ? `Modificador: **${r.mod > 0 ? "+" : ""}${r.mod}**` : "", bondsText(r.bonds)].filter(Boolean).join("\n") || undefined;
  const doRoll = (sel = selection, m = mod, names = bondSel) => {
    if (!sel.length) return;
    const chosen = bondList.filter((b) => names.includes(b.name));
    if (chosen.length && isEditMode) setPlayer((p) => spendFabula(p));
    const r = rollDice(sel.map((s) => ({ attr: s, size: sizes[s] })), m, chosen);
    setRoll({ ...r, selection: sel });
    setMod(0);
    setBondSel([]);
    shareRoll(player, {
      title: `Teste de ${sel.join(" + ")}`,
      text: rollText(r),
      dice: r.dice,
      total: r.total,
      totalLabel: "Resultado",
      extra: sel.length > 1 ? r.high : undefined,
      extraLabel: "Maior dado (MD)",
      critSuccess: r.critSuccess,
      critFail: r.critFail,
    });
    setSelection([]);
  };
  // Gasta 1 Ponto de Fabula e re-rola só os dados escolhidos.
  const fabulaReroll = (indices) => askFabula(() => {
    const fp = player.info?.fabulapoints ?? 0;
    if (!roll || !indices.length || fp < 1) return;
    const r = rerollDice(roll, indices);
    setRoll(r);
    setPlayer((p) => spendFabula(p));
    shareRoll(player, {
      title: `Teste de ${r.selection.join(" + ")} (re-rolado com Ponto de Fabula)`,
      text: rollText(r),
      dice: r.dice,
      total: r.total,
      totalLabel: "Resultado",
      extra: r.dice.length > 1 ? r.high : undefined,
      extraLabel: "Maior dado (MD)",
      critSuccess: r.critSuccess,
      critFail: r.critFail,
    });
  }, "Para re-rolar os dados escolhidos.");
  // Evoca um Laço depois de rolar: gasta 1 Ponto de Fabula e soma a força ao resultado já tirado.
  const addBond = (bond) => askFabula(() => {
    if (!roll || (player.info?.fabulapoints ?? 0) < 1) return;
    const r = addBondToRoll(roll, bond);
    if (r === roll) return;
    setRoll(r);
    setPlayer((p) => spendFabula(p));
    shareRoll(player, {
      title: `Teste de ${r.selection.join(" + ")} (Laço com ${bond.name})`,
      text: rollText(r),
      dice: r.dice,
      total: r.total,
      totalLabel: "Resultado",
      extra: r.dice.length > 1 ? r.high : undefined,
      extraLabel: "Maior dado (MD)",
      critSuccess: r.critSuccess,
      critFail: r.critFail,
    });
  }, `Para somar o Laço com ${bond.name} (+${bond.value}).`);

  const ui = (
    <>
      <RollBar
        selection={selection}
        sizes={sizes}
        onRoll={() => (bondSel.length && isEditMode ? askFabula(() => doRoll(), "Para somar o Laço ao teste.") : doRoll())}
        onClear={() => {
          setSelection([]);
          setMod(0);
          setBondSel([]);
        }}
        mod={mod}
        onModChange={setMod}
        bonds={bondList}
        bondSel={bondSel}
        onBondChange={setBondSel}
        fp={isEditMode ? player.info?.fabulapoints ?? 0 : undefined}
        discord={
          hasDiscord && isEditMode
            ? { on: discordOn, onToggle: () => setPlayer((p) => ({ ...p, discordRolls: !discordOn })) }
            : undefined
        }
        onDouble={() => setSelection((sel) => (sel.length === 1 ? [sel[0], sel[0]] : sel))}
      />
      <RollResultDialog
        roll={roll}
        skin={player?.diceStyle}
        onClose={() => setRoll(null)}
        onReroll={() => roll && doRoll(roll.selection, roll.mod, [])}
        bonds={bondList}
        onAddBond={isEditMode ? addBond : undefined}
        fp={isEditMode ? player.info?.fabulapoints ?? 0 : undefined}
        onFabula={isEditMode ? fabulaReroll : undefined}
        extra={isEditMode && <SuccessCost player={player} roll={roll} />}
      />
    </>
  );
  return { selection, toggleAttr, sizes, ui, doRoll, setSelection };
}

/** Cantos ornamentados da edição de luxo. */
export const LuxoCorners = () => [["left-1.5 top-1.5", ""], ["right-1.5 top-1.5", "scaleX(-1)"], ["bottom-1.5 left-1.5", "scaleY(-1)"], ["bottom-1.5 right-1.5", "scale(-1)"]].map(([at, transform]) => (
        <span key={at} aria-hidden="true" data-luxo="canto" className={at} style={{ transform }} />
      ));

/** As seis condições com símbolo e sigla (LEN, ATO…), sempre à vista: acesa = ativa. Tocar põe ou tira; segurar marca imunidade. */
export function ConditionIcons({ player, setPlayer, d }) {
  const statuses = player.statuses || {};
  const immunities = player.immunities || {};
  return (
    <div role="group" aria-label="Condições" className="flex shrink-0 items-center gap-0.5 sm:gap-1">
      {CONDITIONS.map((c) => {
        const immune = !!immunities[c.key];
        const on = !!statuses[c.key] && !immune;
        return (
          <Hint
            key={c.key}
            title={`${c.name}${immune ? " (imune)" : on ? " — ativa" : ""}`}
            lines={[c.effect, ...(on ? c.attrs.map((s) => `${d.attrs[s].name}: d${d.attrs[s].base} → d${d.attrs[s].current}`) : []), immune ? "Segure (ou Shift + clique) para voltar ao normal." : `Clique para ${on ? "remover" : "aplicar"}. Segure (ou Shift + clique) para ficar imune.`]}
          >
            <ConditionButton
              editable
              immune={immune}
              onToggle={() => !immune && setPlayer((p) => ({ ...p, statuses: { ...(p.statuses || {}), [c.key]: !p.statuses?.[c.key] } }))}
              onImmune={() => toggleImmunity(setPlayer, c.key)}
              aria-pressed={on}
              aria-label={`${c.name}${immune ? " (imune)" : ""}`}
              className={cn(
                "group/cond relative grid h-10 w-8 shrink-0 place-items-center rounded-lg border sm:w-9 transition-[color,background-color,border-color,scale] active:scale-95",
                on ? "border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300" : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
                immune && "border-dashed border-border opacity-60"
              )}
            >
              <motion.span animate={on ? { rotate: [0, -12, 12, 0], scale: [1, 1.15, 1] } : { rotate: 0, scale: 1 }} transition={{ duration: 0.245 }} className={cn("flex transition-[translate] duration-200", on ? "-translate-y-1.5" : "group-hover/cond:-translate-y-1.5 group-focus-visible/cond:-translate-y-1.5")}>
                {immune ? <ShieldCheck className="size-4.5" /> : <CondIcon icon={CONDITION_ICON[c.key]} cond={c.key} on={on} className="size-4.5" />}
              </motion.span>
              {/* Sigla só na ativa ou com o mouse em cima; o botão não muda de tamanho. */}
              <span data-sigla aria-hidden="true" className={cn("absolute inset-x-0 bottom-1 text-center text-[0.625rem] leading-none font-semibold transition-opacity duration-200", on ? "opacity-100" : "opacity-0 group-hover/cond:opacity-100 group-focus-visible/cond:opacity-100")}>{c.name.slice(0, 3).toUpperCase()}</span>
            </ConditionButton>
          </Hint>
        );
      })}
    </div>
  );
}

/** As seis condições, para marcar e desmarcar. */
export function ConditionGrid({ player, setPlayer, isEditMode, d, className }) {
  const statuses = player.statuses || {};
  const immunities = player.immunities || {};
  const toggle = (key) => {
    if (!isEditMode || immunities[key]) return;
    setPlayer((p) => ({ ...p, statuses: { ...(p.statuses || {}), [key]: !p.statuses?.[key] } }));
  };

  return (
        <div className={cn("grid gap-2", className)}>
          {CONDITIONS.map((c) => {
            const Icon = CONDITION_ICON[c.key];
            const on = !!statuses[c.key];
            const immune = !!immunities[c.key];
            const affected = c.attrs.map((s) => {
              const a = d.attrs[s];
              return `${a.name}: d${a.base} → d${a.current}`;
            });
            return (
              <Hint
                key={c.key}
                title={`${c.name}${immune ? " (imune)" : on ? " — ativa" : ""}`}
                lines={[c.effect, ...(on ? affected : []), immune ? "Você é imune a esta condição." : isEditMode ? (on ? "Clique para remover." : "Clique para aplicar.") : "", isEditMode ? (immune ? "Segure (ou Shift + clique) para voltar ao normal." : "Segure (ou Shift + clique) para ficar imune.") : ""]}
              >
                <ConditionButton
                  editable={isEditMode}
                  immune={immune}
                  onToggle={() => toggle(c.key)}
                  onImmune={() => toggleImmunity(setPlayer, c.key)}
                  aria-pressed={on}
                  className={cn(
                    "relative flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-[color,background-color,border-color,scale] active:scale-[0.97]",
                    on
                      ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    immune && "opacity-60",
                    !isEditMode && "cursor-default"
                  )}
                >
                  <motion.span
                    animate={on ? { rotate: [0, -12, 12, 0], scale: [1, 1.15, 1] } : { rotate: 0, scale: 1 }}
                    transition={{ duration: 0.245 }}
                    className="flex"
                  >
                    {immune ? <ShieldCheck className="size-4" /> : <CondIcon icon={Icon} cond={c.key} on={on} className="size-4" />}
                  </motion.span>
                  {/* Nome inteiro em cima e os atributos afetados embaixo: nada de "Abal…" nas colunas estreitas. */}
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span className="break-words font-medium">{c.name}</span>
                    {!immune && <span className={cn("text-[0.625rem] font-semibold tracking-wide", on ? "text-rose-600/80 dark:text-rose-300/80" : "text-muted-foreground/70")}>{c.attrs.join(" · ")}</span>}
                  </span>
                  {on && (
                    <span className="relative hidden size-2 shrink-0 sm:flex">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-500 opacity-60" />
                      <span className="relative inline-flex size-2 rounded-full bg-rose-500" />
                    </span>
                  )}
                  {immune && <span className="text-[0.625rem] font-semibold uppercase">Imune</span>}
                </ConditionButton>
              </Hint>
            );
          })}
        </div>
  );
}

/** Golpe aceito: o ícone daquele tipo reage. Vulnerável treme mais; Imune e Absorve só pulsam. */
const REACT = {
  vu: ["none", "scale(1.6) rotate(-12deg)", "scale(1.6) rotate(9deg)", "scale(1.25) rotate(-5deg)", "none"],
  im: ["none", "scale(1.3)", "none"],
  ab: ["none", "scale(1.3)", "none"],
  base: ["none", "scale(1.35) rotate(-8deg)", "scale(1.35) rotate(6deg)", "none"],
};
function useHitReaction(id, breakdown, on) {
  const box = useRef(null);
  const seen = useRef(breakdown);
  seen.current = breakdown;
  useEffect(() => {
    if (!on || !id) return undefined;
    const react = (e) => {
      if (e.detail?.id !== id || (document.documentElement.dataset.motion || "full") !== "full" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      const el = box.current?.querySelector(`[data-aff="${e.detail.type}"]`);
      const steps = REACT[seen.current[e.detail.type]?.v] || REACT.base;
      el?.animate?.(steps.map((transform) => ({ transform })), { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    };
    window.addEventListener(HIT, react);
    return () => window.removeEventListener(HIT, react);
  }, [id, on]);
  return box;
}

/** As nove afinidades de dano; clicar escolhe. */
/** `slim`: uma faixa só, como a dos atributos (card do perfil no Moderno). Os neutros são só o ícone apagado; os afetados ganham cor e
 * a sigla (o nome fica na dica). Cada tipo fica sempre no mesmo lugar. */
export function AffinityGrid({ player, setPlayer, isEditMode, effects, className, slim = false }) {
  const breakdown = affinityBreakdown(player, effects);
  const box = useHitReaction(player.id, breakdown, slim);
  const setAffinity = (type, value) =>
    setPlayer((p) => {
      const affinities = { ...(p.affinities || {}) };
      if (value) affinities[type] = value;
      else delete affinities[type];
      return { ...p, affinities };
    });
  return (
        <div ref={box} className={cn("grid", slim ? "overflow-hidden rounded-xl border" : "gap-1.5", className)}>
          {typeList.map((type) => {
            const current = player.affinities?.[type] || "";
            const found = breakdown[type];
            const aff = AFFINITY[found?.v];
            const gained = !!found?.sources.some((x) => x.from !== "Ficha");
            const tile = (
              <button
                type="button"
                aria-disabled={!isEditMode || !!player.locks?.affinities}
                className={cn(
                  "relative flex w-full items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  isEditMode && !player.locks?.affinities ? "cursor-pointer hover:border-primary/50" : "cursor-help",
                  aff ? aff.tone : "text-muted-foreground",
                  slim && "h-9 min-w-0 gap-0.5 rounded-none sm:gap-1.5 border-0 border-r border-border px-0 py-1 text-[0.6875rem] leading-none focus-visible:ring-inset",
                  slim && aff && "bg-transparent", // a cor vem da camada que enche a casa
                  slim && !aff && "hover:bg-muted"
                )}
              >
                {slim && (
                  <AnimatePresence initial={false}>
                    {aff && <motion.span key={found.v} aria-hidden="true" className={cn("absolute inset-0 origin-bottom", aff.tone)} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} exit={{ scaleY: 0 }} transition={SPRING} />}
                  </AnimatePresence>
                )}
                <motion.span layout={slim ? "position" : false} layoutDependency={found?.v || ""} transition={SPRING} className="relative flex">
                  <span data-aff={type} className={cn("flex", slim && !aff && "opacity-60")}>
                    <span className={cn("flex", !slim && "scale-90")}><TypeIcon type={type} disabled={!aff} /></span>
                  </span>
                </motion.span>
                {slim ? (
                  <AnimatePresence initial={false}>
                    {aff && (
                      <motion.span key={found.v} className="relative" initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0, transition: { ...SPRING, delay: 0.1 } }} exit={{ opacity: 0, position: "absolute", transition: { duration: 0 } }}>
                        {aff.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                ) : aff ? aff.label : <span className="opacity-40">—</span>}
                {slim && <span className="sr-only">{damageType(type)?.label}{aff ? "" : ": normal"}</span>}
                {gained && <span aria-hidden="true" className="absolute right-1 top-1 size-1.5 rounded-full bg-teal-500" />}
              </button>
            );
            const hint = {
              title: <TypeName type={type} />,
              lines: [
                aff ? `${aff.name}: ${aff.effect}.` : "Normal: sofre o dano inteiro.",
                found ? `Origem: ${originText(found.sources)}.` : "",
                isEditMode ? (player.locks?.affinities ? "Travado em Estatísticas." : "Clique para mudar.") : "",
              ],
            };
            if (!isEditMode || player.locks?.affinities) {
              return (
                <Hint key={type} {...hint}>
                  {tile}
                </Hint>
              );
            }
            return (
              <DropdownMenu key={type}>
                <Hint {...hint}>
                  <DropdownMenuTrigger asChild>{tile}</DropdownMenuTrigger>
                </Hint>
                <DropdownMenuContent align="center" className="tw w-56">
                  <DropdownMenuLabel className="flex items-center gap-1.5">
                    <span className="flex scale-90">
                      <TypeIcon type={type} />
                    </span>
                    <TypeName type={type} />
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup value={current} onValueChange={(v) => setAffinity(type, v)}>
                    <DropdownMenuRadioItem value="">
                      <span className="w-6 text-xs font-bold text-muted-foreground">—</span>
                      <span>Normal</span>
                    </DropdownMenuRadioItem>
                    {Object.entries(AFFINITY).map(([key, a]) => (
                      <DropdownMenuRadioItem key={key} value={key}>
                        <span className={cn("w-6 rounded text-center text-xs font-bold", a.tone)}>{a.label}</span>
                        <span className="flex flex-col leading-tight">
                          {a.name}
                          <span className="text-[0.6875rem] text-muted-foreground">{a.effect}</span>
                        </span>
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            );
          })}
        </div>
  );
}

/** Trocar o retrato. */
export function PhotoDialog({ open, onOpenChange, player, setPlayer }) {
  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="tw max-h-[88dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Imagem de {player.name || "personagem"}</DialogTitle>
            <DialogDescription>Envie um arquivo (ele é reduzido e comprimido) ou use um link.</DialogDescription>
          </DialogHeader>
          <ImagePicker
            preset="portrait"
            value={player.info?.imgurl || ""}
            onChange={(url) => {
              setPlayer((p) => ({ ...p, info: { ...p.info, imgurl: url } }));
              onOpenChange(false);
            }}
          />
          <FrameEditor player={player} setPlayer={setPlayer} />
        </DialogContent>
      </Dialog>
  );
}

/**
 * Painel inicial da ficha: foto, identidade, atributos, defesas, barras de
 * PV/PM/PI animadas, pontos especiais, condições e afinidades.
 */
/**
 * `lean`: o cartão Controles está logo abaixo (modo Combate de quem edita), então o
 * topo não repete PV, PM, PI, contadores, Fabula e zênites. Ficam EXP, defesas e o estado.
 */
export default function CharacterOverview({ player, setPlayer, isEditMode, hideStats = false, effects = [], uid, lean = false, nameExtra = null, afterHero = null, editing = false, onMaxChange, foldState = false }) {
  const luxo = useLuxo();
  const { t } = useTranslate();
  const d = useDerived(player);

  const [photoOpen, setPhotoOpen] = useState(false);
  const { selection, toggleAttr, sizes, ui: attrTest } = useAttributeTest(player, setPlayer, isEditMode, d);

  const counters = playerCounters(player);
  const statuses = player.statuses || {};
  const active = CONDITIONS.filter((c) => statuses[c.key]);

  const hp = player.stats?.hp || { current: 0, max: 0 };
  const mp = player.stats?.mp || { current: 0, max: 0 };
  const ip = player.stats?.ip || { current: 0, max: 0 };
  const info = player.info || {};

  const traits = [
    ["Identidade", info.identity],
    ["Tema", info.theme ? t(info.theme) : ""],
    ["Origem", info.origin],
  ];
  // Visual em abas: PV, PM e PI viram uma faixa no topo do card (tela larga), e o resto ganha a largura toda.
  const band = foldState && !lean;
  const [stateOpen, setStateOpen] = useState(() => {
    try {
      return localStorage.getItem("aniq.fold.state") !== "closed";
    } catch {
      return true;
    }
  });
  const toggleState = () =>
    setStateOpen((v) => {
      try {
        localStorage.setItem("aniq.fold.state", v ? "closed" : "open");
      } catch {
        /* só nesta página */
      }
      return !v;
    });
  // Visual em abas com o cadeado aberto: dados do personagem mudam no próprio lugar.
  const edit = editing && isEditMode && setPlayer;
  const setInfo = (k, v) => setPlayer((p) => ({ ...p, info: { ...(p.info || {}), [k]: v } }));
  const stepAttr = (key, dir) => {
    setPlayer((p) => {
      const cur = p.attributes?.[key] ?? 8;
      const next = Math.max(6, Math.min(12, cur + dir * 2));
      return next === cur ? p : { ...p, attributes: { ...(p.attributes || {}), [key]: next } };
    });
    onMaxChange?.();
  };

  return (
    <section
      data-slot="character-overview"
      className={cn("tw relative overflow-hidden rounded-2xl border bg-card text-card-foreground", luxo && "dark")}
    >
      {luxo && <LuxoCorners />}
      {info.banner && (
        // Capa da ficha (Informações > Capa da ficha): uma faixa que some no card.
        <div aria-hidden="true" className="relative h-24 overflow-hidden sm:h-32">
          <img src={info.banner} alt="" className="size-full object-cover" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 15%, color-mix(in oklab, var(--card) 70%, transparent) 50%, var(--card) 78%)" }} />
        </div>
      )}
      {/* No Combate de quem edita (`lean`), a coluna da direita encolhe até sumir e o meio se estende;
          a mudança das colunas é animada (transition de grid-template-columns). */}
      <div className={cn("grid grid-cols-[104px_minmax(0,1fr)] gap-4 p-4 transition-[grid-template-columns,padding] duration-300 ease-[var(--aq-spring)] motion-reduce:transition-none sm:grid-cols-[160px_minmax(0,1fr)] sm:p-5", lean ? "lg:grid-cols-[200px_minmax(0,1fr)_0px] lg:pr-1" : band ? "lg:grid-cols-[200px_minmax(0,1fr)]" : "lg:grid-cols-[200px_minmax(0,1fr)_288px]", info.banner && "-mt-12 sm:-mt-16 relative")}>
        {/* ---------- Foto (proporção 1000 × 1220) + Fabula, EXP e zênites ---------- */}
        <div className={"flex min-w-0 flex-col gap-2 self-start"}>
        <div className="relative">
        <div data-hero={player.id} className="relative overflow-hidden rounded-xl bg-muted" style={{ aspectRatio: "1000 / 1220", boxShadow: frameShadow(player.portraitFrame) }}>
          <img
            src={info.imgurl || avatar_image}
            alt={info.imgurl ? `Retrato de ${player.name}` : ""}
            className="absolute inset-0 size-full object-cover"
            style={{ objectPosition: "50% 20%" }}
            onError={(e) => {
              e.currentTarget.src = avatar_image;
            }}
          />
          {isEditMode && (
            <button
              type="button"
              onClick={() => setPhotoOpen(true)}
              className="group absolute inset-0 flex items-end justify-center rounded-xl bg-gradient-to-t from-black/0 to-transparent outline-none transition-colors hover:from-black/55 focus-visible:from-black/55 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              aria-label="Trocar imagem do personagem"
            >
              <span className="mb-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Camera className="size-3.5" /> Trocar imagem
              </span>
            </button>
          )}
          <AnimatePresence>
            {d.crisis && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-rose-600/90 py-1 text-[0.6875rem] font-bold tracking-widest text-white"
              >
                <TriangleAlert className="size-3.5" /> EM CRISE
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </div>
        <div className="hidden sm:block"><ResourceStack player={player} setPlayer={setPlayer} can={isEditMode} info={info} level={player.lvl} lean={lean} editing={edit} /></div>
        </div>

        {/* ---------- Identidade, atributos e defesas ---------- */}
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 data-hero-name={player.id} className="w-fit max-w-full break-words text-xl font-semibold tracking-tight sm:text-2xl">{player.name || "Sem nome"}</h2>
              {/* Emoção na mesma linha da música tema; idade, altura e peso na linha de baixo. */}
              {(nameExtra || (isEditMode && setPlayer)) && (
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {nameExtra}
                  {isEditMode && setPlayer && <MoodPicker mood={player.mood} onChange={(mood) => setPlayer((p) => ({ ...p, mood: mood || null }))} />}
                </div>
              )}
              {(physicalParts(info).length > 0 || lean) && (
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {physicalParts(info).map((part) => (
                    <span key={part} className="rounded-md border bg-muted/50 px-1.5 py-px text-[0.6875rem] font-medium leading-4 text-muted-foreground">
                      {part}
                    </span>
                  ))}
                  {/* Opção A: no Combate enxuto, o status vem para esta linha. */}
                  <AnimatePresence initial={false}>
                    {lean && (
                      <motion.span key="status" className="ml-1 inline-flex" initial={{ opacity: 0, scale: 0.85, x: 12 }} animate={{ opacity: 1, scale: 1, x: 0 }} exit={{ opacity: 0, scale: 0.85, x: 12 }} transition={{ type: "spring", bounce: 0, duration: 0.35, delay: 0.12 }}>
                      <StatusStrip
                        inline
                        active={active}
                        statuses={statuses}
                        effects={effects}
                        crisis={!hideStats && hp.max > 0 && hp.current <= hp.max / 2}
                        affinities={affinityStatusItems(player, effects)}
                        selfItems={selfStatusItems(selfStatusList(player, t))}
                        player={player}
                        setPlayer={isEditMode ? setPlayer : undefined}
                        uid={uid}
                      />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
            <ExpCard player={player} setPlayer={setPlayer} can={isEditMode} className="shrink-0 hover:no-underline"><LevelBadge level={player.lvl} exp={info.exp ?? 0} /></ExpCard>
          </div>

          {edit ? (
            <div className="grid grid-cols-2 gap-2 text-sm">
              <label className="col-span-2 min-w-0"><span className="text-[0.6875rem] font-medium text-muted-foreground">Identidade</span>
                <Input value={info.identity || ""} maxLength={300} onChange={(e) => setInfo("identity", e.target.value)} className="h-9" /></label>
              <div className="min-w-0"><span className="text-[0.6875rem] font-medium text-muted-foreground">Tema</span>
                <ThemeInput value={info.theme || ""} onChange={(v) => setInfo("theme", v)} /></div>
              <label className="min-w-0"><span className="text-[0.6875rem] font-medium text-muted-foreground">Origem</span>
                <Input value={info.origin || ""} maxLength={50} onChange={(e) => setInfo("origin", e.target.value)} className="h-9" /></label>
            </div>
          ) : (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.8125rem] leading-snug">
            {/* Identidade ocupa a linha toda; Tema e Origem dividem a de baixo. */}
            {traits.map(([k, v], i) => (
              <div key={k} className={cn("min-w-0", i === 0 && "col-span-2")}>
                <dt className="text-[0.625rem] font-semibold uppercase tracking-wide text-muted-foreground">{k}</dt>
                <dd className="break-words" title={v || ""}>
                  {v || <span className="text-muted-foreground/60">—</span>}
                </dd>
              </div>
            ))}
          </dl>
          )}

          <div className={"hidden gap-2 sm:grid sm:grid-cols-4"}>
            <AttrTiles d={d} selection={selection} onToggle={toggleAttr} onStep={edit ? stepAttr : undefined} />
          </div>
          <div className={"hidden grid-cols-3 gap-2 sm:grid"}>
            <DefenseTiles d={d} sizes={sizes} player={player} />
          </div>

        </div>

        {/* No celular, recursos, atributos e defesas ocupam a largura toda */}
        <div className="col-span-2 sm:hidden"><ResourceStack player={player} setPlayer={setPlayer} can={isEditMode} info={info} level={player.lvl} wide lean={lean} editing={edit} /></div>
        <div className="col-span-2 grid grid-cols-4 gap-2 sm:hidden">
          <AttrTiles d={d} selection={selection} onToggle={toggleAttr} onStep={edit ? stepAttr : undefined} />
        </div>
        <div className="col-span-2 grid grid-cols-3 gap-2 sm:hidden">
          <DefenseTiles d={d} sizes={sizes} player={player} />
        </div>

        {/* ---------- Barras (lado direito; no visual em abas, faixa no topo) ---------- */}
        <div className={cn("col-span-2 flex flex-col gap-3 lg:col-span-1", lean ? "hidden overflow-hidden opacity-0 transition-opacity duration-150 lg:flex" : band ? "lg:order-first lg:col-span-2 lg:grid lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] lg:gap-x-6 lg:gap-y-3 lg:border-b lg:pb-4" : "lg:border-l lg:ml-2 lg:pl-7")} aria-hidden={lean || undefined} inert={lean ? "" : undefined}>
          {hideStats ? (
            <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
              <EyeOff className="size-5" />
              PV, PM e PI visíveis só para o dono e o mestre.
            </div>
          ) : lean ? null : (
          <>
          <ResourceCard kind="hp" side="left" player={player} setPlayer={setPlayer} can={isEditMode} className="w-full transition-colors hover:bg-muted/50">
            <AnimatedStatBar flySlot="hero" kind="hp" label="PV" icon={Heart} value={hp.current} max={hp.max} color="var(--aq-hp, #e11d48)" trail="color-mix(in oklab, var(--aq-hp, #e11d48) 35%, transparent)" />
          </ResourceCard>
          <ResourceCard kind="mp" side="left" player={player} setPlayer={setPlayer} can={isEditMode} className="w-full transition-colors hover:bg-muted/50">
            <AnimatedStatBar flySlot="hero" kind="mp" label="PM" icon={Droplet} value={mp.current} max={mp.max} color="var(--aq-mp, #0284c7)" trail="color-mix(in oklab, var(--aq-mp, #0284c7) 35%, transparent)" />
          </ResourceCard>
          <ResourceCard kind="ip" side="left" player={player} setPlayer={setPlayer} can={isEditMode} className="w-full transition-colors hover:bg-muted/50">
            <AnimatedStatBar flySlot="hero" kind="ip" label="PI" icon={Boxes} value={ip.current} max={ip.max} color="var(--aq-ip, #059669)" trail="color-mix(in oklab, var(--aq-ip, #059669) 35%, transparent)" />
          </ResourceCard>
          {counters.map((c) => {
            const CIcon = counterIcon(player, c.key);
            const ccolor = counterColor(c.key);
            const picker = isEditMode ? (
              <CounterIconPicker
                Icon={CIcon}
                color={ccolor}
                own={counterLook(c.key)}
                value={player.counterIcons?.[c.key]}
                onChange={(k) => setPlayer((p) => ({ ...p, counterIcons: { ...(p.counterIcons || {}), [c.key]: k || undefined } }))}
              />
            ) : null;
            return (
            <Hint
              key={c.key}
              side="left"
              title={c.name}
              lines={c.resource ? [c.resource.sourceLabel, c.resource.hint, c.resource.book] : ["Contador personalizado."]}
            >
              <div tabIndex={0} className="cursor-help rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {c.max ? (
                  <div className="flex items-start gap-1">
                    {picker}
                    <AnimatedStatBar
                      className="min-w-0 flex-1"
                      label={c.resource?.short || c.name}
                      icon={picker ? undefined : CIcon}
                      value={c.current}
                      max={c.max}
                      color={ccolor}
                      trail={`color-mix(in oklab, ${ccolor} 30%, transparent)`}
                      particle={CIcon}
                    />
                    {isEditMode && <CounterStep c={c} setPlayer={setPlayer} />}
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
                      {picker || <CIcon className="size-3.5" style={{ color: ccolor }} />} {c.resource?.short || c.name}
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="text-sm font-semibold tabular-nums">{c.current}</span>
                      {isEditMode && <CounterStep c={c} setPlayer={setPlayer} />}
                    </span>
                  </div>
                )}
              </div>
            </Hint>
            );
          })}
          </>
          )}
          {/* Na faixa, PV, PM, PI e os pontos especiais dividem a linha; o Status vem embaixo, na largura toda, só se houver algo. */}
          {!lean && <div className={cn(band && "lg:col-span-full")}><StatusStrip hideEmpty={band} row={band}
            active={active}
            statuses={statuses}
            effects={effects}
            crisis={!hideStats && hp.max > 0 && hp.current <= hp.max / 2}
            affinities={affinityStatusItems(player, effects)}
            selfItems={selfStatusItems(selfStatusList(player, t))}
            player={player}
            setPlayer={isEditMode ? setPlayer : undefined}
            uid={uid}
          /></div>}
        </div>
      </div>

      
      {/* No Combate pelo celular os Controles entram aqui, antes de Condições e Afinidades. */}
      {afterHero}

      {/* Visual em abas: condições e afinidades num bloco "Estado" que recolhe. */}
      {foldState && (
        <button type="button" onClick={toggleState} aria-expanded={stateOpen} className="flex w-full items-center gap-2 border-t px-4 py-2.5 text-left hover:bg-muted/40 sm:px-5">
          <span className="text-sm font-semibold">Estado</span>
          <span className={cn("flex-1 truncate text-xs", active.length ? "font-medium text-rose-700 dark:text-rose-400" : "text-muted-foreground")}>
            {active.length ? `${active.length} condiç${active.length > 1 ? "ões" : "ão"}: ${active.map((c) => c.name).join(", ")}` : "Condições e afinidades"}
          </span>
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", stateOpen && "rotate-180")} />
        </button>
      )}
      {(!foldState || stateOpen) && (
      <>
      {/* ---------- Condições ---------- */}
      <div className="border-t px-4 py-3 sm:px-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Condições</h3>
          <span className={cn("text-xs", active.length ? "font-medium text-rose-700 dark:text-rose-400" : "text-muted-foreground")}>
            {active.length
              ? `${active.length} ativa${active.length > 1 ? "s" : ""}: ${active.map((c) => c.name).join(", ")}`
              : isEditMode
              ? "Nenhuma ativa · toque para aplicar"
              : "Nenhuma ativa"}
          </span>
        </div>
        {/* Grade regular: 3 por linha (2 no celular estreito, 6 em tela larga), sem uma sobrando sozinha.
            Os quatro de um atributo vêm antes dos dois que pegam dois atributos. */}
        <ConditionGrid player={player} setPlayer={setPlayer} isEditMode={isEditMode} d={d} className="grid-cols-2 min-[480px]:grid-cols-3 2xl:grid-cols-6" />

        <BoostControls statuses={statuses} isEditMode={isEditMode} setPlayer={setPlayer} />
      </div>

      {/* ---------- Afinidades ---------- */}
      <div className="border-t px-4 py-3 sm:px-5">
        <h3 data-luxo="title" className="mb-2 text-sm font-semibold">Afinidades</h3>
        <AffinityGrid player={player} setPlayer={setPlayer} isEditMode={isEditMode} effects={effects} className="grid-cols-3 sm:grid-cols-9" />
      </div>
      </>
      )}

      <PhotoDialog open={photoOpen} onOpenChange={setPhotoOpen} player={player} setPlayer={setPlayer} />

      {attrTest}
    </section>
  );
}

/** Soma passos ao aumento (ou à diminuição) de um atributo; zerado, sai dos status. */
export const stepBoost = (setPlayer, key, dir) =>
  setPlayer((p) => {
    const v = boostSteps(boostSteps(p.statuses?.[key]) + dir);
    return { ...p, statuses: { ...(p.statuses || {}), [key]: v || false } };
  });

/** Aumentos e diminuições de atributo, em passos de dado. */
export function BoostControls({ statuses, isEditMode, setPlayer }) {
  const step = (key, dir) => isEditMode && stepBoost(setPlayer, key, dir);
  return (
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[0.6875rem] font-medium text-muted-foreground">Aumentos:</span>
        {BOOSTS.map((b) => {
          const n = boostSteps(statuses[b.key]);
          const tone =
            n > 0
              ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
              : n < 0
                ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                : "text-muted-foreground";
          return (
            <Hint
              key={b.key}
              title={n ? `${b.attr} ${boostText(n)}` : `${b.attr} sem aumento`}
              lines={[
                "Cada passo muda o dado em um tamanho (d6 ↔ d8 ↔ d10 ↔ d12).",
                isEditMode ? "Use − e + para diminuir ou aumentar (até 3 passos)." : "",
              ]}
            >
              <span className={cn("inline-flex items-center rounded-full border text-xs transition-colors", tone, n !== 0 && "font-semibold")}>
                {isEditMode && (
                  <button
                    type="button"
                    aria-label={`Diminuir ${b.attr}`}
                    disabled={n <= -BOOST_MAX}
                    onClick={() => step(b.key, -1)}
                    className="grid size-6 place-items-center rounded-l-full hover:bg-foreground/10 disabled:opacity-30"
                  >
                    <Minus className="size-3" />
                  </button>
                )}
                <span className={cn("flex items-center gap-0.5 py-0.5 tabular-nums", !isEditMode && "px-2")}>
                  {n > 0 ? <ArrowUp className="size-3" /> : n < 0 ? <ArrowDown className="size-3" /> : null}
                  {b.attr}
                  {n !== 0 && <span>{n > 0 ? `+${n}` : `−${-n}`}</span>}
                </span>
                {isEditMode && (
                  <button
                    type="button"
                    aria-label={`Aumentar ${b.attr}`}
                    disabled={n >= BOOST_MAX}
                    onClick={() => step(b.key, 1)}
                    className="grid size-6 place-items-center rounded-r-full hover:bg-foreground/10 disabled:opacity-30"
                  >
                    <Plus className="size-3" />
                  </button>
                )}
              </span>
            </Hint>
          );
        })}
      </div>
  );
}

/** `band`: os quatro numa faixa só, com o nome inteiro; o dado de origem fica na dica. */
/** Atributo na Principal: tecla com base em relevo, porque se clica. */
const KEY = "rounded-xl border bg-[color-mix(in_oklab,var(--foreground)_4%,var(--card))] shadow-[0_4px_0_color-mix(in_oklab,var(--primary)_45%,var(--card))]";
export function AttrTiles({ d, selection = [], onToggle, onStep, band = false, boosts, onBoost }) {
  return ATTRS.map((a) => {
    const at = d.attrs[a.short];
    if (onBoost) {
      // Ajuste ligado (botão ±): metade esquerda diminui, metade direita aumenta. Mesma altura de sempre, para nada pular.
      const n = boostSteps(boosts?.[a.up]);
      const half = "absolute inset-y-0 flex w-1/2 items-center px-1 pt-4 text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:bg-foreground/10 disabled:opacity-30 @md:px-3";
      return (
        <div key={a.short} role="group" aria-label={`${at.name} d${at.current}${n ? `, ${boostText(n)}` : ""}`} className={cn("relative flex min-w-0 select-none flex-col items-center justify-center overflow-hidden px-2 py-2.5", KEY)}>
          <button type="button" aria-label={`Diminuir ${a.short}`} title={`Diminuir ${at.name}`} disabled={n <= -BOOST_MAX} onClick={() => onBoost(a.up, -1)} className={cn(half, "left-0")}><Minus className="size-3 animate-in fade-in @md:size-3.5" /></button>
          <button type="button" aria-label={`Aumentar ${a.short}`} title={`Aumentar ${at.name}`} disabled={n >= BOOST_MAX} onClick={() => onBoost(a.up, 1)} className={cn(half, "right-0 justify-end")}><Plus className="size-3 animate-in fade-in @md:size-3.5" /></button>
          <span className="pointer-events-none relative text-[0.6875rem] font-semibold tracking-wide text-muted-foreground">
            {at.name}
            {n !== 0 && <span className={cn("ml-1", n > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}>{n > 0 ? `+${n}` : `−${-n}`}</span>}
          </span>
          <span className={cn("pointer-events-none relative text-lg font-semibold leading-[1.875rem] tabular-nums @md:text-2xl @md:leading-[1.875rem]", at.current < at.base ? "text-rose-700 dark:text-rose-400" : at.current > at.base && "text-emerald-700 dark:text-emerald-400")}><Roll value={at.current}>d{at.current}</Roll></span>
        </div>
      );
    }
    if (onStep) {
      // Cadeado aberto: setas mudam o dado base (d6 a d12); o teste de atributo fica para depois.
      return (
        <div key={a.short} className="flex items-stretch overflow-hidden rounded-xl border border-amber-500/40 bg-amber-500/5">
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center py-1.5">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">{a.short}</span>
            <span className="text-lg font-bold tabular-nums">d{at.base}</span>
            {at.current !== at.base && <span className="text-[0.625rem] text-muted-foreground">agora d{at.current}</span>}
          </div>
          <div className="flex flex-col border-l">
            <button type="button" aria-label={`Aumentar ${at.name}`} disabled={at.base >= 12} onClick={() => onStep(a.key, 1)} className="grid flex-1 place-items-center px-1.5 hover:bg-muted disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
            <button type="button" aria-label={`Diminuir ${at.name}`} disabled={at.base <= 6} onClick={() => onStep(a.key, -1)} className="grid flex-1 place-items-center border-t px-1.5 hover:bg-muted disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
          </div>
        </div>
      );
    }
    const changed = at.current !== at.base;
    const count = selection.filter((s) => s === a.short).length;
    return (
      <Hint
        key={a.short}
        title={`${at.name}: d${at.current}`}
        lines={[
          `Base: d${at.base}`,
          ...at.parts,
          `Usado em: ${ATTR_USES[a.short]}`,
          count > 1 ? "Dado duplo no teste. Clique de novo ou com o botão direito para tirar." : count ? "No teste. Clique de novo para dobrar o dado; com o botão direito, tira." : "Clique para incluir num teste (2 cliques: dado duplo).",
        ]}
      >
        <Tile
          role="button"
          aria-pressed={count > 0}
          aria-label={`${at.name} d${at.current}${changed ? `, antes d${at.base}` : ""}${at.over ? `, ${at.over > 0 ? "+" : "−"}${Math.abs(at.over)} além do limite` : ""}${count > 1 ? ", dado duplo" : count ? ", selecionado" : ""}`}
          onClick={() => onToggle?.(a.short)}
          onContextMenu={(e) => {
            if (!count) return;
            e.preventDefault();
            onToggle?.(a.short, true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onToggle?.(a.short);
            }
          }}
          className={cn(
            "relative cursor-pointer select-none",
            !band && "active:scale-[0.97]",
            band && cn(KEY, "py-2.5 [&>span:nth-last-child(1)]:text-2xl active:translate-y-[3px] active:shadow-[0_1px_0_color-mix(in_oklab,var(--primary)_45%,var(--card))]"),
            count > 0 && (band ? "bg-accent ring-2 ring-inset ring-primary/60 hover:bg-accent" : "border-primary bg-accent ring-2 ring-primary/30 hover:bg-accent")
          )}
          badgeClass={band ? "right-1.5 top-1.5 min-w-4 leading-4" : undefined}
          badge={count > 1 ? `×${count}` : count === 1 ? "✓" : null}
          label={band ? <>{a.name} <DieShape size={at.current} className="size-2.5 text-primary opacity-40" /></> : a.short}
          value={
            <span className="relative inline-flex">
              {/* O dado de antes fica ao lado, fora do fluxo: o cartão não cresce e o dado atual segue no centro. */}
              {changed && band && <s aria-hidden="true" className="absolute right-full top-1/2 mr-1.5 hidden @sm:block -translate-y-1/2 text-xs font-medium text-muted-foreground">d{at.base}</s>}
              <Roll value={at.current}>d{at.current}</Roll>
              {at.over ? (
                <sup className={cn("ml-0.5 text-xs font-bold", at.over > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}>
                  {at.over > 0 ? `+${at.over}` : `−${-at.over}`}
                </sup>
              ) : null}
            </span>
          }
          sub={changed && !band ? <span className="line-through">d{at.base}</span> : null}
          tone={at.current < at.base ? "text-rose-700 dark:text-rose-400" : at.current > at.base ? "text-emerald-700 dark:text-emerald-400" : ""}
        />
      </Hint>
    );
  });
}

/** Iniciativa clicável: rola DES + AST + bônus de iniciativa (Livro Básico, conflitos). */
function InitiativeTile({ d, sizes, player, band, aside }) {
  const [open, setOpen] = useState(false);
  const [res, setRes] = useState(null);
  const mod = d.init.value || 0;
  const roll = () => {
    const r = rollDice(
      [
        { attr: "DES", size: sizes.DES },
        { attr: "AST", size: sizes.AST },
      ],
      mod
    );
    setRes({ ...r, id: Date.now() });
    shareRoll(player, {
      title: "Iniciativa",
      text: mod ? `Bônus de iniciativa: **${mod > 0 ? "+" : ""}${mod}**` : undefined,
      dice: r.dice,
      total: r.total,
      totalLabel: "Iniciativa",
      critSuccess: r.critSuccess,
      critFail: r.critFail,
    });
  };
  return (
    <Popover open={open} onOpenChange={(v) => (setOpen(v), v || setRes(null))}>
      <Hint title={`Iniciativa: ${mod > 0 ? "+" : ""}${mod} · clique para rolar`} lines={d.init.parts}>
        <PopoverTrigger asChild>
          <Tile
            inline={band}
            aside={aside}
            label={band ? "Iniciativa" : "INIC"}
            icon={Zap}
            value={(mod > 0 ? "+" : "") + mod}
            role="button"
            aria-label="Rolar iniciativa"
            className="cursor-pointer active:scale-[0.97]"
          />
        </PopoverTrigger>
      </Hint>
      <PopoverContent className="tw w-64 p-3" align="center">
        <p className="text-sm font-semibold">Iniciativa</p>
        <p className="text-xs text-muted-foreground">
          DES d{sizes.DES} + AST d{sizes.AST}
          {mod ? ` ${mod > 0 ? "+" : "−"} ${Math.abs(mod)}` : ""}. Os detalhes do bônus aparecem ao passar o mouse.
        </p>
        <AnimatePresence mode="wait">
          {res && (
            <motion.div
              key={res.id}
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              className={cn(
                "mt-3 flex items-center justify-between rounded-xl border px-3 py-2",
                res.critSuccess && "border-amber-500/60 bg-amber-500/10",
                res.critFail && "border-rose-500/60 bg-rose-500/10"
              )}
            >
              <span className="text-xs text-muted-foreground tabular-nums">
                {res.dice.map((x) => x.value).join(" + ")}
                {mod ? ` ${mod > 0 ? "+" : "−"} ${Math.abs(mod)}` : ""}
              </span>
              <span className="text-2xl font-bold tabular-nums">{res.total}</span>
            </motion.div>
          )}
        </AnimatePresence>
        {res?.critSuccess && <p className="mt-1 text-center text-xs font-semibold text-amber-700 dark:text-amber-400">Crítico!</p>}
        {res?.critFail && <p className="mt-1 text-center text-xs font-semibold text-rose-700 dark:text-rose-400">Falha crítica</p>}
        <Button data-ripple className="mt-3 w-full" onClick={roll}>
          <Dices /> {res ? "Rolar de novo" : "Rolar iniciativa"}
        </Button>
      </PopoverContent>
    </Popover>
  );
}

/** Canto do cartão de defesa: o equipamento que mexe nela, os feitiços e poderes que a aumentam e se o total está acima ou abaixo do natural. */
function DefenseAside({ gear = [], effects = [], delta, natural }) {
  if (!gear.length && !effects.length && !delta) return null;
  return (
    <span className="absolute right-1.5 top-1.5 flex items-center gap-0.5 text-muted-foreground/60 @md:right-3 @md:top-3 @md:gap-1">
      {gear.map(({ Icon, name }, i) => <span key={i} role="img" aria-label={`Equipado: ${name}`} title={`Equipado: ${name}`}><Icon className="size-3.5 fill-current" /></span>)}
      {effects.map((e, i) => <span key={`fx${i}`} role="img" aria-label={`Efeito: ${e.name}, ${e.text}`} title={`${e.name}: ${e.text}`} className="text-violet-700 dark:text-violet-300"><ShieldPlus className="size-3.5" /></span>)}
      {delta !== 0 && (
        // Só a seta: o número fica na dica, e as parcelas nos detalhes do cartão.
        <span role="img" aria-label={`${delta > 0 ? "Acima" : "Abaixo"} do natural: ${Math.abs(delta)}`} title={`${Math.abs(delta)} ${delta > 0 ? "acima" : "abaixo"} de ${natural}`} className={delta > 0 ? "text-emerald-700/80 dark:text-emerald-400/70" : "text-rose-700/80 dark:text-rose-400/70"}>
          {delta > 0 ? <Up className="size-3.5" /> : <Down className="size-3.5" />}
        </span>
      )}
    </span>
  );
}

export function DefenseTiles({ d, sizes, player, band = false }) {
  // Só nos cartões do PC (`band`): armadura e escudos em uso, e a diferença para o dado do atributo sem nada.
  const worn = (list, Icon) => (band ? (player?.[list] || []).filter((x) => x?.isEquipped).map((x) => ({ Icon, name: x.name || "sem nome" })) : []);
  const armor = worn("armor", Shirt);
  const gear = [...armor, ...worn("shields", Shield)];
  const penalty = band ? (player?.armor || []).some((x) => x?.isEquipped && (Number(x.init) || Number(x.initModifier))) : false;
  const aside = (value, attr, name, effects) => (band ? <DefenseAside gear={gear} effects={effects} delta={value - d.attrs[attr].base} natural={`${d.attrs[attr].base}, o dado de ${name}`} /> : null);
  return (
    <>
      <DefenseCard kind="def" value={d.def.value} parts={d.def.parts}>{(btn) => (
      <Hint title={`Defesa: ${d.def.value}`} lines={[...d.def.parts, "Ataques precisam igualar ou passar este valor.", "Toque para ver os detalhes."]}>
        <Tile inline={band} aside={aside(d.def.value, "DES", "Destreza", d.def.effects)} label={band ? "Defesa" : "DEF"} icon={Shield} value={d.def.value} {...btn} />
      </Hint>
      )}</DefenseCard>
      <DefenseCard kind="mdef" value={d.mdef.value} parts={d.mdef.parts}>{(btn) => (
      <Hint title={`Defesa Mágica: ${d.mdef.value}`} lines={[...d.mdef.parts, "Feitiços ofensivos precisam igualar ou passar este valor.", "Toque para ver os detalhes."]}>
        <Tile inline={band} aside={aside(d.mdef.value, "AST", "Astúcia", d.mdef.effects)} label={band ? "Defesa Mágica" : "DEF M."} icon={band ? SparklesSolid : Sparkles} value={d.mdef.value} {...btn} />
      </Hint>
      )}</DefenseCard>
      {sizes && player ? (
        <InitiativeTile d={d} sizes={sizes} player={player} band={band} aside={band ? <DefenseAside gear={penalty ? armor : []} delta={d.init.value || 0} natural="0" /> : null} />
      ) : (
        <Hint title={`Iniciativa: ${d.init.value > 0 ? "+" : ""}${d.init.value}`} lines={d.init.parts}>
          <Tile label="INIC" icon={Zap} value={(d.init.value > 0 ? "+" : "") + d.init.value} />
        </Hint>
      )}
    </>
  );
}
