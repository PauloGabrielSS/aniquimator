// Mananciais do Invocador desenhados quadro a quadro (cel FX): formas cheias em três tons, sem brilho nem contorno.
// Cada elemento é uma conta do tempo: `draw(t, l, w)` devolve os três desenhos (fundo, corpo, luz). `t` é o ponto do laço
// (0 a 1), `l` a força (1 em repouso, mais no golpe, menos no recuo) e `w` diz se ele enche o círculo ou fica solto nele.
// O fogo solta lascas, a terra brota e para, o raio fica parado e golpeia, a água ondula e o ar é uma fita que enrola.
// Nada passa pelo React a cada quadro: quem mostra é `SpringIcon.jsx`.

const T = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), f = (n) => +n.toFixed(1), st = (x) => {
  x = cl(x);
  return x * x * (3 - 2 * x);
}, eo = (x) => 1 - (1 - cl(x)) ** 2.4;
const rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
/** Curva suave pelos pontos, com bico nos índices de `sh`; sempre no mesmo sentido, para as formas somarem. */
function sm(p, sh = []) {
  let A = 0;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    A += a[0] * b[1] - b[0] * a[1];
  });
  if (A > 0) {
    p = [...p].reverse();
    sh = sh.map((i) => p.length - 1 - i);
  }
  const S = new Set(sh), n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = (a) => f(a[0]) + " " + f(a[1]);
  let d = "M" + q(S.has(0) ? p[0] : m(p[n - 1], p[0]));
  for (let i = S.has(0) ? 1 : 0; i < n; i++) {
    const k = (i + 1) % n;
    d += S.has(i) ? "L" + q(p[i]) : "Q" + q(p[i]) + " " + q(S.has(k) ? p[k] : m(p[i], p[k]));
  }
  return d + "Z";
}
const po = (p) => "M" + p.map((a) => f(a[0]) + " " + f(a[1])).join("L") + "Z";
/** Fita pelos pontos, com meia largura `h(0 a 1)`. */
function strip(P, h, j = sm) {
  const L = [], R = [], n = P.length - 1;
  P.forEach((c, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], m = Math.hypot(x, y) || 1, w = Math.max(0.1, h(i / n));
    L.push([c[0] - y / m * w, c[1] + x / m * w]);
    R.push([c[0] + y / m * w, c[1] - x / m * w]);
  });
  return j([...L, ...R.reverse()]);
}
/** O pé arredondado do fogo. */
const bowl = (k, y, s) => {
  const p = [];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * i / 10;
    p.push([50 + 30 * s * k * Math.cos(a), y + 13 * k * Math.sin(a)]);
  }
  for (let i = 1; i < 6; i++) p.push([50 - 30 * s * k + i * 10 * s * k, y - 3 * k]);
  return sm(p);
};
/** As cinco línguas do fogo: [x, altura, largura, momento no laço, voltas por laço]. Tamanhos desiguais, nunca gêmeas. */
const tg = [[27, 30, 8, 0.1, 1], [41, 56, 12, 0.5, 1], [58, 44, 11, 0.86, 1], [72, 25, 8, 0.3, 2], [50, 26, 7, 0.68, 2]];
/** c: [círculo, fundo, corpo, luz]. */
const ART = {
  fire: { c: ["#4a1608", "#b8340f", "#f47b20", "#ffd257"], draw(t, l, w) {
    const s = w ? 1.35 : 1, y = w ? 84 : 70;
    return [[1, 1, 1], [0.66, 0.7, 0.6], [0.42, 0.42, 0]].map(([kw, kh, lo]) => {
      let d = bowl(kw, y, s);
      for (const [x0, L0, W, ph, tu] of tg) {
        const x = 50 + (x0 - 50) * s, u = (t * tu + ph) % 1, L = L0 * l * (0.74 + 0.26 * Math.sin(T * (u + 0.1))), at = (v) => [x + 0.2 * L0 * Math.pow(v, 1.25) * Math.sin(T * (v * 0.9 - t * tu) + ph * 9), y + 4 - v * (L + 4)], P = [];
        for (let i = 0; i <= 7; i++) P.push(at(i / 7 * kh));
        const a = [], b = [];
        P.forEach((p, i) => {
          const h = W * kw * s * (1 - i / 7) ** 0.9;
          a.push([p[0] - h, p[1]]);
          b.push([p[0] + h, p[1]]);
        });
        d += sm([...a, ...b.slice(0, -1).reverse()], [7]);
        const g = (u - 0.45) / 0.45;
        if (lo && g > 0 && g < 1 / lo * 0.6 && L0 > 28) {
          const h = 1 + g * 0.5, q = [];
          for (let i = 0; i <= 5; i++) q.push(at(h - 0.24 * (1 - g) * (1 - i / 5)));
          d += strip(q, (k) => W * 0.3 * kw * (1 - g) * Math.sin(Math.PI * k ** 0.7));
        }
      }
      return d;
    });
  } },
  earth: { c: ["#3a2a16", "#6b4a22", "#b98439", "#efd49a"], draw(t, l, w) {
    const o = ["", "", ""], s = w ? 1.3 : 1, y0 = w ? 92 : 84;
    [[28, 26, -0.28, 0.12], [72, 30, 0.3, 0.2], [48, 56, -0.06, 0], [60, 38, 0.16, 0.3], [37, 20, -0.1, 0.4], [82, 15, 0.3, 0.5], [17, 13, -0.3, 0.55]].forEach(([x, h, a, dl], i) => {
      const g = Math.max(0, l * 1.25 - dl * (l < 1 ? 1 : 0.3)) / 1.1, H = h * Math.min(g, 1.5), W = h * 0.34 * s, X = 50 + (x - 50) * s, c = Math.cos(a), n = Math.sin(a), R = (px, py) => [X + px * c - py * n, y0 + px * n + py * c];
      if (H < 2) return;
      o[0] += po([R(-W, 3), R(-W * 0.9, -H * 0.55), R(-W * 0.3, -H * 0.96), R(W * 0.25, -H), R(W * 0.95, -H * 0.5), R(W, 3)]);
      o[1] += po([R(-W, 3), R(-W * 0.9, -H * 0.55), R(-W * 0.3, -H * 0.96), R(W * 0.1, -H * 0.62), R(W * 0.05, 3)]);
      o[2] += po([R(-W * 0.9, -H * 0.55), R(-W * 0.3, -H * 0.96), R(W * 0.25, -H), R(W * 0.1, -H * 0.66), R(-W * 0.45, -H * 0.5)]);
    });
    [[24, 40, 4, 0], [77, 34, 5, 0.4], [64, 18, 3, 0.7]].forEach(([x, y, r, p], i) => {
      const Y = y + 3 * Math.round(Math.sin(T * (t + p)) * 2) / 2 + (1 - l) * 30;
      o[1] += po([[x - r, Y], [x - r * 0.2, Y - r], [x + r, Y - r * 0.4], [x + r * 0.7, Y + r * 0.7], [x - r * 0.4, Y + r]]);
      o[2] += po([[x - r, Y], [x - r * 0.2, Y - r], [x + r, Y - r * 0.4], [x, Y]]);
    });
    return o;
  } },
  air: { c: ["#17475c", "#3a8fb3", "#8fd6ee", "#e9fbff"], draw(t, l, w) {
    const o = ["", "", ""], s = w ? 1.15 : 1;
    [[68, -1, 0.7, 10, 4.5, 0], [50, 1, 0, 17, 7.5, 1], [66, 1, 0.5, 10, 5, 2], [30, -1, 0.2, 8, 3, 0]].forEach(([y, dir, ph, R, W, k]) => {
      const at = (v) => {
        const c = 0.52, X = (u2) => 50 + (u2 - 50) * s * dir;
        if (v < c) {
          const q2 = v / c;
          return [X(8 + 56 * q2), y + 3.4 * Math.sin(q2 * 5 + ph * 9 - T * t) * (1 - q2 * 0.6)];
        }
        const q = (v - c) / (1 - c), a = Math.PI / 2 - q * T * 1.15, r = R * (1 - 0.62 * q);
        return [X(64 + r * Math.cos(a)), y + 3.4 * Math.sin(5 + ph * 9 - T * t) * 0.4 - R + r * Math.sin(a) + (R - r) * 0.2];
      };
      let u = (t + ph) % 1, hd = 0.35 + 0.65 * eo(u / 0.5), tl = u < 0.45 ? 0 : eo((u - 0.45) / 0.55) * 0.93, P = [], big = k === 1;
      if (big) {
        hd = 1;
        tl = 0.04 + 0.05 * Math.sin(T * t);
      }
      if (hd - tl < 0.05) return;
      for (let i = 0; i <= 14; i++) P.push(at(tl + (hd - tl) * i / 14));
      o[k] += strip(P, (q) => W * Math.min(l, 1.5) * (0.15 + Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.08)) ** 0.8) * (big ? 1 + 0.12 * Math.sin(T * t * 2) : u < 0.5 ? 1 : 1.3 - u * 0.6) * 0.72);
    });
    return o;
  } },
  bolt: { c: ["#2f2a4a", "#a98600", "#ffd91a", "#fff6bf"], draw(t, l, w) {
    l = Math.min(l, 1.22);
    const n = Math.floor(t * 30) % 30, big = n < 8, id = n < 1 ? 1 : n < 2 ? 2 : n < 6 ? 3 : n < 8 ? 4 : 0, r = rng(77 + id * 131), j = (a) => (r() - 0.5) * a, g = Math.max(0.3, l) * (big ? 1.14 : 0.94), W = (big ? 10 : 8.5) * Math.min(1.3, 0.5 + l * 0.5), Y = (q) => 50 + (q - 50) * g;
    const p = id ? [[60 + j(16), Y(10)], [40 + j(12), Y(40 + j(8))], [57 + j(10), Y(46 + j(6))], [38 + j(14), Y(90)]] : [[61, Y(12)], [36, Y(48)], [55, Y(49)], [40, Y(90)]];
    const A = [p[0], [p[1][0] - W * 0.9, p[1][1] + 5], [p[2][0] - W * 1.1, p[2][1] + 3], p[3], [p[2][0] + W * 1.5, p[2][1] - 6], [p[1][0] + W * 1.5, p[1][1] - 5], [p[0][0] + W * 1.3, p[0][1] + 1]];
    const o = [po(A), po([A[0], A[1], A[2], [p[2][0] + W * 0.5, p[2][1] - 5], [p[1][0] + W * 0.9, p[1][1] - 5], [A[0][0] + W * 0.9, A[0][1] + 1]]), po([A[2], A[3], [p[2][0] + W * 1.1, p[2][1] - 3], [p[2][0] + W * 0.2, p[2][1] - 4]])];
    if (big) for (let i = 0; i < 3; i++) {
      const s = i % 2 ? 1 : -1, x = 50 + s * (20 + r() * 14), y = 25 + r() * 50, q = 3 + r() * 5;
      o[1] += po([[x, y], [x + s * q * 2, y - q * 1.2], [x + s * q * 0.7, y + q * 0.3]]);
    }
    return o;
  } },
  water: { c: ["#0e2f4d", "#1f5f9c", "#46a3e4", "#d2efff"], draw(t, l, w) {
    const o = ["", "", ""];
    if (!w) {
      const tp = 40 - 26 * l + 4 * (1 - l), sw = 3 * Math.sin(T * t), hw = (y) => Math.sqrt(Math.max(0, 576 - (y - 62) ** 2)), D = [[50 + sw, tp]];
      for (let i = 0; i <= 12; i++) {
        const a = -0.45 + (Math.PI + 0.9) * i / 12;
        D.push([50 + 24 * Math.cos(a), 62 + 24 * Math.sin(a)]);
      }
      o[0] = sm(D, [0]);
      [[60 - 6 * (l - 1), 3.4, 1, 0.2], [71 - 5 * (l - 1), 2.6, 2, 0.6]].forEach(([y, A, tu, ph], k) => {
        const P = [], h = hw(y) - 2;
        for (let i = 0; i <= 10; i++) {
          const q = i / 10, a = T * (q * 1.2 - t * tu + ph);
          P.push([50 - h + 2 * h * q, y - A * (Math.sin(a) + 0.3 * Math.sin(2 * a)) * Math.sin(Math.PI * cl(q, 0.12, 0.88))]);
        }
        for (let i = 0; i <= 8; i++) {
          const a = Math.asin(cl((y - 62) / 24, -1, 1)) + (Math.PI - 2 * Math.asin(cl((y - 62) / 24, -1, 1))) * i / 8;
          P.push([50 + 22 * Math.cos(a), 62 + 22 * Math.sin(a)]);
        }
        o[k + 1] = sm(P, [0, 10]);
      });
      o[2] += sm([[42 + sw * 0.4, 40], [37, 54], [35.5, 61], [41, 52]], [0, 2]);
      return o;
    }
    const top = 82 - 50 * l;
    [[0, 8, 1, 0], [15, 6, 1, 0.35], [31, 4, 2, 0.6]].forEach(([dy, A, tu, ph], k) => {
      const P = [];
      for (let i = 0; i <= 16; i++) {
        const q = i / 16, a = T * (q * 1.5 - t * tu + ph);
        P.push([10 + 80 * q + 2.5 * Math.cos(a), top + dy - A * l * (Math.sin(a) + 0.35 * Math.sin(2 * a + 0.6))]);
      }
      P.push([90, 104], [10, 104]);
      o[k] += sm(P);
    });
    [[36, 0], [62, 0.5]].forEach(([x, p]) => {
      const u = (t + p) % 1;
      if (u < 0.5) {
        const v = u / 0.5, y = top - 2 - 34 * v * (1 - v) * 1.6, r = 3.4 * (1 - v * 0.35);
        o[1] += sm([[x + v * 7, y - r * 1.7], [x + v * 7 + r, y], [x + v * 7, y + r], [x + v * 7 - r, y]], [0]);
      }
    });
    return o;
  } }
};
/** Pedaços que voam no golpe, com a forma de cada elemento. `a`: de 0 a 1. */
function bits(k, a, c) {
  if (a < 0 || a > 1) return "";
  const r = rng(k.length * 97 + 5);
  let d = ["", ""];
  for (let i = 0; i < 9; i++) {
    const an = -Math.PI / 2 + (r() - 0.5) * (k === "bolt" ? 6 : 2.6), v = (26 + r() * 30) * (i % 3 ? 0.75 : 1.15), e = eo(a), z = (2.2 + r() * 3.6) * (1 - a * 0.9), x = 50 + Math.cos(an) * (14 + v * e), y = 46 + Math.sin(an) * (16 + v * e) + (k === "fire" || k === "air" ? -8 * a : k === "bolt" ? 0 : 46 * a * a), q = an + (k === "earth" ? a * 5 : 0), R = (px, py) => [x + px * Math.cos(q) - py * Math.sin(q), y + px * Math.sin(q) + py * Math.cos(q)];
    if (z < 0.5) continue;
    d[i % 2] += k === "earth" ? po([R(-z, -z * 0.7), R(z * 0.6, -z), R(z, z * 0.5), R(-z * 0.3, z)]) : k === "bolt" ? po([R(-z, -z * 0.3), R(z * 2.4, 0), R(-z * 0.4, z * 0.7)]) : k === "water" ? sm([R(z * 0.9, 0), R(0, z * 0.8), R(-z * 1.9, 0), R(0, -z * 0.8)], [2]) : sm([R(z * 2, 0), R(0, z * 0.55), R(-z * 1.6, z * 0.2), R(0, -z * 0.6)], [0, 2]);
  }
  return `<path d="${d[0]}" style="fill:${c[2]}"/><path d="${d[1]}" style="fill:${c[3]}"/>`;
}

export const SPRING_KIND = { Air: "air", Earth: "earth", Fire: "fire", Lightning: "bolt", Water: "water" };
const PERIOD = { fire: 28, water: 32, air: 36, earth: 48, bolt: 60 }; // desenhos de um laço
const REST = (k) => (k === "bolt" ? 0.7 : 0.3); // o desenho que fica quando nada se mexe
const shape = (d, fill) => `<path d="${d}" style="fill:${fill}"/>`;
/** Apagado: a própria cor, quase sumindo no cartão (serve no claro e no escuro). */
const dim = (c) => [18, 38, 54, 72].map((p) => `color-mix(in oklab, ${c[2]} ${p}%, var(--card))`);

/**
 * O SVG de um manancial no desenho `n`, numa caixa de 100 × 100 com o círculo no meio (raio 37).
 * - `mode`: "burst" (encolhe, rompe o círculo com pedaços voando e assenta) ou "fill" (enche o círculo e fica).
 * - `n` < 0: parado. `beat`: desenhos desde o último salto do "fill" (ao invocar). `clip`: id do recorte do círculo.
 */
export function springArt(kind, { n = -1, on = true, mode = "burst", beat = -1, clip }) {
  const E = ART[kind], c = on ? E.c : dim(E.c), wide = mode === "fill";
  let t = REST(kind), l = on ? 1 : wide ? 0.72 : kind === "bolt" ? 1 : 0.85, disc = 1, fly = "";
  if (on && n >= 0) {
    t = (t + n / PERIOD[kind]) % 1;
    const since = wide ? beat : n;
    if (kind === "bolt" && since >= 0 && since < 16) t = since < 2 ? 0.5 : ((since - 2) % 8) / 30; // no golpe, o raio troca de desenho
    if (wide) l = n < 14 ? 1.16 * eo(n / 14) : 1 + 0.16 * (1 - st((n - 14) / 8));
    if (since >= 0 && since < 24) {
      // Recuo, golpe, pausa para o olho ler, e assenta devagar.
      const hit = since < 3 ? 0.35 : since < 5 ? 1.75 : since < 9 ? 1.62 : 1 + 0.62 * (1 - eo((since - 9) / 14));
      l = wide ? 1 + (hit - 1) * 0.6 : hit;
      disc = since < 3 ? 0.86 : since < 5 ? 1.16 : since < 9 ? 1.1 : 1 + 0.1 * (1 - eo((since - 9) / 10));
      fly = bits(kind, (since - 3) / 17, c);
    }
  }
  const body = E.draw(t, l, wide).map((d, i) => shape(d, c[i + 1])).join("");
  const circle = `<circle cx="50" cy="50" r="${f(37 * disc)}" style="fill:${c[0]}"/>`;
  return wide
    ? `<clipPath id="${clip}"><circle cx="50" cy="50" r="${f(37 * disc)}"/></clipPath>${circle}<g clip-path="url(#${clip})">${body}</g>${fly}`
    : `${circle}<g transform="translate(50 54) scale(.82) translate(-50 -52)">${body}</g>${fly}`;
}

export const FUSION_END = 13; // desenhos até os portais abrirem
/**
 * Os dois escolhidos recuam, correm para o centro como um borrão e batem. Caixa de 320 × 320; `from`: onde cada um
 * está ([x, y]). Com `soft` (sem flashes), a batida não tem o desenho de alto contraste.
 */
export function fusionArt(kinds, from, n, soft) {
  const C = 160;
  if (n < 4) {
    return kinds.map((k, i) => {
      const [x, y] = from[i], m = Math.hypot(x - C, y - C) || 1, b = 14 * st(n / 3), z = 1.12;
      return `<g transform="translate(${f(x + ((x - C) / m) * b - 50 * z)} ${f(y + ((y - C) / m) * b - 50 * z)}) scale(${z})">${springArt(k, { n: 60 + n })}</g>`;
    }).join("");
  }
  if (n < 9) {
    const head = [0.1, 0.38, 0.74, 0.95, 1][n - 4], tail = [0, 0.06, 0.3, 0.62, 0.9][n - 4];
    return kinds.map((k, i) => {
      const [x, y] = from[i], dx = C - x, dy = C - y, bend = 0.22;
      const P = Array.from({ length: 11 }, (_, j) => {
        const v = tail - 0.12 * (1 - tail) + (head - tail + 0.12 * (1 - tail)) * (j / 10), s = Math.sin(Math.PI * cl(v)) * bend;
        return [x + dx * v - dy * s, y + dy * v + dx * s];
      });
      return shape(strip(P, (v) => 4 + 32 * v ** 1.5 * (1 - v ** 9)), ART[k].c[1]) + shape(strip(P.slice(3), (v) => 1 + 20 * v ** 1.3 * (1 - v ** 7)), ART[k].c[2]);
    }).join("");
  }
  const first = n < 11, r = rng(first ? 9 : 31), z = first ? 1 : 0.8;
  const P = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * T, R = i % 2 ? 20 + r() * 16 : 48 + r() * 62 * (i % 4 ? 0.7 : 1.2);
    return [C + Math.cos(a) * R * 1.35 * z, C + Math.sin(a) * R * z];
  });
  const core = po(P.map(([x, y]) => [C + (x - C) * 0.55, C + (y - C) * 0.58]));
  const [a, b] = kinds.map((k) => ART[k].c);
  if (soft) return shape(po(P), a[1]) + shape(core, b[1]);
  return first ? shape(po(P), "#fff3cf") + shape(core, "#1d120a") : shape(po(P), b[2]) + shape(core, a[3]);
}

export const DEBRIS_END = 16;
/** Estilhaços da batida por cima dos portais, a partir do alto e do meio. Caixa de 640 × 200. */
export function debrisArt(kinds, n) {
  const a = n / DEBRIS_END, r = rng(4);
  let out = "";
  for (let i = 0; i < 12; i++) {
    const A = r() * T, v = 60 + r() * 170, z = (4 + r() * 7) * (1 - a), x = 320 + Math.cos(A) * v * eo(a), y = 60 + Math.sin(A) * v * 0.45 * eo(a) + 40 * a * a;
    if (z > 0.4) out += shape(po([[x - z, y - z * 0.5], [x + z * 0.4, y - z], [x + z, y + z * 0.6], [x - z * 0.4, y + z]]), ART[kinds[i % kinds.length]].c[3]);
  }
  return out;
}
