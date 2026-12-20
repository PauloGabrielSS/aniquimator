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
/** O que a pessoa está fazendo. Nas prévias e com as animações reduzidas, nada acontece. */
export interface Play {
  x: number;
  y: number;
  /** O mesmo ponteiro, bem mais lento: para o que reage com preguiça. */
  lx: number;
  ly: number;
  /** Presença do ponteiro, de 0 a 1: some aos poucos quando ele para. */
  on: number;
  /** Rolagem da página suavizada, em px, e o embalo dela, de -1 a 1. */
  scroll: number;
  push: number;
  /** Cliques e toques recentes fora de botões e campos. `age` em segundos. */
  taps: { x: number; y: number; age: number; seed: number }[];
}
type Draw = (c: CanvasRenderingContext2D, t: number, ink: Ink, play: Play) => void;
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

/** 1 no ponteiro, caindo a quase 0 à distância `r`. */
const near = (p: Play, x: number, y: number, r: number) => (p.on < 0.01 ? 0 : p.on * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (r * r * 0.4)));
/** Onda que se abre a partir dos cliques: 1 na crista, 0 fora dela. */
const wave = (p: Play, x: number, y: number, speed: number, wide: number) => p.taps.reduce((sum, k) => (k.age > 6 ? sum : sum + Math.exp(-(((hypot(x - k.x, y - k.y) - k.age * speed) / wide) ** 2) - k.age * 0.8)), 0);

const aurora: Scene = {
  res: 0.4,
  make(w, h) {
    const R = dice(11);
    const veils = many(4, (i) => ({ y: h * (0.3 + i * 0.16), amp: h * R(0.11, 0.05), tall: h * R(0.42, 0.28), k: R(1.5, 0.8), v: R(0.11, 0.05) * (i % 2 ? -1 : 1), ph: R(TAU) }));
    // Calcula bem pequeno, ponto a ponto, e amplia em duas etapas: sai liso, sem degraus.
    const cell = 10;
    const sheet = (k: number) => {
      const el = document.createElement("canvas");
      el.width = max(2, round((w / cell) * k));
      el.height = max(2, round((h / cell) * k));
      const g = el.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      return g;
    };
    const low = sheet(1);
    const mid = sheet(3);
    const W = low.canvas.width;
    const H = low.canvas.height;
    const img = low.createImageData(W, H);
    const sum = new Float32Array(W * H * 4); // cor já multiplicada pela opacidade
    return (c, t, ink, play) => {
      sum.fill(0);
      const step = w / W;
      const row = h / H;
      for (let n = 0; n < W; n++) {
        const x = (n + 0.5) * step;
        // O véu sobe e brilha perto do ponteiro; o clique manda uma onda de luz para os lados.
        const reach = near(play, x, play.y, 260);
        const pulse = min(1.4, play.taps.reduce((q, k) => (k.age > 6 ? q : q + Math.exp(-(((abs(x - k.x) - k.age * 330) / 90) ** 2) - k.age * 0.6)), 0));
        const edge = sin((x / w) * Math.PI) * 0.5 + 0.5;
        veils.forEach((v, i) => {
          const color = [ink.p, ink.a, ink.z, ink.p][i];
          const u = (x / w) * TAU * v.k;
          const touch = reach * Math.exp(-(((v.y - play.y) / (h * 0.45)) ** 2));
          const y = v.y + v.amp * (sin(u + t * v.v * 2 + v.ph) + 0.5 * sin(u * 2.3 - t * v.v * 3)) - play.scroll * (0.02 + i * 0.015) - touch * h * 0.05;
          const ray = 0.55 + 0.45 * sin(u * 5 + t * 0.5 + v.ph + 2 * sin(u * 1.7 - t * 0.21)) + touch * 0.5 + pulse * 0.8;
          const tall = v.tall * (0.7 + 0.3 * min(1.4, ray));
          const top = min(0.42, (ink.dark ? 0.28 : 0.2) * ink.k * ray * edge);
          const from = max(0, floor((y - tall) / row));
          const to = min(H - 1, floor((y + tall * 0.24) / row));
          for (let m = from; m <= to; m++) {
            const q = ((m + 0.5) * row - y) / tall; // -1 no alto, 0 na barra do véu
            const rise = q < 0 ? max(0, 1 + q) : max(0, 1 - q / 0.24);
            const a = top * (q < 0 ? rise * rise * rise : rise * rise * (3 - 2 * rise));
            const o = (m * W + n) * 4;
            for (let k = 0; k < 3; k++) sum[o + k] = color[k] * a + sum[o + k] * (1 - a);
            sum[o + 3] = a + sum[o + 3] * (1 - a);
          }
        });
      }
      const d = img.data;
      for (let o = 0; o < sum.length; o += 4) {
        const a = sum[o + 3];
        d[o + 3] = a * 255;
        if (a > 0) for (let k = 0; k < 3; k++) d[o + k] = sum[o + k] / a;
      }
      low.putImageData(img, 0, 0);
      mid.clearRect(0, 0, mid.canvas.width, mid.canvas.height);
      mid.drawImage(low.canvas, 0, 0, mid.canvas.width, mid.canvas.height);
      c.imageSmoothingQuality = "high";
      c.drawImage(mid.canvas, 0, 0, w, h);
    };
  },
};

const vagalumes: Scene = {
  res: 1,
  make(w, h) {
    const R = dice(23);
    const flies = many(perArea(w, h, 24000, 12, 62), () => ({ x: R(w), y: h * R(1, 0.05), ax: R(70, 25), ay: R(45, 15), vx: R(0.28, 0.1), vy: R(0.34, 0.12), ph: R(TAU), beat: R(1.1, 0.5), s: R(2.1, 1.1) }));
    const grass = many(min(260, w / 7), () => ({ x: R(w), tall: R(1, 0.35) ** 2 * min(95, h * 0.14) + 10, lean: R(14, -14), ph: R(TAU) }));
    return (c, t, ink, play) => {
      const light: Rgb = ink.dark ? [255, 214, 120] : [176, 116, 10];
      c.lineCap = "round";
      c.lineWidth = 1.6;
      c.strokeStyle = rgba(ink.p, 0.24 * ink.k);
      c.beginPath();
      grass.forEach((b) => {
        const sway = b.lean + (sin(t * 0.9 + b.x * 0.008) + 0.4 * sin(t * 2.1 + b.ph)) * b.tall * 0.13 + play.push * b.tall * 0.7 + (b.x > play.x ? 1 : -1) * near(play, b.x, h - b.tall * 0.5, 130) * b.tall * 0.55;
        c.moveTo(b.x, h + 2);
        c.quadraticCurveTo(b.x + sway * 0.2, h - b.tall * 0.6, b.x + sway, h - b.tall);
      });
      c.stroke();
      flies.forEach((f, i) => {
        const on = max(0, sin(t * f.beat + f.ph)) ** 2;
        if (on < 0.02) return;
        let x = f.x + f.ax * sin(t * f.vx + f.ph) + 14 * sin(t * 0.9 + f.ph * 3);
        let y = f.y + f.ay * cos(t * f.vy + f.ph * 2);
        const pull = 0.5 * near(play, x, y, 240); // chegam mais perto do ponteiro
        x += (play.x - x) * pull;
        y += (play.y - y) * pull;
        const color = i % 4 ? light : ink.p;
        glow(c, x, y, f.s * 11, color, 0.42 * on * ink.k);
        c.fillStyle = rgba(color, 0.85 * on);
        c.beginPath();
        disc(c, x, y, f.s);
        c.fill();
      });
      // Cada clique solta um punhado deles.
      play.taps.forEach((k) => {
        if (k.age > 5) return;
        const L = dice(k.seed);
        for (let i = 0; i < 11; i++) {
          const a = L(TAU);
          const far = L(120, 40) * (1 - Math.exp(-k.age * 1.6));
          const x = k.x + cos(a) * far + 8 * sin(k.age * 2 + a * 5);
          const y = k.y + sin(a) * far * 0.8 - k.age * L(26, 9);
          const on = min(1, k.age * 5) * (1 - k.age / 5) * (0.65 + 0.35 * sin(k.age * 5 + a * 7));
          glow(c, x, y, 20, light, 0.45 * on * ink.k);
          c.fillStyle = rgba(light, 0.9 * on);
          c.beginPath();
          disc(c, x, y, 1.7);
          c.fill();
        }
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
    const bolt = (c: CanvasRenderingContext2D, L: (a?: number, b?: number) => number, x: number, y: number, toX: number, toY: number) => {
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(x, y);
      while (y < toY) {
        const px = x;
        const py = y;
        y = min(toY, y + L(44, 18));
        x = toX + (x - toX) * 0.82 + (y < toY ? L(30, -30) : 0);
        if (y >= toY) x = toX;
        c.lineTo(x, y);
        if (L() > 0.72) {
          c.moveTo(px, py);
          c.lineTo(px + L(60, -60), py + L(80, 30));
          c.moveTo(x, y);
        }
      }
      c.stroke();
    };
    const fade = (s: number) => (s < 0 ? 0 : min(1, s / 0.25) * Math.exp(-max(0, s - 0.25) * 1.9));
    return (c, t, ink, play) => {
      const n = floor(t / EVERY);
      const L = dice(n * 97 + 5);
      const since = t - n * EVERY - L(6, 2);
      // Um clarão por vez, que acende e apaga devagar: nada de piscar.
      const flash = fade(since);
      if (flash > 0.01) {
        const x0 = w * L(0.9, 0.1);
        glow(c, x0, 0, max(w, h) * 0.6, ink.p, 0.2 * flash * ink.k);
        c.strokeStyle = rgba(ink.dark ? [255, 255, 255] : ink.p, 0.4 * flash);
        c.lineWidth = 1.6;
        bolt(c, L, x0, 0, x0 + L(160, -160), h * 0.5);
      }
      // O clique chama um raio. Só um a cada 1,5 s, para não virar pisca-pisca.
      play.taps.forEach((k, i) => {
        const before = play.taps[i - 1];
        const f = fade(k.age);
        if (f < 0.01 || (before && before.age - k.age < 1.5)) return;
        const B = dice(k.seed);
        glow(c, k.x, k.y, 190, ink.p, 0.22 * f * ink.k);
        c.strokeStyle = rgba(ink.dark ? [255, 255, 255] : ink.p, 0.6 * f);
        c.lineWidth = 1.8;
        bolt(c, B, k.x + B(220, -220), 0, k.x, k.y);
      });
      const lean = 0.2 + play.push * 0.7; // a rolagem inclina a chuva
      c.lineCap = "round";
      layers.forEach((drops, i) => {
        c.strokeStyle = rgba(i ? ink.p : ink.f, (i ? 0.34 : 0.14) * ink.k);
        c.lineWidth = i ? 1.4 : 1;
        c.beginPath();
        drops.forEach((d) => {
          const y = mod(d.y + t * d.v, h + 60) - 40;
          const x = d.x - (y - h * 0.5) * lean - h * 0.1;
          c.moveTo(x, y);
          c.lineTo(x - d.len * lean, y + d.len);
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
    return (c, t, ink, play) => {
      glow(c, X, Y, far * 0.36, ink.p, 0.2 * ink.k);
      glow(c, w * 0.12, h * 0.85, far * 0.3, ink.a, 0.11 * ink.k);
      stars.forEach((s) => {
        const a = s.a + t * 0.011 + play.scroll * 0.00055; // a rolagem gira a galáxia
        let x = X + cos(a) * s.r;
        let y = Y + sin(a) * s.r * 0.62;
        const bend = near(play, x, y, 130); // o ponteiro pesa como um astro
        x += (x - play.x) * bend * 0.45;
        y += (y - play.y) * bend * 0.45;
        if (x < -3 || y < -3 || x > w + 3 || y > h + 3) return;
        const on = 0.5 + 0.5 * sin(t * 1.1 + s.ph);
        c.fillStyle = rgba(s.tint === 0 ? ink.a : s.tint < 3 ? ink.p : ink.f, (0.28 + 0.5 * on) * ink.k);
        c.beginPath();
        disc(c, x, y, s.s * (0.85 + 0.3 * on));
        c.fill();
      });
      const n = floor(t / 7);
      const L = dice(n * 31 + 9);
      const shoot = (u: number, x0: number, y0: number) => {
        if (u <= 0 || u >= 1) return;
        const x = x0 - u * w * 0.3;
        const y = y0 + u * w * 0.13;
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
      };
      shoot((t - n * 7 - L(4)) / 1.1, w * L(0.9, 0.2), h * L(0.45, 0.02));
      // O clique vira estrela: um brilho no ponto e uma cadente saindo dele.
      play.taps.forEach((k) => {
        if (k.age > 2.2) return;
        glow(c, k.x, k.y, 14 + 46 * min(1, k.age * 2), ink.a, 0.5 * (1 - k.age / 2.2) * ink.k);
        shoot(k.age / 1.1, k.x, k.y);
      });
    };
  },
};

/** Pétala com a ponta entalhada, como a de cerejeira. */
function petal(c: CanvasRenderingContext2D, x: number, y: number, s: number, angle: number, flat: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(1, flat);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-s, 0);
  c.bezierCurveTo(-s * 0.5, -s * 0.95, s * 0.7, -s * 0.85, s, -s * 0.22);
  c.lineTo(s * 0.72, 0);
  c.lineTo(s, s * 0.22);
  c.bezierCurveTo(s * 0.7, s * 0.85, -s * 0.5, s * 0.95, -s, 0);
  c.fill();
  c.restore();
}

const petalas: Scene = {
  res: 1,
  make(w, h) {
    const R = dice(71);
    const all = many(perArea(w, h, 27000, 12, 52), (i) => ({ x: R(w * 1.2), y: R(h + 60), s: R(9, 4.5), v: R(30, 14), sway: R(48, 18), f: R(0.75, 0.35), ph: R(TAU), spin: R(0.7, -0.7), tint: i % 3 }));
    return (c, t, ink, play) => {
      const wind = 24 * sin(t * 0.23) + 12 * sin(t * 0.61);
      all.forEach((p) => {
        let y = mod(p.y + t * p.v - play.scroll * (0.05 + p.s * 0.02), h + 60) - 30;
        let x = mod(p.x + t * 7 + wind + p.sway * sin(t * p.f + p.ph), w + 60) - 30;
        // O ponteiro afasta as pétalas, como um sopro.
        const gone = near(play, x, y, 150);
        const far = max(12, hypot(x - play.x, y - play.y));
        x += ((x - play.x) / far) * gone * 85;
        y += ((y - play.y) / far) * gone * 85;
        petal(c, x, y, p.s, p.ph + t * p.spin + 0.5 * sin(t * p.f * 1.7), 0.3 + 0.7 * abs(cos(t * p.f * 1.3 + p.ph)), rgba([ink.p, ink.a, ink.z][p.tint], 0.46 * ink.k));
      });
      // O clique abre uma flor, que se desfaz ao vento.
      play.taps.forEach((k) => {
        if (k.age > 6) return;
        const L = dice(k.seed);
        const turnBy = L(TAU);
        const open = 1 - Math.exp(-k.age * 5);
        const loose = max(0, k.age - 0.9);
        for (let i = 0; i < 10; i++) {
          const a = turnBy + (i / 5) * TAU + (i > 4 ? 0.63 : 0);
          const s = i > 4 ? 8 : 12;
          const d = s * open + loose * L(34, 16);
          petal(c, k.x + cos(a) * d + loose * 16 * sin(loose + i), k.y + sin(a) * d + loose * loose * L(11, 5), s * open, a + loose * L(1.6, -1.6), 0.45 + 0.55 * abs(cos(loose * 1.7 + (loose ? i * loose : 0))), rgba([ink.p, ink.a, ink.z][i % 3], 0.62 * ink.k * min(1, (6 - k.age) / 2)));
        }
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
    const at = (s: (typeof streams)[number], x: number, lane: number, t: number, play: Play) => {
      const u = (x / w) * TAU * s.k;
      const y = s.y + s.amp * (sin(u + t * s.v + s.ph) + 0.4 * sin(u * 2.1 - t * s.v * 1.6));
      // As correntes se abrem em volta do ponteiro, e o clique faz todas vibrarem.
      const open = near(play, x, y, 190);
      const ring = min(1.2, wave(play, x, y, 420, 70));
      return y + lane * (16 + 13 * sin(u * 1.4 + t * 0.17 + s.ph) + open * 46 + ring * 34) + ring * 16 * sin(x * 0.05);
    };
    const step = max(10, w / 70);
    return (c, t, ink, play) => {
      streams.forEach((s) => {
        const color = [ink.p, ink.a, ink.z][s.tint];
        c.lineWidth = 1;
        for (let i = 0; i < LANES; i++) {
          const lane = (i / (LANES - 1)) * 2 - 1;
          c.strokeStyle = rgba(color, (0.25 - 0.12 * abs(lane)) * ink.k);
          c.beginPath();
          for (let x = -step; x <= w + step; x += step) c.lineTo(x, at(s, x, lane, t, play));
          c.stroke();
        }
        s.motes.forEach((m) => {
          const x = mod(m.u + t * m.v * (s.v > 0 ? -1 : 1), 1) * (w + 40) - 20;
          const y = at(s, x, m.lane, t, play);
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
    return (c, t, ink, play) => {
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
        const y = h + 20 - mod(b.y + t * b.v + play.scroll * b.s * 0.05, h + 40);
        const x = b.x + sin(t * 0.8 + b.ph) * 9;
        c.strokeStyle = rgba(ink.p, 0.42 * ink.k);
        c.beginPath();
        disc(c, x, y, b.s);
        c.stroke();
        c.beginPath();
        c.arc(x, y, b.s * 0.62, 3.5, 4.5);
        c.stroke();
      });
      // O clique solta bolhas.
      play.taps.forEach((k) => {
        if (k.age > 5) return;
        const L = dice(k.seed);
        for (let i = 0; i < 13; i++) {
          const age = k.age - i * 0.05;
          if (age < 0) continue;
          const s = L() ** 2 * 10 + 2;
          const x = k.x + L(26, -26) * (1 + age * 0.5) + sin(age * 3 + i) * 7;
          const y = k.y - age * (42 + s * 8 + L(30));
          c.strokeStyle = rgba(ink.p, 0.7 * ink.k * min(1, (5 - k.age) / 1.5));
          c.beginPath();
          disc(c, x, y, s * min(1, age * 5));
          c.stroke();
          c.beginPath();
          c.arc(x, y, s * 0.6 * min(1, age * 5), 3.5, 4.5);
          c.stroke();
        }
      });
      jellies.forEach((j) => {
        const beat = sin(t * j.beat + j.ph);
        const span = h + j.s * 6;
        let y = h + j.s * 2 - mod(j.y + t * j.v + beat * 5 + play.scroll * 0.12, span);
        let x = j.x + sin(t * 0.21 + j.ph) * j.s * 0.6;
        // Perto do ponteiro, a água-viva só se afasta um pouco, sem pressa. Dividir por
        // (distância + folga) evita o salto de um lado para o outro quando ele passa por cima.
        const gap = hypot(x - play.lx, y - play.ly);
        const shy = play.on * Math.exp(-((gap / 230) ** 2));
        x += ((x - play.lx) / (gap + 70)) * shy * 46;
        y += ((y - play.ly) / (gap + 70)) * shy * 34;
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
    return (c, time, ink, play) => {
      const t = time + play.scroll * 0.022; // a rolagem gira os selos
      // O clique conjura um selo, que se abre e se apaga.
      const cast = play.taps.filter((k) => k.age < 4).map((k) => ({ x: k.x, y: k.y, r: big * 0.36 * (1 - Math.exp(-k.age * 3.5)) + 2, dir: k.seed % 2 ? 1 : -1, sides: 4 + (k.seed % 4), runes: 12, force: min(1, (4 - k.age) / 1.6) * 1.5 }));
      [...seals.map((s) => ({ ...s, force: 1 })), ...cast].forEach((s, n) => {
        const breath = (0.8 + 0.2 * sin(time * 0.7 + n * 2)) * s.force;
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
          c.strokeStyle = rgba(ink.p, (0.36 + 0.5 * lit) * ink.k * s.force);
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
    return (c, t, ink, play) => {
      const fog: Rgb = ink.dark ? [205, 214, 224] : [255, 255, 255];
      glow(c, w * 0.78, h * 0.2, min(w, h) * 0.42, ink.p, 0.2 * ink.k);
      if (play.on > 0.01) glow(c, play.x, play.y, 260, ink.dark ? [255, 214, 120] : [230, 160, 40], 0.13 * play.on); // lanterna
      ridges.forEach((ys, i) => {
        c.fillStyle = rgba(ink.p, (0.055 + i * 0.012) * ink.k);
        c.beginPath();
        c.moveTo(0, h);
        // Rolar a página separa as camadas, como numa paisagem vista em movimento.
        const up = min(h * 0.16, play.scroll * 0.05) * (0.25 + i * 0.3);
        ys.forEach((y, j) => c.lineTo((j / 80) * w, y - up));
        c.lineTo(w, h);
        c.fill();
        banks.forEach((b) => {
          if (b.layer !== i && !(i === 3 && b.layer === 4)) return;
          let x = mod(b.x + t * b.v, w + b.r * 2) - b.r;
          const clear = min(0.85, near(play, x, b.y, b.r * 0.9) + wave(play, x, b.y, 300, 160)); // a névoa se abre
          x += (x > play.x ? 1 : -1) * clear * b.r * 0.35;
          c.save();
          c.translate(x, b.y + sin(t * 0.2 + b.ph) * 8);
          c.scale(1, 0.3);
          glow(c, 0, 0, b.r, fog, (ink.dark ? 0.07 : 0.6) * (1 - clear));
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
    return (c, t, ink, play) => {
      const spin: number[] = [];
      all.forEach((g, i) => {
        const o = all[g.from];
        // Os dentes de uma caem nos vãos da outra.
        spin[i] = o ? g.at + Math.PI + Math.PI / g.n + (g.at - spin[g.from]) * (o.n / g.n) : t * 0.11 + play.scroll * 0.0016; // rolar a página faz a máquina girar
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
      // O clique solta faíscas.
      play.taps.forEach((k) => {
        if (k.age > 1.6) return;
        const L = dice(k.seed);
        const spark: Rgb = ink.dark ? [255, 196, 96] : [190, 110, 10];
        glow(c, k.x, k.y, 60, spark, 0.3 * max(0, 1 - k.age * 2.5));
        c.lineCap = "round";
        c.lineWidth = 1.8;
        for (let i = 0; i < 18; i++) {
          const a = L(TAU);
          const v = L(260, 90);
          const at = (s: number) => [k.x + cos(a) * v * s * (1 - s * 0.25), k.y + sin(a) * v * s * (1 - s * 0.25) + 260 * s * s] as const;
          const tail = at(max(0, k.age - 0.05));
          const head = at(k.age);
          c.strokeStyle = rgba(spark, 0.9 * (1 - k.age / 1.6) ** 1.5);
          c.beginPath();
          c.moveTo(tail[0], tail[1]);
          c.lineTo(head[0], head[1]);
          c.stroke();
        }
      });
    };
  },
};

/** Lanterna de papel. O brilho é sempre quente; o papel segue a paleta. */
function lantern(c: CanvasRenderingContext2D, x: number, y: number, s: number, tilt: number, paper: Rgb, warm: Rgb, a: number, flame: number) {
  glow(c, x, y, s * 2.6, warm, 0.3 * a * flame);
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const shape = new Path2D();
  shape.moveTo(-s * 0.4, s * 0.62);
  shape.bezierCurveTo(-s * 0.66, s * 0.1, -s * 0.74, -s * 0.5, -s * 0.4, -s * 0.72);
  shape.quadraticCurveTo(0, -s * 0.9, s * 0.4, -s * 0.72);
  shape.bezierCurveTo(s * 0.74, -s * 0.5, s * 0.66, s * 0.1, s * 0.4, s * 0.62);
  shape.closePath();
  const g = c.createLinearGradient(0, s * 0.62, 0, -s * 0.85);
  g.addColorStop(0, rgba(warm, 0.8 * a * flame));
  g.addColorStop(0.45, rgba(warm, 0.36 * a));
  g.addColorStop(1, rgba(paper, 0.3 * a));
  c.fillStyle = g;
  c.fill(shape);
  c.strokeStyle = rgba(paper, 0.55 * a);
  c.lineWidth = max(0.8, s * 0.035);
  c.stroke(shape);
  c.beginPath();
  c.moveTo(-s * 0.17, s * 0.62);
  c.quadraticCurveTo(-s * 0.3, -s * 0.2, -s * 0.15, -s * 0.8);
  c.moveTo(s * 0.17, s * 0.62);
  c.quadraticCurveTo(s * 0.3, -s * 0.2, s * 0.15, -s * 0.8);
  c.stroke();
  c.restore();
}

const lanternas: Scene = {
  res: 1.25,
  make(w, h) {
    const R = dice(151);
    const all = many(perArea(w, h, 62000, 9, 34), (i) => {
      const deep = R(1, 0.28); // 1 = perto
      return { x: R(w), y: R(h * 1.3), deep, s: deep * 27, v: 5 + deep * 11, ph: R(TAU), tint: i % 3 };
    }).sort((a, b) => a.deep - b.deep);
    return (c, t, ink, play) => {
      const warm: Rgb = ink.dark ? [255, 178, 84] : [226, 128, 22];
      glow(c, w * 0.5, h * 1.1, max(w, h) * 0.55, warm, 0.1 * ink.k);
      all.forEach((l) => {
        const y = h + 60 - mod(l.y + t * l.v + play.scroll * l.deep * 0.22, h * 1.3 + 100);
        let x = l.x + sin(t * 0.17 + l.ph) * 34 * l.deep + sin(t * 0.06) * 30;
        const blow = near(play, x, y, 170); // balança com o ponteiro por perto
        x += (x > play.x ? 1 : -1) * blow * 34;
        const tilt = sin(t * 0.5 + l.ph) * 0.07 + (x > play.x ? 1 : -1) * blow * 0.3;
        lantern(c, x, y, l.s, tilt, [ink.p, ink.a, ink.z][l.tint], warm, (0.28 + l.deep * 0.5) * ink.k, 0.85 + 0.15 * sin(t * 2.3 + l.ph * 5));
      });
      // O clique acende uma lanterna e a solta.
      play.taps.forEach((k) => {
        if (k.age > 15) return;
        const rise = k.age < 0.7 ? 0 : (k.age - 0.7) * 34;
        const pop = 1 - Math.exp(-k.age * 5);
        lantern(c, k.x + sin(k.age * 0.6 + k.seed) * min(30, rise * 0.3), k.y - rise, 30 * pop, sin(k.age * 0.8) * 0.08, [ink.p, ink.a, ink.z][k.seed % 3], warm, 0.95 * ink.k * min(1, (15 - k.age) / 4), 0.85 + 0.15 * sin(k.age * 2.6));
      });
    };
  },
};

type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: V3): V3 => {
  const l = hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** Faces de um sólido convexo a partir dos vértices: junta os que ficam no mesmo plano. */
function solid(raw: V3[]) {
  const far = max(...raw.map((v) => hypot(...v)));
  const pts = raw.map((v) => v.map((x) => x / far) as V3);
  const faces: { n: V3; mid: V3; ids: number[] }[] = [];
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      for (let k = j + 1; k < pts.length; k++) {
        let n = unit(cross(sub(pts[j], pts[i]), sub(pts[k], pts[i])));
        let d = dot(n, pts[i]);
        if (d < 0) {
          n = [-n[0], -n[1], -n[2]];
          d = -d;
        }
        if (d < 0.05 || pts.some((p) => dot(n, p) > d + 0.01) || faces.some((f) => dot(f.n, n) > 0.999)) continue;
        const ids = pts.map((_, q) => q).filter((q) => dot(n, pts[q]) > d - 0.01);
        const mid = [0, 1, 2].map((a) => ids.reduce((s, q) => s + pts[q][a], 0) / ids.length) as V3;
        const u = unit(sub(pts[ids[0]], mid));
        const v = cross(n, u);
        const angle = (q: number) => Math.atan2(dot(sub(pts[q], mid), v), dot(sub(pts[q], mid), u));
        faces.push({ n, mid, ids: ids.sort((a, b) => angle(a) - angle(b)) });
      }
  return { pts, faces };
}
const PHI = (1 + Math.sqrt(5)) / 2;
const signs = [-1, 1];
/** d4, d6, d8, d10, d12 e d20. */
const SOLIDS = (): ReturnType<typeof solid>[] => [
  solid([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]),
  solid(signs.flatMap((x) => signs.flatMap((y) => signs.map((z): V3 => [x, y, z])))),
  solid(signs.flatMap((s): V3[] => [[s, 0, 0], [0, s, 0], [0, 0, s]])),
  solid([...many(10, (i): V3 => [cos((i * Math.PI) / 5), sin((i * Math.PI) / 5), i % 2 ? 0.105573 : -0.105573]), [0, 0, 1], [0, 0, -1]]),
  solid([...signs.flatMap((x) => signs.flatMap((y) => signs.map((z): V3 => [x, y, z]))), ...signs.flatMap((a) => signs.flatMap((b): V3[] => [[0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [a * PHI, 0, b / PHI]]))]),
  solid(signs.flatMap((a) => signs.flatMap((b): V3[] => [[0, a, b * PHI], [a, b * PHI, 0], [a * PHI, 0, b]]))),
];

const dados: Scene = {
  res: 1.5,
  make(w, h) {
    const R = dice(173);
    const shapes = SOLIDS();
    const size = max(24, min(50, min(w, h) * 0.055));
    const n = round(perArea(w, h, 74000, 8, 26));
    const spots: { x: number; y: number }[] = [];
    const all = many(n, (i) => {
      const deep = R(1, 0.45);
      // A maioria fica nas laterais, que é onde o fundo aparece.
      // Tenta lugares até achar um sem outro dado em cima.
      let at = { x: 0, y: 0 };
      for (let q = 0; q < 30; q++) {
        at = { x: w * (i % 4 === 3 ? R(0.75, 0.25) : i % 2 ? R(0.2) : R(1, 0.8)), y: R(h + 140) - 70 };
        if (!spots.some((o) => hypot(o.x - at.x, o.y - at.y) < size * 2.7)) break;
      }
      spots.push(at);
      return { ...at, deep, s: size * deep * (i % 6 === 0 ? 0.85 : 1), kind: i % 6, a: R(TAU), b: R(TAU), va: R(0.26, 0.1) * (i % 2 ? -1 : 1), vb: R(0.2, 0.07), ph: R(TAU), tint: i % 3 };
    }).sort((a, b) => a.deep - b.deep);
    return (c, t, ink, play) => {
      all.forEach((d) => {
        let x = d.x + sin(t * 0.13 + d.ph) * 22;
        let y = mod(d.y + sin(t * 0.17 + d.ph * 2) * 18 - play.scroll * d.deep * 0.16 + 70, h + 140) - 70;
        // O clique rola os dados por perto: pulam, giram e voltam ao lugar.
        let roll = 0;
        play.taps.forEach((k) => {
          const gap = hypot(x - k.x, y - k.y);
          const force = max(0, 1 - gap / 420);
          const age = k.age - gap / 1400;
          if (!force || age < 0 || age > 2.4) return;
          roll += TAU * 2 * (1 - (1 - age / 2.4) ** 3);
          const hop = sin(min(1, age / 1.1) * Math.PI) + 0.25 * max(0, sin((age - 1.1) * 4.8)) * (age < 1.75 ? 1 : 0);
          y -= hop * 110 * force;
          x += ((x - k.x) / max(30, gap)) * hop * 40 * force;
        });
        const lit = near(play, x, y, 170);
        const A = d.a + t * d.va + play.scroll * 0.0012 * d.deep + roll;
        const B = d.b + t * d.vb + roll * 0.5;
        const [ca, sa, cb, sb] = [cos(A), sin(A), cos(B), sin(B)];
        const spin = (v: V3): V3 => {
          const y1 = v[1] * ca - v[2] * sa;
          const z1 = v[1] * sa + v[2] * ca;
          return [v[0] * cb + z1 * sb, y1, z1 * cb - v[0] * sb];
        };
        const { pts, faces } = shapes[d.kind];
        const p = pts.map(spin);
        const color = [ink.p, ink.a, ink.z][d.tint];
        const a = (0.4 + 0.6 * d.deep) * ink.k;
        c.lineJoin = "round";
        faces.map((f, i) => ({ f, i, n: spin(f.n) })).sort((q, r) => q.n[2] - r.n[2]).forEach(({ f, i, n }) => {
          c.beginPath();
          f.ids.forEach((q) => c.lineTo(x + p[q][0] * d.s, y + p[q][1] * d.s));
          c.closePath();
          if (n[2] <= 0) {
            c.strokeStyle = rgba(color, 0.1 * a);
            c.lineWidth = 1;
            return c.stroke();
          }
          const shade = 0.5 + 0.5 * dot(n, [-0.45, -0.65, 0.61]);
          c.fillStyle = rgba(color, (0.07 + 0.17 * shade + 0.14 * lit) * a);
          c.fill();
          c.strokeStyle = rgba(color, (0.42 + 0.35 * lit) * a);
          c.lineWidth = 1.2;
          c.stroke();
          if (n[2] < 0.35 || d.s < 20) return;
          // O número fica colado na face e gira com ela.
          const m = spin(f.mid);
          const u = unit(sub(p[f.ids[0]], m));
          let v = cross(n, u);
          if (u[0] * v[1] - u[1] * v[0] < 0) v = [-v[0], -v[1], -v[2]];
          c.save();
          c.translate(x + m[0] * d.s, y + m[1] * d.s);
          c.transform(v[0], v[1], -u[0], -u[1], 0, 0);
          c.fillStyle = rgba(color, (0.55 + 0.35 * lit) * a * n[2]);
          c.font = `700 ${d.s * [0.5, 0.75, 0.48, 0.42, 0.46, 0.3][d.kind]}px Antonio, Inter, sans-serif`;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(String(i + 1), 0, 0);
          c.restore();
        });
      });
    };
  },
};

const mixRgb = (a: Rgb, b: Rgb, k: number): Rgb => a.map((v, i) => round(v + (b[i] - v) * k)) as Rgb;

/** Dragão oriental: o corpo segue, com atraso, o caminho que a cabeça já fez. */
const dragao: Scene = {
  res: 1.4,
  make(w, h) {
    const R = dice(211);
    const size = max(9, min(21, min(w, h * 1.4) * 0.02)); // meia largura do corpo
    const clouds = many(perArea(w, h, 120000, 5, 14), (i) => ({ x: R(w), y: h * R(1, 0.05), s: size * R(3.4, 1.7), v: R(9, 3) * (i % 2 ? 1 : 0.6), flip: i % 2 ? 1 : -1 }));
    const beasts = [
      { k: 0.5, n: 46, speed: 0.045, ph: 2.6, a: 0.45, tint: 1 },
      { k: 1, n: 64, speed: 0.06, ph: 0, a: 1, tint: 0 },
    ];
    type P = { x: number; y: number };
    const path = (u: number, ph: number): P => ({
      x: w * (0.5 + 0.47 * sin(u * 1.7 + ph) + 0.05 * sin(u * 4.1 + ph)),
      y: h * (0.48 + 0.32 * sin(u * 2.3 + ph * 1.7 + 0.8) + 0.1 * cos(u * 3.7 + ph)),
    });
    // Nuvem em espiral, como nas gravuras.
    const curl = new Path2D("M-1.45 .15C-1.75.25-1.75.45-1.4.45H1.35C1.9 .45 1.95-.3 1.4-.32 1.36-.8.72-.95.48-.55.3-1.2-.62-1.2-.72-.5-1.25-.75-1.7-.2-1.45.15M-.72-.5C-.8-.1-.3.1-.12-.2M.48-.55C.2-.35.4 0 .68-.12");
    // Cabeça de perfil, olhando para a direita; a nuca fica em 0,0.
    const horn = new Path2D("M.35-.72C-.1-1.15-.85-1.4-2-1.2-1.3-1.1-.6-.85-.12-.5ZM-.75-1.24C-.95-1.65-1.35-1.9-1.85-1.95-1.5-1.7-1.3-1.45-1.2-1.22Z");
    const ear = new Path2D("M-.05-.35C-.5-.6-.95-.55-1.3-.3-.9-.2-.45-.05-.1 0Z");
    const mane = new Path2D("M.3-.75C-.6-1-1.5-.8-2.5-.95-1.9-.65-1.5-.5-1.3-.35-1.9-.35-2.4-.2-3-.2-2.3.1-1.8.15-1.4.2-1.8.35-2.2.6-2.5.95-1.7.75-1.1.75-.6.95-.2.6.2.2.3-.75Z");
    const upper = new Path2D("M-.35-.35C-.1-.75.3-.85.75-.7 1-.95 1.2-.75 1.25-.5 1.6-.42 1.95-.45 2.2-.62 2.6-.75 2.85-.4 2.7-.1 2.6.1 2.3.12 1.95.14 1.5.2 1.2.3.85.42.4.6-.2.5-.4.2Z");
    const jaw = new Path2D("M.3.35C.7.5 1.1.42 1.5.4 1.9.4 2.2.42 2.35.35 2.45.65 2 .85 1.4.85.9 1 .4 1.05-.1.75Z");
    const teeth = new Path2D("M2.3.12L2.2.38 2.05.14ZM1.85.15L1.76.34 1.65.18Z");
    return (c, t, ink, play) => {
      c.lineJoin = "round";
      c.lineCap = "round";
      clouds.forEach((o) => {
        c.save();
        c.translate(mod(o.x + t * o.v, w + o.s * 4) - o.s * 2, o.y - play.scroll * 0.04);
        c.scale(o.s * o.flip, o.s);
        c.lineWidth = 1.2 / o.s;
        c.strokeStyle = rgba(ink.f, 0.16 * ink.k);
        c.stroke(curl);
        c.restore();
      });
      beasts.forEach((b) => {
        const S = size * b.k;
        const main = b.tint ? ink.a : ink.p;
        const crest = b.tint ? ink.p : ink.z;
        const gold: Rgb = ink.dark ? [255, 214, 130] : [176, 116, 10];
        // Anda para trás no caminho até juntar a distância de cada segmento.
        let u = t * b.speed + b.ph + play.scroll * 0.00012;
        const gap = S * 0.82;
        const pts: P[] = [];
        let last = path(u, b.ph);
        pts.push(last);
        for (let guard = 0; pts.length < b.n && guard < 1400; guard++) {
          u -= 0.0035;
          const q = path(u, b.ph);
          if (hypot(q.x - last.x, q.y - last.y) >= gap) pts.push((last = q));
        }
        // A ondulação do corpo, e o ponteiro puxando da cabeça para a cauda.
        const lean = b.tint ? 0 : 0.5 * play.on * Math.exp(-((pts[0].x - play.lx) ** 2 + (pts[0].y - play.ly) ** 2) / (900 * 900));
        const spine = pts.map((q, i) => {
          const o = pts[min(pts.length - 1, i + 1)];
          const p = pts[max(0, i - 1)];
          const l = hypot(p.x - o.x, p.y - o.y) || 1;
          const sway = sin(i * 0.3 - t * 2.1 + b.ph) * S * min(1.5, 0.15 + i * 0.07);
          const pull = lean * Math.exp(-i / 17);
          return { x: q.x - ((p.y - o.y) / l) * sway + (play.lx - q.x) * pull, y: q.y + ((p.x - o.x) / l) * sway + (play.ly - q.y) * pull };
        });
        const N = spine.length;
        const body = spine.map((q, i) => {
          const o = spine[min(N - 1, i + 1)];
          const p = spine[max(0, i - 1)];
          const l = hypot(p.x - o.x, p.y - o.y) || 1;
          const s = i / (N - 1);
          const r = S * (0.72 + 0.34 * min(1, s * 7)) * max(0.05, 1 - max(0, s - 0.35) / 0.65) ** 0.8;
          return { x: q.x, y: q.y, dx: (p.x - o.x) / l, dy: (p.y - o.y) / l, r };
        });
        // A crista fica para cima: onde o corpo muda de lado, ele rola em vez de saltar.
        const roll = body.map((_, i) => {
          let sum = 0;
          for (let k = -5; k <= 5; k++) sum += body[max(0, min(N - 1, i + k))].dx;
          return Math.tanh((sum / 11) * 5);
        });
        const side = (i: number, at: number, r = body[i].r, back = 0) => {
          const q = body[i];
          return [q.x + q.dy * r * at - q.dx * back, q.y - q.dx * r * at - q.dy * back] as const;
        };
        const on = (i: number, at: number, r?: number, back?: number) => side(i, at * roll[i], r, back);
        const up = Math.tanh(body[0].dx * 8);
        const A = b.a * ink.k;
        const lit = wave(play, body[0].x, body[0].y, 420, 260);
        glow(c, body[0].x, body[0].y, S * 11, main, (0.16 + 0.3 * min(1, lit)) * A);
        // Crina ao longo das costas
        c.fillStyle = rgba(crest, 0.42 * A);
        c.beginPath();
        for (let i = 1; i < N - 3; i += 2) {
          const q = body[i];
          const tip = q.r * (i < 9 ? 2.5 : 1.75) + sin(t * 3 - i * 0.7) * q.r * 0.16;
          const [ax, ay] = on(i, 0.75);
          const [bx, by] = on(i + 2, 0.75);
          const [tx, ty] = on(i, 1, tip, q.r * 1.7);
          c.moveTo(ax, ay);
          c.quadraticCurveTo((ax + tx) / 2 + q.dx * q.r * 0.25, (ay + ty) / 2 + q.dy * q.r * 0.25, tx, ty);
          c.lineTo(bx, by);
        }
        c.fill();
        // Patas
        [0.2, 0.55].forEach((s, j) => [1, -1].forEach((near) => {
          const n = round(s * (N - 1)) + (near > 0 ? 1 : 0);
          const q = body[n];
          const step = sin(t * 1.5 + j * 2 + near);
          const [x0, y0] = on(n, -0.5);
          const kx = x0 - q.dy * S * 1.3 * roll[n] - q.dx * S * (0.7 + step * 0.5);
          const ky = y0 + q.dx * S * 1.3 * roll[n] - q.dy * S * (0.7 + step * 0.5);
          const fx = kx - q.dy * S * 0.7 * roll[n] + q.dx * S * (1.1 + step * 0.3);
          const fy = ky + q.dx * S * 0.7 * roll[n] + q.dy * S * (1.1 + step * 0.3);
          c.strokeStyle = rgba(main, (near > 0 ? 0.5 : 0.28) * A);
          c.lineWidth = S * 0.5;
          c.beginPath();
          c.moveTo(x0, y0);
          c.quadraticCurveTo(kx, ky, fx, fy);
          c.stroke();
          c.lineWidth = max(1, S * 0.15);
          c.beginPath();
          [-0.7, 0, 0.7].forEach((o) => {
            const an = Math.atan2(fy - ky, fx - kx) + o;
            c.moveTo(fx, fy);
            c.lineTo(fx + cos(an) * S * 0.75, fy + sin(an) * S * 0.75);
          });
          c.stroke();
        }));
        // Corpo
        c.beginPath();
        for (let i = 1; i < N; i++) c.lineTo(...side(i, 1));
        for (let i = N - 1; i > 0; i--) c.lineTo(...side(i, -1));
        c.closePath();
        c.fillStyle = rgba(mixRgb(main, ink.dark ? [10, 12, 16] : [255, 255, 255], 0.35), 0.85 * b.a * (ink.dark ? 0.75 : 0.6));
        c.fill();
        c.strokeStyle = rgba(main, 0.6 * A);
        c.lineWidth = 1.3;
        c.stroke();
        // Escamas, e o brilho que corre por elas
        for (let i = 2; i < N - 4; i++) {
          const q = body[i];
          const shine = max(0, sin(i * 0.22 + t * 1.3)) ** 6 * 0.4 + min(0.6, wave(play, q.x, q.y, 420, 110));
          c.strokeStyle = rgba(shine > 0.25 ? gold : main, (0.28 + shine) * A);
          c.lineWidth = 1;
          c.beginPath();
          const [x1, y1] = on(i, 0.9);
          const [x2, y2] = on(i, -0.35);
          c.moveTo(x1, y1);
          c.quadraticCurveTo(...on(i, 0.3, q.r, q.r * 0.9), x2, y2);
          const [x3, y3] = on(i, -0.95);
          c.moveTo(x2, y2);
          c.lineTo(x3, y3);
          c.stroke();
        }
        // Cauda em chama
        const e = body[N - 1];
        c.fillStyle = rgba(crest, 0.42 * A);
        c.beginPath();
        [-0.5, 0, 0.5].forEach((o, i) => {
          const an = Math.atan2(-e.dy, -e.dx) + o + sin(t * 2.4 + i) * 0.16;
          const len = S * (i === 1 ? 3.6 : 2.5);
          c.moveTo(e.x + e.dx * S, e.y + e.dy * S);
          c.quadraticCurveTo(e.x + cos(an - 0.5) * len * 0.6, e.y + sin(an - 0.5) * len * 0.6, e.x + cos(an) * len, e.y + sin(an) * len);
          c.quadraticCurveTo(e.x + cos(an + 0.5) * len * 0.5, e.y + sin(an + 0.5) * len * 0.5, e.x + e.dx * S, e.y + e.dy * S);
        });
        c.fill();
        // Cabeça
        const d = body[0];
        c.save();
        c.translate(d.x, d.y);
        c.rotate(Math.atan2(d.dy, d.dx));
        c.scale(S * 1.45, S * 1.45 * up);
        const skin = rgba(mixRgb(main, ink.dark ? [10, 12, 16] : [255, 255, 255], 0.3), b.a < 1 ? 0.6 : 0.97);
        const thin = 1.3 / (S * 1.45);
        c.lineWidth = thin;
        c.save();
        c.rotate(sin(t * 1.7 + b.ph) * 0.05);
        c.fillStyle = rgba(mixRgb(crest, ink.dark ? [10, 12, 16] : [255, 255, 255], 0.35), b.a < 1 ? 0.5 : 0.9);
        c.strokeStyle = rgba(crest, 0.7 * A);
        c.fill(mane);
        c.stroke(mane);
        c.restore();
        c.strokeStyle = rgba(gold, 0.8 * A);
        c.fillStyle = rgba(gold, 0.5 * A);
        c.fill(horn);
        c.stroke(horn);
        c.fillStyle = skin;
        c.strokeStyle = rgba(main, 0.9 * A);
        c.save();
        c.rotate(0.05 + 0.05 * sin(t * 1.1));
        c.fill(jaw);
        c.stroke(jaw);
        c.restore();
        c.fill(upper);
        c.stroke(upper);
        c.fill(ear);
        c.stroke(ear);
        c.fillStyle = rgba(ink.dark ? [245, 240, 225] : [120, 96, 60], 0.85 * b.a);
        c.fill(teeth);
        c.fillStyle = rgba(gold, b.a);
        c.beginPath();
        c.ellipse(0.98, -0.42, 0.2, 0.13, 0.25, 0, TAU);
        c.fill();
        c.strokeStyle = rgba(main, 0.9 * A);
        c.beginPath();
        c.moveTo(0.62, -0.5);
        c.quadraticCurveTo(0.95, -0.78, 1.28, -0.5);
        c.moveTo(2.42, -0.42);
        c.arc(2.42, -0.36, 0.06, -1.5, 3);
        c.stroke();
        // Bigodes, soltos para trás
        c.strokeStyle = rgba(gold, 0.65 * A);
        c.lineWidth = thin * 1.2;
        c.beginPath();
        [0, 1].forEach((i) => {
          const s = sin(t * 1.9 + i * 1.3);
          c.moveTo(2.45, -0.15 + i * 0.15);
          c.bezierCurveTo(3.1, 0.5 + i * 0.4 + s * 0.2, 1.4, 1.5 + i * 0.5 - s * 0.35, -0.4 - i * 0.8, 1.3 + i * 0.7 + s * 0.45);
        });
        c.stroke();
        c.restore();
      });
      // O clique acende uma pérola.
      play.taps.forEach((k) => {
        if (k.age > 6) return;
        const a = min(1, k.age * 4) * (1 - k.age / 6);
        const y = k.y - k.age * 5;
        const r = 9 * (1 - Math.exp(-k.age * 6));
        const pearl: Rgb = ink.dark ? [255, 240, 205] : [190, 130, 30];
        glow(c, k.x, y, 70, pearl, 0.5 * a * ink.k);
        c.fillStyle = rgba(pearl, 0.85 * a);
        c.beginPath();
        disc(c, k.x, y, r);
        c.fill();
        c.lineWidth = 1.4;
        c.strokeStyle = rgba(ink.p, 0.55 * a);
        c.beginPath();
        for (let i = 0; i < 3; i++) {
          const s = t * 1.2 + (i / 3) * TAU;
          c.moveTo(k.x + cos(s) * 16, y + sin(s) * 16);
          c.quadraticCurveTo(k.x + cos(s + 0.5) * 25, y + sin(s + 0.5) * 25, k.x + cos(s + 1.1) * 19, y + sin(s + 1.1) * 19);
        }
        c.stroke();
      });
    };
  },
};

/** Forja: lago de lava, quedas de fogo entre as rochas e brasas subindo. */
const forja: Scene = {
  res: 1,
  make(w, h) {
    const R = dice(227);
    const embers = many(perArea(w, h, 15000, 24, 110), () => ({ x: R(w), y: R(1), v: R(0.085, 0.03), s: R(2.1, 0.7), sway: R(44, 12), ph: R(TAU), hot: R() }));
    const level = h * 0.9;
    const bubbles = many(max(4, w / 150), () => ({ x: R(w), every: R(5, 2.6), ph: R(8), r: R(13, 6) }));
    // Colunas de basalto, mais altas nas bordas; algumas derramam lava.
    const wide = max(20, min(46, w / 40));
    const reach = min(w * 0.24, 660);
    const columns = [0, 1].flatMap((front) =>
      [-1, 1].flatMap((side) =>
        many(reach / wide + 1, (i) => {
          const s = (i * wide) / reach; // 0 na borda, 1 no centro
          const tall = h * (front ? 0.42 : 0.82) * max(0.06, max(0, 1 - s) ** 1.35 + R(0.12, -0.12));
          const x = (i + (front ? 0 : 0.5)) * wide;
          return { x: side < 0 ? x : w - x, y: level - tall, r: wide * 0.5, front, pour: !front && i > 0 && tall > h * 0.16 && i % 3 === (side < 0 ? 1 : 2), ph: R(TAU), crack: R() };
        })
      )
    ).sort((a, b) => a.front - b.front || a.y - b.y);
    return (c, t, ink, play) => {
      const hot: Rgb = ink.dark ? [255, 176, 72] : [226, 112, 14];
      const red: Rgb = ink.dark ? [238, 78, 34] : [208, 62, 22];
      const rock = ink.dark ? mixRgb(ink.p, [20, 18, 21], 0.86) : mixRgb(ink.p, [214, 212, 208], 0.72);
      const beat = 0.85 + 0.15 * sin(t * 0.7);
      glow(c, w * 0.5, h * 1.05, max(w * 0.62, h * 0.7), red, 0.3 * ink.k * beat);
      columns.forEach((q) => {
        const { x, y, r } = q;
        const lip = r * 0.36; // topo em hexágono achatado
        c.fillStyle = rgba(q.front ? rock : mixRgb(rock, ink.dark ? [0, 0, 0] : [255, 255, 255], 0.3), ink.dark ? 0.92 : 0.7);
        c.beginPath();
        c.moveTo(x - r, y);
        c.lineTo(x - r * 0.5, y + lip);
        c.lineTo(x + r * 0.5, y + lip);
        c.lineTo(x + r, y);
        c.lineTo(x + r, level + 8);
        c.lineTo(x - r, level + 8);
        c.fill();
        c.fillStyle = rgba(mixRgb(rock, ink.dark ? ink.p : [255, 255, 255], ink.dark ? 0.16 : 0.5), ink.dark ? 0.95 : 0.8);
        c.strokeStyle = rgba(q.pour ? hot : ink.p, (q.pour ? 0.7 : 0.2) * ink.k);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x - r, y);
        c.lineTo(x - r * 0.5, y - lip);
        c.lineTo(x + r * 0.5, y - lip);
        c.lineTo(x + r, y);
        c.lineTo(x + r * 0.5, y + lip);
        c.lineTo(x - r * 0.5, y + lip);
        c.closePath();
        c.fill();
        c.stroke();
        // Arestas, e o calor do lago subindo pelas frestas
        const g = c.createLinearGradient(0, y, 0, level);
        g.addColorStop(0, rgba(ink.p, 0.12 * ink.k));
        g.addColorStop(0.55, rgba(red, 0.12 * ink.k));
        g.addColorStop(1, rgba(hot, (0.45 + 0.25 * sin(t * 0.8 + q.ph)) * ink.k));
        c.strokeStyle = g;
        c.beginPath();
        c.moveTo(x - r, y);
        c.lineTo(x - r, level);
        c.moveTo(x - r * 0.5, y + lip);
        c.lineTo(x - r * 0.5, level);
        c.moveTo(x + r * 0.5, y + lip);
        c.lineTo(x + r * 0.5, level);
        c.stroke();
        if (!q.pour) return;
        // Lava escorrendo do topo
        glow(c, x, level, r * 5, hot, 0.3 * ink.k * beat);
        const half = r * 0.42;
        const f = c.createLinearGradient(0, y, 0, level);
        f.addColorStop(0, rgba(hot, 0.95 * ink.k));
        f.addColorStop(0.5, rgba(mixRgb(red, hot, 0.35), 0.8 * ink.k));
        f.addColorStop(1, rgba(hot, 0.9 * ink.k));
        c.fillStyle = f;
        c.beginPath();
        c.ellipse(x, y, r * 0.5, lip * 0.5, 0, 0, TAU);
        c.fill();
        c.beginPath();
        const edge = (i: number, side: number) => c.lineTo(x + side * half * (0.82 + 0.18 * sin(i * 1.1 - t * 2.6 + q.ph + side)) * (1 + i / 60), y + ((level + 6 - y) * i) / 20);
        for (let i = 0; i <= 20; i++) edge(i, -1);
        for (let i = 20; i >= 0; i--) edge(i, 1);
        c.fill();
        c.lineCap = "round";
        c.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const s = mod(i / 6 + t * (0.15 + (i % 3) * 0.05) + q.crack, 1);
          const fy = y + (level - y) * s;
          c.strokeStyle = rgba([255, 238, 190], 0.6 * ink.k * sin(s * Math.PI));
          c.beginPath();
          c.moveTo(x + half * 0.55 * sin(i * 2.4), fy);
          c.lineTo(x + half * 0.55 * sin(i * 2.4), min(level, fy + 12 + 34 * s));
          c.stroke();
        }
      });
      // O lago: três ondas, da mais escura à mais quente. O clique levanta a superfície.
      const surge = (x: number) => play.taps.reduce((q, k) => (k.age > 4 ? q : q + sin(min(8, max(0, k.age * 2.6 - abs(x - k.x) / 130)) * 2.2) * Math.exp(-k.age * 1.1 - abs(x - k.x) / 260) * 20), 0);
      const top = (x: number, i: number) => level + i * h * 0.024 + sin(x * (0.009 + i * 0.002) + t * (0.5 + i * 0.2) + i * 2) * 6 + sin(x * 0.023 - t * 0.8 + i) * 3 - surge(x) - 10 * near(play, x, level, 170);
      [red, mixRgb(red, hot, 0.5), hot].forEach((color, i) => {
        const g = c.createLinearGradient(0, level - 12, 0, h);
        g.addColorStop(0, rgba(color, (0.34 + i * 0.1) * ink.k * beat));
        g.addColorStop(1, rgba(color, 0.16 * ink.k));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, h);
        for (let x = 0; x <= w + 14; x += 14) c.lineTo(x, top(x, i));
        c.lineTo(w, h);
        c.fill();
        c.strokeStyle = rgba(i === 2 ? [255, 232, 170] : color, 0.5 * ink.k);
        c.lineWidth = i === 2 ? 1.6 : 1;
        c.beginPath();
        for (let x = 0; x <= w + 14; x += 14) c.lineTo(x, top(x, i));
        c.stroke();
      });
      bubbles.forEach((b) => {
        const u = mod(t + b.ph, b.every) / b.every;
        const y = top(b.x, 1);
        c.strokeStyle = rgba(hot, 0.7 * ink.k * (u < 0.7 ? u / 0.7 : 1 - (u - 0.7) / 0.3));
        c.lineWidth = 1.4;
        c.beginPath();
        if (u < 0.7) c.arc(b.x, y, b.r * (u / 0.7), Math.PI, TAU);
        else c.ellipse(b.x, y, b.r * (1 + (u - 0.7) * 4), 2.4, 0, 0, TAU);
        c.stroke();
      });
      embers.forEach((e) => {
        const s = mod(e.y + t * e.v + play.scroll * 0.0002, 1);
        let x = e.x + sin(s * 7 + e.ph + t * 0.3) * e.sway + play.push * 40 * s;
        let y = level - s * level * 1.06;
        const puff = near(play, x, y, 150); // o ponteiro abana as brasas
        x += (x > play.x ? 1 : -1) * puff * 42;
        y -= puff * 22;
        const a = min(1, s * 8) * (1 - s) ** 0.8 * (0.6 + 0.4 * sin(t * 4 + e.ph * 3)) + puff * 0.35;
        const color = e.hot > 0.75 ? ink.p : mixRgb(hot, red, s);
        glow(c, x, y, e.s * 7, color, 0.3 * a * ink.k);
        c.fillStyle = rgba(color, a);
        c.beginPath();
        disc(c, x, y, e.s * (1 - s * 0.4));
        c.fill();
      });
      // O clique faz espirrar lava.
      play.taps.forEach((k) => {
        if (k.age > 2.2) return;
        const L = dice(k.seed);
        glow(c, k.x, k.y, 90, hot, 0.5 * max(0, 1 - k.age * 1.6) * ink.k);
        for (let i = 0; i < 24; i++) {
          const vx = L(190, -190);
          const vy = -L(420, 160);
          const s = k.age;
          const r = L(4.2, 1.4) * (1 - s / 2.2);
          const y = k.y + vy * s + 430 * s * s;
          c.fillStyle = rgba(mixRgb([255, 232, 170], red, min(1, s / 1.3)), 0.95 * (1 - s / 2.2));
          c.beginPath();
          c.ellipse(k.x + vx * s, y, max(0.1, r), max(0.1, r * (1 + min(1, abs(vy + 860 * s) / 500))), Math.atan2(vx, -(vy + 860 * s)), 0, TAU);
          c.fill();
        }
      });
    };
  },
};

const LETTERS = ["M0-5V5M0-4L3.4-1.6M0 .2L3.4 2.6", "M-3-5V5M-3-5L3 1V5", "M-3.4-5L3.4 5M3.4-5L-3.4 5", "M0-5L3.4 0 0 5-3.4 0Z", "M-3 5V-2L0-5 3-2V5", "M0-5V5M-3.4-2L0-5 3.4-2", "M-3-5H3L-3 5H3", "M-2.6-5V5M-2.6-5L2.8-2 -2.6 1 2.8 5"];
/** Grimórios: livros que voam batendo as capas, como aves. */
const grimorios: Scene = {
  res: 1.4,
  make(w, h) {
    const R = dice(241);
    const glyphs = LETTERS.map((d) => new Path2D(d));
    const unitSize = max(20, min(40, min(w, h * 1.3) * 0.042));
    const n = round(perArea(w, h, 105000, 6, 17));
    const books = many(n, (i) => {
      const deep = R(1, 0.38);
      const toRight = i % 3 !== 0;
      return { x: R(w), y: h * ((i + R(0.8, 0.2)) / n), deep, s: unitSize * deep, v: (12 + 20 * deep) * (toRight ? 1 : -1), bob: R(26, 10), ph: R(TAU), beat: R(2.5, 1.7), tint: i % 3 };
    }).sort((a, b) => a.deep - b.deep);
    const motes = many(perArea(w, h, 42000, 10, 40), (i) => ({ x: R(w), y: R(h), v: R(11, 4), g: i % LETTERS.length, s: R(1.5, 0.8), ph: R(TAU), spin: R(0.3, -0.3) }));
    const page = (c: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, turnBy: number, fold: number, paper: Rgb, line: Rgb) => {
      c.save();
      c.translate(x, y);
      c.rotate(turnBy);
      const q = cos(fold); // a folha vira no ar
      c.scale(abs(q) < 0.08 ? 0.08 : q, 1);
      c.fillStyle = rgba(paper, 0.5 * a);
      c.strokeStyle = rgba(line, 0.5 * a);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-s * 0.5, -s * 0.66);
      c.quadraticCurveTo(0, -s * 0.8, s * 0.5, -s * 0.66);
      c.lineTo(s * 0.5, s * 0.66);
      c.quadraticCurveTo(0, s * 0.52, -s * 0.5, s * 0.66);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        c.moveTo(-s * 0.32, -s * 0.36 + i * s * 0.24);
        c.lineTo(s * (i === 3 ? 0.05 : 0.32), -s * 0.36 + i * s * 0.24);
      }
      c.stroke();
      c.restore();
    };
    return (c, t, ink, play) => {
      const paper: Rgb = ink.dark ? [236, 226, 204] : [255, 252, 242];
      const gold: Rgb = ink.dark ? [255, 214, 130] : [160, 104, 12];
      c.lineCap = "round";
      c.lineJoin = "round";
      // Letras soltas, que se acendem perto do ponteiro.
      motes.forEach((m) => {
        const x = m.x + sin(t * 0.3 + m.ph) * 22;
        const y = mod(m.y - t * m.v - play.scroll * 0.08, h + 40) - 20;
        const lit = near(play, x, y, 170) + wave(play, x, y, 300, 90);
        const on = 0.55 + 0.45 * sin(t * 0.9 + m.ph);
        if (lit > 0.05) glow(c, x, y, 26, gold, 0.3 * min(1, lit) * ink.k);
        c.save();
        c.translate(x, y);
        c.rotate(sin(t * 0.4 + m.ph) * 0.3 + t * m.spin * 0.2);
        c.scale(m.s, m.s);
        c.lineWidth = 1.2 / m.s;
        c.strokeStyle = rgba(lit > 0.15 ? gold : ink.p, min(0.95, 0.34 * on * ink.k + lit * 0.8));
        c.stroke(glyphs[m.g]);
        c.restore();
      });
      books.forEach((b) => {
        const s = b.s;
        let x = mod(b.x + t * b.v, w + s * 6) - s * 3;
        let y = mod(b.y + sin(t * 0.45 + b.ph) * b.bob - play.scroll * b.deep * 0.12 + s * 2, h + s * 4) - s * 2;
        const fear = near(play, x, y, 200); // assusta-se com o ponteiro e bate mais forte
        x += ((x - play.x) / max(40, hypot(x - play.x, y - play.y))) * fear * 60;
        y += ((y - play.y) / max(40, hypot(x - play.x, y - play.y))) * fear * 46 - fear * 10;
        const beat = sin(t * b.beat * TAU * 0.5 + b.ph) * 0.5 + 0.5;
        const lift = -0.12 + (0.95 + fear * 0.35) * beat; // ângulo das capas
        const A = (0.38 + 0.62 * b.deep) * (ink.dark ? 0.8 : 0.9);
        const cover = [ink.p, ink.a, ink.z][b.tint];
        c.save();
        c.translate(x, y + beat * s * 0.22);
        c.rotate(Math.sign(b.v) * 0.2 + sin(t * 0.5 + b.ph) * 0.1);
        glow(c, 0, 0, s * 2.3, cover, 0.13 * A * ink.k);
        [-1, 1].forEach((side) => {
          // Meia capa: lombada no centro, ponta de fora sobe e desce com a batida.
          const X = side * s * 1.12 * cos(lift);
          const Y = -s * 1.12 * sin(lift);
          const half = s * 0.74;
          const far = 0.9; // a borda de cima fica mais longe
          const leaf = (grow: number, bulge: number) => {
            c.beginPath();
            c.moveTo(0, -half * far * grow);
            c.quadraticCurveTo(X * 0.45, Y * 0.3 - half * far * grow - bulge, X * grow, Y - half * far * grow);
            c.lineTo(X * grow, Y + half * grow);
            c.quadraticCurveTo(X * 0.45, Y * 0.3 + half * grow - bulge, 0, half * grow);
            c.closePath();
          };
          leaf(1, 0);
          c.fillStyle = rgba(mixRgb(cover, ink.dark ? [14, 14, 18] : [255, 255, 255], ink.dark ? 0.35 : 0.1), 0.85 * A);
          c.fill();
          c.strokeStyle = rgba(cover, 0.9 * A);
          c.lineWidth = 1.2;
          c.stroke();
          for (let i = 0; i < 3; i++) {
            leaf(0.9 - i * 0.015, s * (0.1 + i * 0.055));
            c.fillStyle = rgba(paper, (ink.dark ? 0.4 : 0.75) * A);
            c.fill();
            c.strokeStyle = rgba(ink.dark ? paper : cover, 0.4 * A);
            c.lineWidth = 0.8;
            c.stroke();
          }
          // Linhas escritas
          c.strokeStyle = rgba(ink.dark ? [40, 34, 30] : cover, 0.6 * A);
          c.lineWidth = max(0.8, s * 0.035);
          c.beginPath();
          for (let i = 0; i < 4; i++) {
            const o = -half * 0.5 + i * half * 0.33;
            c.moveTo(X * 0.2, Y * 0.12 + o - s * 0.14);
            c.quadraticCurveTo(X * 0.5, Y * 0.35 + o - s * 0.19, X * 0.78, Y * 0.74 + o - s * 0.06);
          }
          c.stroke();
        });
        c.strokeStyle = rgba(gold, 0.8 * A);
        c.lineWidth = max(1.2, s * 0.07);
        c.beginPath();
        c.moveTo(0, -s * 0.7);
        c.lineTo(0, s * 0.76);
        c.stroke();
        // Fita marcadora
        c.strokeStyle = rgba(cover, 0.9 * A);
        c.beginPath();
        c.moveTo(0, s * 0.72);
        c.quadraticCurveTo(-Math.sign(b.v) * s * 0.3, s * (1.05 + 0.1 * sin(t * 3 + b.ph)), -Math.sign(b.v) * s * 0.5, s * (1.2 + 0.16 * sin(t * 3 + b.ph + 1)));
        c.stroke();
        c.restore();
      });
      // O clique abre um livro invisível: páginas e letras voam.
      play.taps.forEach((k) => {
        if (k.age > 5) return;
        const L = dice(k.seed);
        glow(c, k.x, k.y, 110, gold, 0.4 * max(0, 1 - k.age * 1.4) * ink.k);
        const out = 1 - Math.exp(-k.age * 1.9);
        const a = min(1, k.age * 6) * (1 - k.age / 5) ** 1.2;
        for (let i = 0; i < 9; i++) {
          const an = L(TAU);
          const far = L(170, 60) * out;
          page(c, k.x + cos(an) * far + sin(k.age * 1.7 + an) * 16, k.y + sin(an) * far * 0.75 + 11 * k.age * k.age, L(19, 11), a, L(1.2, -1.2) + sin(k.age * 1.4 + an) * 0.5, k.age * L(3.4, 1.4) + an, paper, ink.p);
        }
        for (let i = 0; i < 10; i++) {
          const an = L(TAU);
          const far = L(210, 50) * out;
          c.save();
          c.translate(k.x + cos(an) * far, k.y + sin(an) * far - k.age * 14);
          c.rotate(L(1, -1) * k.age);
          c.lineWidth = 1.4;
          c.strokeStyle = rgba(gold, 0.95 * a);
          c.stroke(glyphs[floor(L(LETTERS.length))]);
          c.restore();
        }
      });
    };
  },
};

export const SCENES: Record<string, Scene> = { aurora, vagalumes, tempestade, cosmos, petalas, eter, abissal, circulo, nevoa, automato, lanternas, dados, dragao, forja, grimorios };

/**
 * Liga uma cena a um canvas e devolve quem a desliga. `still` desenha um quadro só.
 * `interactive` reage ao ponteiro, aos cliques e à rolagem. `zoom` < 1 encolhe a cena (prévias). Para sozinha com a página oculta.
 */
export function runScene(canvas: HTMLCanvasElement, id: string, colors: SceneColors, { still = false, zoom = 1, fps = 30, interactive = false } = {}) {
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
  const play: Play = { x: 0, y: 0, lx: 0, ly: 0, on: 0, scroll: interactive ? window.scrollY : 0, push: 0, taps: [] };
  const pointer = { x: 0, y: 0, at: -1e9 };
  const ends = new AbortController();
  if (interactive && !still) {
    const opt = { passive: true, signal: ends.signal };
    const move = (e: PointerEvent) => {
      const { x, y } = pointer;
      Object.assign(pointer, { x: e.clientX, y: e.clientY, at: performance.now() });
      // Voltou depois de um tempo parado: aparece no lugar novo, sem atravessar a tela.
      if (play.on < 0.05 || hypot(e.clientX - x, e.clientY - y) > 600) Object.assign(play, { x: e.clientX, y: e.clientY });
      if (play.on < 0.05) Object.assign(play, { lx: e.clientX, ly: e.clientY });
    };
    window.addEventListener("pointermove", move, opt);
    window.addEventListener(
      "click",
      (e) => {
        // Clique em botão, campo ou janela é da página, não da cena. `detail` 0 vem do teclado.
        if (!e.detail || !(e.target instanceof Element) || e.target.closest("button,a,input,textarea,select,label,summary,[role=button],[role=dialog],[role=menu],[role=listbox],[role=tab],[contenteditable=true]")) return;
        play.taps = [...play.taps, { x: e.clientX, y: e.clientY, age: 0, seed: floor(Math.random() * 1e6) }].slice(-8);
      },
      opt
    );
  }
  /** Suaviza o que veio da pessoa, um quadro por vez. */
  const follow = (dt: number, now: number) => {
    const k = 1 - Math.exp(-dt * 7);
    play.x += (pointer.x - play.x) * k;
    play.y += (pointer.y - play.y) * k;
    const slow = 1 - Math.exp(-dt * 1.3);
    play.lx += (pointer.x - play.lx) * slow;
    play.ly += (pointer.y - play.ly) * slow;
    play.on += ((now - pointer.at < 2500 ? 1 : 0) - play.on) * (1 - Math.exp(-dt * 3));
    const gap = window.scrollY - play.scroll;
    const step = max(-2600 * dt, min(2600 * dt, gap * k)); // trocar de página não dá um tranco
    play.scroll += step;
    play.push += (max(-1, min(1, step / (dt * 1800))) - play.push) * k;
    play.taps.forEach((q) => (q.age += dt));
    if (play.taps[0]?.age > 16) play.taps = play.taps.filter((q) => q.age <= 16);
  };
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
    draw(c, still ? 40 : performance.now() / 1000 + 40, ink, play);
  };
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (now - last < 1000 / fps - 4) return;
    if (interactive) follow(min(0.1, (now - last) / 1000), now);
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
    ends.abort();
    document.removeEventListener("visibilitychange", wake);
  };
}
