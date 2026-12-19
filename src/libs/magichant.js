// Magicanto do Virtuoso (Atlas: Alta Fantasia, p. 149–151): volume + escala + tom = verso.
import { Angry, Ghost, HandHeart, HeartPulse, Music2, PartyPopper, Swords, Zap } from "lucide-react";
import { currentDice } from "./playerEquipment";
import { damageType } from "./damageTypes";

export const CUSTOM = "magichant_custom_name";
/** [chave, PM, alvo curto, de que lado são os alvos] */
export const VOLUMES = [["low", 10, "Você ou 1 criatura", "any"], ["medium", 20, "Todos os aliados", "ally"], ["high", 30, "Todos os inimigos", "enemy"]];

const key = (name, type, status, attribute, recovery) => ({ name: `magichant_${name}`, type, status, attribute, recovery, customName: "" });
export const CHANT_KEYS = [
  key("flame", "fire", "Shaken", "MIG", "HP"),
  key("frost", "ice", "Weak", "WLP", "MP"),
  key("iron", "physical", "Slow", "WLP", "MP"),
  key("radiance", "light", "Dazed", "INS", "HP"),
  key("shadow", "dark", "Weak", "DEX", "MP"),
  key("stone", "earth", "Dazed", "MIG", "HP"),
  key("thunder", "bolt", "Shaken", "DEX", "HP"),
  key("wind", "wind", "Slow", "INS", "MP"),
];

// notes: alturas da melodia na pauta (0 = linha de baixo, 8 = de cima); beat: segundos por nota;
// side: em quem costuma fazer sentido.
const TONE_LOOK = {
  calm: { icon: HeartPulse, short: "Recupera PV ou PM", side: "ally", notes: [2, 4, 3, 5, 4, 2], beat: 0.75 },
  energetic: { icon: PartyPopper, short: "Mais 1 seção nos relógios", side: "ally", notes: [2, 4, 6, 4, 6, 8], beat: 0.32 },
  frantic: { icon: Swords, short: "Causa dano", side: "enemy", notes: [1, 6, 2, 7, 3, 8], beat: 0.2 },
  haunting: { icon: Ghost, short: "Dá condição e tira Resistência", side: "enemy", notes: [7, 6, 4, 3, 1, 0], beat: 0.6 },
  lively: { icon: Zap, short: "Aumenta um Atributo", side: "ally", notes: [3, 5, 7, 5, 6, 8], beat: 0.38 },
  menacing: { icon: Angry, short: "Muda o tipo do dano sofrido", side: "any", notes: [1, 1, 3, 1, 1, 4], beat: 0.45 },
  solemn: { icon: HandHeart, short: "Cura condição e dá Resistência", side: "ally", notes: [1, 3, 5, 5, 3, 4], beat: 0.9 },
};
const OWN_LOOK = { icon: Music2, short: "", side: "any", notes: [2, 5, 3, 6, 4, 7], beat: 0.45 };
export const CHANT_TONES = Object.keys(TONE_LOOK).map((k) => ({ name: `magichant_tone_${k}`, effect: `magichant_tone_${k}_desc`, customName: "" }));
export const toneLook = (tone) => TONE_LOOK[String(tone?.name).replace("magichant_tone_", "")] || OWN_LOOK;
export const toneName = (tone, t) => (tone.name === CUSTOM ? tone.customName || "Tom próprio" : t(tone.name));

/** Escala com os textos prontos e a cor do tipo de dano. Nas próprias, o texto livre antigo continua valendo. */
export function readKey(k, t) {
  const raw = String(k.type || "").toLowerCase();
  const d = damageType(raw);
  return {
    name: k.name === CUSTOM ? k.customName || "Escala própria" : t(k.name),
    type: d ? raw : null,
    color: d?.color || "#a78bfa",
    typeText: d?.label.toLowerCase() || t(k.type || ""),
    cond: String(k.status || "").toLowerCase(),
    status: t(k.status || ""),
    attribute: t(k.attribute || ""),
    recovery: t(k.recovery || ""),
  };
}

/** Efeito do tom com os valores da escala e os números do personagem. */
export function verseText(tone, scale, player, t) {
  if (tone.name === CUSTOM) return tone.effect || "";
  const will = currentDice(player).will || 6;
  const bonus = player.lvl >= 40 ? 20 : player.lvl >= 20 ? 10 : 0;
  if (tone.name === "magichant_tone_calm") return `Cada alvo recupera **${10 + will * 2 + bonus} ${scale.recovery}**.${/PM|MP/.test(scale.recovery) ? " Não tem efeito em você." : ""}`;
  if (tone.name === "magichant_tone_frantic") return `Cada alvo sofre **${will * 2 + bonus}** de dano de **${scale.typeText}**.`;
  const values = [[/tipo da escala/i, scale.typeText], [/condição da escala/i, String(scale.status).toLowerCase()], [/atributo da escala/i, scale.attribute], [/pv ou pm/i, scale.recovery]];
  return String(t(tone.effect || "")).replace(/\s*【\*\*(.+?)\*\*】\s*/g, (_m, x) => ` **${values.find(([re]) => re.test(x))?.[1] || x}** `).replace(/\s+([.,;)])/g, "$1").replace(/\bda (?=\*\*)/g, "de ").trim();
}

const level = (player, name) => Math.max(0, ...(player?.classes || []).flatMap((c) => c.skills || []).map((s) => (s?.skillName === name ? Number(s.currentLvl) || 0 : 0)));

/** Escalas e tons que o NH de Magicanto deixa aprender: 1 de cada, mais 1 por nível seguinte. 0 = sem o poder. */
export const chantLimit = (player) => {
  const n = level(player, "Magichant");
  return n ? n + 1 : 0;
};

/** Poderes do Virtuoso que entram depois de um verso neste volume. */
export function afterVerse(player, volume, armed) {
  const [barrier, vibrato, resonance] = ["Sound Barrier", "Vibrato", "Resonance"].map((n) => level(player, n));
  return [
    barrier > 0 && volume !== "low" && ["Barreira Sonora", `até seu próximo turno, o dano físico que você sofrer cai em **${barrier}** (antes das Afinidades).`],
    vibrato > 0 && volume !== "high" && ["Vibrato", "faça um ataque livre com uma arma equipada, com Rolagem Alta 0 no dano."],
    resonance > 0 && armed && volume !== "medium" && ["Harmonia", `se afetou inimigos, escolha até seu próximo turno: aliados causam **+${resonance}** de dano a eles, ou você recupera **${resonance} PM** sempre que um deles sofrer dano.`],
  ].filter(Boolean);
}
