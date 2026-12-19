// Efeitos sonoros curtos: quatro rolhas do mesmo áudio, uma para cada poção, a carta do Carteador e
// as folhas do Floralista.
import { useSyncExternalStore } from "react";
import alchemy from "@/assets/sfx/alchemy.mp3"; // a mais longa e cheia
import card from "@/assets/sfx/card.mp3";
import elixir from "@/assets/sfx/elixir.mp3"; // a mais grave
import plant from "@/assets/sfx/plant.mp3";
import remedy from "@/assets/sfx/remedy.mp3"; // a clássica, de tom médio
import tonic from "@/assets/sfx/tonic.mp3"; // a mais curta e aguda

const FILES = { alchemy, card, elixir, plant, remedy, tonic };
export type Sfx = keyof typeof FILES;

const KEY = "aniq:sfx";
const VOLUME = 0.4;
const players = new Map<Sfx, HTMLAudioElement>();
const listeners = new Set<() => void>();
let on = true;
try {
  on = localStorage.getItem(KEY) !== "off";
} catch {
  /* sem armazenamento: começa ligado */
}

function player(name: Sfx) {
  let a = players.get(name);
  if (!a) {
    a = new Audio(FILES[name]);
    a.preload = "auto";
    a.volume = VOLUME;
    players.set(name, a);
  }
  return a;
}

/** Deixa o som baixado, para tocar sem atraso. */
export const warmSfx = (name: Sfx) => void (on && player(name).load());

export function playSfx(name: Sfx) {
  if (!on) return;
  const a = player(name);
  // Ainda tocando: o novo som sai por cima, sem cortar o anterior.
  const free = a.paused || a.ended ? a : (a.cloneNode() as HTMLAudioElement);
  free.volume = VOLUME;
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

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useSfxOn = () => useSyncExternalStore(subscribe, () => on);
