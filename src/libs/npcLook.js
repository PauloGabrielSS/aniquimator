// Cores e ícones do NPC usados no editor e no card: patente e nível.
import { Crown, HeartHandshake, Shield, ShieldHalf, Truck } from "lucide-react";

export const RANK_OPTS = [
  { id: "soldier", label: "Soldado", hint: "Inimigo comum", icon: Shield, ring: "border-slate-400/70 bg-slate-400/10", tone: "text-slate-600 dark:text-slate-300", glow: "rgb(148 163 184 / 0.4)" },
  { id: "elite", label: "Elite", hint: "Vale por dois", icon: ShieldHalf, ring: "border-sky-500/70 bg-sky-500/10", tone: "text-sky-600 dark:text-sky-400", glow: "rgb(14 165 233 / 0.45)" },
  { id: "champion", label: "Campeão", hint: "Chefe", icon: Crown, ring: "border-amber-500/70 bg-amber-500/10", tone: "text-amber-600 dark:text-amber-400", glow: "rgb(245 158 11 / 0.5)" },
  { id: "companion", label: "Companheiro", hint: "Do Andarilho", icon: HeartHandshake, ring: "border-emerald-500/70 bg-emerald-500/10", tone: "text-emerald-600 dark:text-emerald-400", glow: "rgb(16 185 129 / 0.45)" },
  { id: "groupvehicle", label: "Veículo", hint: "Do grupo", icon: Truck, ring: "border-violet-500/70 bg-violet-500/10", tone: "text-violet-600 dark:text-violet-400", glow: "rgb(139 92 246 / 0.45)" },
];
/** Ícone e cor da patente ("champion3" conta como campeão). */
export const rankLook = (rank) => RANK_OPTS.find((r) => r.id === String(rank || "soldier").replace(/^champion\d+$/, "champion")) || RANK_OPTS[0];

// Cor do nível: esquenta conforme ele sobe.
const LEVEL_TONES = [[10, "#10b981"], [20, "#14b8a6"], [30, "#0ea5e9"], [40, "#8b5cf6"], [50, "#f97316"], [60, "#f43f5e"]];
export const levelColor = (l) => (LEVEL_TONES.find(([max]) => l <= max) || LEVEL_TONES[5])[1];
