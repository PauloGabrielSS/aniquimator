// Cenas dos temas animados, em canvas 2D. Cada cena é uma função do tempo: o quadro
// depende só de `t` e do tamanho. Por isso o modo parado, o redimensionamento e a
// prévia pequena usam o mesmo desenho, sem guardar estado entre quadros.
// O texto da página fica por cima: formas grandes até ~0,2 de opacidade.

type Rgb = [number, number, number];
export interface SceneColors {
  primary: string;
  foreground: string;
  background: string;
  dark: boolean;
}
interface Ink {
  p: Rgb; // cor da paleta
  a: Rgb; // vizinha dela no círculo de cores
  z: Rgb; // vizinha do outro lado
  f: Rgb; // cor do texto
  k: number; // força: o claro precisa de menos tinta que o escuro
  dark: boolean;
}
type Draw = (c: CanvasRenderingContext2D, t: number, ink: Ink) => void;
interface Scene {
  /** Resolução do canvas. Cenas difusas usam pouca: o navegador amplia e suaviza. */
  res: number;
  make: (w: number, h: number) => Draw;
}

const TAU = Math.PI * 2;
const { sin, cos, max, min, abs, floor, round, hypot } = Math;
const hex = (v: string): Rgb => {
  const n = parseInt(v.trim().replace("#", "").slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgba = (c: Rgb, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${max(0, min(1, a)).toFixed(3)})`;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Gira o matiz, mantendo claridade e força da cor. */
function turn([r, g, b]: Rgb, deg: number): Rgb {
  const c = cos((deg * Math.PI) / 180);
  const s = sin((deg * Math.PI) / 180);
  const m = [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072];
  const v = (i: number) => round(max(0, min(255, r * m[i] + g * m[i + 1] + b * m[i + 2])));
  return [v(0), v(3), v(6)];
}

/** Mais cor: a paleta do modo escuro é clara e quase cinza, e as cenas ficariam sem vida. */
function vivid(v: Rgb, k: number): Rgb {
  const y = 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2];
  return v.map((x) => round(max(0, min(255, y + (x - y) * k)))) as Rgb;
}

/** Sorteio repetível: a mesma cena tem sempre os mesmos elementos. */
function dice(seed: number) {
  let s = seed;
  return (a = 1, b = 0) => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return b + (((x ^ (x >>> 14)) >>> 0) / 4294967296) * (a - b);
  };
}
const many = <T,>(n: number, fn: (i: number) => T) => Array.from({ length: round(n) }, (_, i) => fn(i));
/** Quantidade pela área da tela, com mínimo e máximo. */
const perArea = (w: number, h: number, per: number, lo: number, hi: number) => max(lo, min(hi, (w * h) / per));

function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: Rgb, a: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(0.35, rgba(color, a * 0.4));
  g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
const disc = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.moveTo(x + r, y);
  c.arc(x, y, r, 0, TAU);
};

const aurora: Scene = {
  res: 0.25,
  make(w, h) {
    const R = dice(11);
    const veils = many(4, (i) => ({ y: h * (0.3 + i * 0.16), amp: h * R(0.11, 0.05), tall: h * R(0.42, 0.28), k: R(1.5, 0.8), v: R(0.11, 0.05) * (i % 2 ? -1 : 1), ph: R(TAU) }));
    const step = max(1, round(w / 880)) * 8; // múltiplo de 8: sem emendas na resolução baixa
    return (c, t, ink) => {
      veils.forEach((v, i) => {
        const color = [ink.p, ink.a, ink.z, ink.p][i];
        for (let x = 0; x < w; x += step) {
          const u = (x / w) * TAU * v.k;
          const y = v.y + v.amp * (sin(u + t * v.v * 2 + v.ph) + 0.5 * sin(u * 2.3 - t * v.v * 3));
          const ray = 0.55 + 0.45 * sin(u * 5 + t * 0.5 + v.ph + 2 * sin(u * 1.7 - t * 0.21));
          const edge = sin((x / w) * Math.PI) * 0.5 + 0.5;
          const tall = v.tall * (0.7 + 0.3 * ray);
          const g = c.createLinearGradient(0, y - tall, 0, y + tall * 0.16);
          g.addColorStop(0, rgba(color, 0));
          g.addColorStop(0.8, rgba(color, (ink.dark ? 0.28 : 0.2) * ink.k * ray * edge));
          g.addColorStop(1, rgba(color, 0));
          c.fillStyle = g;
          c.fillRect(x, y - tall, step, tall * 1.16);
        }
      });
    };
  },
};

const vagalumes: Scene = {
  res: 1,
  make(w, h) {
    const R = dice(23);
    const flies = many(perArea(w, h, 24000, 12, 62), () => ({ x: R(w), y: h * R(1, 0.05), ax: R(70, 25), ay: R(45, 15), vx: R(0.28, 0.1), vy: R(0.34, 0.12), ph: R(TAU), beat: R(1.1, 0.5), s: R(2.1, 1.1) }));
    const grass = many(min(260, w / 7), () => ({ x: R(w), tall: R(1, 0.35) ** 2 * min(95, h * 0.14) + 10, lean: R(14, -14), ph: R(TAU) }));
    return (c, t, ink) => {
      const light: Rgb = ink.dark ? [255, 214, 120] : [176, 116, 10];
      c.lineCap = "round";
      c.lineWidth = 1.6;
      c.strokeStyle = rgba(ink.p, 0.24 * ink.k);
      c.beginPath();
      grass.forEach((b) => {
        const sway = b.lean + (sin(t * 0.9 + b.x * 0.008) + 0.4 * sin(t * 2.1 + b.ph)) * b.tall * 0.13;
        c.moveTo(b.x, h + 2);
        c.quadraticCurveTo(b.x + sway * 0.2, h - b.tall * 0.6, b.x + sway, h - b.tall);
      });
      c.stroke();
      flies.forEach((f, i) => {
        const on = max(0, sin(t * f.beat + f.ph)) ** 2;
        if (on < 0.02) return;
        const x = f.x + f.ax * sin(t * f.vx + f.ph) + 14 * sin(t * 0.9 + f.ph * 3);
        const y = f.y + f.ay * cos(t * f.vy + f.ph * 2);
        const color = i % 4 ? light : ink.p;
        glow(c, x, y, f.s * 11, color, 0.42 * on * ink.k);
        c.fillStyle = rgba(color, 0.85 * on);
        c.beginPath();
        disc(c, x, y, f.s);
        c.fill();
      });
    };
  },
};

const tempestade: Scene = {
  res: 1,
  make(w, h) {
    const R = dice(37);
    const layers = [0.55, 1].map((near) => many(perArea(w, h, 15000, 22, 100), () => ({ x: R(1.25 * w), y: R(h), v: h * near * R(1.25, 0.95), len: near * R(26, 15) })));
    const rings = many(perArea(w, h, 60000, 5, 24), () => ({ x: R(w), y: h * R(1, 0.86), every: R(2.4, 1.3), ph: R(5) }));
    const EVERY = 13;
    return (c, t, ink) => {
      const n = floor(t / EVERY);
      const L = dice(n * 97 + 5);
      const since = t - n * EVERY - L(6, 2);
      // Um clarão por vez, que acende e apaga devagar: nada de piscar.
      const flash = since < 0 ? 0 : min(1, since / 0.25) * Math.exp(-max(0, since - 0.25) * 1.9);
      if (flash > 0.01) {
        const x0 = w * L(0.9, 0.1);
        glow(c, x0, 0, max(w, h) * 0.6, ink.p, 0.2 * flash * ink.k);
        c.strokeStyle = rgba(ink.dark ? [255, 255, 255] : ink.p, 0.4 * flash);
        c.lineWidth = 1.6;
        c.lineJoin = "round";
        c.beginPath();
        let x = x0;
        let y = 0;
        c.moveTo(x, y);
        while (y < h * 0.5) {
          const px = x;
          const py = y;
          x += L(34, -34);
          y += L(44, 18);
          c.lineTo(x, y);
          if (L() > 0.72) {
            c.moveTo(px, py);
            c.lineTo(px + L(60, -60), py + L(80, 30));
            c.moveTo(x, y);
          }
        }
        c.stroke();
      }
      c.lineCap = "round";
      layers.forEach((drops, i) => {
        c.strokeStyle = rgba(i ? ink.p : ink.f, (i ? 0.34 : 0.14) * ink.k);
        c.lineWidth = i ? 1.4 : 1;
        c.beginPath();
        drops.forEach((d) => {
          const y = mod(d.y + t * d.v, h + 60) - 40;
          const x = d.x - y * 0.2;
          c.moveTo(x, y);
          c.lineTo(x - d.len * 0.2, y + d.len);
        });
        c.stroke();
      });
      c.lineWidth = 1;
      rings.forEach((r) => {
        const u = mod(t + r.ph, r.every) / r.every;
        c.strokeStyle = rgba(ink.p, 0.32 * (1 - u) * ink.k);
        c.beginPath();
        c.ellipse(r.x, r.y, 3 + u * 22, 1 + u * 6, 0, 0, TAU);
        c.stroke();
      });
    };
  },
};

const cosmos: Scene = {
  res: 1,
  make(w, h) {
    const R = dice(53);
    const X = w * 0.74;
    const Y = h * 0.4;
    const far = hypot(w, h) * 0.95;
    const stars = many(perArea(w, h, 1900, 120, 720), (i) => {
      const arm = i % 3;
      const r = R();
      return { r: r * far, a: (arm / 3) * TAU + r * 7 + R(0.75, -0.75) * (0.5 + r), s: R(1, 0.3) ** 2 * 1.5 + 0.55, ph: R(TAU), tint: i % 5 };
    });
    return (c, t, ink) => {
      glow(c, X, Y, far * 0.36, ink.p, 0.2 * ink.k);
      glow(c, w * 0.12, h * 0.85, far * 0.3, ink.a, 0.11 * ink.k);
      stars.forEach((s) => {
        const a = s.a + t * 0.011;
        const x = X + cos(a) * s.r;
        const y = Y + sin(a) * s.r * 0.62;
        if (x < -3 || y < -3 || x > w + 3 || y > h + 3) return;
        const on = 0.5 + 0.5 * sin(t * 1.1 + s.ph);
        c.fillStyle = rgba(s.tint === 0 ? ink.a : s.tint < 3 ? ink.p : ink.f, (0.28 + 0.5 * on) * ink.k);
        c.beginPath();
        disc(c, x, y, s.s * (0.85 + 0.3 * on));
        c.fill();
      });
      const n = floor(t / 7);
      const L = dice(n * 31 + 9);
      const u = (t - n * 7 - L(4)) / 1.1;
      if (u > 0 && u < 1) {
        const x = w * L(0.9, 0.2) - u * w * 0.3;
        const y = h * L(0.45, 0.02) + u * w * 0.13;
        const g = c.createLinearGradient(x, y, x + w * 0.1, y - w * 0.043);
        g.addColorStop(0, rgba(ink.f, 0.6 * sin(u * Math.PI)));
        g.addColorStop(1, rgba(ink.p, 0));
        c.strokeStyle = g;
        c.lineWidth = 1.8;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + w * 0.1, y - w * 0.043);
        c.stroke();
      }
    };
  },
};

const petalas: Scene = {
  res: 1,
  make(w, h) {
    const R = dice(71);
    const all = many(perArea(w, h, 27000, 12, 52), (i) => ({ x: R(w * 1.2), y: R(h + 60), s: R(9, 4.5), v: R(30, 14), sway: R(48, 18), f: R(0.75, 0.35), ph: R(TAU), spin: R(0.7, -0.7), tint: i % 3 }));
    return (c, t, ink) => {
      const wind = 24 * sin(t * 0.23) + 12 * sin(t * 0.61);
      all.forEach((p) => {
        const y = mod(p.y + t * p.v, h + 60) - 30;
        const x = mod(p.x + t * 7 + wind + p.sway * sin(t * p.f + p.ph), w + 60) - 30;
        c.save();
        c.translate(x, y);
        c.rotate(p.ph + t * p.spin + 0.5 * sin(t * p.f * 1.7));
        c.scale(1, 0.3 + 0.7 * abs(cos(t * p.f * 1.3 + p.ph)));
        c.fillStyle = rgba([ink.p, ink.a, ink.z][p.tint], 0.46 * ink.k);
        // Pétala com a ponta entalhada, como a de cerejeira.
        c.beginPath();
        c.moveTo(-p.s, 0);
        c.bezierCurveTo(-p.s * 0.5, -p.s * 0.95, p.s * 0.7, -p.s * 0.85, p.s, -p.s * 0.22);
        c.lineTo(p.s * 0.72, 0);
        c.lineTo(p.s, p.s * 0.22);
        c.bezierCurveTo(p.s * 0.7, p.s * 0.85, -p.s * 0.5, p.s * 0.95, -p.s, 0);
        c.fill();
        c.restore();
      });
    };
  },
};

const eter: Scene = {
  res: 1,
  make(w, h) {
    const R = dice(89);
    const streams = many(h > w ? 5 : 4, (i, n = h > w ? 5 : 4) => ({ y: h * ((i + 0.5) / n), amp: h * R(0.13, 0.07), k: R(1.15, 0.6), v: R(0.2, 0.09) * (i % 2 ? -1 : 1), ph: R(TAU), tint: i % 3, motes: many(max(5, w / 110), () => ({ u: R(), lane: R(1, -1), v: R(0.032, 0.013), s: R(2, 0.9), ph: R(TAU) })) }));
    const LANES = 7;
    const at = (s: (typeof streams)[number], x: number, lane: number, t: number) => {
      const u = (x / w) * TAU * s.k;
      return s.y + s.amp * (sin(u + t * s.v + s.ph) + 0.4 * sin(u * 2.1 - t * s.v * 1.6)) + lane * (16 + 13 * sin(u * 1.4 + t * 0.17 + s.ph));
    };
    const step = max(10, w / 70);
    return (c, t, ink) => {
      streams.forEach((s) => {
        const color = [ink.p, ink.a, ink.z][s.tint];
        c.lineWidth = 1;
        for (let i = 0; i < LANES; i++) {
          const lane = (i / (LANES - 1)) * 2 - 1;
          c.strokeStyle = rgba(color, (0.25 - 0.12 * abs(lane)) * ink.k);
          c.beginPath();
          for (let x = -step; x <= w + step; x += step) c.lineTo(x, at(s, x, lane, t));
          c.stroke();
        }
        s.motes.forEach((m) => {
          const x = mod(m.u + t * m.v * (s.v > 0 ? -1 : 1), 1) * (w + 40) - 20;
          const y = at(s, x, m.lane, t);
          const on = 0.6 + 0.4 * sin(t * 1.3 + m.ph);
          glow(c, x, y, m.s * 7, color, 0.34 * on * ink.k);
          c.fillStyle = rgba(color, 0.7 * on);
          c.beginPath();
          disc(c, x, y, m.s);
          c.fill();
        });
      });
    };
  },
};

const abissal: Scene = {
  res: 1,
  make(w, h) {
    const R = dice(101);
    const rays = many(6, (i) => ({ x: w * (i / 5), wide: w * R(0.09, 0.04), ph: R(TAU), v: R(0.22, 0.1) }));
    const bubbles = many(perArea(w, h, 30000, 12, 46), () => ({ x: R(w), y: R(h + 40), s: R(1, 0.15) ** 2 * 9 + 1.5, v: R(34, 14), ph: R(TAU) }));
    const unit = min(54, max(26, min(w, h) * 0.06));
    const jellies = many(w > 700 ? 5 : 3, (i, n = w > 700 ? 5 : 3) => ({ x: w * (n === 5 ? [0.045, 0.95, 0.07, 0.93, 0.5][i] : [0.14, 0.86, 0.5][i]), y: R(h * 1.4), s: unit * R(1.15, 0.6), v: R(11, 6), beat: R(1.5, 1), ph: R(TAU), tint: i % 3 }));
    return (c, t, ink) => {
      rays.forEach((r) => {
        const x = r.x + sin(t * r.v + r.ph) * w * 0.05;
        const g = c.createLinearGradient(0, 0, 0, h * 0.85);
        g.addColorStop(0, rgba(ink.p, 0.12 * ink.k * (0.65 + 0.35 * sin(t * 0.5 + r.ph))));
        g.addColorStop(1, rgba(ink.p, 0));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x - r.wide * 0.4, 0);
        c.lineTo(x + r.wide * 0.4, 0);
        c.lineTo(x + r.wide * 1.5 - w * 0.08, h);
        c.lineTo(x - r.wide * 1.5 - w * 0.08, h);
        c.fill();
      });
      c.lineWidth = 1;
      bubbles.forEach((b) => {
        const y = h + 20 - mod(b.y + t * b.v, h + 40);
        const x = b.x + sin(t * 0.8 + b.ph) * 9;
        c.strokeStyle = rgba(ink.p, 0.42 * ink.k);
        c.beginPath();
        disc(c, x, y, b.s);
        c.stroke();
        c.beginPath();
        c.arc(x, y, b.s * 0.62, 3.5, 4.5);
        c.stroke();
      });
      jellies.forEach((j) => {
        const beat = sin(t * j.beat + j.ph);
        const span = h + j.s * 6;
        const y = h + j.s * 2 - mod(j.y + t * j.v + beat * 5, span);
        const x = j.x + sin(t * 0.21 + j.ph) * j.s * 0.6;
        const rx = j.s * (0.82 + 0.13 * beat);
        const ry = j.s * (0.78 - 0.12 * beat);
        const color = [ink.p, ink.a, ink.z][j.tint];
        glow(c, x, y, j.s * 2.1, color, 0.17 * ink.k);
        c.strokeStyle = rgba(color, 0.32 * ink.k);
        c.lineWidth = 1.4;
        for (let i = 0; i < 7; i++) {
          const u = (i / 6) * 2 - 1;
          const long = j.s * (2.1 - abs(u) * 0.7);
          c.beginPath();
          c.moveTo(x + u * rx * 0.8, y);
          for (let q = 1; q <= 8; q++) c.lineTo(x + u * rx * (0.8 - q * 0.035) + sin(q * 0.85 - t * j.beat * 1.5 + j.ph + i) * j.s * 0.016 * q, y + (long * q) / 8);
          c.stroke();
        }
        const g = c.createLinearGradient(0, y - ry, 0, y);
        g.addColorStop(0, rgba(color, 0.4 * ink.k));
        g.addColorStop(1, rgba(color, 0.12 * ink.k));
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, Math.PI, TAU);
        for (let i = 4; i >= 1; i--) c.quadraticCurveTo(x - rx + ((i - 0.5) / 4) * rx * 2, y + ry * 0.2, x - rx + ((i - 1) / 4) * rx * 2, y);
        c.fill();
        c.strokeStyle = rgba(color, 0.5 * ink.k);
        c.stroke();
      });
    };
  },
};

/** Riscos soltos, só com cara de runa: não são de nenhum alfabeto. */
const GLYPHS = ["M0 -5V5M0 -5L4 -1M0 1L4 5", "M-3 -5V5M3 -5V5M-3 -2L3 2", "M0 -5V5M-4 -1L0 -5L4 -1", "M-3 5L0 -5L3 5M-2 1H2", "M-3 -5L3 0L-3 5M3 -5V5", "M0 -5L4 0L0 5L-4 0Z", "M-3 -5H3M0 -5V5M-3 2L3 -1", "M-4 -5L4 5M4 -5L-4 5M0 -5V5"];

const circulo: Scene = {
  res: 1.5,
  make(w, h) {
    const glyphs = GLYPHS.map((d) => new Path2D(d));
    const big = min(h * 0.46, max(w * 0.27, 150));
    const seals = [
      { x: w * 0.95, y: h * 0.36, r: big, dir: 1, sides: 6, runes: 22 },
      { x: w * 0.04, y: h * 0.86, r: big * 0.72, dir: -1, sides: 5, runes: 16 },
      { x: w * 0.6, y: h, r: big * 0.34, dir: 1, sides: 4, runes: 0 },
    ];
    const ring = (c: CanvasRenderingContext2D, r: number) => {
      c.beginPath();
      disc(c, 0, 0, r);
      c.stroke();
    };
    const star = (c: CanvasRenderingContext2D, n: number, skip: number, r: number, a: number) => {
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const p = a + (i / n) * TAU;
        const q = a + (((i + skip) % n) / n) * TAU;
        c.moveTo(cos(p) * r, sin(p) * r);
        c.lineTo(cos(q) * r, sin(q) * r);
      }
      c.stroke();
    };
    return (c, t, ink) => {
      seals.forEach((s, n) => {
        const breath = 0.8 + 0.2 * sin(t * 0.7 + n * 2);
        const { r } = s;
        c.save();
        c.translate(s.x, s.y);
        glow(c, 0, 0, r * 1.15, ink.p, 0.13 * breath * ink.k);
        c.strokeStyle = rgba(ink.p, 0.42 * breath * ink.k);
        c.lineWidth = 1.5;
        ring(c, r);
        ring(c, r * 0.955);
        c.lineWidth = 1;
        ring(c, r * 0.8);
        star(c, s.sides, 2, r * 0.8, t * 0.05 * s.dir);
        star(c, s.sides, 1, r * 0.8, t * 0.05 * s.dir);
        ring(c, r * 0.42);
        star(c, 8, 3, r * 0.42, -t * 0.09 * s.dir);
        c.setLineDash([r * 0.03, r * 0.03]);
        c.lineDashOffset = t * 4 * s.dir;
        ring(c, r * 0.48);
        c.setLineDash([]);
        for (let i = 0; i < s.runes; i++) {
          const a = (i / s.runes) * TAU - t * 0.035 * s.dir;
          // Uma onda de luz percorre as runas.
          const lit = max(0, cos(a * 1 - t * 0.6 * s.dir)) ** 8;
          c.save();
          c.rotate(a);
          c.translate(0, -r * 0.878);
          c.scale(r * 0.0105, r * 0.0105);
          c.lineWidth = 1.3;
          c.strokeStyle = rgba(ink.p, (0.36 + 0.5 * lit) * ink.k);
          c.stroke(glyphs[(i * 5 + n) % glyphs.length]);
          c.restore();
        }
        for (let i = 0; i < s.sides; i++) {
          const a = t * 0.05 * s.dir + (i / s.sides) * TAU;
          c.fillStyle = rgba(ink.a, 0.5 * breath * ink.k);
          c.beginPath();
          disc(c, cos(a) * r * 0.8, sin(a) * r * 0.8, r * 0.018 + 1);
          c.fill();
        }
        c.restore();
      });
    };
  },
};

const nevoa: Scene = {
  res: 0.5,
  make(w, h) {
    const R = dice(131);
    const ridges = many(4, (i) => {
      const a = [R(TAU), R(TAU), R(TAU)];
      const base = h * (0.5 + i * 0.135);
      const amp = h * (0.15 - i * 0.018);
      const k = 1.3 + i * 0.55;
      return many(81, (j) => {
        const u = (j / 80) * TAU * k * max(0.6, w / 1440);
        return base - amp * (0.6 * abs(sin(u * 0.5 + a[0])) + 0.3 * abs(sin(u * 1.35 + a[1])) + 0.12 * abs(sin(u * 3.9 + a[2])));
      });
    });
    const banks = many(15, (i) => ({ x: R(1.6 * w), y: h * (0.46 + (i % 5) * 0.125) + R(h * 0.05), r: max(w, 600) * R(0.26, 0.15), v: R(15, 6) * (i % 2 ? 1 : 0.6), layer: i % 5, ph: R(TAU) }));
    return (c, t, ink) => {
      const fog: Rgb = ink.dark ? [205, 214, 224] : [255, 255, 255];
      glow(c, w * 0.78, h * 0.2, min(w, h) * 0.42, ink.p, 0.2 * ink.k);
      ridges.forEach((ys, i) => {
        c.fillStyle = rgba(ink.p, (0.055 + i * 0.012) * ink.k);
        c.beginPath();
        c.moveTo(0, h);
        ys.forEach((y, j) => c.lineTo((j / 80) * w, y));
        c.lineTo(w, h);
        c.fill();
        banks.forEach((b) => {
          if (b.layer !== i && !(i === 3 && b.layer === 4)) return;
          const x = mod(b.x + t * b.v, w + b.r * 2) - b.r;
          c.save();
          c.translate(x, b.y + sin(t * 0.2 + b.ph) * 8);
          c.scale(1, 0.3);
          glow(c, 0, 0, b.r, fog, ink.dark ? 0.07 : 0.6);
          c.restore();
        });
      });
    };
  },
};

const automato: Scene = {
  res: 1.5,
  make(w, h) {
    const M = max(5.5, min(10, min(w, h * 1.5) / 110)); // tamanho de um dente
    const gear = (n: number) => {
      const r = (n * M) / 2;
      const p = new Path2D();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const d = TAU / n;
        [[-0.29, r - M * 0.62], [-0.13, r + M * 0.5], [0.13, r + M * 0.5], [0.29, r - M * 0.62]].forEach(([o, q], j) => (i || j ? p.lineTo(cos(a + o * d) * q, sin(a + o * d) * q) : p.moveTo(cos(a + o * d) * q, sin(a + o * d) * q)));
      }
      p.closePath();
      const hub = r * 0.24;
      p.moveTo(hub, 0);
      p.arc(0, 0, hub, 0, TAU);
      const arms = n > 22 ? 6 : n > 13 ? 5 : 0;
      for (let i = 0; i < arms; i++) {
        const a = (i / arms) * TAU + 0.13;
        const b = ((i + 1) / arms) * TAU - 0.13;
        p.moveTo(cos(a) * r * 0.78, sin(a) * r * 0.78);
        p.arc(0, 0, r * 0.78, a, b);
        p.arc(0, 0, r * 0.4, b - 0.09, a + 0.09, true);
        p.closePath();
      }
      return p;
    };
    const all: { n: number; x: number; y: number; from: number; at: number; path: Path2D }[] = [];
    // Cada engrenagem encosta na de índice `from`, no ângulo `deg`.
    const add = (n: number, from: number, deg: number, x = 0, y = 0) => {
      const at = (deg * Math.PI) / 180;
      const o = all[from];
      const d = o ? ((o.n + n) * M) / 2 : 0;
      return all.push({ n, from, at, x: o ? o.x + cos(at) * d : x, y: o ? o.y + sin(at) * d : y, path: gear(n) }) - 1;
    };
    const a = add(36, -1, 0, w * 0.985, h * 0.3);
    const b = add(15, a, 118);
    const c1 = add(24, b, 62);
    add(11, c1, 138);
    add(13, a, 232);
    const z = add(30, -1, 0, w * 0.01, h * 0.8);
    const y = add(14, z, -62);
    add(21, y, -112);
    add(10, z, -8);
    return (c, t, ink) => {
      const spin: number[] = [];
      all.forEach((g, i) => {
        const o = all[g.from];
        // Os dentes de uma caem nos vãos da outra.
        spin[i] = o ? g.at + Math.PI + Math.PI / g.n + (g.at - spin[g.from]) * (o.n / g.n) : t * 0.11;
        c.save();
        c.translate(g.x, g.y);
        c.rotate(spin[i]);
        c.fillStyle = rgba(i % 3 === 1 ? ink.a : ink.p, 0.13 * ink.k);
        c.strokeStyle = rgba(i % 3 === 1 ? ink.a : ink.p, 0.4 * ink.k);
        c.lineWidth = 1.2;
        c.fill(g.path, "evenodd");
        c.stroke(g.path);
        c.restore();
      });
    };
  },
};

export const SCENES: Record<string, Scene> = { aurora, vagalumes, tempestade, cosmos, petalas, eter, abissal, circulo, nevoa, automato };

/**
 * Liga uma cena a um canvas e devolve quem a desliga. `still` desenha um quadro só.
 * `zoom` < 1 encolhe a cena (prévias). Para sozinha com a página oculta.
 */
export function runScene(canvas: HTMLCanvasElement, id: string, colors: SceneColors, { still = false, zoom = 1, fps = 30 } = {}) {
  const scene = SCENES[id];
  const c = canvas.getContext("2d");
  if (!scene || !c) return () => {};
  const p = vivid(hex(colors.primary), colors.dark ? 2 : 1.15);
  const ink: Ink = { p, a: turn(p, 42), z: turn(p, -42), f: hex(colors.foreground), k: colors.dark ? 1 : 0.85, dark: colors.dark };
  let draw: Draw | null = null;
  let scale = 1;
  let quality = 1;
  let frame = 0;
  let last = 0;
  let cost = 0;
  const size = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    scale = min(scene.res, scene.res < 1 ? scene.res : min(scene.res, window.devicePixelRatio || 1)) * quality;
    canvas.width = max(1, round(w * scale));
    canvas.height = max(1, round(h * scale));
    draw = scene.make(w / zoom, h / zoom);
    paint();
  };
  const paint = () => {
    if (!draw) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(scale * zoom, 0, 0, scale * zoom, 0, 0);
    draw(c, still ? 40 : performance.now() / 1000 + 40, ink);
  };
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (now - last < 1000 / fps - 4) return;
    last = now;
    const start = performance.now();
    paint();
    cost = cost * 0.95 + (performance.now() - start) * 0.05;
    // Aparelho lento: metade da resolução e menos quadros, uma vez só.
    if (cost > 9 && quality === 1) {
      quality = 0.5;
      fps = min(fps, 20);
      cost = 0;
      size();
    }
  };
  const wake = () => {
    cancelAnimationFrame(frame);
    if (!still && !document.hidden) frame = requestAnimationFrame(loop);
  };
  const watch = new ResizeObserver(size);
  watch.observe(canvas);
  size();
  wake();
  document.addEventListener("visibilitychange", wake);
  return () => {
    cancelAnimationFrame(frame);
    watch.disconnect();
    document.removeEventListener("visibilitychange", wake);
  };
}
