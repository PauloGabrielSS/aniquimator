// Efeitos sonoros curtos. Quatro rolhas do mesmo áudio, uma para cada uso.
import { useSyncExternalStore } from "react";
import alchemy from "@/assets/sfx/alchemy.mp3"; // a mais longa e cheia
import elixir from "@/assets/sfx/elixir.mp3"; // a mais grave
import remedy from "@/assets/sfx/remedy.mp3"; // a clássica, de tom médio
import tonic from "@/assets/sfx/tonic.mp3"; // a mais curta e aguda

const FILES = { alchemy, elixir, remedy, tonic };
export type Sfx = keyof typeof FILES;

const KEY = "aniq:sfx";
const VOLUME = 0.6;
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
  a.currentTime = 0;
  a.play().catch(() => {}); // o navegador pode recusar; o uso da poção continua valendo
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
