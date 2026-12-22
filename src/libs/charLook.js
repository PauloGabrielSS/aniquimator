// Identidade visual do personagem: moldura do retrato (com emblema) e estilo dos dados.
// Dados na ficha:
//   player.portraitFrame = { style: "simple"|"double"|"glow"|"ornate", color: "#rrggbb", emblem?: chave }
//   player.diceStyle     = { color: "#rrggbb", look: "solid"|"outline"|"gem" }
// O servidor repete as regras da moldura em groups.js (cleanFrame) para o resumo da mesa.
import { GiAngelWings, GiBatWing, GiCrossedSwords, GiCrown, GiCrystalBall, GiDeathSkull, GiDragonHead, GiFeather, GiFlame, GiHearts, GiLaurelCrown, GiMoon, GiPawPrint, GiRoundStar, GiShield, GiSun } from "react-icons/gi";

export const FRAMES = [
  { id: "", name: "Sem moldura" },
  { id: "simple", name: "Simples" },
  { id: "double", name: "Dupla" },
  { id: "glow", name: "Brilho" },
  { id: "ornate", name: "Nobre" },
];

export const EMBLEMS = [
  ["crown", "Coroa", GiCrown],
  ["laurel", "Louros", GiLaurelCrown],
  ["star", "Estrela", GiRoundStar],
  ["sun", "Sol", GiSun],
  ["moon", "Lua", GiMoon],
  ["flame", "Chama", GiFlame],
  ["heart", "Coração", GiHearts],
  ["shield", "Escudo", GiShield],
  ["swords", "Espadas", GiCrossedSwords],
  ["skull", "Caveira", GiDeathSkull],
  ["dragon", "Dragão", GiDragonHead],
  ["paw", "Pata", GiPawPrint],
  ["feather", "Pena", GiFeather],
  ["orb", "Orbe", GiCrystalBall],
  ["wings", "Asas", GiAngelWings],
  ["bat", "Morcego", GiBatWing],
];
export const emblemIcon = (key) => EMBLEMS.find((e) => e[0] === key)?.[2] || null;

export const DICE_LOOKS = [
  { id: "solid", name: "Sólido" },
  { id: "outline", name: "Contorno" },
  { id: "gem", name: "Gema" },
];

const HEX = /^#[0-9a-f]{6}$/i;
export const okHex = (v) => (HEX.test(String(v || "")) ? String(v).toLowerCase() : null);

/** Moldura válida, ou null (sem moldura). */
export function frameOf(f) {
  if (!f || !FRAMES.some((x) => x.id && x.id === f.style)) return null;
  return { style: f.style, color: okHex(f.color) || "#d4a017", emblem: EMBLEMS.some((e) => e[0] === f.emblem) ? f.emblem : undefined };
}

/** Sombra que desenha a moldura em volta do retrato (o raio vem do próprio retrato). */
export function frameShadow(f) {
  const fr = frameOf(f);
  if (!fr) return undefined;
  const c = fr.color;
  const soft = (p) => `color-mix(in oklab, ${c} ${p}%, transparent)`;
  if (fr.style === "simple") return `0 0 0 2px ${c}`;
  if (fr.style === "double") return `0 0 0 2px ${c}, 0 0 0 4px var(--card), 0 0 0 6px ${c}`;
  if (fr.style === "glow") return `0 0 0 2px ${c}, 0 0 14px 3px ${soft(60)}`;
  return `0 0 0 2px ${c}, 0 0 0 4px ${soft(35)}, 0 0 0 5px ${c}, 0 0 12px 2px ${soft(45)}`;
}

/** Estilo dos dados válido, ou null (o padrão do site). */
export function diceOf(d) {
  const color = okHex(d?.color);
  if (!color) return null;
  return { color, look: DICE_LOOKS.some((x) => x.id === d.look) ? d.look : "solid" };
}
