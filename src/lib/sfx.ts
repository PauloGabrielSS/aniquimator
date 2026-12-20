// Efeitos sonoros curtos: quatro rolhas do mesmo áudio, uma para cada poção, a carta do Carteador e
// as folhas do Floralista.
import { useSyncExternalStore } from "react";
import alchemy from "@/assets/sfx/alchemy.mp3"; // a mais longa e cheia
import card from "@/assets/sfx/card.mp3";
import elixir from "@/assets/sfx/elixir.mp3"; // a mais grave
import plant from "@/assets/sfx/plant.mp3";
import remedy from "@/assets/sfx/remedy.mp3"; // a clássica, de tom médio
import tonic from "@/assets/sfx/tonic.mp3"; // a mais curta e aguda

/** Momentos com som de Yodguard (Pixabay). Só tocam os que têm arquivo: veja o LEIA-ME.md da pasta. */
const MOMENTS = ["coin", "pickup", "equip", "levelup", "quest", "crit", "fumble", "crisis"] as const;
const found = import.meta.glob("../assets/sfx/yodguard/*.mp3", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const yodguard = Object.fromEntries(MOMENTS.flatMap((m) => (found[`../assets/sfx/yodguard/${m}.mp3`] ? [[m, found[`../assets/sfx/yodguard/${m}.mp3`]]] : [])));
/** Há sons de Yodguard no site? Se sim, o crédito aparece. */
export const HAS_YODGUARD = Object.keys(yodguard).length > 0;
export const YODGUARD_URL = "https://pixabay.com/users/yodguard-12455005/";

const FILES: Record<string, string> = { alchemy, card, elixir, plant, remedy, tonic, ...yodguard };
export type Sfx = "alchemy" | "card" | "elixir" | "plant" | "remedy" | "tonic" | (typeof MOMENTS)[number];

const KEY = "aniq:sfx";
const VOLUME_KEY = "aniq:sfxVolume";
const players = new Map<Sfx, HTMLAudioElement>();
const listeners = new Set<() => void>();
let on = true;
let volume = 40; // 0 a 100
try {
  on = localStorage.getItem(KEY) !== "off";
  const saved = localStorage.getItem(VOLUME_KEY);
  if (saved !== null && Number.isFinite(Number(saved))) volume = Math.max(0, Math.min(100, Number(saved)));
} catch {
  /* sem armazenamento: começa ligado */
}

function player(name: Sfx) {
  let a = players.get(name);
  if (!a) {
    a = new Audio(FILES[name]);
    a.preload = "auto";
    a.volume = volume / 100;
    players.set(name, a);
  }
  return a;
}

/** Deixa o som baixado, para tocar sem atraso. */
export const warmSfx = (name: Sfx) => void (on && FILES[name] && player(name).load());

export function playSfx(name: Sfx) {
  if (!on || !volume || !FILES[name]) return;
  const a = player(name);
  // Ainda tocando: o novo som sai por cima, sem cortar o anterior.
  const free = a.paused || a.ended ? a : (a.cloneNode() as HTMLAudioElement);
  free.volume = volume / 100;
  free.currentTime = 0;
  free.play().catch(() => {}); // o navegador pode recusar; a ação continua valendo
}

/** Várias cartas em sequência, uma logo depois da outra (no máximo 6). */
export function playCards(count = 1) {
  for (let i = 0; i < Math.min(6, Math.max(1, count)); i++) setTimeout(() => playSfx("card"), i * 85);
}

export function setSfxOn(next: boolean) {
  on = next;
  try {
    localStorage.setItem(KEY, next ? "on" : "off");
  } catch {
    /* vale só até fechar a página */
  }
  listeners.forEach((fn) => fn());
}

/** De 0 a 100. Vale para os próximos sons. */
export function setSfxVolume(next: number) {
  volume = Math.max(0, Math.min(100, Math.round(next)));
  try {
    localStorage.setItem(VOLUME_KEY, String(volume));
  } catch {
    /* vale só até fechar a página */
  }
  listeners.forEach((fn) => fn());
}
/** No iPhone e no iPad, só os botões do aparelho mudam o volume de um site. */
export const volumeLocked = () => {
  const a = new Audio();
  a.volume = 0.5;
  return a.volume !== 0.5;
};

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useSfxVolume = () => useSyncExternalStore(subscribe, () => volume);
export const useSfxOn = () => useSyncExternalStore(subscribe, () => on);
