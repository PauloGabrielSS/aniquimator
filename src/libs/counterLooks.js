// Visual próprio de cada ponto especial de classe (classResources.js): cor e ícone (game-icons).
// A ficha usa a cor na barra e no ícone, e os ícones caem da barra quando os pontos são gastos.
import {
  GiBackwardTime, GiBrokenHeart, GiCampfire, GiCrackedGlass, GiCrystalShine, GiDevilMask, GiDominoMask, GiFog, GiGalaxy, GiHandcuffs, GiHourglass, GiKnapsack, GiLion,
  GiMeteorImpact, GiRobberMask, GiShakingHands, GiSleepy, GiSpectre, GiSpellBook, GiStarsStack, GiSun, GiSuspicious, GiThumbDown, GiTombstone, GiTornado, GiTwoCoins, GiVortex,
  GiWaveCrest, GiYinYang,
} from "react-icons/gi";

export const COUNTER_LOOKS = {
  trade: { color: "#d97706", icon: GiTwoCoins },
  grave: { color: "#7c6f9b", icon: GiTombstone },
  soul: { color: "#06b6d4", icon: GiSpectre },
  impetus: { color: "#ea580c", icon: GiTornado },
  courage: { color: "#dc2626", icon: GiLion },
  nebulization: { color: "#64748b", icon: GiFog },
  yin: { color: "#475569", icon: GiYinYang },
  yang: { color: "#eab308", icon: GiYinYang },
  instability: { color: "#a855f7", icon: GiVortex },
  subversion: { color: "#be123c", icon: GiDevilMask },
  exhaustion: { color: "#78716c", icon: GiSleepy },
  delinquency: { color: "#9333ea", icon: GiRobberMask },
  trust: { color: "#16a34a", icon: GiShakingHands },
  distrust: { color: "#b91c1c", icon: GiSuspicious },
  chargeSolar: { color: "#f59e0b", icon: GiSun },
  chargeStellar: { color: "#38bdf8", icon: GiStarsStack },
  chargeMeteor: { color: "#ef4444", icon: GiMeteorImpact },
  chargeCelestial: { color: "#8b5cf6", icon: GiGalaxy },
  supplies: { color: "#65a30d", icon: GiKnapsack },
  ultima: { color: "#e11d48", icon: GiCrystalShine },
  ruin: { color: "#991b1b", icon: GiCrackedGlass },
  shackles: { color: "#57534e", icon: GiHandcuffs },
  farewell: { color: "#0ea5e9", icon: GiWaveCrest },
  grimoire: { color: "#7c3aed", icon: GiSpellBook },
  flashbacks: { color: "#14b8a6", icon: GiBackwardTime },
  paradox: { color: "#c026d3", icon: GiHourglass },
  demerits: { color: "#b45309", icon: GiThumbDown },
  // Peças de reserva para contadores próprios sem visual.
  _camp: { color: "#f97316", icon: GiCampfire },
  _domino: { color: "#6366f1", icon: GiDominoMask },
  _heart: { color: "#e11d48", icon: GiBrokenHeart },
};

/** Visual do contador: o da classe, ou a cor da ficha (var(--brand)) para os personalizados. */
export const counterLook = (key) => COUNTER_LOOKS[key] || null;
