// Efeitos sonoros curtos. Quando cada um toca e de quem é: src/assets/sfx/CREDITOS.md.
import { useSyncExternalStore } from "react";
import alchemy from "@/assets/sfx/alchemy.mp3";
import card from "@/assets/sfx/card.mp3";
import coin from "@/assets/sfx/coin.mp3";
import crisis from "@/assets/sfx/crisis.mp3";
import crit from "@/assets/sfx/crit.mp3";
import elixir from "@/assets/sfx/elixir.mp3";
import equip from "@/assets/sfx/equip.mp3";
import error from "@/assets/sfx/error.mp3";
import fumble from "@/assets/sfx/fumble.mp3";
import levelup from "@/assets/sfx/levelup.mp3";
import notice from "@/assets/sfx/notice.mp3";
import pickup from "@/assets/sfx/pickup.mp3";
import plant from "@/assets/sfx/plant.mp3";
import quest from "@/assets/sfx/quest.mp3";
import remedy from "@/assets/sfx/remedy.mp3";
import stow from "@/assets/sfx/stow.mp3";
import tap from "@/assets/sfx/tap.mp3";
import tonic from "@/assets/sfx/tonic.mp3";

const FILES = { alchemy, card, coin, crisis, crit, elixir, equip, error, fumble, levelup, notice, pickup, plant, quest, remedy, stow, tap, tonic };
export type Sfx = keyof typeof FILES;
/** Sons da interface: têm chave própria e calam quando outro som acabou de tocar. */
const UI = new Set<Sfx>(["tap", "notice", "error"]);
const UI_GAP_MS = 400;

/** Quem fez os sons, para o crédito na página inicial. */
export const SOUND_CREDITS: { name: string; url?: string }[] = [
  { name: "Yodguard", url: "https://pixabay.com/users/yodguard-12455005/" },
  { name: "BRVHRTZ" },
  { name: "OxidVideos" },
  { name: "Tanweraman" },
];

const KEY = "aniq:sfx";
const VOLUME_KEY = "aniq:sfxVolume";
const UI_KEY = "aniq:sfxUi";
const players = new Map<Sfx, HTMLAudioElement>();
const listeners = new Set<() => void>();
let on = true;
let ui = true;
let last = 0; // quando tocou o último som
let volume = 40; // 0 a 100
try {
  on = localStorage.getItem(KEY) !== "off";
  ui = localStorage.getItem(UI_KEY) !== "off";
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
export const warmSfx = (name: Sfx) => void (on && player(name).load());

export function playSfx(name: Sfx) {
  if (!on || !volume) return;
  if (UI.has(name) && (!ui || Date.now() - last < UI_GAP_MS)) return;
  last = Date.now();
  const a = player(name);
  // Ainda tocando: o novo som sai por cima, sem cortar o anterior.
  const free = a.paused || a.ended ? a : (a.cloneNode() as HTMLAudioElement);
  free.volume = volume / 100;
  free.currentTime = 0;
  free.play()?.catch(() => {}); // o navegador pode recusar (ou, se antigo, não devolver nada); a ação continua valendo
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

/** Sons de navegar, de aviso e de erro. */
export function setUiSfxOn(next: boolean) {
  ui = next;
  try {
    localStorage.setItem(UI_KEY, next ? "on" : "off");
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
export const useUiSfxOn = () => useSyncExternalStore(subscribe, () => ui);
export const useSfxOn = () => useSyncExternalStore(subscribe, () => on);
