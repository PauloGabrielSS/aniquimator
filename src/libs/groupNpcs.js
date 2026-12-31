// NPCs que o mestre põe no grupo (server/src/group-npcs.js).
import { HeartPulse, Skull, UserRoundSearch } from "lucide-react";

export const NPC_STATUS = {
  alive: { label: "Vivo(a)", icon: HeartPulse, tone: "text-emerald-700 dark:text-emerald-300", on: "border-emerald-600 bg-emerald-600 text-white" },
  dead: { label: "Morto(a)", icon: Skull, tone: "text-rose-700 dark:text-rose-300", on: "border-rose-700 bg-rose-700 text-white" },
  missing: { label: "Desaparecido(a)", icon: UserRoundSearch, tone: "text-amber-700 dark:text-amber-300", on: "border-amber-600 bg-amber-600 text-white" },
};
/** Nome que a mesa vê. Para o jogador, `name` já vem com ele. */
export const npcName = (n) => n.alias || n.name;
