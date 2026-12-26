import React, { useEffect, useMemo, useRef, useState } from "react";
import { Switch } from "@/components/ui/switch";
import SpendToggle from "../../shell/SpendToggle";
import {
  Check, Droplet, Hand, Layers, Wind, Flame, Snowflake, Mountain, Sun, Moon, Skull, Swords, Pencil, Play, Shuffle, Sparkles, Square, Undo2, X, Zap, Flag, ScrollText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { playCards as cardSound, warmSfx } from "@/lib/sfx";
import { useTranslate } from "../../../translation/translate";
import { HowItWorks, Md } from "./TinkererParts";
import DeckHand from "./DeckHand";
import { TypeIcon } from "../stats/types";
import { damageType } from "../../../libs/damageTypes";

/* ------------------------------------------------------------------ */
/* Naipes: Ar = ouros ♦, Terra = paus ♣, Fogo = copas ♥, Gelo = espadas ♠
   (recomendação do Codex Extra, Carteador). Ouros e copas são vermelhos. */
export const SUITS = {
  Air: { sym: "♦", name: "Ouros", red: true },
  Earth: { sym: "♣", name: "Paus", red: false },
  Fire: { sym: "♥", name: "Copas", red: true },
  Ice: { sym: "♠", name: "Espadas", red: false },
};
const SUIT_KEYS = Object.keys(SUITS);
const DMG_KEY = { air: "wind", wind: "wind", earth: "earth", fire: "fire", ice: "ice", bolt: "bolt", dark: "dark", light: "light", poison: "poison", physical: "physical" };
const defaultConfig = { Air: "air", Earth: "earth", Fire: "fire", Ice: "ice" };
const elementOf = (deck, suit) => DMG_KEY[(deck?.suitConfiguration || defaultConfig)[suit]] || DMG_KEY[defaultConfig[suit]];

function freshDeck() {
  const d = [{ isJoker: true }, { isJoker: true }];
  SUIT_KEYS.forEach((suit) => {
    for (let v = 1; v <= 7; v++) d.push({ isJoker: false, suit, value: v });
  });
  return shuffle(d);
}
function shuffle(a) {
  const s = [...a];
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
}
const strip = (c) => (c.isJoker ? { isJoker: true } : { isJoker: false, suit: c.suit, value: c.value });

/* ------------------------------------------------------------------ */
/* Conjuntos (Codex Extra, Carteador). */
export const SETS = [
  { id: "jackpot", name: "Grande Prêmio", req: "4 cartas do mesmo valor, sem curinga", icon: "★" },
  { id: "magicFlush", name: "Flush Mágico", req: "4 cartas do mesmo naipe em sequência", icon: "⚡" },
  { id: "blindingFlush", name: "Flush Ofuscante", req: "4 cartas em sequência", icon: "☀" },
  { id: "fullStatus", name: "Full Status", req: "3 do mesmo valor + 2 do mesmo valor", icon: "◎" },
  { id: "tripleSupport", name: "Trinca de Suporte", req: "3 cartas do mesmo valor", icon: "✚" },
  { id: "doubleTrouble", name: "Encrenca em Dobro", req: "2 pares de valores diferentes", icon: "⚔" },
  { id: "magicPair", name: "Par Mágico", req: "2 cartas do mesmo valor", icon: "⚔" },
];

function counts(vals) {
  const m = {};
  vals.forEach((v) => (m[v] = (m[v] || 0) + 1));
  return Object.values(m).sort((a, b) => b - a);
}
function consecutive(vals) {
  const s = [...vals].sort((a, b) => a - b);
  return s.every((v, i) => i === 0 || v === s[i - 1] + 1);
}
/** Quais conjuntos estas cartas (já com valores) cumprem exatamente. */
function matchSets(cards) {
  const n = cards.length;
  const vals = cards.map((c) => c.value);
  const c = counts(vals);
  const out = [];
  const noJoker = cards.every((x) => !x.isJoker);
  if (n === 4 && c[0] === 4 && noJoker) out.push("jackpot");
  if (n === 4 && consecutive(vals) && new Set(cards.map((x) => x.suit)).size === 1) out.push("magicFlush");
  if (n === 4 && consecutive(vals)) out.push("blindingFlush");
  if (n === 5 && c[0] === 3 && c[1] === 2) out.push("fullStatus");
  if (n === 3 && c[0] === 3) out.push("tripleSupport");
  if (n === 4 && c[0] === 2 && c[1] === 2) out.push("doubleTrouble");
  if (n === 2 && c[0] === 2) out.push("magicPair");
  return out;
}

/** Testa todas as escolhas de valor/naipe dos curingas e devolve cada conjunto possível (com a melhor escolha). */
export function possibleSets(cards) {
  if (cards.length < 2 || cards.length > 5) return [];
  const jokers = cards.map((c, i) => (c.isJoker ? i : -1)).filter((i) => i >= 0);
  const options = [];
  SUIT_KEYS.forEach((s) => {
    for (let v = 1; v <= 7; v++) options.push({ suit: s, value: v });
  });
  const best = {};
  const visit = (assigned, k) => {
    if (k === jokers.length) {
      const resolved = cards.map((c, i) => (c.isJoker ? { ...assigned[i], isJoker: true } : c));
      const total = resolved.reduce((t, c) => t + c.value, 0);
      matchSets(resolved).forEach((id) => {
        if (!best[id] || total > best[id].total) best[id] = { id, cards: resolved, total };
      });
      return;
    }
    const idx = jokers[k];
    options.forEach((o) => visit({ ...assigned, [idx]: o }, k + 1));
  };
  visit({}, 0);
  return SETS.filter((s) => best[s.id]).map((s) => ({ ...s, ...best[s.id] }));
}

/** Efeito do conjunto com os números calculados (texto resumido; veja o livro). */
function setEffect(set, deck, level) {
  const vals = set.cards.map((c) => c.value);
  const total = vals.reduce((a, b) => a + b, 0);
  const high = Math.max(...vals);
  const bonus = level >= 40 ? 20 : level >= 20 ? 10 : 0;
  const suits = [...new Set(set.cards.map((c) => c.suit))];
  switch (set.id) {
    case "jackpot":
      return { text: "Você e todos os aliados na cena recuperam **777 PV e 777 PM**; PJs rendidos ainda em cena recobram a consciência." };
    case "magicFlush":
      return { text: `Causa **${25 + total + bonus}** de dano a cada inimigo na cena.`, types: [elementOf(deck, set.cards[0].suit)] };
    case "blindingFlush":
      return { text: `Causa **${15 + total + bonus}** de dano a cada inimigo na cena (maior valor ${high}: ${high % 2 ? "ímpar → trevas" : "par → luz"}).`, types: [high % 2 ? "dark" : "light"] };
    case "fullStatus":
      return { text: high % 2 ? `Maior valor ${high} (ímpar): cada inimigo na cena sofre **duas condições** à sua escolha entre abalado, atordoado, fraco e lento.` : `Maior valor ${high} (par): você e os aliados na cena se recuperam de **duas condições** à sua escolha entre abalado, atordoado, fraco e lento.` };
    case "tripleSupport":
      return { text: `Você e todos os aliados na cena recuperam **${3 * total} PV e PM**.` };
    case "doubleTrouble":
      return { text: `Causa **${10 + high + bonus}** de dano a um ou dois inimigos que você veja. Tipo à escolha entre os naipes usados.`, types: suits.map((s) => elementOf(deck, s)) };
    case "magicPair":
      return { text: "Faça um **ataque livre** com uma arma equipada; se causar dano, ele vira o tipo de um dos naipes usados.", types: suits.map((s) => elementOf(deck, s)) };
    default:
      return { text: "" };
  }
}

/* ------------------------------------------------------------------ */
/* Naipes desenhados (formas arredondadas), em caixa 50×50. */
const SUIT_PATHS = {
  Fire: "M25 42C25 42 11.5 33.5 11.5 23.6 11.5 18.6 15.3 15 19.6 15 22.1 15 24 16.4 25 18.3 26 16.4 27.9 15 30.4 15 34.7 15 38.5 18.6 38.5 23.6 38.5 33.5 25 42 25 42Z",
  Air: "M25 7.5Q33.5 15 39 25 33.5 35 25 42.5 16.5 35 11 25 16.5 15 25 7.5Z",
  Ice: "M25 8C25 8 38.5 17.5 38.5 27.3 38.5 31.9 35 35 31 35 28.8 35 27 34.1 26 32.6 26.4 36.3 27.8 39.4 30.6 42H19.4C22.2 39.4 23.6 36.3 24 32.6 23 34.1 21.2 35 19 35 15 35 11.5 31.9 11.5 27.3 11.5 17.5 25 8 25 8Z",
  Earth: "M25 9.5A7 7 0 0 1 31.4 19.4 7 7 0 1 1 26.4 31.3C26.8 36 28 39.4 30.8 42H19.2C22 39.4 23.2 36 23.6 31.3A7 7 0 1 1 18.6 19.4 7 7 0 0 1 25 9.5Z",
};
export function SuitIcon({ suit, className }) {
  const d = SUIT_PATHS[suit];
  if (!d) return <span className={className}>★</span>;
  return (
    <svg viewBox="7 6 36 38" className={className} aria-hidden>
      <path d={d} fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}
/** Mesa da pilha de descarte: feltro vinho com os quatro naipes ao fundo, igual nos temas claro e escuro. */
const DISCARD_FELT = (() => {
  const spots = [["Fire", 0, 0], ["Ice", 44, 0], ["Earth", 0, 44], ["Air", 44, 44]];
  const art = spots.map(([k, x, y]) => `<path transform="translate(${x + 9} ${y + 9}) scale(.52)" d="${SUIT_PATHS[k]}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88"><g fill="#fff" fill-opacity=".055">${art}</g></svg>`;
  return {
    backgroundColor: "#4a1524",
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}"), radial-gradient(ellipse at 50% 0%, #74233a 0%, #4a1524 55%, #2c0b15 100%)`,
  };
})();
const faceValue = (v) => (v === 1 ? "A" : v);

/* Ícone do elemento em traço fino, na cor da carta. */
const ELEMENT_ICONS = { wind: Wind, fire: Flame, ice: Snowflake, earth: Mountain, bolt: Zap, light: Sun, dark: Moon, poison: Skull, physical: Swords };

/* Carta de baralho, com inclinação 3D (tilt) e brilho ao passar o mouse.
   Selecionada: fundo vinho (naipe vermelho) ou quase preto (naipe preto) e tudo branco.
   Curinga: fundo iridescente animado em diagonal. */
export function PlayingCard({ card, deck, size = "md", selected, preview, onClick, dim }) {
  const W = { sm: "w-11", md: "w-[4.6rem] sm:w-[5.2rem]", lg: "w-24" }[size];
  const small = size === "sm";
  const joker = card.isJoker;
  const s = SUITS[card.suit] || {};
  const assigned = joker && card.suit && card.value;
  const red = joker ? (assigned ? s.red : false) : s.red;
  const ink = selected ? "text-white" : joker ? "text-[#3b2a5c]" : red ? "text-[#c8102e]" : "text-[#16161a]";
  const el = !joker ? elementOf(deck, card.suit) : null;
  const dt = el ? damageType(el) : null;
  const ElIcon = el ? ELEMENT_ICONS[el] : null;
  const label = joker ? (assigned ? faceValue(card.value) : "J") : faceValue(card.value);
  const ref = useRef(null);
  const [tilt, setTilt] = useState(null);
  const interactive = !small;

  const onMove = (e) => {
    if (!interactive) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setTilt({ rx: (0.5 - py) * 22, ry: (px - 0.5) * 22, gx: px * 100, gy: py * 100 });
  };
  const lift = selected ? -12 : tilt ? -6 : 0;
  const transform = `perspective(600px) rotateX(${tilt?.rx || 0}deg) rotateY(${tilt?.ry || 0}deg) translateY(${lift}px) scale(${tilt ? 1.06 : 1})`;
  const selBg = joker ? "" : red ? "linear-gradient(150deg, #8e1430 0%, #5c0a1e 55%, #3a0512 100%)" : "linear-gradient(150deg, #3a3a42 0%, #1b1b20 55%, #08080a 100%)";

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={!onClick}
      onPointerMove={onMove}
      onPointerLeave={() => setTilt(null)}
      title={joker ? "Curinga: vale qualquer valor e naipe" : `${card.value} de ${s.name}${dt ? ` (${dt.label})` : ""}`}
      style={{ transform, transformStyle: "preserve-3d", transition: tilt ? "transform 60ms linear, box-shadow 150ms" : "transform 350ms cubic-bezier(.2,.8,.2,1), box-shadow 200ms" }}
      className={cn(
        "relative aspect-[5/7] shrink-0 select-none overflow-hidden rounded-[9px] border border-black/10 bg-white text-left shadow-[0_1px_3px_rgba(0,0,0,.18)] will-change-transform",
        W,
        onClick && "cursor-pointer",
        tilt && "z-10 shadow-[0_14px_28px_rgba(0,0,0,.35)]",
        selected && "aq-sheen shadow-xl ring-2 ring-primary ring-offset-2 ring-offset-background",
        preview && !selected && "ring-2 ring-amber-400 ring-offset-1 ring-offset-background",
        dim && "opacity-40"
      )}
    >
      {/* camadas de fundo (trocam com transição suave) */}
      {joker && <span className={cn("absolute inset-0 transition-opacity duration-500", selected ? "opacity-0" : "aq-holo opacity-70")} />}
      {joker && <span className={cn("aq-holo-dark absolute inset-0 transition-opacity duration-500", selected ? "opacity-100" : "opacity-0")} />}
      {!joker && <span className={cn("absolute inset-0 transition-opacity duration-500", selected ? "opacity-100" : "opacity-0")} style={{ background: selBg }} />}

      <span className={cn("absolute inset-0 transition-colors duration-500", ink)}>
        {/* moldura fina, com folga para os números */}
        <svg viewBox="0 0 50 70" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
          <path d="M17 6.5H43.5V51M6.5 19V63.5H33" fill="none" stroke="currentColor" strokeWidth="0.6" vectorEffect="non-scaling-stroke" opacity="0.85" />
        </svg>
        {/* índices: só o número */}
        <span className={cn("absolute font-sans font-medium leading-none tracking-tight", small ? "left-[3px] top-[3px] text-[0.6875rem]" : "left-[5px] top-[5px] text-[1.0625rem]")}>{label}</span>
        <span className={cn("absolute rotate-180 font-sans font-medium leading-none tracking-tight", small ? "bottom-[3px] right-[3px] text-[0.6875rem]" : "bottom-[5px] right-[5px] text-[1.0625rem]")}>{label}</span>
        {/* centro */}
        <span className="absolute inset-0 flex flex-col items-center justify-center" style={{ transform: tilt ? "translateZ(18px)" : undefined }}>
          {joker && !assigned ? (
            <>
              <span className={cn("leading-none drop-shadow-sm", small ? "text-xl" : "text-[2.6rem]")}>★</span>
              {!small && <span className="mt-0.5 text-[0.5rem] font-semibold uppercase tracking-[0.2em]">Curinga</span>}
            </>
          ) : (
            <SuitIcon suit={card.suit} className={small ? "size-5" : "size-10"} />
          )}
          {!small && ElIcon && (
            <span className="mt-1.5 grid size-5 place-items-center rounded-full border" style={{ borderColor: "currentColor", opacity: 0.75 }} title={dt?.label}>
              <ElIcon className="size-3" strokeWidth={1.6} />
            </span>
          )}
        </span>
      </span>
      {/* brilho do tilt */}
      {tilt && (
        <span
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{ background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,.95), rgba(255,255,255,0) 55%)` }}
        />
      )}
      {tilt && (
        <span
          className="pointer-events-none absolute inset-0"
          style={{ background: `linear-gradient(${105 + tilt.ry * 2}deg, transparent 35%, rgba(255,255,255,.35) 50%, transparent 65%)` }}
        />
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ */
function skillLevel(player, name) {
  let lvl = 0;
  (player?.classes || []).forEach((c) => (c.skills || []).forEach((s) => s.skillName === name && (lvl = Math.max(lvl, Number(s.currentLvl) || 0))));
  return lvl;
}

export default function SpellDeck({ deck = {}, onEdit, onDeckUpdate = () => {}, isEditMode, player, onSpendMp, spend }) {
  const { t } = useTranslate();
  const [selected, setSelected] = useState([]); // índices na mão
  const [history, setHistory] = useState([]); // { label, state, log, mp }
  const [log, setLog] = useState([]);
  const [trapOpen, setTrapOpen] = useState(false);
  const [showDiscard, setShowDiscard] = useState(false);
  const [ownUseMp, setOwnUseMp] = useState(true);
  const useMp = spend ? spend.useMp : ownUseMp;
  const setUseMp = spend ? spend.setUseMp : setOwnUseMp;
  const [hover, setHover] = useState(null);

  const state = {
    fullDeck: deck.fullDeck || [],
    hand: deck.hand || [],
    discardPile: deck.discardPile || [],
  };
  const inConflict = state.hand.length > 0 || state.discardPile.length > 0 || (deck.fullDeck && deck.fullDeck.length > 0 && deck.fullDeck.length < 30);
  const level = player?.lvl || 0;
  const sl = skillLevel(player, "Magic Cards");
  const maxCards = Math.min(5, 2 + sl);
  const can = !!isEditMode;

  const picked = selected.map((i) => state.hand[i]).filter(Boolean);
  const sets = useMemo(() => possibleSets(picked), [JSON.stringify(picked)]); // eslint-disable-line
  const mpCost = picked.length * 5;
  const mp = player?.stats?.mp?.current;
  const lackMp = useMp && onSpendMp && mp != null && mp < mpCost;

  useEffect(() => {
    if (can) warmSfx("card");
  }, [can]);
  /** Quantas cartas mudam de lugar, para o som: as que saem da mão mais as que entram. */
  const moved = (next) => {
    const key = (c) => `${c.isJoker ? "J" : ""}${c.id ?? ""}${c.suit}${c.value}`;
    const diff = (a, b) => {
      const left = b.map(key);
      return a.filter((c) => {
        const i = left.indexOf(key(c));
        if (i >= 0) left.splice(i, 1);
        return i < 0;
      }).length;
    };
    const hand = next.hand ?? state.hand;
    return diff(state.hand, hand) + diff(hand, state.hand) || 1;
  };

  /** Aplica uma mudança guardando o estado anterior para poder desfazer. */
  const commit = (label, next, logEntry, mpSpent = 0) => {
    cardSound(moved(next));
    setHistory((h) => [{ label, state, log, mp: mpSpent }, ...h].slice(0, 25));
    onDeckUpdate({ ...deck, ...next, cardsInDeck: (next.fullDeck ?? state.fullDeck).length });
    if (logEntry) setLog((l) => [{ id: Date.now(), ...logEntry }, ...l]);
    setSelected([]);
  };
  const undo = () => {
    const [last, ...rest] = history;
    if (!last) return;
    cardSound(moved(last.state));
    onDeckUpdate({ ...deck, ...last.state, cardsInDeck: last.state.fullDeck.length });
    setLog(last.log);
    if (last.mp && onSpendMp) onSpendMp(-last.mp);
    setHistory(rest);
    setSelected([]);
  };

  /** Compra n cartas; se o baralho acabar, embaralha o descarte e continua (Codex Extra). */
  const drawFrom = (st, n) => {
    let full = [...st.fullDeck];
    let discard = [...st.discardPile];
    const hand = [...st.hand];
    let reshuffled = false;
    for (let i = 0; i < n; i++) {
      if (!full.length && discard.length) {
        full = shuffle(discard);
        discard = [];
        reshuffled = true;
      }
      if (!full.length) break;
      hand.push(full.shift());
    }
    return { fullDeck: full, hand, discardPile: discard, reshuffled };
  };

  const startConflict = () => {
    const d = freshDeck();
    commit("Começar conflito", { fullDeck: d.slice(5), hand: d.slice(0, 5), discardPile: [] }, { title: "Conflito iniciado", text: "Baralho embaralhado; mão inicial de 5 cartas." });
  };
  const endConflict = () => commit("Fim do conflito", { fullDeck: [], hand: [], discardPile: [] }, null);
  const draw = (n = 1) => {
    const r = drawFrom(state, n);
    commit(`Comprar ${n}`, { fullDeck: r.fullDeck, hand: r.hand, discardPile: r.discardPile }, r.reshuffled ? { title: "Descarte embaralhado", text: "O baralho acabou: a pilha de descarte virou o novo baralho." } : null);
  };
  const discardCards = (idx) => {
    const keep = state.hand.filter((_, i) => !idx.includes(i));
    const out = idx.map((i) => strip(state.hand[i]));
    commit(`Descartar ${out.length}`, { hand: keep, discardPile: [...state.discardPile, ...out] }, { title: "Descarte", cards: out });
  };
  const playCards = (set, idx) => {
    const out = idx.map((i) => strip(state.hand[i]));
    const keep = state.hand.filter((_, i) => !idx.includes(i));
    const r = drawFrom({ fullDeck: state.fullDeck, hand: keep, discardPile: [...state.discardPile, ...out] }, out.length);
    const spent = useMp && onSpendMp ? idx.length * 5 : 0;
    if (spent) onSpendMp(spent);
    const eff = set ? setEffect(set, deck, level) : null;
    commit(
      set ? set.name : "Cartas Mágicas",
      { fullDeck: r.fullDeck, hand: r.hand, discardPile: r.discardPile },
      { title: set ? set.name : "Cartas Mágicas (sem conjunto)", text: eff ? eff.text : "Nenhum conjunto: as cartas foram descartadas e repostas.", types: eff?.types, cards: set ? set.cards : out, mp: spent },
      spent
    );
  };
  const trap = (suit) => {
    setTrapOpen(false);
    let full = [...state.fullDeck];
    let discard = [...state.discardPile];
    if (!full.length && discard.length) {
      full = shuffle(discard);
      discard = [];
    }
    if (!full.length) return;
    const card = full.pop(); // carta do fundo do baralho
    const ok = card.isJoker || card.suit === suit;
    const slTrap = skillLevel(player, "Trap Card");
    commit("Carta Armadilha", { fullDeck: full, discardPile: [...discard, strip(card)] }, {
      title: `Carta Armadilha: ${SUITS[suit].name} ${SUITS[suit].sym}`,
      text: ok ? `**Sucesso!** Use a ação Feitiço sem custo de ação, com um feitiço de até **${Math.max(5, slTrap * 5)} PM** (ainda paga o PM).` : "Falhou: o naipe não bateu.",
      cards: [strip(card)],
      ok,
    });
  };

  const toggle = (i) => {
    if (selected.includes(i) || selected.length < 5) cardSound();
    setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : s.length >= 5 ? s : [...s, i]));
  };

  /** Ações oferecidas ao segurar a carta `i` (a seleção vai junto se ela fizer parte). */
  const actionsFor = (i) => {
    const inSel = selected.includes(i);
    const drag = inSel ? selected : [i];
    const group = inSel ? selected : [...selected, i];
    const n = group.length;
    const cost = n * 5;
    const noMp = useMp && onSpendMp && mp != null && mp < cost;
    const price = useMp && onSpendMp ? `${cost} PM` : "sem gastar PM";
    const zones = [];
    if (!inSel && n <= 5)
      zones.push({ id: "mesa", icon: <Layers />, label: selected.length ? "Juntar às selecionadas" : "Separar", hint: selected.length ? `Fica com ${n} cartas` : "Seleciona para combinar com outras", run: () => (cardSound(), setSelected(group)) });
    if (n >= 2 && n <= maxCards) {
      const options = possibleSets(group.map((k) => state.hand[k]));
      options.forEach((set) =>
        zones.push({ id: `set:${set.id}`, tone: "use", icon: set.icon, label: set.name, hint: noMp ? "PM insuficientes" : `${setEffect(set, deck, level).text.replace(/\*\*/g, "")} (${price})`, disabled: noMp, run: () => playCards(set, group) })
      );
      if (!options.length)
        zones.push({ id: "none", tone: "use", icon: <Sparkles />, label: "Usar sem conjunto", hint: noMp ? "PM insuficientes" : `Descarta e compra ${n} (${price})`, disabled: noMp, run: () => playCards(null, group) });
    }
    if (n > maxCards) zones.push({ id: "limit", icon: <Hand />, label: `Até ${maxCards} cartas`, hint: "Limite do seu NP em Cartas Mágicas", disabled: true });
    zones.push({ id: "discard", tone: "danger", icon: <X />, label: "Só descartar", hint: drag.length > 1 ? `${drag.length} cartas` : "Esta carta", run: () => discardCards(drag) });
    return { drag, zones };
  };
  /** Soltar uma carta sobre outra seleciona as duas. */
  const join = (i, j) => {
    cardSound();
    setSelected((s) => [...new Set([...s, i, j])].slice(0, 5));
  };

  // Sugestões: conjuntos possíveis com a mão inteira (melhores primeiro).
  const suggestions = useMemo(() => {
    const h = state.hand;
    if (h.length < 2) return [];
    const out = [];
    const idx = h.map((_, i) => i);
    const combos = (arr, k, start = 0, cur = [], acc = []) => {
      if (cur.length === k) acc.push(cur);
      else for (let i = start; i < arr.length; i++) combos(arr, k, i + 1, [...cur, arr[i]], acc);
      return acc;
    };
    for (let k = 5; k >= 2; k--) {
      if (k > maxCards) continue;
      combos(idx, k).forEach((c) => {
        possibleSets(c.map((i) => h[i])).forEach((s) => out.push({ ...s, idx: c }));
      });
    }
    const order = SETS.map((s) => s.id);
    const seen = new Set();
    return out
      .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id) || b.total - a.total)
      .filter((s) => (seen.has(s.id) ? false : seen.add(s.id)))
      .slice(0, 6);
  }, [JSON.stringify(state.hand), maxCards]); // eslint-disable-line

  return (
    <div className="tw flex flex-col gap-3">
      <HowItWorks title="Como funciona o baralho">
        <Md>{t("ace_card_set_summary")}</Md>
        <Md className="mt-2">{t("ace_details_2")}</Md>
        <p className="mt-2 text-sm">
          <b>Cartas Mágicas:</b> use uma ação e gaste 5 PM por carta (de 2 até {maxCards} cartas com NP {sl}). Resolva o conjunto, se houver, descarte as cartas e compre a mesma quantidade. Curingas valem o naipe e o valor que você quiser.
        </p>
      </HowItWorks>

      {/* Naipes */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SUIT_KEYS.map((k) => {
          const s = SUITS[k];
          const el = elementOf(deck, k);
          const dt = damageType(el);
          return (
            <div key={k} className="flex items-center gap-2 rounded-xl border bg-card px-2.5 py-2">
              <SuitIcon suit={k} className={cn("size-6 shrink-0", s.red ? "text-[#e53935]" : "text-foreground")} />
              <span className="min-w-0">
                <span className="block text-xs font-semibold">{s.name}</span>
                <span className="flex items-center gap-0.5 text-[0.6875rem] font-semibold [&_svg]:size-3" style={{ color: dt?.color }}>
                  <TypeIcon type={el} /> {dt?.label}
                </span>
              </span>
            </div>
          );
        })}
      </div>

      {/* Barra de ações */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border bg-muted/30 p-2">
        <span className="flex items-center gap-3 px-1 text-xs">
          <span className="flex items-center gap-1" title="Baralho"><Square className="size-3.5" /> <b className="tabular-nums">{state.fullDeck.length}</b> baralho</span>
          <span className="flex items-center gap-1" title="Mão"><Hand className="size-3.5" /> <b className="tabular-nums">{state.hand.length}</b> mão</span>
          <button type="button" onClick={() => setShowDiscard((v) => !v)} className="flex min-h-7 items-center gap-1 hover:text-primary" title="Ver pilha de descarte">
            <Layers className="size-3.5" /> <b className="tabular-nums">{state.discardPile.length}</b> descarte
          </button>
        </span>
        {can && (
          <div className="ml-auto flex flex-wrap gap-1.5">
            <Button size="sm" variant="outline" onClick={undo} disabled={!history.length} title={history[0] ? `Desfazer: ${history[0].label}` : "Nada para desfazer"}>
              <Undo2 className="size-3.5" /> Desfazer{history[0] ? `: ${history[0].label}` : ""}
            </Button>
            {inConflict ? (
              <>
                <Button size="sm" variant="outline" onClick={() => draw(1)} disabled={!state.fullDeck.length && !state.discardPile.length}>
                  <Play className="size-3.5" /> Comprar 1
                </Button>
                <Button size="sm" variant="outline" onClick={() => setTrapOpen((v) => !v)} disabled={!state.fullDeck.length && !state.discardPile.length}>
                  <Zap className="size-3.5" /> Carta Armadilha
                </Button>
                <Button data-ripple size="sm" variant="ghost" onClick={endConflict}>
                  <Flag className="size-3.5" /> Fim do conflito
                </Button>
              </>
            ) : (
              <Button data-ripple size="sm" onClick={startConflict}>
                <Shuffle className="size-3.5" /> Começar conflito (compra 5)
              </Button>
            )}
            {onEdit && (
              <Button size="sm" variant="ghost" onClick={onEdit} title="Configurar naipes">
                <Pencil className="size-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>

      {trapOpen && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/50 bg-amber-500/10 p-3">
          <span className="text-sm font-semibold">Declare um naipe:</span>
          {SUIT_KEYS.map((k) => (
            <Button key={k} size="sm" variant="outline" onClick={() => trap(k)}>
              <SuitIcon suit={k} className={cn("size-4", SUITS[k].red && "text-[#e53935]")} /> {SUITS[k].name}
            </Button>
          ))}
          <span className="text-xs text-muted-foreground">Revela a carta do fundo do baralho.</span>
          <button type="button" onClick={() => setTrapOpen(false)} className="ml-auto rounded p-1 hover:bg-muted" aria-label="Cancelar"><X className="size-4" /></button>
        </div>
      )}

      {/* Mão */}
      {inConflict ? (
        <div className="rounded-2xl border bg-gradient-to-b from-emerald-900/25 to-emerald-950/10 p-3">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <span>
              Mão ({state.hand.length})
              {can && <span className="ml-2 font-normal normal-case tracking-normal">toque para selecionar ou segure e arraste até a ação</span>}
            </span>
            {selected.length > 0 && (
              <button type="button" onClick={() => setSelected([])} className="normal-case hover:text-foreground">Limpar seleção</button>
            )}
          </div>
          {state.hand.length ? (
            <DeckHand
              count={state.hand.length}
              enabled={can}
              actionsFor={actionsFor}
              onJoin={join}
              renderCard={(i, floating) => (
                <PlayingCard card={state.hand[i]} deck={deck} selected={selected.includes(i)} preview={!floating && hover?.includes(i)} onClick={can && !floating ? () => toggle(i) : undefined} />
              )}
            />
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">Mão vazia.</p>
          )}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
          O baralho só é usado em conflitos. {can ? "Clique em “Começar conflito” para embaralhar e comprar 5 cartas." : ""}
        </p>
      )}

      {/* Seleção → conjuntos */}
      {can && selected.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-primary/40 bg-primary/5 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold">{selected.length} carta{selected.length > 1 ? "s" : ""} selecionada{selected.length > 1 ? "s" : ""}</span>
            {onSpendMp && !spend && <SpendToggle checked={useMp} onChange={setUseMp} amount={mpCost} have={mp} />}
            {onSpendMp && spend && <span className={cn("text-xs", useMp ? "text-sky-700 dark:text-sky-400" : "text-muted-foreground/60")}>{useMp ? `Custa ${mpCost} PM` : "Sem gastar PM"}</span>}
            <Button size="sm" variant="ghost" className="ml-auto text-muted-foreground" onClick={() => discardCards(selected)}>
              Só descartar
            </Button>
          </div>
          {selected.length < 2 ? (
            <p className="text-xs text-muted-foreground">Cartas Mágicas usam de 2 a {maxCards} cartas.</p>
          ) : selected.length > maxCards ? (
            <p className="text-xs font-medium text-red-500">Seu NP em Cartas Mágicas permite até {maxCards} cartas.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {sets.map((s) => {
                const eff = setEffect(s, deck, level);
                return (
                  <article key={s.id} className="flex flex-col gap-1.5 rounded-xl border border-emerald-500/60 bg-card p-3">
                    <div className="flex items-center gap-2">
                      <span className="grid size-8 place-items-center rounded-lg bg-emerald-500/15 text-lg text-emerald-700 dark:text-emerald-300">{s.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold leading-tight">{s.name}</div>
                        <div className="text-[0.6875rem] text-muted-foreground">{s.req}</div>
                      </div>
                      <Button size="sm" disabled={lackMp} onClick={() => playCards(s, selected)} className="bg-emerald-600 text-white hover:bg-emerald-700">
                        <Sparkles className="size-3.5" /> Usar
                      </Button>
                    </div>
                    <Md className="text-sm">{eff.text}</Md>
                    {eff.types && (
                      <span className="flex flex-wrap gap-1">
                        {[...new Set(eff.types)].map((k) => (
                          <span key={k} className="inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[0.6875rem] font-semibold [&_svg]:size-3" style={{ color: damageType(k)?.color, borderColor: damageType(k)?.color + "70" }}>
                            <TypeIcon type={k} /> {damageType(k)?.label}
                          </span>
                        ))}
                      </span>
                    )}
                    {s.cards.some((c) => c.isJoker) && (
                      <span className="text-[0.6875rem] text-fuchsia-600 dark:text-fuchsia-300">
                        Curinga como: {s.cards.filter((c) => c.isJoker).map((c) => `${c.value}${SUITS[c.suit].sym}`).join(", ")}
                      </span>
                    )}
                  </article>
                );
              })}
              <article className="flex items-center gap-2 rounded-xl border border-dashed p-3">
                <div className="min-w-0 flex-1 text-xs text-muted-foreground">
                  {sets.length ? "Ou usar sem efeito:" : "Nenhum conjunto com estas cartas."} descarta e compra {selected.length}.
                </div>
                <Button size="sm" variant="outline" disabled={lackMp} onClick={() => playCards(null, selected)}>Usar mesmo assim</Button>
              </article>
            </div>
          )}
          {lackMp && <span className="text-xs font-medium text-red-500">PM insuficientes.</span>}
        </div>
      )}

      {/* Sugestões */}
      {can && inConflict && suggestions.length > 0 && selected.length === 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Conjuntos possíveis na mão</span>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                onMouseEnter={() => setHover(s.idx)}
                onMouseLeave={() => setHover(null)}
                onClick={() => {
                  setHover(null);
                  setSelected(s.idx);
                }}
                className="flex items-center gap-1.5 rounded-full border border-emerald-500/50 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold hover:bg-emerald-500/20"
              >
                <span>{s.icon}</span> {s.name}
                <span className="font-normal text-muted-foreground">· {s.idx.length} cartas</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Pilha de descarte */}
      {showDiscard && (
        <div className="rounded-xl border border-[#8c3a50] p-3 text-[#f7e6ea] shadow-[inset_0_2px_14px_rgb(0_0_0/0.45)]" style={DISCARD_FELT}>
          <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold uppercase text-[#f3d3db]">
            Pilha de descarte ({state.discardPile.length}) — da mais nova para a mais antiga
            <button type="button" onClick={() => setShowDiscard(false)} className="shrink-0 rounded p-1 hover:bg-white/15" aria-label="Fechar"><X className="size-4" /></button>
          </div>
          {state.discardPile.length ? (
            <div className="flex flex-wrap gap-1">
              {/* A mais nova à esquerda; a chave é a posição na pilha, que não muda quando entra outra. */}
              {state.discardPile.map((c, i) => <PlayingCard key={i} card={c} deck={deck} size="sm" />).reverse()}
            </div>
          ) : (
            <p className="m-0 text-sm text-[#f3d3db]">Vazia.</p>
          )}
        </div>
      )}

      {/* Registro */}
      {log.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <ScrollText className="size-3.5" /> Registro do conflito
          </span>
          {log.slice(0, 8).map((e) => (
            <div key={e.id} className={cn("flex flex-wrap items-start gap-3 rounded-lg border bg-card p-2.5", e.ok === false && "opacity-70")}>
              {e.cards?.length > 0 && (
                <div className="flex gap-1">{e.cards.map((c, i) => <PlayingCard key={i} card={c} deck={deck} size="sm" />)}</div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold">
                  {e.title}
                  {e.mp ? <span className="ml-1.5 text-xs font-medium text-sky-700 dark:text-sky-400">−{e.mp} PM</span> : null}
                </div>
                {e.text && <Md className="text-sm text-muted-foreground">{e.text}</Md>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
