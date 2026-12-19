import React, { useState } from "react";
import { motion } from "motion/react";
import { Backpack, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { playSfx, warmSfx } from "@/lib/sfx";
import { CONDITIONS } from "../../../libs/playerDerived";

/** Poções do Livro Básico (p. 109): compradas na hora com PI. */
export const POTIONS = [
  { id: "elixir", name: "Elixir", cost: 3, color: "#38bdf8", effect: "Uma criatura recupera 50 PM.", stat: "mp", amount: 50 },
  { id: "remedy", name: "Remédio", cost: 3, color: "#f43f5e", effect: "Uma criatura recupera 50 PV.", stat: "hp", amount: 50 },
  { id: "tonic", name: "Tônico", cost: 2, color: "#eab308", effect: "Uma criatura se recupera de uma condição." },
];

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
          <span className="absolute -right-1.5 -top-1.5 rounded-full border bg-background px-1 text-[10px] font-bold leading-4 tabular-nums">{potion.cost}</span>
        </motion.button>
      </TooltipTrigger>
      <TooltipContent>
        <span className="font-semibold">{potion.name}</span> · {potion.cost} PI — {potion.effect}
        {disabled && " (PI insuficientes)"}
      </TooltipContent>
    </Tooltip>
  );
}

/** Botões das três poções, com confirmação antes de gastar os PI. */
export default function PotionShop({ player, setPlayer, only }) {
  const [open, setOpen] = useState(null);
  const [cond, setCond] = useState(null);
  const ip = player.stats?.ip?.current || 0;
  const potion = POTIONS.find((p) => p.id === open);
  const active = CONDITIONS.filter((c) => player.statuses?.[c.key]);

  const show = (id) => {
    setOpen(id);
    setCond(null);
    warmSfx(id);
  };

  const stat = potion?.stat ? player.stats?.[potion.stat] : null;
  const gain = stat ? Math.min(potion.amount, Math.max(0, stat.max - stat.current)) : 0;
  const enough = potion ? ip >= potion.cost : false;
  const canBuy = potion && enough && (potion.id === "tonic" ? !!cond : true);

  const buy = () => {
    if (!canBuy) return;
    setPlayer((p) => {
      const cur = p.stats.ip.current || 0;
      if (cur < potion.cost) return p;
      const stats = { ...p.stats, ip: { ...p.stats.ip, current: cur - potion.cost } };
      if (potion.stat) {
        const s = p.stats[potion.stat];
        stats[potion.stat] = { ...s, current: Math.min(s.max, s.current + potion.amount) };
      }
      const next = { ...p, stats };
      if (potion.id === "tonic" && cond) next.statuses = { ...(p.statuses || {}), [cond]: false };
      return next;
    });
    playSfx(potion.id);
    const what =
      potion.id === "tonic"
        ? `${CONDITIONS.find((c) => c.key === cond)?.name} removido`
        : `+${gain} ${potion.stat === "hp" ? "PV" : "PM"}`;
    toast.success(`${potion.name} usado: ${what} (−${potion.cost} PI)`);
    setOpen(null);
  };

  return (
    <>
      <div className="flex items-center gap-2">
        {POTIONS.filter((p) => !only || only.includes(p.id)).map((p) => (
          <PotionButton key={p.id} potion={p} disabled={ip < p.cost} onClick={() => show(p.id)} />
        ))}
      </div>

      <Dialog open={!!potion} onOpenChange={(v) => !v && setOpen(null)}>
        {potion && (
          <DialogContent className="tw sm:max-w-sm">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl border" style={{ borderColor: potion.color + "66", background: potion.color + "14" }}>
                  <PotionIcon color={potion.color} className="size-8" />
                </span>
                <div className="min-w-0 text-left">
                  <DialogTitle>{potion.name}</DialogTitle>
                  <DialogDescription>{potion.effect}</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Backpack className="size-4 text-emerald-600" /> Custo
              </span>
              <span className="tabular-nums">
                <b>{potion.cost} PI</b>
                <span className="text-muted-foreground"> · você tem {ip} → fica com {Math.max(0, ip - potion.cost)}</span>
              </span>
            </div>

            {stat && (
              <div className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                <span className="text-muted-foreground">{potion.stat === "hp" ? "PV" : "PM"}</span>
                <span className="tabular-nums">
                  {stat.current} → <b>{stat.current + gain}</b>
                  <span className="text-muted-foreground"> / {stat.max}</span>
                </span>
              </div>
            )}
            {stat && gain < potion.amount && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                {gain === 0 ? "Você já está no máximo: a poção não recupera nada." : `Só ${gain} cabem até o máximo; o resto se perde.`}
              </p>
            )}

            {potion.id === "tonic" &&
              (active.length ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Qual condição remover?</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {active.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setCond(c.key)}
                        title={c.effect}
                        className={cn(
                          "flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-sm transition-colors",
                          cond === c.key ? "border-primary bg-primary/10 font-semibold" : "hover:bg-muted"
                        )}
                      >
                        {c.name}
                        {cond === c.key && <Check className="size-3.5 text-primary" />}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Você não está com nenhuma condição agora.</p>
              ))}

            {!enough && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">PI insuficientes para esta poção.</p>}

            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(null)}>
                Cancelar
              </Button>
              <Button onClick={buy} disabled={!canBuy}>
                Comprar e usar
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
