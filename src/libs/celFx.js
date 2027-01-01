// Efeitos 2D chapados (cel FX): formas cheias, sem brilho nem degradê, desenhadas quadro a quadro em vetor.
// Nada de arquivo pesado: cada efeito é desenhado na primeira vez que aparece e fica guardado (`celFx(nome)`).
//
// Tudo sai de poucas ideias: uma onda que corre pela forma (curva em S que vira C), base larga e firme, ponta fina,
// um ponto em que a forma estreita e solta um pedaço, tamanhos desiguais e no máximo três tons. O ritmo varia como
// no anime: golpe rápido (um desenho por quadro), impacto parado (o mesmo desenho por vários).
// Efeito: { exp: [quanto cada desenho fica, em 1/24 s], hold?, tile? | size?, caps? (altura do pé, para arredondar as pontas), layers: [[desenho, ...] por tom] }.

const TAU = Math.PI * 2;
export const TILE = 240; // largura do ladrilho das bordas; o desenho emenda nele mesmo
const f = (n) => +n.toFixed(1);
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ease = (x) => 1 - (1 - x) ** 2.2;
const clamp = (x) => Math.min(1, Math.max(0, x));

/** Curva suave pelos pontos, com bico nos índices de `sharp`. */
function smooth(p, sharp = new Set()) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const at = (a) => a.map(f).join(" ");
  const n = p.length;
  let d = `M${at(sharp.has(0) ? p[0] : mid(p[n - 1], p[0]))}`;
  for (let i = sharp.has(0) ? 1 : 0; i < n; i++) {
    const next = p[(i + 1) % n];
    if (sharp.has(i)) d += `L${at(p[i])}`;
    else d += `Q${at(p[i])} ${at(sharp.has((i + 1) % n) ? next : mid(p[i], next))}`;
  }
  return d + "Z";
}
const poly = (p) => `M${p.map((a) => a.map(f).join(" ")).join("L")}Z`;

const step = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)); // começa e termina devagar

/** Forma que segue a espinha `at(v)` de `a` até `b`, com meia largura `half(k)` (k de 0 a 1). `foot`: presa à base. */
function along(at, a, b, half, foot) {
  const N = 8, L = [], Rr = [];
  const pts = Array.from({ length: N + 1 }, (_, i) => at(a + ((b - a) * i) / N));
  pts.forEach(([px, py], i) => {
    const p = pts[Math.max(0, i - 1)], q = pts[Math.min(N, i + 1)];
    const tx = q[0] - p[0], ty = q[1] - p[1], m = Math.hypot(tx, ty) || 1, h = half(i / N);
    L.push([px - (ty / m) * h, py + (tx / m) * h]);
    Rr.push([px + (ty / m) * h, py - (tx / m) * h]);
  });
  const ring = [...L, ...Rr.slice(0, -1).reverse()];
  return smooth(ring, new Set(foot ? [0, N, ring.length - 1] : [N]));
}

/**
 * Uma língua no tempo. A espinha sai de (x, y) na direção `dir` e ondula; a onda corre para cima. `u` é a vida dela:
 * cresce, a ponta engorda e o meio estreita, a ponta se solta e a raiz recolhe devagar. O pedaço solto tem a mesma
 * espinha e a mesma velocidade da onda (por isso não salta), e é comido de baixo para cima até virar um fio.
 * `k` é o tom: os de dentro usam a mesma espinha, mais baixos e estreitos, e somem antes.
 */
function living(o, t, k) {
  const { x, y, dir, len, w, amp, wave, phase } = o;
  const time = t * o.turns, u = (time + o.life) % 1;
  const ux = Math.cos(dir), uy = -Math.sin(dir);
  const at = (v) => {
    const s = v * len, off = amp * len * Math.min(v, 1.15) ** 1.25 * Math.sin(TAU * (v * wave - time) + phase);
    return [x + ux * s - uy * off, y + uy * s + ux * off];
  };
  const low = 0.46, neck = 0.58;
  const top = u < 0.44 ? low + (1 - low) * step(u / 0.44) : u < 0.58 ? 1 - (1 - neck) * step((u - 0.44) / 0.14) : neck - (neck - low) * step((u - 0.58) / 0.42);
  const root = along(at, 0, top * k.h, (q) => w * k.w * ((1 - q) ** (o.blunt ? 0.75 : 1.3) + 0.5 * (1 - q) ** 6), true);
  const e = (u - 0.38) / 0.56; // vida da ponta que se solta
  const g = k.loose ? clamp(e) / k.loose : 0;
  if (!k.loose || e <= 0 || g >= 1) return root;
  const head = 0.98 + 0.56 * Math.max(0, u - 0.44) / wave, tail = neck - 0.1 + (head - neck) * g ** 1.7;
  const inset = (head - tail) * (1 - k.w) * 0.5;
  const fat = Math.min(w * (o.blunt ? 0.44 : 0.3), len * 0.13) * k.w * step(e / 0.3) * (1 - g ** 2.2);
  return fat < 0.35 ? root : root + along(at, tail + inset, head - inset * 1.4, (q) => fat * Math.sin(Math.PI * q ** 0.7) + 0.05, false);
}

const loop = (n, draw) => Array.from({ length: n }, (_, i) => draw(i / n, i));

function flames({ seed, count, len, w, amp, wave = 1, turns = 1, blunt = 0, y = 40, n = 16, tones, floor }) {
  const r = rng(seed);
  const size = [1, 0.55, 0.8, 0.42, 0.9, 0.6]; // grande, pequeno, médio… nunca em fila igual
  const big = (i) => (i === 0 || i === count - 1 ? 0.42 : size[i % 6]); // nas pontas, pequenas: o efeito acaba baixo
  const L = Array.from({ length: count }, (_, i) => ({
    x: Math.min(TILE - 22, Math.max(22, ((i + 0.5 + (r() - 0.5) * 0.55) * TILE) / count)), y, dir: Math.PI / 2 + (r() - 0.5) * 0.3, len: len * big(i) * (0.9 + r() * 0.25),
    w: w * (0.75 + 0.35 * big(i)), amp, wave, turns: turns * (big(i) < 0.58 ? 2 : 1), phase: r() * TAU, life: (i * 0.381 + r() * 0.1) % 1, blunt,
  }));
  return tones.map((k, j) => loop(n, (t) => L.map((o) => living(o, t, k)).join("") + `M0 ${y - floor[j]}V${y + 2}H${TILE}V${y - floor[j]}Z`));
}

const make = {};
make.fire = () => ({ exp: Array(24).fill(2), tile: TILE, layers: flames({ seed: 5, count: 9, len: 56, w: 17, amp: 0.22, wave: 1, n: 24, tones: [{ w: 1, h: 1, loose: 1 }, { w: 0.68, h: 0.74, loose: 0.62 }, { w: 0.44, h: 0.48, loose: 0 }], floor: [8, 5, 2.5] }), caps: [10, 7, 4.5] });
make.dark = () => ({ exp: Array(24).fill(3), tile: TILE, layers: flames({ seed: 41, count: 7, len: 58, w: 15, amp: 0.3, wave: 1.25, blunt: 1, n: 24, tones: [{ w: 1, h: 1, loose: 1 }, { w: 0.6, h: 0.66, loose: 0 }], floor: [7, 3] }), caps: [9, 5] });

// Gelo: cristais facetados que brotam em sequência e ficam.
make.ice = () => {
  const r = rng(23), size = [1, 0.5, 0.74, 0.36, 0.86, 0.48, 0.64];
  const S = Array.from({ length: 13 }, (_, i) => ({ x: ((i + 0.5 + (r() - 0.5) * 0.7) * TILE) / 13, h: 34 * size[i % 7] * (0.9 + r() * 0.2), w: 5 + 5 * size[i % 7], lean: (r() - 0.5) * 16, at: (i % 4) * 0.09 }));
  const side = (s, x, g) => {
    const h = s.h * g, l = s.lean * g;
    const tip = [x + l, 41 - h], a = [x - s.w * 0.8 + l * 0.66, 41 - h * 0.68], b = [x + s.w * 0.62 + l * 0.7, 41 - h * 0.74];
    return [poly([[x - s.w, 42], a, tip, b, [x + s.w, 42]]), poly([tip, b, [x + s.w, 42], [x + s.w * 0.1, 42]])];
  };
  const pop = (u) => (u <= 0 ? 0.05 : u < 0.45 ? 1.18 * ease(u / 0.45) : 1.18 - 0.18 * clamp((u - 0.45) / 0.3));
  return { exp: Array(10).fill(2), hold: true, tile: TILE, layers: [0, 1].map((k) => loop(10, (_, i) => S.map((s) => side(s, s.x, pop(i / 9 * 1.15 - s.at))[k]).join(""))) };
};

// Terra: blocos que irrompem da borda e assentam.
make.earth = () => {
  const r = rng(77), size = [1, 0.5, 0.78, 0.4, 0.66];
  const S = Array.from({ length: 11 }, (_, i) => ({ x: ((i + 0.5 + (r() - 0.5) * 0.5) * TILE) / 11, s: 15 * size[i % 5] + 3, spin: (r() - 0.5) * 0.9, at: (i % 3) * 0.1, j: Array.from({ length: 6 }, () => 0.78 + r() * 0.36) }));
  const rock = (o, x, u) => {
    const up = u <= 0 ? 0 : Math.sin(Math.min(1, u / 0.9) * Math.PI) * 15, y = 41 - o.s * 0.42 * clamp(u * 3) - up + (u <= 0 ? 12 : 0), a0 = o.spin * (1 - clamp(u));
    const p = o.j.map((q, i) => { const a = a0 + (i / 6) * TAU; return [x + o.s * q * Math.cos(a), y + o.s * 0.8 * q * Math.sin(a)]; });
    return [poly(p), poly([p[3], p[4], p[5], [x + o.s * 0.1, y - o.s * 0.08]])];
  };
  return { exp: Array(11).fill(2), hold: true, tile: TILE, layers: [0, 1].map((k) => loop(11, (_, i) => S.map((o) => rock(o, o.x, i / 10 * 1.2 - o.at)[k]).join(""))) };
};

// Veneno: gosma grossa na borda; a bolha incha, estoura em gotas e recomeça.
make.poison = () => {
  const r = rng(13), size = [1, 0.5, 0.75, 0.4, 0.62];
  const B = Array.from({ length: 7 }, (_, i) => ({ x: Math.min(TILE - 24, Math.max(24, ((i + 0.5 + (r() - 0.5) * 0.6) * TILE) / 7)), s: 12 * size[i % 5] + 2, life: (i * 0.43) % 1 }));
  const body = (t) => { const p = []; for (let i = 0; i <= 24; i++) { const x = (i / 24) * TILE, a = (i / 24) * TAU; p.push([x, 33 + 2.2 * Math.sin(3 * a + TAU * t) + 1.6 * Math.sin(5 * a - TAU * t)]); } return `M${p.map((q) => q.map(f).join(" ")).join("L")}V42H0Z`; };
  const circle = (x, y, s) => `M${f(x - s)} ${f(y)}a${f(s)} ${f(s)} 0 1 1 ${f(2 * s)} 0a${f(s)} ${f(s)} 0 1 1 ${f(-2 * s)} 0Z`;
  const bub = (b, x, t) => {
    const u = (t + b.life) % 1;
    if (u < 0.68) { const g = ease(u / 0.68), s = b.s * g, y = 34 - s * 0.75 * g, n = s * (1.05 - 0.35 * g); return [`${circle(x, y, s)}M${f(x - n * 1.5)} 36Q${f(x - n * 0.9)} 33 ${f(x - s * 0.8)} ${f(y + s * 0.4)}H${f(x + s * 0.8)}Q${f(x + n * 0.9)} 33 ${f(x + n * 1.5)} 36Z`, s > 4 ? circle(x - s * 0.36, y - s * 0.34, s * 0.22) : ""]; }
    const q = (u - 0.68) / 0.32;
    if (q > 0.75) return ["", ""];
    return [[-1.1, -0.35, 0.5, 1.2].map((d, i) => circle(x + d * b.s * (0.7 + q), 34 - b.s * (1.1 + (i % 2) * 0.5) * Math.sin(Math.min(1, q * 1.25) * Math.PI * 0.9 + 0.3), b.s * (0.24 - 0.12 * (i % 2)) * (1 - q * 0.6))).join(""), ""];
  };
  return { exp: Array(20).fill(2), tile: TILE, caps: [9], layers: [0, 1].map((k) => loop(20, (t) => (k ? "" : body(t)) + B.map((b) => bub(b, b.x, t)[k]).join(""))) };
};

// Raio: traço grosso e quebrado que corre pela borda, muda de desenho a cada quadro e descansa.
make.bolt = () => {
  const r = rng(99);
  const zig = (x0, x1, h) => { const P = []; let x = x0, up = true; while (x < x1) { P.push([x, 38 - (up ? h * (r() < 0.4 ? 1 : 0.3 + r() * 0.35) : r() * 5)]); x += 5 + r() * 20; up = !up; } P.push([x1, 39]); const th = (i) => 4.2 * Math.sin((Math.PI * (i + 0.6)) / (P.length + 0.2)) + 0.4; return poly([...P.map(([a, b], i) => [a, b - th(i)]), ...P.map(([a, b], i) => [a + 1.5, b + th(i)]).reverse()]); };
  const plan = [[6, 118, 30], [30, 140, 24], [58, 168, 14], null, [120, 236, 32], [138, 232, 20], null, null, null, [40, 210, 26], [84, 222, 12], null, null, null];
  const main = plan.map((p) => (p ? zig(...p) : ""));
  return { exp: [1, 1, 3, 2, 1, 4, 16, 10, 8, 1, 3, 14, 12, 12], tile: TILE, layers: [plan.map((p) => (p ? zig(p[0] + 8, p[1] + 2, p[2] * 0.7) : "")), main] };
};

// Ar: fitas que se abrem, enrolam na ponta e somem.
make.air = () => {
  const S = [[0, 120, 24, 0], [84, 104, 15, 0.34], [140, 84, 30, 0.62], [36, 70, 10, 0.8]];
  const ribbon = ([x0, len, h, life], x, t) => {
    const u = (t + life) % 1, head = ease(clamp(u / 0.6)), tail = ease(clamp((u - 0.3) / 0.6));
    if (head - tail < 0.04) return "";
    const at = (v) => { const c = clamp((v - 0.72) / 0.28), px = x + len * Math.min(v, 0.72) / 0.72, py = 39 - h * Math.sin(Math.min(v, 0.72) / 0.72 * Math.PI * 0.56) ** 1.1; if (!c) return [px, py]; const a = -Math.PI / 2 + c * Math.PI * 1.35, q = h * 0.3 * (1 - c * 0.35); return [px + q * Math.cos(a), py + q + q * Math.sin(a)]; };
    const A = [], B = [];
    for (let i = 0; i <= 14; i++) { const v = tail + ((head - tail) * i) / 14, p = at(v), q = at(Math.min(1, v + 0.01)), m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = 2.7 * Math.sin((Math.PI * (i + 0.15)) / 14.3); A.push([p[0] - ((q[1] - p[1]) / m) * w, p[1] + ((q[0] - p[0]) / m) * w]); B.push([p[0] + ((q[1] - p[1]) / m) * w, p[1] - ((q[0] - p[0]) / m) * w]); }
    return smooth([...A, ...B.reverse()], new Set([0]));
  };
  return { exp: Array(20).fill(2), tile: TILE, layers: [loop(20, (t) => S.filter((_, i) => i % 2).map((s) => ribbon(s, s[0], t)).join("")), loop(20, (t) => S.filter((_, i) => !(i % 2)).map((s) => ribbon(s, s[0], t)).join(""))] };
};

// Luz: pontas finas de tamanhos diferentes que respiram fora de compasso.
make.light = () => {
  const r = rng(61), size = [1, 0.34, 0.62, 0.28, 0.8, 0.4];
  const S = Array.from({ length: 12 }, (_, i) => ({ x: ((i + 0.5) * TILE) / 12 + (r() - 0.5) * 5, h: 34 * size[i % 6], w: 5 + 3 * size[i % 6], p: (i * 0.29) % 1 }));
  const ray = (s, x, t, k) => { const h = (s.h * (0.72 + 0.28 * Math.sin(TAU * (t + s.p))) + 4) * k, w = s.w * k; return `M${f(x - w)} 42Q${f(x - w * 0.22)} ${f(41 - h * 0.3)} ${f(x)} ${f(41 - h)}Q${f(x + w * 0.22)} ${f(41 - h * 0.3)} ${f(x + w)} 42Z`; };
  return { exp: Array(16).fill(2), tile: TILE, layers: [1, 0.58].map((k) => loop(16, (t) => S.map((s) => ray(s, s.x, t, k)).join(""))) };
};

// Físico: cortes rápidos que riscam a borda e deixam uma pausa.
make.physical = () => {
  const cut = (x, l, h, a, b) => { const P = (v) => [x + l * v, 42 - h * v ** 1.5]; const A = [], B = []; for (let i = 0; i <= 8; i++) { const v = a + ((b - a) * i) / 8, p = P(v), w = 2.6 * Math.sin((Math.PI * i) / 8); A.push([p[0] - w * 0.5, p[1] - w]); B.push([p[0] + w * 0.5, p[1] + w]); } return smooth([...A, ...B.reverse()], new Set([0, 8, 9])); };
  const C = [[20, 74, 36, 0], [96, 54, 26, 3], [152, 80, 38, 7]];
  const at = (i) => C.map(([x, l, h, s]) => { const k = i - s; return k === 0 ? cut(x, l, h, 0, 0.6) : k === 1 ? cut(x, l, h, 0.05, 1) : k === 2 ? cut(x, l, h, 0.5, 1.05) : ""; }).join("");
  return { exp: [1, 1, 5, 1, 1, 5, 2, 1, 1, 6, 2, 12, 12, 12, 12, 12], tile: TILE, layers: [loop(16, (_, i) => at(i))] };
};

// Sem tipo: lascas que sobem da borda, giram e encolhem.
make.arcane = () => {
  const r = rng(31), size = [1, 0.5, 0.75, 0.4];
  const S = Array.from({ length: 12 }, (_, i) => ({ x: ((i + 0.5 + (r() - 0.5) * 0.6) * TILE) / 12, s: 5.5 * size[i % 4] + 1.5, p: (i * 0.381) % 1, a: r() * TAU, d: (r() - 0.5) * 10 }));
  return { exp: Array(20).fill(2), tile: TILE, layers: [loop(20, (t) => S.map((o) => { const x = o.x, u = (t + o.p) % 1, s = o.s * Math.sin(Math.PI * clamp(u * 1.1 + 0.06)), y = 42 - 38 * ease(u), a = o.a + u * 1.6, px = x + o.d * u; if (s < 0.5) return ""; return poly([[0, -1.5], [0.72, 0], [0, 1.5], [-0.72, 0]].map(([p, q]) => [px + s * (p * Math.cos(a) - q * Math.sin(a)), y + s * (p * Math.sin(a) + q * Math.cos(a))])); }).join(""))] };
};

// Chamas em volta do retrato (176 × 215): nascem no contorno, lambem os lados para cima e coroam o alto.
make.portrait = () => {
  const r = rng(29), PW = 176, PH = 215, pad = 26, size = [1, 0.5, 0.8, 0.4, 0.9, 0.62], roots = [];
  for (let y = PH - 16; y > 24; y -= 21 + r() * 9) roots.push([13, y, -1], [PW - 13, y - 10, 1]);
  for (let x = 20; x < PW - 14; x += 17 + r() * 9) roots.push([x, 6, 0]);
  const L = roots.map(([x, y, s], i) => {
    const q = size[i % 6];
    return { x: x + pad, y: y + pad, dir: Math.PI / 2 - s * (0.36 + r() * 0.14), len: (s ? 92 : 34) * (0.45 + 0.55 * q), w: 17 * (0.7 + 0.35 * q), amp: s ? 0.12 : 0.26, wave: 1, turns: 1, phase: r() * TAU, life: (i * 0.381) % 1 };
  });
  return { exp: Array(24).fill(2), size: [PW + pad * 2, PH + pad * 2], pad, layers: [{ w: 1, h: 1, loose: 1 }, { w: 0.62, h: 0.68, loose: 0.55 }].map((k) => loop(24, (t) => L.map((o) => living(o, t, k)).join(""))) };
};

const made = new Map();
/** Os quadros de um efeito (fire, dark, ice, earth, poison, bolt, air, light, physical, arcane ou portrait). */
export function celFx(name) {
  const key = make[name] ? name : "arcane";
  if (!made.has(key)) made.set(key, make[key]());
  return made.get(key);
}

/** Tons de cada efeito, do fundo para a frente. */
export const FX_TONES = {
  fire: ["#8f2f17", "#e2601f", "#f8bf45"],
  dark: ["#3d2a66", "#6c48a6"],
  ice: ["#9adbe8", "#4f9db3"],
  earth: ["#8a6440", "#bd9160"],
  poison: ["#5f9130", "#cdea88"],
  bolt: ["#8d7a22", "#f6da48"],
  air: ["#5b8f86", "#b2ded3"],
  light: ["#8a7430", "#ffe48a"],
  physical: ["#aebbbb"],
  arcane: ["#a78bfa"],
  portrait: ["#a3361b", "#ee6b25"],
};
