// Ícones dos status da ficha (crise, condições, aumentos, efeitos e Arcano) e dos pontos especiais, todos do
// game-icons.net (CC BY 3.0), pelo react-icons, como os ícones de classes e feitiços.
import {
  GiCampfire,
  GiCrown,
  GiCutDiamond,
  GiDeathSkull,
  GiFlame,
  GiMoon,
  GiRoundStar,
  GiSun,
  GiDna1,
  GiEnrage,
  GiKnockout,
  GiBrokenBone,
  GiMagicGate,
  GiMagicSwirl,
  GiMusicalNotes,
  GiPoisonBottle,
  GiPowerLightning,
  GiRuneStone,
  GiShatteredHeart,
  GiSnail,
  GiSparkles,
  GiTerror,
  GiWeightLiftingDown,
  GiWeightLiftingUp,
} from "react-icons/gi";

export const STATUS_ICON = {
  crisis: GiShatteredHeart,
  up: GiWeightLiftingUp,
  down: GiWeightLiftingDown,
  effect: GiSparkles, // efeito recebido da mesa
  arcanum: GiMagicGate, // Arcano sem ícone próprio
};

/** Condições do livro. */
export const CONDITION_GLYPH = {
  slow: GiSnail,
  dazed: GiKnockout,
  weak: GiBrokenBone,
  shaken: GiTerror,
  enraged: GiEnrage,
  poisoned: GiPoisonBottle,
};

/** Efeitos que o personagem aplica em si (selfEffects.js). */
export const SELF_GLYPH = {
  spell: GiMagicSwirl,
  skill: GiPowerLightning,
  dance: GiMusicalNotes,
  symbol: GiRuneStone,
  therio: GiDna1,
  camp: GiCampfire,
  other: GiSparkles,
};

/** Pontos especiais de classe (contadores), na ficha; as chaves são as que ficam em player.counterIcons. */
export const COUNTER_GLYPH = {
  sparkles: GiSparkles,
  star: GiRoundStar,
  flame: GiFlame,
  zap: GiPowerLightning,
  moon: GiMoon,
  sun: GiSun,
  skull: GiDeathSkull,
  crown: GiCrown,
  gem: GiCutDiamond,
  music: GiMusicalNotes,
};
