import { luminance, mixRgb } from "./build";

// Limites do fundo escolhido pela pessoa: sem cores "estouradas" e sempre com
// contraste para o texto. Claro = fundos bem claros; escuro = bem escuros.
const LIGHT = { sat: 0.3, lum: 0.72 };
const DARK = { sat: 0.7, lum: 0.03 };
const limits = (dark: boolean) => (dark ? DARK : LIGHT);

export function hsvToHex(h: number, s: number, v: number): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(5)}${f(3)}${f(1)}`;
}

export function hexToHsv(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const v = Math.max(r, g, b);
  const d = v - Math.min(r, g, b);
  let h = !d ? 0 : v === r ? (g - b) / d : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h, s: v ? d / v : 0, v };
}

/** Mistura `hex` com `to` só o necessário para a luminância chegar ao limite. */
function reach(hex: string, to: string, lum: number): string {
  const ok = (c: string) => (to === "#ffffff" ? luminance(c) >= lum : luminance(c) <= lum);
  if (ok(hex)) return hex;
  let a = 0;
  let b = 1;
  for (let i = 0; i < 14; i++) {
    const m = (a + b) / 2;
    if (ok(mixRgb(hex, to, m))) b = m;
    else a = m;
  }
  return mixRgb(hex, to, b);
}

/** Traz qualquer cor para a faixa legível; as que já servem não mudam. */
export function safeBackground(hex: string, dark: boolean): string {
  const { sat, lum } = limits(dark);
  const { h, s, v } = hexToHsv(hex);
  const calm = s > sat + 0.02 ? hsvToHex(h, sat, v) : hex.toLowerCase();
  return reach(calm, dark ? "#000000" : "#ffffff", lum);
}

/** Extremos da faixa para uma matiz e intensidade (x de 0 a 1). */
function ends(h: number, x: number, dark: boolean): [string, string] {
  const { sat, lum } = limits(dark);
  const full = hsvToHex(h, x * sat, 1);
  if (dark) return [reach(full, "#000000", lum), "#000000"];
  const top = reach(full, "#ffffff", lum);
  // Escurece o topo até o limite, sem passar dele.
  let a = 0;
  let b = 1;
  for (let i = 0; i < 14; i++) {
    const m = (a + b) / 2;
    if (luminance(mixRgb(top, "#000000", m)) >= lum) a = m;
    else b = m;
  }
  return [top, mixRgb(top, "#000000", a)];
}

/** Cor no ponto (x = intensidade, y = 0 mais claro … 1 mais escuro). */
export function backgroundAt(h: number, x: number, y: number, dark: boolean): string {
  const [top, bottom] = ends(h, x, dark);
  return mixRgb(top, bottom, y);
}

/** Ponto aproximado de uma cor já escolhida, para posicionar o marcador. */
export function backgroundPoint(hex: string, dark: boolean) {
  const { h, s } = hexToHsv(hex);
  const x = Math.min(1, s / limits(dark).sat);
  const [top, bottom] = ends(h, x, dark);
  const v = (c: string) => hexToHsv(c).v;
  const span = v(top) - v(bottom);
  return { h, x, y: span > 0.001 ? Math.min(1, Math.max(0, (v(top) - v(hex)) / span)) : 0 };
}
