import React, { useEffect, useState } from "react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import "@fontsource/noto-sans/latin-600.css";
import { cn } from "@/lib/utils";
import { discordGroupsOf, useGroups } from "@local-db/groups";
import { simulating } from "@local-db/simulation";

/**
 * Diz, sempre à vista, se as rolagens deste personagem vão para o Discord, e liga
 * ou desliga com um toque. Fica só o ícone; o texto abre com o ponteiro, o foco ou o toque. Só aparece para quem está num grupo com canal ligado.
 * `floating`: preso no canto de baixo da tela; senão, no lugar em que for posto.
 */
export default function DiscordRolls({ player, setPlayer, floating, className }) {
  const { groups } = useGroups();
  const [wide, setWide] = useState(false); // ao tocar, mostra o texto por um instante
  const tables = discordGroupsOf(groups, player);
  const shown = tables.length > 0;
  const on = player.discordRolls !== false;
  const sim = simulating();
  useEffect(() => {
    if (!wide) return undefined;
    const timer = setTimeout(() => setWide(false), 2500);
    return () => clearTimeout(timer);
  }, [wide, on]);
  // Outros botões do mesmo canto sobem para não ficar por baixo deste.
  useEffect(() => {
    if (!floating || !shown) return undefined;
    const root = document.documentElement;
    root.style.setProperty("--aniq-corner-h", "2.75rem");
    return () => root.style.removeProperty("--aniq-corner-h");
  }, [floating, shown]);
  if (!shown) return null;
  const sends = on && !sim;
  const text = sim ? "Discord pausado na simulação" : on ? "Enviando rolagens ao Discord" : "Rolagens fora do Discord";
  return (
    <button
      type="button"
      aria-pressed={sends}
      aria-label={sim ? text : `${text}. ${on ? "Parar de enviar" : "Voltar a enviar"}`}
      title={sim ? "Na simulação nada vai para a mesa" : `${on ? `Testes, ataques, feitiços e rituais vão para o canal de ${tables.map((g) => g.name).join(", ")}. Toque para parar.` : "Só você vê as rolagens. Toque para enviar ao canal."}`}
      disabled={sim}
      onClick={() => {
        setWide(true);
        setPlayer((p) => ({ ...p, discordRolls: p.discordRolls === false }));
      }}
      style={floating ? { bottom: "calc(0.75rem + var(--aniq-dock-left-h, 0px) + var(--aniq-player-h, 0px))" } : undefined}
      className={cn(
        "tw group inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-[11px] text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        floating && "fixed left-3 z-[1090] shadow-lg",
        sends ? "border-[#5865F2] bg-[#5865F2] text-white hover:bg-[#4752C4]" : "border-dashed bg-popover text-muted-foreground hover:text-foreground",
        className
      )}
    >
      <DiscordIcon tone={sends ? "white" : "mono"} className="size-[18px]" />
      {/* A gg sans é exclusiva do Discord: vale a alternativa que eles mesmos usam. */}
      <span style={{ fontFamily: '"gg sans", "Noto Sans", "Helvetica Neue", Helvetica, Arial, sans-serif' }} className={cn("grid transition-[grid-template-columns] duration-200 ease-out motion-reduce:transition-none group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr]", wide ? "grid-cols-[1fr]" : "grid-cols-[0fr]")}>
        <span className="overflow-hidden whitespace-nowrap"><span className="pl-2">{text}</span></span>
      </span>
    </button>
  );
}
