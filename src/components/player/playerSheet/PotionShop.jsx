import { ipCost } from "../../../libs/passives";
import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { playSfx, warmSfx } from "@/lib/sfx";
import { CONDITIONS } from "../../../libs/playerDerived";
import PrepIsland, { IslandChips } from "./PrepIsland";
import { SELF_ID, applyToAllies, healSelf } from "./AllyPicker";
import { applyHeal, withGiverBonus } from "../../../libs/healing";

/** Poções do Livro Básico (p. 109): compradas na hora com PI. */
export const POTIONS = [
  { id: "elixir", name: "Elixir", cost: 3, color: "#38bdf8", effect: "Uma criatura recupera 50 PM.", stat: "mp", amount: 50 },
  { id: "remedy", name: "Remédio", cost: 3, color: "#f43f5e", effect: "Uma criatura recupera 50 PV.", stat: "hp", amount: 50 },
  { id: "tonic", name: "Tônico", cost: 2, color: "#eab308", effect: "Uma criatura se recupera de uma condição." },
];

const potionHeal = (potion, player) => withGiverBonus({ [potion.stat]: potion.amount }, player, "potion");

/** Frasco desenhado na cor da poção. */
export function PotionIcon({ color, className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="9" y="2" width="6" height="3" rx="1" fill="#a16207" />
      <path d="M10 5h4v3.2l3.6 4.2A6 6 0 0 1 12 22a6 6 0 0 1-5.6-9.6L10 8.2Z" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M7.1 14.2h9.8A5 5 0 0 1 12 21a5 5 0 0 1-4.9-6.8Z" fill={color} />
      <circle cx="10" cy="17" r="1" fill="#fff" fillOpacity="0.7" />
    </svg>
  );
}

function PotionButton({ potion, disabled, onClick }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          whileHover={{ y: -2 }}
          onClick={onClick}
          aria-label={`Comprar ${potion.name} por ${potion.cost} PI`}
          className={cn(
            "relative grid size-9 place-items-center rounded-lg border transition-colors hover:bg-muted",
            disabled && "opacity-45"
          )}
          style={{ borderColor: potion.color + "66" }}
        >
          <PotionIcon color={potion.color} className="size-6" />
          <span className="absolute -right-1.5 -top-1.5 rounded-full border bg-background px-1 text-[0.625rem] font-bold leading-4 tabular-nums">{potion.cost}</span>
        </motion.button>
      </TooltipTrigger>
      <TooltipContent>
        <span className="font-semibold">{potion.name}</span> · {potion.cost} PI — {potion.effect}
        {disabled && " (PI insuficientes)"}
      </TooltipContent>
    </Tooltip>
  );
}

/** Poção em preparo: quem toma, qual condição sai (Tônico) e quanto recupera. */
function PotionPrep({ potion, player, setPlayer, active, cond, setCond, onUse, onClose }) {
  const s = potion.stat && player.stats?.[potion.stat];
  const unit = potion.stat === "hp" ? "PV" : "PM";
  const gain = s ? applyHeal(player, potionHeal(potion, player)).gain[potion.stat] : 0;
  const condName = CONDITIONS.find((c) => c.key === cond)?.name;
  return (
    <PrepIsland
      player={player}
      setPlayer={setPlayer}
      color={potion.color}
      title={potion.name}
      text={potion.effect}
      costs={[{ stat: "ip", n: potion.cost }]}
      allies={{ max: 1, self: true, label: "Quem toma" }}
      ok="Usar"
      icon={<PotionIcon color={potion.color} className="size-5" />}
      hint={s ? (s.current + gain >= s.max ? `Em você, só cabem ${gain} ${unit}` : `Em você: ${s.current} → ${s.current + gain} ${unit}`) : ""}
      done={({ ids, picked }) => (!picked.length ? potion.effect : ids.includes(SELF_ID) ? (s ? `Você recuperou ${gain} ${unit}` : condName ? `${condName} removido` : potion.effect) : potion.effect)}
      onUse={(ctx) => {
        onUse(ctx);
        const allies = ctx.picked.filter((x) => x.id !== SELF_ID);
        if (allies.length) applyToAllies(allies, allies.map((x) => x.id), { title: potion.name, text: potion.effect, duration: "Instantânea", fromName: player.name || "Aliado", source: "potion" }, player);
      }}
      onClose={onClose}
    >
      {potion.id === "tonic" && (active.length ? <IslandChips label="Condição que sai" value={cond} onChange={setCond} items={active.map((c) => ({ v: c.key, label: c.name }))} /> : <span className="text-xs text-muted-foreground">Você não está com nenhuma condição agora.</span>)}
    </PrepIsland>
  );
}

/** Botões das três poções: abrem o preparo na ilha antes de gastar os PI. */
/** `ask` ({ id }): abre o preparo daquela poção (busca da ficha); cada objeto novo é um pedido. */
/** `row`: desenha cada poção numa linha (Ações rápidas), em vez do frasco. Recebe (poção, usar, faltam). */
export default function PotionShop({ player, setPlayer, only, row, ask }) {
  const [open, setOpen] = useState(null);
  const [cond, setCond] = useState(null);
  const ip = player.stats?.ip?.current || 0;
  const potion = POTIONS.find((p) => p.id === open);
  const priced = POTIONS.map((p) => ({ ...p, cost: ipCost(player, p.cost) })); // a ilha desconta do preço cheio
  const shown = priced.filter((p) => !only || only.includes(p.id));
  const active = CONDITIONS.filter((c) => player.statuses?.[c.key]);

  const show = (id) => {
    setOpen(id);
    setCond(null);
    warmSfx(id);
  };

  useEffect(() => {
    if (ask) show(ask.id);
  }, [ask]);

  // Em mim, a poção já mexe na ficha; num aliado, vai como efeito para ele aplicar.
  const buy = ({ ids }) => {
    playSfx(potion.id);
    if (!ids.includes(SELF_ID)) return;
    if (potion.stat) healSelf(setPlayer, player, potion.name, potionHeal(potion, player));
    else if (cond) setPlayer((p) => ({ ...p, statuses: { ...(p.statuses || {}), [cond]: false } }));
  };

  return (
    <>
      {row ? priced.map((p) => row(p, () => show(p.id), Math.max(0, p.cost - ip))) : shown.length > 0 && (
      <div className="flex items-center gap-2">
        {shown.map((p) => (
          <PotionButton key={p.id} potion={p} disabled={ip < p.cost} onClick={() => show(p.id)} />
        ))}
      </div>
      )}

      {potion && <PotionPrep key={potion.id} potion={potion} player={player} setPlayer={setPlayer} active={active} cond={cond} setCond={setCond} onUse={buy} onClose={() => setOpen(null)} />}
    </>
  );
}
