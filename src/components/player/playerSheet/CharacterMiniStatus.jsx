import { ThoughtBubble } from "@/components/shell/ThoughtBubble";
import { STATUS_ICON } from "@/libs/statusIcons";
import ResourceCard from "./ResourceCard";
import AnimatedStatBar from "./AnimatedStatBar";
import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Boxes, Coins, Droplet, Eye, EyeOff, Feather, Heart } from "lucide-react";
import FabulaCard from "./FabulaCard";
import { ZenitCard } from "./ResourceInfo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CONDITIONS, activeBoosts } from "../../../libs/playerDerived";
import { CONDITION_ICON, affinityStatusItems, arcanumStatusItem } from "./CharacterOverview";
import StatusDialog from "./StatusDialog";
import { useTranslate } from "../../../translation/translate";
import { SELF_KIND, selfStatusList } from "../../../libs/selfEffects";

const KEY = "aniq.miniStatus";

/**
 * Resumo discreto do estado do personagem nas abas fora da ficha principal:
 * retrato, PV/PM/PI e ícones de status. Pode ser escondido (fica salvo).
 */
export default function CharacterMiniStatus({ player, setPlayer, effects = [], uid, points = false }) {
  const { t } = useTranslate();
  const [openKey, setOpenKey] = useState(null);
  const [shown, setShown] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== "hidden";
    } catch {
      return true;
    }
  });
  const toggle = () => {
    setShown((v) => {
      try {
        localStorage.setItem(KEY, v ? "hidden" : "shown");
      } catch {
        /* opcional */
      }
      return !v;
    });
  };
  const hp = player.stats?.hp || { current: 0, max: 0 };
  const mp = player.stats?.mp || { current: 0, max: 0 };
  const ip = player.stats?.ip || { current: 0, max: 0 };
  const crisis = hp.max > 0 && hp.current <= Math.floor(hp.max / 2);
  const statuses = player.statuses || {};
  const icons = [
    ...(crisis ? [{ key: "crisis", icon: STATUS_ICON.crisis, label: "Em crise", cls: "text-red-500", raw: { type: "crisis" } }] : []),
    ...CONDITIONS.filter((c) => statuses[c.key]).map((c) => ({ key: c.key, icon: CONDITION_ICON[c.key], label: c.name, cls: "text-amber-500", raw: { type: "condition", data: c } })),
    ...activeBoosts(statuses).map((b) => ({ key: b.key, icon: b.up ? STATUS_ICON.up : STATUS_ICON.down, label: b.name, cls: b.up ? "text-emerald-500" : "text-rose-500", raw: { type: "boost", data: b } })),
    ...[arcanumStatusItem(player)].filter(Boolean).map((a) => ({ ...a, style: { color: a.style.color } })),
    ...selfStatusList(player, t).map((e) => ({ key: e.key, raw: { type: "self", data: e }, icon: e.icon || (SELF_KIND[e.kind] || SELF_KIND.other).icon, label: e.title, cls: (SELF_KIND[e.kind] || SELF_KIND.other).cls.split(" ").filter((c) => c.startsWith("text-") || c.startsWith("dark:text-")).join(" "), style: e.color ? { color: e.color } : undefined })),
    ...effects.map((e) => ({ key: e.id, icon: STATUS_ICON.effect, label: e.title, cls: "text-violet-500", raw: { type: "group", data: e } })),
    ...affinityStatusItems(player, effects).map((a) => ({ ...a, cls: a.cls.split(" ").filter((c) => c.startsWith("text-") || c.startsWith("dark:text-")).join(" ") })),
  ];

  if (!shown) {
    return (
      <div className="mt-1 flex justify-end">
        <button
          type="button"
          onClick={toggle}
          className="inline-flex items-center gap-1 rounded-full border bg-card/80 px-2 py-0.5 text-[0.625rem] text-muted-foreground backdrop-blur hover:text-foreground"
          title="Mostrar o estado do personagem"
        >
          <Eye className="size-3" /> Estado
          {crisis && <STATUS_ICON.crisis className="size-3 text-red-500" />}
        </button>
      </div>
    );
  }

  return (
    <AnimatePresence initial={false}>
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl sm:flex-nowrap border bg-card/80 px-2 py-1 opacity-90 shadow-sm backdrop-blur-md transition-opacity hover:opacity-100",
          crisis && "border-red-500/30"
        )}
      >
        <span className="relative block shrink-0">
        <span data-hero={player.id} className="relative block size-7 shrink-0 overflow-hidden rounded-lg bg-muted">
          {player.info?.imgurl ? (
            <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${player.info.imgurl}")` }} />
          ) : (
            <span className="grid size-full place-items-center text-[0.625rem] font-bold">{(player.name || "?").slice(0, 2).toUpperCase()}</span>
          )}
        </span>
        <ThoughtBubble mood={player.mood} size="xs" className="-right-4 -top-2.5" />
        </span>
        <span className="hidden max-w-32 truncate text-xs font-semibold md:block">{player.name}</span>
        <div className={cn("flex min-w-0 flex-1 items-center gap-3", points && "max-sm:min-w-[13rem]")}>
          <ResourceCard kind="hp" side="bottom" player={player} setPlayer={setPlayer} can={!!setPlayer} className="flex min-h-7 min-w-0 flex-1 items-center"><AnimatedStatBar compact kind="hp" label="PV" icon={Heart} value={hp.current} max={hp.max} color="var(--aq-hp, #e11d48)" trail="color-mix(in oklab, var(--aq-hp, #e11d48) 35%, transparent)" /></ResourceCard>
          <ResourceCard kind="mp" side="bottom" player={player} setPlayer={setPlayer} can={!!setPlayer} className="flex min-h-7 min-w-0 flex-1 items-center"><AnimatedStatBar compact kind="mp" label="PM" icon={Droplet} value={mp.current} max={mp.max} color="var(--aq-mp, #0284c7)" trail="color-mix(in oklab, var(--aq-mp, #0284c7) 35%, transparent)" /></ResourceCard>
          <ResourceCard kind="ip" side="bottom" player={player} setPlayer={setPlayer} can={!!setPlayer} className="flex min-h-7 min-w-0 flex-1 items-center"><AnimatedStatBar compact kind="ip" label="PI" icon={Boxes} value={ip.current} max={ip.max} color="var(--aq-ip, #059669)" trail="color-mix(in oklab, var(--aq-ip, #059669) 35%, transparent)" /></ResourceCard>
        </div>
        {/* Visual em abas: Fabula e zênites também ficam à vista, porque se gastam durante a sessão. */}
        {points && (
          <div className="order-last flex shrink-0 items-center gap-1 sm:order-none">
            <FabulaCard player={player} setPlayer={setPlayer} can={!!setPlayer} className="inline-flex h-7 items-center gap-1 rounded-full border bg-background/60 px-2 text-xs font-semibold tabular-nums hover:border-sky-500/60 hover:no-underline">
              <Feather className="size-3.5 text-sky-500" aria-hidden /> {player.info?.fabulapoints ?? 0}<span className="sr-only"> Pontos de Fabula</span>
            </FabulaCard>
            <ZenitCard player={player} setPlayer={setPlayer} can={!!setPlayer} className="inline-flex h-7 items-center gap-1 rounded-full border bg-background/60 px-2 text-xs font-semibold tabular-nums hover:border-amber-500/60 hover:no-underline">
              <Coins className="size-3.5 text-amber-500" aria-hidden /> {(player.info?.zenit ?? 0).toLocaleString("pt-BR")}<span className="sr-only"> zênites</span>
            </ZenitCard>
          </div>
        )}
        {icons.length > 0 && (
          <div className="order-last flex w-full flex-wrap items-center gap-1.5 sm:order-none sm:w-auto sm:shrink-0 sm:flex-nowrap sm:gap-1">
            {icons.slice(0, 8).map((it) => {
              const Icon = it.icon || STATUS_ICON.effect;
              return (
                <Tooltip key={it.key}>
                  <TooltipTrigger asChild>
                    <button type="button" aria-haspopup="dialog" aria-label={it.label} onClick={() => setOpenKey(it.key)} className={cn("grid size-7 place-items-center rounded-full bg-muted/70 sm:size-5 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring", it.cls)} style={it.style}>
                      {it.node ? <span className="scale-[0.8]">{it.node}</span> : <Icon className="size-3" />}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{it.label}</TooltipContent>
                </Tooltip>
              );
            })}
            {icons.length > 8 && <button type="button" aria-label="Ver os outros status" onClick={() => setOpenKey(icons[8].key)} className="text-[0.625rem] text-muted-foreground hover:text-foreground">+{icons.length - 8}</button>}
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          className="grid size-7 shrink-0 place-items-center sm:size-6 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          title="Esconder o estado do personagem"
          aria-label="Esconder o estado do personagem"
        >
          <EyeOff className="size-3.5" />
        </button>
        <StatusDialog items={icons} openKey={openKey} onOpenKey={setOpenKey} player={player} setPlayer={setPlayer} uid={uid} />
      </motion.div>
    </AnimatePresence>
  );
}

