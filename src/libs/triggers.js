// Poderes que reagem ao que acontece na ficha: perder PV, entrar em crise, gastar Ponto de Fabula, causar dano.
// A ficha pergunta ("Recuperar X?") e só muda quando a pessoa aceita. Cair a 0 PV com Piedade ou Imbatível é automático.
import { applyHeal } from "./healing";
import { hasHeroic, skillLevel } from "./passives";
import { CONDITIONS } from "./playerDerived";
import { isUsed } from "./moments";

const MERCY = /^(piedade|mercy)$/i;
const gain = (heal) => (p) => applyHeal(p, heal).player;
const text = ({ hp, mp }) => [hp && `${hp} PV`, mp && `${mp} PM`].filter(Boolean).join(" e ");
const room = (p, k) => (p.stats?.[k]?.current || 0) < (p.stats?.[k]?.max || 0);
export const maxBond = (p) => Math.max(0, ...(p?.info?.bonds || []).map((b) => [["admiration", "inferiority"], ["loyality", "mistrust"], ["affection", "hatred"]].filter((x) => x.some((k) => b[k])).length));
/** Resistir: PV que a Guarda devolve (NH × o Laço mais forte). */
export const withstandHeal = (p) => skillLevel(p, "Withstand") * maxBond(p);

const ARMED = /arcane|dagger|flail/i;
const wields = (p, re) => ["weapons", "customWeapons"].some((k) => (p?.[k] || []).some((w) => w?.isEquipped && re.test((w.activeForm === "secondary" && w.secondSelectedCategory) || w.category || "")));

/**
 * O que perguntar depois de `event`: { t: "hurt" } (perdeu PV), { t: "crisis" } (entrou em crise),
 * { t: "fabula" } (gastou ponto) ou { t: "dealt", spell } (causou dano).
 * Devolve [{ id, title, text, options: [{ label, run(ficha, resposta) , ask? }] }]; `ask` pede um texto antes.
 */
export function triggerAsks(player, event) {
  const lvl = (n) => skillLevel(player, n);
  const out = [];
  const heal = (id, title, why, h) => {
    const want = { ...(h.hp && room(player, "hp") && { hp: h.hp }), ...(h.mp && room(player, "mp") && { mp: h.mp }) };
    if (Object.keys(want).length) out.push({ id, title, text: why, options: [{ label: `Recuperar ${text(want)}`, run: gain(want) }] });
  };
  if (event.t === "hurt" && lvl("Absorb MP")) heal("absorb", "Absorver PM", "Você perdeu PV. Se foi dano:", { mp: lvl("Absorb MP") * 2 });
  if (event.t === "crisis" && lvl("Heart of Darkness") && !isUsed(player, { skillName: "Heart of Darkness" }) && (player.info?.bonds || []).length < 6)
    out.push({
      id: "heart",
      title: "Coração da Escuridão",
      text: "Você entrou em crise: crie um Laço de ódio com uma criatura que possa ver e com quem não tenha Laço.",
      options: [{
        label: "Criar Laço",
        ask: "Nome da criatura",
        run: (p, name) => ({
          ...p,
          info: { ...p.info, bonds: [...(p.info?.bonds || []), { name, admiration: false, loyality: false, affection: false, inferiority: false, mistrust: false, hatred: true }] },
          uses: { ...(p.uses || {}), "Heart of Darkness": { k: "scene", at: Date.now() } },
        }),
      }],
    });
  const spirit = lvl("Indomitable Spirit") * 5;
  if (event.t === "fabula" && spirit) {
    const options = [
      ...(room(player, "hp") ? [{ label: `${spirit} PV`, run: gain({ hp: spirit }) }] : []),
      ...(room(player, "mp") ? [{ label: `${spirit} PM`, run: gain({ mp: spirit }) }] : []),
      ...CONDITIONS.filter((c) => player.statuses?.[c.key]).map((c) => ({ label: `Sair de ${c.name}`, run: (p) => ({ ...p, statuses: { ...p.statuses, [c.key]: false } }) })),
    ];
    if (options.length) out.push({ id: "spirit", title: "Espírito Indomável", text: "Você gastou Ponto de Fabula: escolha um benefício.", options });
  }
  if (event.t === "dealt") {
    if (event.spell && lvl("Consume") && wields(player, ARMED)) heal("consume", "Consumir", "Se o feitiço causou dano:", { mp: lvl("Consume") * 2 });
    if (lvl("Agony") && (player.info?.bonds || []).length) heal("agony", "Agonia", "Se causou dano a alguém com quem você tem um Laço:", { hp: lvl("Agony") * 2, mp: lvl("Agony") * 2 });
  }
  return out;
}

/**
 * Quem ia ficar com 0 PV e fica com 1: Piedade (o efeito acaba) ou Imbatível (uma vez por cena).
 * { name, apply(ficha), received? } ou null; `received` é o efeito da mesa que precisa sair.
 */
export function lastStand(player, received = []) {
  const one = (p) => ({ ...p, stats: { ...p.stats, hp: { ...p.stats.hp, current: 1 } } });
  const own = (player?.selfEffects || []).find((e) => MERCY.test(e.title));
  if (own) return { name: "Piedade", apply: (p) => ({ ...one(p), selfEffects: (p.selfEffects || []).filter((e) => e.id !== own.id) }) };
  const gift = received.find((e) => MERCY.test(e.title));
  if (gift) return { name: "Piedade", apply: one, received: gift };
  if (hasHeroic(player, "Imbatível") && !player.uses?.["h:Imbatível"]) return { name: "Imbatível", apply: (p) => ({ ...one(p), uses: { ...(p.uses || {}), "h:Imbatível": { k: "scene", at: Date.now() } } }) };
  return null;
}

/* ---------- Avisos entre o preparo e quem pergunta (SheetTriggers) ---------- */

export const DEALT = "aniq:dealt";
/** Um ataque ou feitiço que causa dano acabou de ser rolado por este personagem. */
export const tellDealt = (id, spell) => window.dispatchEvent(new CustomEvent(DEALT, { detail: { id, spell } }));
export const HIT = "aniq:hit";
/** O jogador aceitou um golpe com tipo: a afinidade reage na ficha aberta. */
export const tellHit = (id, type) => window.dispatchEvent(new CustomEvent(HIT, { detail: { id, type } }));
let quiet = 0;
/** PV gastos como custo (Vismagus, Golpe das Sombras…) não são dano sofrido. */
export const paidWithHp = () => (quiet = Date.now() + 2500);
export const isQuiet = () => Date.now() < quiet;
