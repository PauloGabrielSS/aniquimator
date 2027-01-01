// Efeitos 2D chapados (cel FX): formas cheias, sem brilho nem degradê, desenhadas quadro a quadro em vetor.
// Nada de arquivo pesado: cada efeito é desenhado na primeira vez que aparece e fica guardado (`celFx(nome)`).
//
// Tudo sai de poucas ideias: uma onda que corre pela forma (curva em S que vira C), base larga e firme, ponta fina,
// um ponto em que a forma estreita e solta um pedaço, tamanhos desiguais e no máximo três tons. O ritmo varia como
// no anime: golpe rápido (um desenho por quadro), impacto parado (o mesmo desenho por vários).
// Efeito: { exp: [quanto cada desenho fica, em 1/24 s], tile? | size?, caps? (altura do pé, para arredondar as pontas), half? (quantos
// desenhos o ladrilho vizinho anda na frente, para as metades não saírem iguais), wide? (largura sem ladrilho), lit? (a primeira camada recebe luz), parts? (peças que
// se movem inteiras), rest? (o desenho que fica quando nada se mexe), under? (camadas atrás das peças), seq? (o que toca ao rolar a
// arma), corner? e shift? (tamanho e recuo no fundo dela), layers: [[desenho, ...] por tom] }.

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
/** `smooth` sempre no mesmo sentido: as formas de uma camada somam, sem abrir buraco onde se cruzam. */
function same(p, sharp = new Set()) {
  const area = p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  return area > 0 ? smooth([...p].reverse(), new Set([...sharp].map((i) => p.length - 1 - i))) : smooth(p, sharp);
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
  const root = along(at, 0, top * k.h, (q) => w * k.w * ((1 - q) ** 1.3 + 0.5 * (1 - q) ** 6), true);
  const e = (u - 0.38) / 0.56; // vida da ponta que se solta
  const g = k.loose ? clamp(e) / k.loose : 0;
  if (!k.loose || e <= 0 || g >= 1) return root;
  const head = 0.98 + 0.56 * Math.max(0, u - 0.44) / wave, tail = neck - 0.1 + (head - neck) * g ** 1.7;
  const inset = (head - tail) * (1 - k.w) * 0.5;
  const fat = Math.min(w * 0.3, len * 0.13) * k.w * step(e / 0.3) * (1 - g ** 2.2);
  return fat < 0.35 ? root : root + along(at, tail + inset, head - inset * 1.4, (q) => fat * Math.sin(Math.PI * q ** 0.7) + 0.05, false);
}

/** Fita pelos pontos `pts`, com meia largura `half(k, i)`; `join` liga o contorno (reto ou curvo). */
function strip(pts, half, join = poly) {
  const L = [], Rr = [], n = pts.length - 1;
  pts.forEach((q, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], m = Math.hypot(x, y) || 1, h = Math.max(0.1, half(i / n, i));
    L.push([q[0] - (y / m) * h, q[1] + (x / m) * h]);
    Rr.push([q[0] + (y / m) * h, q[1] - (x / m) * h]);
  });
  return join([...L, ...Rr.reverse()]);
}

const loop = (n, draw) => Array.from({ length: n }, (_, i) => draw(i / n, i));

function flames({ seed, count, len, w, amp, wave = 1, turns = 1, y = 40, n = 16, tones, floor }) {
  const r = rng(seed);
  const size = [1, 0.55, 0.8, 0.42, 0.9, 0.6]; // grande, pequeno, médio… nunca em fila igual
  const big = (i) => (i === 0 || i === count - 1 ? 0.42 : size[i % 6]); // nas pontas, pequenas: o efeito acaba baixo
  const L = Array.from({ length: count }, (_, i) => ({
    x: Math.min(TILE - 22, Math.max(22, ((i + 0.5 + (r() - 0.5) * 0.55) * TILE) / count)), y, dir: Math.PI / 2 + (r() - 0.5) * 0.3, len: len * big(i) * (0.9 + r() * 0.25),
    w: w * (0.75 + 0.35 * big(i)), amp, wave, turns: turns * (big(i) < 0.58 ? 2 : 1), phase: r() * TAU, life: (i * 0.381 + r() * 0.1) % 1,
  }));
  return tones.map((k, j) => loop(n, (t) => L.map((o) => living(o, t, k)).join("") + `M0 ${y - floor[j]}V${y + 2}H${TILE}V${y - floor[j]}Z`));
}

const BLUNT_ICONS = ["warhammer", "mace", "spiked-mace", "gauntlet", "fist"];
const CUTS = /axe|machad|foice|espad|l[âa]mina|garra|rasgador|leque/i; // pesada ou de luta que corta
/** Arma que amassa em vez de cortar: pelo ícone escolhido; sem ele, pela categoria (Pesada e Luta), menos as que o nome diz que cortam. */
const isBlunt = (w) => (w.icon ? BLUNT_ICONS.includes(w.icon) : /heavy|brawling/i.test(w.category || "") && !CUTS.test(w.name || ""));
/** Arma de corrente ou chicote: pelo ícone escolhido; sem ele, pela categoria Mangual. */
const isChain = (w) => (w.icon ? ["flail", "whip", "nunchaku"].includes(w.icon) : /flail/i.test(w.category || ""));
/** Arma de fogo: pelo ícone escolhido; sem ele, pela categoria. */
const isGun = (w) => (w.icon ? ["pistol", "revolver", "cannon", "flamethrower"].includes(w.icon) : /firearm/i.test(w.category || ""));
/** O efeito de uma arma: o do tipo de dano; no físico, o do jeito como ela machuca (fogo, distância, mãos livres, corrente, concussiva ou lâmina). */
export const weaponFx = (w) => {
  if (w.type && !w.noType && w.type !== "physical") return w.type;
  if (isGun(w)) return "gun";
  if (!w.melee) return "ranged";
  if (w.name === "Unarmed Strike") return "fist";
  return isChain(w) ? "chain" : isBlunt(w) ? "blunt" : "physical";
};

const make = {};
make.fire = () => ({ exp: Array(24).fill(2), tile: TILE, layers: flames({ seed: 5, count: 9, len: 56, w: 17, amp: 0.22, wave: 1, n: 24, tones: [{ w: 1, h: 1, loose: 1 }, { w: 0.68, h: 0.74, loose: 0.62 }, { w: 0.44, h: 0.48, loose: 0 }], floor: [8, 5, 2.5] }), caps: [10, 7, 4.5], half: 12 });

// Trevas: um vazio que puxa tudo. As fitas da direita correm rente à borda e entram por baixo do disco; as da esquerda
// sobem em arco e entram por cima. Giram todas no mesmo sentido, aceleram e somem atrás dele. Só as fitas recebem luz.
make.dark = () => {
  const W = 528, N = 72, X = 196, Y = 6, R = 22, EDGE = 35, r = rng(61), frames = (draw) => Array.from({ length: N }, (_, i) => draw(i / N));
  const shape = (p) => same(p);
  // O caminho de cada fita, em passos iguais: a borda, a entrada na órbita e a espiral.
  const ways = Array.from({ length: 30 }, (_, i) => {
    const right = i % 3 !== 0, far = 0.5 + r() * 0.5, lane = r() * 7, pts = [];
    if (right) for (let k = 0; k <= 40; k++) { const v = k / 40; pts.push([X + (W - X) * far * (1 - v), 40 - lane * (1 - v) ** 0.7 + (Y + EDGE - 40) * v]); }
    else { const x0 = X - (X - 6) * far; for (let k = 0; k <= 40; k++) { const v = k / 40, b = [(1 - v) ** 3, 3 * v * (1 - v) ** 2, 3 * v * v * (1 - v), v ** 3]; pts.push([b[0] * x0 + b[1] * (x0 + (X - x0) * 0.6) + b[2] * (X - 52) + b[3] * X, b[0] * (40 - lane * 0.4) + b[1] * 40 + b[2] * (Y - EDGE) + b[3] * (Y - EDGE)]); } }
    for (let k = 1; k <= 50; k++) { const v = k / 50, a = (right ? 0.25 : 0.75) * TAU + v * 1.35 * TAU, q = EDGE - (EDGE - 11) * v ** 0.9; pts.push([X + q * Math.cos(a), Y + q * Math.sin(a)]); }
    const run = [0];
    pts.forEach((p, k) => k && run.push(run[k - 1] + Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1])));
    const at = (s) => { let k = 1; while (k < run.length - 1 && run[k] < s) k++; const v = clamp((s - run[k - 1]) / (run[k] - run[k - 1] || 1)); return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * v, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * v]; };
    return { at, len: run.at(-1), p: (i * 0.382) % 1, w: 2.2 + r() * r() * 6, wave: r() * TAU };
  });
  const ribbons = frames((t) => {
    const pool = [[-26, 43]];
    for (let j = 0; j <= 24; j++) pool.push([-16 + (j * (W + 32)) / 24, 42 - (2.2 + 1.7 * Math.sin(j * 1.7 + 4 + TAU * t) + 1.2 * Math.sin(j * 2.9 - TAU * t)) * Math.min(1, j / 2, (24 - j) / 2)]);
    return shape([...pool, [W + 26, 43]]) + ways.map((o) => {
      const u = (t + o.p) % 1, head = o.len * Math.min(1, (u * 1.16) ** 1.5), tail = o.len * Math.max(0, u * 1.16 - 0.15) ** 1.5; // acelera e estica perto do disco
      if (head - tail < 6 || tail >= o.len) return "";
      const pts = Array.from({ length: 15 }, (_, j) => { const s = tail + ((Math.min(head, o.len) - tail) * j) / 14, [x, y] = o.at(s); return [x, y + 1.3 * Math.sin(s * 0.055 + o.wave - TAU * t) * clamp(1 - s / o.len * 1.6)]; });
      return strip(pts, (v) => o.w * Math.min(1, 0.35 + u) * Math.sin(Math.PI * (0.05 + 0.9 * v)) ** 0.8, shape);
    }).join("");
  });
  // O anel: três luas de espessuras diferentes, girando em volta do disco.
  const moon = (q, thick, a0, sweep) => {
    const out = [], back = [];
    for (let j = 0; j <= 18; j++) { const a = a0 + (sweep * j) / 18, z = Math.sin((Math.PI * j) / 18); out.push([X + (q + thick * z) * Math.cos(a), Y + (q + thick * z) * Math.sin(a)]); back.unshift([X + (q - 0.6 * z) * Math.cos(a), Y + (q - 0.6 * z) * Math.sin(a)]); }
    return shape([...out, ...back]);
  };
  const size = (t) => R * (1 + 0.05 * Math.sin(2 * TAU * t));
  const ring = frames((t) => moon(size(t), 7, TAU * t - 2.4, 3.7) + moon(size(t) * 1.02, 4.4, TAU * t + 1.5, 2.1) + moon(size(t) * 1.4, 2.4, 2 * TAU * t + 0.4, 1.8));
  const disc = frames((t) => shape(Array.from({ length: 18 }, (_, j) => { const q = size(t) + 0.7 * Math.sin(j * 2.1 + TAU * t), a = (j / 18) * TAU; return [X + q * Math.cos(a), Y + q * Math.sin(a)]; })));
  return { exp: Array(N).fill(2), wide: W, lit: true, corner: 1, shift: 96, layers: [ribbons, ring, disc] };
};

// Terra: espigões rasgam o chão em sequência, um lado de cada vez, seguram e recolhem na mesma ordem, com poeira e cacos.
// As pedras foram desenhadas à mão (unidade 100): contorno, plano de luz, plano de sombra e uma rachadura. Cada peça
// (`parts`) guarda a pedra e onde ela está em cada desenho; a poeira vem nas camadas, por cima.
const points = (s) => s.split(" ").map((a) => a.split(",").map(Number));
const STONES = {
  spike: ["-25,52 -31,22 -24,8 -28,-14 -17,-24 -5,-56 5,-47 9,-22 20,-14 17,10 27,26 29,52", "-31,22 -24,8 -28,-14 -17,-24 -5,-56 -6,-30 -12,-18 -9,2 -17,16 -14,34 -24,44", "-5,-56 5,-47 9,-22 20,-14 17,10 27,26 29,52 2,52 7,30 -1,18 7,0 0,-14 2,-32", "-9,2 -5,3 -6,14 0,24 -2,36 -5,25 -10,15"],
  slab: ["-60,8 -55,-10 -31,-18 -27,-26 8,-30 14,-22 47,-25 60,-9 54,3 57,14 24,23 15,17 -12,22 -38,19", "-55,-10 -31,-18 -27,-26 8,-30 14,-22 47,-25 53,-18 22,-10 9,-13 -17,-8 -24,-2 -47,0", "60,-9 54,3 57,14 24,23 15,17 -12,22 -38,19 -60,8 -33,9 -14,7 2,12 20,8 27,-2 44,-5 53,-18"],
  block: ["-52,14 -46,-16 -31,-21 -24,-39 5,-47 19,-38 39,-35 51,-9 45,5 48,22 21,33 -9,28 -25,35 -44,26", "-46,-16 -31,-21 -24,-39 5,-47 19,-38 7,-25 -7,-29 -15,-13 -29,-9 -38,-3", "19,-38 39,-35 51,-9 45,5 48,22 21,33 -9,28 -25,35 -44,26 -39,17 -20,20 -9,8 9,13 15,-4 7,-12 7,-25"],
  chip: ["-34,8 -28,-12 -11,-27 19,-22 34,-3 24,10 27,18 3,26 -20,19", "-28,-12 -11,-27 19,-22 7,-9 -7,-10 -16,3 -28,4", "19,-22 34,-3 24,10 27,18 3,26 -20,19 -7,13 5,14 13,1 7,-9"],
};
/** Os caminhos de uma pedra: [contorno, luz, sombra, rachadura]. Espelhada, luz e sombra trocam: a luz não muda de lado. */
const stone = (kind, mirror) => {
  const [out, light, shade, crack = ""] = STONES[kind].map((s) => poly(points(s).map(([x, y]) => [mirror ? -x : x, y])));
  return mirror ? [out, shade, light, crack] : [out, light, shade, crack];
};
make.earth = () => {
  const W = 528, N = 64, place = (x, y, s, a = 0) => `translate(${f(x)} ${f(y)}) rotate(${f(a * 57.3)}) scale(${(s / 100).toFixed(3)})`;
  const spikes = [[40, 26, 0.5], [74, 44, 0.42], [104, 34, 0.62], [140, 74, 0.36], [176, 50, 0.55], [206, 30, 0.66], [300, 24, -0.5], [332, 40, -0.62], [366, 62, -0.4], [402, 92, -0.3], [440, 54, -0.52], [474, 34, -0.64]]
    .map(([x, s, a], i) => ({ i, x, s, a, at: i < 6 ? 0.02 + i * 0.022 : 0.5 + (11 - i) * 0.022 }));
  const life = (p, t) => (t - p.at + 1) % 1;
  const frames = (draw) => Array.from({ length: N }, (_, i) => draw(i / N));
  const parts = [...spikes].sort((a, b) => a.s - b.s).map((p) => ({
    shape: stone("spike", p.a < 0),
    at: frames((t) => {
      // Passa um pouco do tamanho, assenta, segura e recolhe devagar.
      const u = life(p, t), z = u < 0.03 ? 1.13 * ease(u / 0.03) : u < 0.055 ? 1.13 - 0.13 * step((u - 0.03) / 0.025) : u < 0.3 ? 1 : 1 - step((u - 0.3) / 0.13), len = p.s * 1.02;
      return z < 0.02 ? "" : place(p.x + Math.sin(p.a) * len * ((z - 1) * 0.9 + 0.5), 43 - Math.cos(p.a) * len * (z - 0.5) * 0.98, p.s * 1.08, p.a);
    }),
  }));
  for (const p of spikes) {
    const r = rng(200 + p.i);
    for (let j = 0; j < 4; j++) {
      const d = Math.sign(p.a) * (8 + r() * 34), h = 60 + r() * 70, s = 3 + r() * 5, spin = 6 * (r() - 0.3);
      parts.push({ shape: stone("chip"), at: frames((t) => { const v = life(p, t) / 0.2; return v < 1 ? place(p.x + d * v * 1.3, 38 - h * v * (1 - v) * 1.1, s, v * spin) : ""; }) });
    }
  }
  // Cascalho em montinhos, com vãos: fica parado.
  const r = rng(77);
  for (let x = 2, n = 0; x < W - 6;) {
    const pile = 0.5 + 0.5 * Math.sin(x / 31 + 1) * Math.sin(x / 83);
    if (pile < 0.34 && r() < 0.75) { x += 5 + r() * 9; continue; }
    const s = 5 + r() * 9 + pile * pile * 17;
    parts.push({ shape: stone(["chip", "slab", "chip", "block"][n++ % 4]), still: place(x + s * 0.4, 41 - s * 0.05, s, (r() - 0.5) * 0.5) });
    x += s * (0.62 + r() * 0.5);
  }
  // Poeira: nuvens que abrem depressa para os lados e somem pela casca.
  const puff = (x, y, s, dir, full) => {
    const out = [], back = [], open = full >= 1 ? Math.PI : Math.PI * (0.4 + 0.5 * full);
    for (let i = 0; i <= 12; i++) {
      const a = dir - open + (2 * open * i) / 12, q = s * (1 - Math.max(0.08, full) * 1.5 * Math.cos(((a - dir) * Math.PI) / 2 / open));
      out.push([x + s * Math.cos(a), y + s * 0.86 * Math.sin(a)]);
      if (full < 1) back.unshift([x + q * Math.cos(a), y + q * 0.86 * Math.sin(a)]);
    }
    return smooth(full >= 1 ? out.slice(0, 12) : [...out, ...back]);
  };
  const dust = frames((t) => {
    const two = ["", ""];
    for (const p of spikes) {
      const u = life(p, t) / 0.34, s = 6 + p.s * 0.17, q = rng(90 + p.i);
      if (u <= 0 || u >= 1) continue;
      for (let i = 0; i < 8; i++) {
        const side = i % 2 ? 1 : -1, k = 0.25 + q() * 0.85, late = q() * 0.16, v = clamp((u - late) / (1 - late)), size = s * (0.42 + q() * 0.5) * (0.4 + 0.6 * ease(v * 1.8 > 1 ? 1 : v * 1.8)) * (1 - 0.3 * v);
        const x = p.x + side * k * s * 2.1 * ease(v), y = 41 - size * 0.45 - ease(v) * s * (0.15 + 0.5 * q()), full = v < 0.34 ? 1 : 1 - clamp((v - 0.34) / 0.6), dir = Math.atan2(-0.8, side * 0.7);
        if (v <= 0 || full < 0.03) continue;
        two[0] += puff(x, y, size, dir, full);
        if (full > 0.5) two[1] += puff(x - size * 0.17, y - size * 0.2, size * 0.74, dir, full >= 1 ? 1 : full * 0.8);
      }
    }
    return two;
  });
  return { exp: Array(N).fill(2), wide: W, rest: 16, seq: Array.from({ length: 37 }, (_, i) => (16 + i) % 37), corner: 1, parts, layers: [0, 1].map((k) => dust.map((d) => d[k])) };
};

// Gelo: cristais que se ramificam. Uma faísca vira o cristal do meio e os outros saem dele em ângulo; cada um nasce
// branco e ganha as faces, brilha por um instante, trinca e estilhaça. Desenhados à mão, com o pé em y = 0 e altura 100:
// corpo, o fundo escuro visto através, as faces claras e as arestas brancas (o contrário da pedra: a borda é que brilha).
const CRYSTALS = {
  prism: ["-17,0 -20,-71 -5,-100 15,-77 19,0", "-3,-64 5,-66 7,-38 1,-22 6,0 -5,0 -7,-30|10,-74 15,-77 19,0 12,0 9,-34", "-20,-71 -5,-100 -3,-68 -9,-52 -8,-16 -17,0|-5,-100 15,-77 8,-70 -1,-76", "-20,-71 -5,-100 15,-77 13.4,-76 -5,-96.5 -18,-70.5 -15.2,-6 -17,0|-4.6,-97 -3.4,-97 -1.6,-67 -5,-8 -3.4,-66|8,-71 9.6,-71 9,-44 7.6,-58"],
  shard: ["-13,0 -18,-44 -12,-58 1,-100 9,-69 14,-52 15,0", "-2,-50 4,-60 6,-30 2,0 -5,0 -3,-28|9,-69 14,-52 15,0 9,0 7,-34", "-18,-44 -12,-58 1,-100 -2,-62 -8,-46 -9,-14 -13,0", "-18,-44 -12,-58 1,-100 1,-94 -10.4,-57 -16,-43.6 -11.6,-5 -13,0|1,-97 2.4,-95 -.4,-61 -4,-12 -2.4,-60"],
  stub: ["-27,0 -29,-58 -12,-96 17,-100 31,-66 28,0", "-8,-52 4,-58 9,-30 3,0 -10,0|17,-100 31,-66 28,0 17,0 14,-52", "-29,-58 -12,-96 17,-100 9,-74 -8,-66 -17,-44 -19,-12 -27,0", "-29,-58 -12,-96 17,-100 16,-96 -11,-92 -26,-57 -24.4,-6 -27,0|16,-96 18,-95 11.4,-73 9,-20 8.4,-73|9,-74 -8,-66 -8,-63.6 9.4,-71.4"],
};
make.ice = () => {
  const W = 528, N = 72, frames = (draw) => Array.from({ length: N }, (_, i) => draw(i / N));
  // Grupos desiguais: x, quando nasce, e os cristais [forma, dx, altura, giro, atraso], do eixo para os braços.
  const groups = [
    [132, 0.02, [["stub", 0, 52, 0.06, 0], ["prism", -15, 42, -0.5, 0.02], ["shard", 17, 62, 0.3, 0.035], ["prism", -34, 25, -0.82, 0.055], ["shard", 37, 30, 0.72, 0.065], ["stub", 52, 12, 0.3, 0.085], ["stub", -52, 11, -0.3, 0.08]]],
    [392, 0.3, [["prism", 2, 46, -0.12, 0], ["stub", -18, 27, -0.42, 0.025], ["shard", 20, 36, 0.46, 0.035], ["shard", -38, 21, -0.86, 0.055], ["stub", 38, 12, 0.5, 0.07]]],
    [274, 0.52, [["stub", 0, 18, 0.1, 0], ["shard", -13, 22, -0.5, 0.02], ["shard", 12, 15, 0.55, 0.03]]],
    [492, 0.6, [["shard", 0, 17, 0.2, 0], ["stub", -10, 9, -0.3, 0.02]]],
    [34, 0.7, [["shard", 0, 20, -0.2, 0], ["stub", 11, 10, 0.3, 0.02]]],
  ];
  const age = (at, t) => (t - at + 1) % 1, end = (late) => 0.84 + late * 0.6;
  const star = (x, y, s) => (s < 0.4 ? "" : poly([[0, -1.5], [0.2, -0.2], [1, 0], [0.2, 0.2], [0, 1.5], [-0.2, 0.2], [-1, 0], [-0.2, -0.2]].map(([a, b]) => [x + a * s, y + b * s])));
  const parts = groups.flatMap(([x, at, list]) => [...list].reverse().flatMap(([kind, dx, h, a, late]) => {
    const shape = CRYSTALS[kind].map((s) => s.split("|").map((q) => poly(points(q))).join(""));
    const place = (t) => {
      const u = age(at, t), v = u - late;
      if (v < 0 || u > end(late)) return "";
      const grow = v < 0.022 ? 1.14 * ease(v / 0.022) : v < 0.045 ? 1.14 - 0.14 * step((v - 0.022) / 0.023) : 1, shake = u > end(late) - 0.05 ? Math.sin(u * 900) * 0.9 : 0;
      return `translate(${f(x + dx + shake)} 42) rotate(${f(a * 57.3)}) scale(${((h / 100) * (0.55 + 0.45 * grow)).toFixed(3)} ${((h / 100) * grow).toFixed(3)})`;
    };
    return [{ kind: "ice", shape, at: frames(place) }, { kind: "flash", shape: [shape[0]], at: frames((t) => (age(at, t) - late < 0.03 ? place(t) : "")) }];
  }));
  const mist = frames((t) => {
    const r = rng(7);
    return Array.from({ length: 13 }, (_, i) => {
      const x = ((i + 0.5) * W) / 13 + (r() - 0.5) * 20 + 9 * Math.sin(TAU * t + r() * 6), s = 17 + r() * 17, y = 42 - 2.2 * Math.sin(TAU * (t + r())), k = s * (0.86 + 0.14 * Math.sin(TAU * (t + r())));
      return smooth(Array.from({ length: 9 }, (_, j) => [x + k * Math.cos((j / 9) * TAU), y + k * 0.5 * Math.sin((j / 9) * TAU)]));
    }).join("");
  });
  const shards = frames((t) => groups.map(([x, at, list], g) => {
    const b = (age(at, t) - 0.845) / 0.15, r = rng(400 + g), h = list[0][2];
    if (b <= 0 || b >= 1) return "";
    return Array.from({ length: Math.ceil(7 + h * 0.3) }, () => {
      const d = (r() - 0.5) * h * 2.1, z = r() * h * 0.85, s = (1.6 + r() * 4.6) * (1 - 0.5 * b), px = x + d * (0.5 + 0.75 * ease(b)), py = 40 - z - (16 + r() * 12) * ease(b) + 70 * b * b * r(), a = b * 7 * (r() - 0.5) + r() * 6, c = Math.cos(a), n = Math.sin(a);
      return py < 42 ? poly([[px + s * 1.5 * n, py - s * 1.5 * c], [px + s * 0.6 * c, py + s * 0.6 * n], [px - s * n, py + s * c], [px - s * 0.55 * c, py - s * 0.55 * n]]) : "";
    }).join("");
  }).join(""));
  const glints = frames((t) => groups.map(([x, at, list], g) => {
    const u = age(at, t), seed = (u + 0.03) % 1;
    return (seed < 0.03 ? star(x, 40, 9 * Math.sin((Math.PI * seed) / 0.03)) : "") + [...list].reverse().map(([, dx, h, a, late], i) => {
      const q = ((u * 2.1 + i * 0.37 + g * 0.2) % 1) / 0.11;
      return u > 0.14 && u < end(late) - 0.06 && h > 19 && q < 1 ? star(x + dx + Math.sin(a) * h * 0.93, 42 - Math.cos(a) * h * 0.93, (3.2 + h * 0.055) * Math.sin(Math.PI * q)) : "";
    }).join("");
  }).join(""));
  // Ao rolar a arma: trinca, estilhaça e nasce de novo.
  return { exp: Array(N).fill(2), wide: W, rest: 24, seq: Array.from({ length: 41 }, (_, i) => (56 + i) % N), corner: 1.15, shift: 62, parts, under: 1, layers: [mist, shards, glints] };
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

// Raio: um por vez, em quatro tempos. As duas pontas acendem, ele aparece inteiro, quebra em fios no mesmo caminho e
// some; depois, silêncio. Grosso nas dobras, fino entre elas. Ocupa a borda toda (`wide`), sem ladrilho.
make.bolt = () => {
  const one = (seed, x0, x1, up) => {
    const r = rng(seed), turns = [], path = [], bend = new Set();
    for (let i = 0, x = x0, y = 40; x < x1; i++) {
      turns.push([x, y]);
      x += i % 2 ? 30 + r() * 26 : 12 + r() * 16;
      y = i % 2 ? 38 - r() * 5 : 38 - up * (r() < 0.55 ? 1 : 0.4 + r() * 0.25);
    }
    turns.push([x1, 40]);
    turns.slice(0, -1).forEach((a, i) => {
      const b = turns[i + 1], n = 3 + Math.floor(r() * 3);
      bend.add(path.length);
      for (let k = 0; k < n; k++) {
        const t = k / n, j = k ? (r() - 0.5) * 5 : 0;
        path.push([a[0] + (b[0] - a[0]) * t + j * 0.4, a[1] + (b[1] - a[1]) * t + j]);
      }
    });
    path.push(turns.at(-1));
    const w = path.map((_, i) => 1 + r() * 2.2 + (bend.has(i) ? 2.9 : 0));
    const body = (k) => strip(path, (v, i) => Math.max(0.4, w[i] * k * Math.sin(Math.PI * (0.06 + v * 0.88)) ** 0.5));
    const bits = (k, gap) => path.map((_, i) => (i % (3 + gap) === 1 && i < path.length - 2 ? strip(path.slice(i, i + 3), (v) => k * Math.sin(Math.PI * (0.1 + 0.8 * v)) + 0.2) : "")).join("");
    const twig = (at, dx, dy) => { const [x, y] = path[Math.floor(path.length * at)]; return strip([[x, y], [x + dx * 0.35, y + dy * 0.6], [x + dx * 0.6, y + dy * 0.5], [x + dx, y + dy]], (v) => 1.3 * (1 - v) + 0.25); };
    const spark = ([x, y], k) => poly(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU, l = k * (i % 2 ? 0.35 : 0.7 + r() * 0.6); return [x + l * Math.cos(a), y + l * 0.8 * Math.sin(a)]; }));
    return [
      [spark(path[1], 6) + spark(path.at(-2), 5), "", 3],
      [body(1.35) + twig(0.38, 16, -15) + twig(0.66, -15, -12), body(0.42), 2],
      [body(0.85) + twig(0.38, 20, -18), body(0.3), 2],
      [body(1.35), body(0.42), 1],
      [bits(1, 0), "", 2],
      [bits(0.6, 2), "", 2],
    ];
  };
  const all = [[7, 14, 300, 36, 13], [23, 230, 512, 38, 9], [61, 90, 410, 30, 16]].flatMap(([seed, x0, x1, up, rest]) => [...one(seed, x0, x1, up), ["", "", rest]]);
  return { exp: all.map((d) => d[2]), wide: 528, rest: 1, seq: [1, 2, 3, 4, 5, 6, 0], layers: [0, 1].map((k) => all.map((d) => d[k])) };
};

// Luz do fogo que cai no painel de baixo: uma mancha chapada que acompanha as chamas (576 de largura).
make.pool = () => ({
  exp: Array(24).fill(2), wide: 576,
  layers: [loop(24, (t) => smooth([[14, -2], ...Array.from({ length: 17 }, (_, x) => [20 + x * 33.5, 5 + 4.5 * (1 + Math.sin(x * 1.9 + TAU * t) * 0.6 + Math.sin(x * 0.83 - TAU * t) * 0.5)]), [562, -2]]))],
});

// Ar: um sopro só atravessa a borda inteira, da esquerda para a direita, e leva folhas; depois, uma pausa. Os riscos
// seguem a mesma corrente em alturas diferentes, e as folhas giram nela (pelo avesso, ficam escuras).
make.air = () => {
  const W = 528, N = 80, LIFE = 0.5, layers = [[], [], []]; // avesso, corpo, luz
  const Y = [30, 8, 22, -14, 34, 14, -2, 26, 38, 2, 18, -22, 32, 10, 24], LONG = [0.34, 0.2, 0.42, 0.16, 0.24, 0.3, 0.22, 0.14, 0.4, 0.26, 0.18, 0.12, 0.28, 0.36, 0.2], FAT = [3.6, 2, 4.6, 1.4, 2.2, 3, 1.8, 1.3, 2.6, 2.2, 3.4, 1.1, 1.6, 2.4, 1.4];
  const streaks = Y.map((y, k) => ({ y, l: LONG[k], w: FAT[k], amp: 5 + ((k * 7) % 5) * 2.4, p: ((k * 0.382) % 1) * 0.5 }));
  const leaves = [[18, 9.5], [-6, 6.5], [30, 7.5], [6, 12], [-18, 5.5], [24, 6], [12, 8.5], [34, 5], [0, 7], [20, 11], [-12, 6]].map(([y, s], k) => ({ y, s, k, p: 0.06 + ((k * 0.618) % 1) * 0.42, turns: 1.5 + ((k * 3) % 4) * 0.5 }));
  const flow = (x, y, amp, t) => y - amp * Math.sin(x / 92 - TAU * t) - 4 * Math.sin(x / 41 + TAU * t * 2) - 10 * Math.exp(-(((x - 264) / 150) ** 2));
  const low = (x, y, wide) => 39 + (y - 39) * step(Math.min(x, W - x) / wide + 0.13); // perto das pontas, tudo desce até a borda
  const half = (w) => (v) => w * (v < 0.7 ? Math.sin((Math.PI / 2) * (v / 0.7)) ** 1.3 : Math.max(0, Math.cos((Math.PI / 2) * ((v - 0.7) / 0.3))) ** 0.85) + 0.12; // cauda longa, cabeça curta
  const leaf = (x, y, a, s, flip) => same([[-1, 0], [-0.4, -0.46], [0.35, -0.4], [1.05, 0.05], [0.35, 0.36], [-0.4, 0.38]].map(([p, q]) => [x + s * (p * Math.cos(a) - q * flip * Math.sin(a)), y + s * (p * Math.sin(a) + q * flip * Math.cos(a))]), new Set([0, 3]));
  for (let i = 0; i < N; i++) {
    const t = i / N, D = ["", "", ""];
    streaks.forEach((o, k) => {
      const v = (t - o.p) / LIFE;
      if (v <= 0 || v >= 1) return;
      const head = -0.12 + 1.4 * v, b = Math.min(1.03, head), a = Math.max(-0.03, head - o.l * (1.2 - 0.3 * v));
      if (b - a < 0.03) return;
      const pts = Array.from({ length: 17 }, (_, j) => { const x = (a + ((b - a) * j) / 16) * W; return [x, low(x, flow(x, o.y, o.amp, t), 210)]; });
      D[k % 5 === 2 ? 2 : k % 2 ? 0 : 1] += strip(pts, half(o.w), (p) => same(p, new Set([16, 17])));
    });
    leaves.forEach((o) => {
      const v = (t - o.p) / LIFE, flip = Math.cos(v * TAU * o.turns * 1.6 + o.k * 2);
      if (v <= 0 || v >= 1 || Math.abs(flip) < 0.06) return;
      const x = (-0.04 + 1.1 * (0.75 * v + 0.25 * v * v)) * W, a = v * TAU * o.turns + o.k;
      D[flip < 0 ? 0 : o.k % 3 ? 1 : 2] += leaf(x, low(x, flow(x, o.y, 9, t) + 6 * Math.sin(v * 11 + o.k), 170), 0.35 * (Math.sin(a) + a), o.s * Math.min(1, v * 9, (1 - v) * 9), Math.abs(flip) * 0.95 + 0.05);
    });
    D.forEach((d, j) => layers[j].push(d));
  }
  const rest = 26, seq = Array.from({ length: N / 2 }, (_, i) => (rest + i * 2) % N); // ao rolar a arma, uma volta no dobro da velocidade
  return { exp: Array(N).fill(1.5), wide: W, rest, seq, corner: 1, shift: 120, layers };
};

// Luz: duas fitas largas que correm sobre a borda e torcem no ar, uma contra a outra. Onde a fita vira de lado ela
// afina até um fio; a frente é clara e o avesso, dourado. É caminho de energia, não símbolo: nada de sol, asa ou feixe.
make.light = () => {
  const W = 528, N = 96, M = 64, layers = [[], [], [], []];
  const BANDS = [[1, 30, 17, 0, 1, 1.35], [19, 18, 10, 2.2, -1, 1.8]]; // altura, onda, meia largura, fase, sentido, voltas
  for (let i = 0; i < N; i++) {
    const t = i / N, D = ["", "", "", ""]; // avesso, luz do avesso, frente, luz da frente
    for (const [y0, amp, w, ph, dir, turns] of BANDS) {
      const run = TAU * t * dir;
      const mid = (s) => {
        const e = step(s * 3.2) * step((1 - s) * 3.2); // as pontas nascem e morrem na borda
        return [-6 + s * (W + 12) + 10 * Math.sin(s * 9 - run + ph) * e, 41 - (41 - y0) * e + amp * e * (0.62 * Math.sin(s * TAU * 1.25 - run + ph) + 0.38 * Math.sin(s * TAU * 2.4 - run * 2 + ph * 2))];
      };
      const P = Array.from({ length: M + 1 }, (_, j) => {
        const s = j / M, p = mid(s), q = mid(s + 0.004), m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const face = Math.cos(s * TAU * turns - run + ph * 1.3); // 1: de frente; -1: pelo avesso
        return { s, p, face, n: [-(q[1] - p[1]) / m, (q[0] - p[0]) / m], h: Math.max(0.9, Math.abs(face) * w * Math.min(1, s * 5, (1 - s) * 5) ** 0.7 * (0.8 + 0.2 * Math.sin(s * 15 + TAU * t))) };
      });
      // Cada trecho seguido que passa em `ok`, da margem `a` até a `b` (em meias larguras; negativo é para cima).
      const part = (ok, a, b) => {
        let out = "", g = [];
        const edge = (o, v) => [o.p[0] + o.n[0] * o.h * v, o.p[1] + o.n[1] * o.h * v];
        const close = () => {
          if (g.length > 3) out += same([...g.map((o) => edge(o, a(o))), ...[...g].reverse().map((o) => edge(o, b(o)))], new Set([0, g.length - 1, g.length, 2 * g.length - 1]));
          g = [];
        };
        P.forEach((o) => { if (ok(o)) g.push(o); else { if (g.length) g.push(o); close(); } });
        close();
        return out;
      };
      D[0] += part((o) => o.face < 0, () => 1, () => -1);
      D[1] += part((o) => o.face < -0.2, () => 0.95, () => 0.42);
      D[2] += part((o) => o.face >= 0, () => 1, () => -1);
      D[3] += part((o) => o.face > 0.12, () => -0.95, (o) => -0.1 - 0.25 * Math.sin(o.s * 20 - TAU * t * 2));
    }
    const skin = [[-20, 43]];
    for (let j = 0; j <= 30; j++) { const x = -14 + (j * (W + 28)) / 30; skin.push([x, 42 - (2.4 + 1.2 * Math.sin(x * 0.045 + TAU * t) + 0.7 * Math.sin(x * 0.11 - TAU * t)) * Math.min(1, j / 3, (30 - j) / 3)]); }
    D[2] += same([...skin, [W + 20, 43]]);
    // Gotas levadas pela corrente das fitas.
    for (let k = 0; k < 14; k++) {
      const u = (t * (1 + (k % 2)) + k * 0.382) % 1, x = 40 + ((k * 131) % (W - 80)) + 34 * u, y = 30 - 4 * ((k * 3) % 5) - 30 * u + 6 * Math.sin(u * 7 + k), q = (1 + (2 * ((k * 5) % 7)) / 7) * Math.sin(Math.PI * u) ** 0.7;
      if (q > 0.5) D[k % 3 ? 2 : 3] += same([[x - 2.8 * q, y + 1.9 * q], [x - 0.5 * q, y - 0.9 * q], [x + q, y - 0.7 * q], [x + 0.9 * q, y + 0.5 * q], [x, y + q]], new Set([0]));
    }
    D.forEach((d, j) => layers[j].push(d));
  }
  const seq = Array.from({ length: N / 2 }, (_, i) => (54 + i * 2) % N); // ao rolar a arma, uma volta no dobro da velocidade
  return { exp: Array(N).fill(1.5), wide: W, rest: 54, seq, corner: 1, shift: 120, layers };
};

// Cura: a borda vira terra viva. Cada broto cresce em dois impulsos, desenrolando a ponta, e abre as folhas uma a uma;
// os maiores florescem, soltam as pétalas para cima e só então se recolhem. Tudo lento e preso à borda.
make.heal = () => {
  const W = 528, N = 96, M = 14, layers = [[], [], [], []]; // caule e sombra, folha, luz e pétala, sombra da pétala
  const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const back = (x) => 1 + 2.5 * (clamp(x) - 1) ** 3 + 1.5 * (clamp(x) - 1) ** 2; // abre um pouco demais e volta
  const UP = -Math.PI / 2;
  // [x, altura, inclinação, quando nasce, grossura, folhas, flor?, lado para que enrola]
  const plants = [[150, 78, 0.34, 0, 4.6, 5, 1, 1], [192, 46, -0.5, 0.1, 3.4, 3, 0, -1], [108, 40, 0.6, 0.17, 3.1, 3, 0, 1], [228, 24, 0.5, 0.26, 2.3, 2, 0, 1], [374, 58, -0.38, 0.46, 4, 4, 1, -1], [412, 34, 0.55, 0.55, 2.9, 3, 0, 1], [336, 28, -0.6, 0.6, 2.5, 2, 0, -1], [52, 22, -0.4, 0.72, 2.2, 2, 0, -1], [482, 28, 0.3, 0.8, 2.5, 2, 0, 1], [284, 34, 0.35, 0.78, 2.9, 3, 0, 1], [446, 18, -0.3, 0.3, 2, 1, 0, -1], [78, 17, 0.4, 0.4, 2, 1, 0, 1]];
  /** Folha de (x, y) na direção `d`: inteira e só a metade de baixo. */
  const leaf = (x, y, d, l, w, bend = 0) => {
    const at = ([u, v]) => { const q = v * w + bend * l * u * u; return [x + l * u * Math.cos(d) - q * Math.sin(d), y + l * u * Math.sin(d) + q * Math.cos(d)]; };
    return [same([[0, 0], [0.22, -0.72], [0.55, -1], [0.84, -0.5], [1.04, 0], [0.84, 0.5], [0.55, 1], [0.22, 0.72]].map(at), new Set([0, 4])), same([[0.04, 0.06], [0.35, 0.05], [0.7, 0.04], [1.03, 0], [0.84, 0.5], [0.55, 1], [0.22, 0.72]].map(at), new Set([0, 3]))];
  };
  /** O caule na idade `u`: os pontos, o rumo em cada um, quanto cresceu e quanto já se recolheu. */
  const stem = ([x, h, bend, , , , flower, side], u, t) => {
    const g = 0.56 * step(u / 0.151) + 0.44 * step((u / 0.36 - 0.5) / 0.5), out = step((u - 0.76) / 0.19);
    const H = h * (0.12 + 0.88 * g * (1 - out * 0.96)), sway = 0.09 * Math.sin(TAU * t * 2 + x * 0.02) * (1 - out), hook = side * (4.6 * (1 - g) + (flower ? 0.15 : 2.6) + out * 2.4);
    const pts = [[x, 45]], dirs = [];
    for (let j = 1; j <= M; j++) {
      const v = j / M, a = (bend * 0.9 + sway) * v * 1.5 - bend * 0.35 * (1 - v) + hook * Math.max(0, (v - 0.58) / 0.42) ** 1.5, s = (1.1 * H * (1 - 0.35 * Math.max(0, (v - 0.6) / 0.4))) / M;
      pts.push([pts[j - 1][0] + Math.sin(a) * s, pts[j - 1][1] - Math.cos(a) * s]);
      dirs.push(a);
    }
    return { pts, dirs: [dirs[0], ...dirs], g, out };
  };
  for (let i = 0; i < N; i++) {
    const t = i / N, D = ["", "", "", ""];
    plants.forEach((o, z) => {
      const [, h, , born, w, count, flower] = o, u = (t - born + 1) % 1;
      if (u > 0.94) return;
      const { pts, dirs, g, out } = stem(o, u, t), thick = (0.35 + 0.65 * clamp(g * (1 - out) * 1.6)) * w * 0.5;
      D[0] += strip(pts, (v) => thick * (1.25 - 0.85 * v) + (flower ? 0 : 0.28 * w * bump(v, 1, 0.16)), same);
      for (let k = 0; k < count; k++) {
        const v = 0.24 + (0.5 * k) / Math.max(1, count - 1), q = back((g - v * 0.82) / 0.3) * (1 - step((out - 0.25 - 0.5 * (1 - v)) / 0.35));
        if (g < v * 0.82 || q < 0.08) continue;
        const j = Math.round(v * M), turn = k % 2 ? 1 : -1, l = (h * 0.26 + 6) * (1 - 0.3 * v) * q, d = UP + dirs[j] + turn * (0.25 + 0.85 * q) + 0.1 * Math.sin(TAU * t * 2 + k + z);
        const [whole, under] = leaf(...pts[j], d, l, l * 0.27, turn * 0.16);
        D[1] += whole;
        if (turn > 0) D[0] += under; // do lado de lá da luz, a folha tem sombra; do lado de cá, um fio claro
        else D[2] += leaf(...pts[j], d, l * 0.8, l * 0.07, turn * 0.16)[0];
      }
      if (!flower) return;
      const R = h * 0.24, FALL = 0.66;
      for (const k of [0, 4, 1, 3, 2]) { // pétalas: de fora para dentro
        const q = back((u - 0.3 - k * 0.022) / 0.13);
        if (u < 0.3 + k * 0.022 || q < 0.06 || u > FALL + k * 0.018) continue;
        const [whole, under] = leaf(...pts[M], dirs[M] + UP + (k - 2) * 0.68 * q, R * (k === 2 ? 1.14 : 1) * q, R * 0.3 * q);
        D[2] += whole;
        D[3] += under;
      }
      if (u > 0.3 && out < 0.9) { // miolo
        const q = back((u - 0.3) / 0.1) * (1 - out), [x, y] = pts[M];
        D[1] += same(Array.from({ length: 8 }, (_, j) => [x + R * 0.36 * q * Math.cos((j * TAU) / 8), y + R * 0.34 * q * Math.sin((j * TAU) / 8)]));
      }
      for (let k = 0; k < 5; k++) { // soltas, sobem de onde a flor estava
        const v = (u - FALL - k * 0.018) / 0.24;
        if (v <= 0 || v >= 1) continue;
        const s = stem(o, FALL, t - u + FALL), d = s.dirs[M] + UP + (k - 2) * 0.68, [x, y] = s.pts[M], l = R * (1 - v ** 2.5);
        D[2] += leaf(x + Math.cos(d) * R * 0.7 * v + 11 * Math.sin(v * 5 + k) * v, y + Math.sin(d) * R * 0.4 * v - 24 * v, d + v * 2.6 * (k % 2 ? 1 : -1), l, l * 0.3 * Math.abs(Math.cos(v * 5)) + 0.3)[0];
      }
    });
    const soil = [[-20, 43]];
    for (let j = 0; j <= 30; j++) { const x = -14 + (j * (W + 28)) / 30; soil.push([x, 42 - (2.2 + 1.6 * bump(x, 150, 60) + 1.3 * bump(x, 374, 50) + 0.8 * Math.sin(x * 0.05 + TAU * t)) * Math.min(1, j / 3, (30 - j) / 3)]); }
    D[0] += same([...soil, [W + 20, 43]]);
    for (let k = 0; k < 12; k++) { // pólen
      const u = (t + k * 0.382) % 1, x = 40 + ((k * 137) % (W - 80)) + 8 * Math.sin(u * 7 + k), y = 34 - 78 * u, q = (0.9 + (1.5 * ((k * 5) % 7)) / 7) * Math.sin(Math.PI * u) ** 0.6;
      if (q > 0.5) D[k % 3 ? 1 : 2] += same([[x, y + 2.4 * q], [x - 0.9 * q, y], [x, y - q], [x + 0.9 * q, y]], new Set([0]));
    }
    D.forEach((d, j) => layers[j].push(d));
  }
  return { exp: Array(N).fill(1.5), wide: W, rest: 46, corner: 1, shift: 60, layers };
};

// Físico, corpo a corpo: a borda vira o fio de uma lâmina. O ponto de contato corre de um lado ao outro, deixa o aço
// polido atrás dele e solta faíscas, que são agulhas: saem para trás, caem e quicam. É a preparação, não o golpe.
make.physical = () => {
  const W = 528, N = 96, TOP = 33.4, r = rng(91), layers = [[], [], [], []]; // sombra, aço, brasa, faísca
  const strokes = [[0.02, 0.3, 20, 508, 1], [0.5, 0.22, 500, 60, -1]]; // quando, duração, de onde, até onde, sentido
  const where = ([, , from, to], v) => from + (to - from) * (v < 1 ? 0.6 * step(v) + 0.4 * v : 1);
  const sparks = Array.from({ length: 210 }, (_, k) => ({ s: strokes[k % 2], at: 0.03 + 0.94 * r(), up: 0.25 + 1.05 * r() ** 1.3, v: r(), life: r(), fat: r() }));
  for (let i = 0; i < N; i++) {
    const t = i / N, D = [`M0 32.5H${W}V43H0Z`, `M0 ${TOP}H${W}V39.8H0Z`, "", ""];
    strokes.forEach((s) => {
      const v = ((t - s[0] + 1) % 1) / s[1], d = s[4], x = where(s, clamp(v));
      if (v <= 1.9) { // o aço polido, que esfria depois que a pedra passou
        const cool = v < 1 ? 1 : 1 - step((v - 1) / 0.9), tail = Math.min(W, Math.max(0, x - d * 150 * Math.min(1, v * 3) * cool));
        if (Math.abs(x - tail) > 4 && cool > 0.07) D[3] += strip(Array.from({ length: 9 }, (_, j) => [tail + ((x - tail) * j) / 8, TOP + 0.2]), (q) => 3 * cool * (0.1 + 0.9 * q), same);
      }
      if (v <= 0.02 || v >= 1) return;
      const burst = (k, w) => [[0.06, 1], [0.42, 0.72], [0.8, 1.05], [1.25, 0.6], [1.75, 0.42], [2.5, 0.5], [3.05, 0.8]].map(([a, l], j) => {
        const L = 30 * l * k * (0.7 + 0.5 * Math.abs(Math.sin(i * 2.1 + j * 1.7))), cx = -d * Math.cos(a), cy = -Math.sin(a);
        return same([[x - cy * w, 33 + cx * w], [x + cx * L, 33 + cy * L], [x + cy * w, 33 - cx * w]], new Set([0, 1, 2]));
      }).join("") + same(Array.from({ length: 8 }, (_, j) => [x + 1.7 * w * Math.cos((j * TAU) / 8), 33 + 1.7 * w * Math.sin((j * TAU) / 8)]));
      D[2] += burst(1.15, 3.6);
      D[3] += burst(0.68, 2.3);
    });
    for (const o of sparks) {
      const u = ((t - o.s[0] - o.s[1] * o.at + 1) % 1) / (0.1 + 0.17 * o.life);
      if (u >= 1) continue;
      const speed = (150 + 240 * o.v) * (0.7 + 0.6 * o.life), vx = -o.s[4] * Math.cos(o.up) * speed, vy = -Math.sin(o.up) * speed * 0.86, x0 = where(o.s, o.at);
      const fly = (v) => { const y = 32 + vy * v * 0.72 + 172 * v * v; return [x0 + vx * v * (1 - 0.25 * v) * 0.72, y > 33 ? 33 - Math.abs(Math.sin((y - 33) * 0.16)) * 9 * (1 - v) : y]; };
      const a = fly(Math.max(0, u - 0.2 * (1 - u * 0.4))), b = fly(u), w = (1.3 + 2 * o.fat) * (1 - u) ** 0.6;
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1.2 || b[0] < -10 || b[0] > W + 10) continue;
      D[u < 0.45 ? 3 : 2] += strip([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.4], b], (v) => w * (v < 0.75 ? 0.08 + v * 0.9 : 0.8 - (v - 0.75) * 1.4), (p) => same(p, new Set([2, 3]))); // a cabeça é a parte grossa; esfriando, vira brasa
    }
    D.forEach((d, j) => layers[j].push(d));
  }
  const rest = 18, seq = Array.from({ length: 44 }, (_, i) => i); // ao rolar a arma, uma passada só
  return { exp: Array(N).fill(1.5), wide: W, caps: [9.5, 8.4], rest, seq, corner: 1, shift: 150, layers };
};

// Físico, concussivo (martelo, maça, soqueira): a borda é a pele de um tambor. Pulsos graves, um forte e um fraco, a
// empurram por baixo; cada um levanta uma onda grossa que corre para os lados, solta arcos de pressão e faz os grãos pularem.
make.blunt = () => {
  const W = 528, N = 96, C = 264, layers = [[], [], [], []]; // poeira, sombra, metal, luz
  const beats = [[0.02, 1], [0.16, 0.62], [0.5, 1], [0.64, 0.62]];
  const bump = (d, c, w) => Math.exp(-(((d - c) / w) ** 2)), out = (v, k) => 1 - (1 - clamp(v)) ** k;
  for (let i = 0; i < N; i++) {
    const t = i / N, D = ["", "", "", ""], live = beats.map(([p, f]) => ({ f, u: (t - p + 1) % 1 })).filter((b) => b.u < 0.53);
    const height = (x) => {
      const d = Math.abs(x - C);
      let h = 3.5 + 1.1 * Math.sin(x * 0.05 + TAU * t);
      for (const { f, u } of live) {
        if (u >= 0.44) continue;
        const v = u / 0.44, R = 12 + 276 * out(v, 1.5), k = f * (1 - v) ** 1.15;
        if (u < 0.07) h += 48 * f * Math.sin(Math.PI * 0.62 * (u / 0.07)) * bump(d, 0, 46);
        h += k * 40 * bump(d, R, 25 + 26 * v) * Math.min(1, u / 0.045) - k * 9 * bump(d, R - 44, 20);
      }
      return h;
    };
    const skin = (h) => { const p = [[-20, 43]]; for (let j = 0; j <= 84; j++) { const x = -14 + (j * (W + 28)) / 84; p.push([x, 42 - Math.max(0.6, h(x)) * Math.min(1, j / 7, (84 - j) / 7)]); } return same([...p, [W + 20, 43]]); };
    D[1] += skin(height);
    D[2] += skin((x) => 0.8 * height(x + 3.5) - 2.2);
    for (const { f, u } of live) {
      const v = u / 0.44, R = 12 + 276 * out(v, 1.5);
      if (u > 0.03 && u < 0.4) {
        for (const side of [-1, 1]) { // brilho na crista, do lado da luz
          const x0 = C + side * R, l = 17 + 16 * v;
          if (x0 > 8 && x0 < W - 8) D[3] += strip(Array.from({ length: 9 }, (_, j) => { const x = x0 - l * 0.9 + (j / 8) * l * 1.3; return [x, 45.2 - Math.max(0.6, height(x))]; }), (q) => 3 * f * (1 - v) * Math.sin(Math.PI * (0.06 + 0.88 * q)), same);
        }
        const r = 18 + 92 * out(v, 1.7), fat = 7.5 * f * (1 - v) ** 1.4;
        if (fat > 0.5) for (let k = 0; k < 3; k++) D[k === 1 ? 0 : 2] += strip(Array.from({ length: 10 }, (_, j) => { const a = -Math.PI + 0.35 + k * 0.86 + (0.62 * j) / 9; return [C + r * 1.55 * Math.cos(a), 34 + r * 0.78 * Math.sin(a)]; }), (q) => fat * Math.sin(Math.PI * (0.05 + 0.9 * q)), same);
      }
      for (let k = 0; k < 18; k++) { // grãos: pulam quando a onda passa por eles
        const x0 = 22 + k * 28.5, far = (Math.abs(x0 - C) / 276) * 0.28, w = (u - far) / 0.2, side = Math.sign(x0 - C) || 1;
        if (w <= 0 || w >= 1) continue;
        const q = (1.3 + (1.7 * ((k * 3) % 5)) / 5) * (0.6 + 0.4 * f), x = x0 + 6 * side * w, y = 37 - height(x0) * 0.5 - (22 + (30 * ((k * 7) % 5)) / 5) * f * 4 * w * (1 - w) * (1 - far * 2), dir = w < 0.5 ? 1 : -1; // a cauda fica do lado de onde ele veio
        D[[3, 2, 0][k % 3]] += same([[x - side * 0.8 * q, y + 2.1 * q * dir], [x - 0.9 * q, y + 0.2 * q], [x, y - q * dir], [x + 0.9 * q, y + 0.2 * q]], new Set([0]));
      }
    }
    D.forEach((d, j) => layers[j].push(d));
  }
  const rest = 12, seq = Array.from({ length: 48 }, (_, i) => (rest + i) % 48); // ao rolar a arma, um par de batidas
  return { exp: Array(N).fill(1.5), wide: W, rest, seq, corner: 1, shift: 165, layers };
};

// Físico, corrente (chicote, mangual, nunchaku): a corrente descansa na borda. Uma onda a percorre e levanta os elos, outra
// volta, e ela estica num tranco e vibra. Os elos se alternam de frente (anel) e de lado (barra), como os de verdade.
make.chain = () => {
  const W = 528, N = 96, S = 13.5, layers = [[], [], [], []]; // poeira, sombra, aço, luz
  const waves = [[0, 1, 1], [0.3, 0.7, -1]]; // quando, força, sentido
  const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), oval = (rx, ry, x = 0, y = 0) => Array.from({ length: 10 }, (_, j) => [x + rx * 1.03 * Math.cos((j * TAU) / 10), y + ry * 1.03 * Math.sin((j * TAU) / 10)]);
  const ring = (at, a, b) => smooth([...a].reverse().map(at)) + smooth(b.map(at)); // mesmo sentido de `same`; o de dentro, ao contrário, abre o furo
  for (let i = 0; i < N; i++) {
    const t = i / N, D = ["", "", "", ""], tight = step((t - 0.58) / 0.08) * (1 - step((t - 0.86) / 0.13));
    const way = [], run = [0];
    for (let j = 0; j < 110; j++) {
      const s = j / 109;
      let y = 33 + 2.2 * Math.sin(s * 23) * (1 - tight);
      for (const [p, k, d] of waves) {
        const u = (t - p) / 0.42, c = d > 0 ? -0.15 + 1.3 * u : 1.15 - 1.3 * u;
        if (u > 0 && u < 1) y -= k * (46 * bump(s, c, 0.1) - 9 * bump(s, c - 0.19 * d, 0.07)) * Math.min(1, s * 9, (1 - s) * 9);
      }
      y -= tight * (11 * Math.sin(Math.PI * s) ** 0.7 + 2.6 * Math.sin(Math.PI * 4 * s) * Math.cos(i * 1.9) * Math.exp(-Math.max(0, t - 0.62) * 9));
      way.push([-2 + s * (W + 4), Math.min(35, y)]);
      if (j) run.push(run[j - 1] + Math.hypot(way[j][0] - way[j - 1][0], way[j][1] - way[j - 1][1]));
    }
    const len = run.at(-1), n = Math.floor(len / (S * 1.28)) | 1; // ímpar: as duas pontas ficam iguais
    const at = (d) => { const e = Math.min(len, Math.max(0, d)); let j = 1; while (j < run.length - 1 && run[j] < e) j++; const k = (e - run[j - 1]) / (run[j] - run[j - 1]); return [way[j - 1][0] + (way[j][0] - way[j - 1][0]) * k, way[j - 1][1] + (way[j][1] - way[j - 1][1]) * k]; };
    for (const face of [0, 1]) for (let j = face; j < n; j += 2) { // primeiro os anéis; as barras passam por cima
      const d = ((j + 0.5) * len) / n, [x, y] = at(d), a = at(d - S / 2), b = at(d + S / 2), an = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(an), q = Math.sin(an);
      const put = ([u, v]) => [x + S * (u * c - v * q), y + S * (u * q + v * c)];
      if (face) {
        D[1] += same([[-1, -0.14], [-0.8, -0.3], [0.8, -0.3], [1, -0.14], [1, 0.14], [0.8, 0.3], [-0.8, 0.3], [-1, 0.14]].map(put));
        D[2] += same([[-0.9, -0.06], [-0.75, -0.2], [0.75, -0.2], [0.9, -0.06], [0.8, 0.1], [-0.8, 0.1]].map(put));
        D[3] += poly([[-0.6, -0.17], [0.3, -0.17], [0.25, -0.07], [-0.6, -0.07]].map(put));
        continue;
      }
      D[1] += ring(put, oval(1.13, 0.81), oval(0.63, 0.31));
      D[2] += ring(put, oval(1, 0.68, -0.02, -0.03), oval(0.74, 0.42, -0.02, -0.03));
      D[3] += strip(Array.from({ length: 6 }, (_, k) => { const z = -an + Math.PI * 1.08 + k * 0.23; return put([0.9 * Math.cos(z), 0.58 * Math.sin(z) - 0.04]); }), (v) => S * 0.085 * Math.sin(Math.PI * (0.08 + 0.84 * v)), same); // sempre no alto à esquerda, mesmo com o elo girado
    }
    for (const [p, , d] of waves) {
      const u = (t - p) / 0.42;
      if (u > 0 && u < 1) for (let k = 0; k < 5; k++) { // poeira que a onda levanta atrás dela
        const v = (u * 3 + k * 0.2) % 1, c = (d > 0 ? -0.15 + 1.3 * (u - v * 0.1) : 1.15 - 1.3 * (u - v * 0.1)) * W, r = (1 + 0.8 * ((k * 2) % 3)) * (1 - v), x = c - d * (20 + 16 * v) + k * 4, y = 38 - 52 * v * (1 - v);
        if (c > 10 && c < W - 10 && r > 0.4) D[k % 2 ? 0 : 3] += same([[x - 2 * r * d, y + r], [x - 0.2 * r, y - r], [x + r * d, y], [x, y + r]], new Set([0]));
      }
    }
    D[1] += same([[0, 40], [W, 40], [W, 43], [0, 43]], new Set([0, 1, 2, 3]));
    D.forEach((d, j) => layers[j].push(d));
  }
  const rest = 20, seq = Array.from({ length: N / 2 }, (_, i) => (rest + i * 2) % N); // ao rolar a arma, a volta inteira no dobro da velocidade
  return { exp: Array(N).fill(1.5), wide: W, caps: [0, 2.4], rest, seq, corner: 1, shift: 110, layers };
};

// Físico, arma de fogo: uma faísca corre, chiando, pelo rastro de pólvora na borda e deixa a fumaça para trás. No fim, o
// rastro se refaz. Não dispara.
make.gun = () => {
  const W = 528, N = 96, GO = 0.06, RUN = 0.74, r = rng(41), layers = Array.from({ length: 6 }, () => []); // fumaça, fio de fumaça, pólvora, grão claro, brasa, faísca
  const grains = Array.from({ length: 150 }, () => ({ x: 24 + r() * (W - 48), y: r(), s: 0.9 + r() * 1.7, light: r() < 0.3 })), out = (v, k) => 1 - (1 - clamp(v)) ** k;
  const disc = (x, y, q) => same(Array.from({ length: 8 }, (_, j) => [x + q * Math.cos((j * TAU) / 8), y + q * Math.sin((j * TAU) / 8)]));
  const cloud = (x, y, q, a) => [[0, 0, 1], [-0.95, 0.28, 0.68], [0.98, 0.24, 0.74], [-0.42, -0.52, 0.66], [0.5, -0.58, 0.6]].map(([p, o, k], n) => disc(x + p * q + 0.25 * q * Math.sin(a + n), y + o * q, q * k * (1 + 0.12 * Math.sin(a * 2 + n * 2.1)))).join("");
  const pile = (x) => 4.4 + 1.9 * Math.sin(x * 0.11) + 1.3 * Math.sin(x * 0.29 + 1);
  for (let i = 0; i < N; i++) {
    const t = i / N, D = layers.map(() => ""), v = clamp((t - GO) / RUN), x = 8 + (W - 16) * (v * 0.75 + 0.25 * step(v));
    const left = (q) => pile(q) * (t > 0.86 ? Math.max(0.08, step(((t - 0.86) / 0.13) * 1.6 - (q / W) * 0.6)) : q > x + 2 || !v ? 1 : q > x - 26 ? (0.45 * (q - x + 26)) / 28 + 0.08 : 0.08); // some onde a faísca passou
    const soil = [[-20, 43]];
    for (let j = 0; j <= 76; j++) { const q = -14 + (j * (W + 28)) / 76; soil.push([q, 42 - (1 + left(q)) * Math.min(1, j / 6, (76 - j) / 6)]); }
    D[2] += same([...soil, [W + 20, 43]]);
    for (const g of grains) { const h = left(g.x); if (h > 2) { const y = 42 - h * (0.35 + 0.85 * g.y); D[g.light ? 3 : 2] += same([[g.x - g.s, y], [g.x, y - g.s], [g.x + g.s, y], [g.x, y + g.s]], new Set([0, 1, 2, 3])); } }
    for (let k = 0; k < 15; k++) { // fumaça: nasce onde a faísca passou e sobe ali mesmo
      const p = (k + 0.5) / 15, u = ((t - GO - RUN * (p * 0.9 + 0.02) + 1) % 1) / 0.42, x0 = 8 + (W - 16) * p, q = (4 + 11 * out(u, 2.4)) * (1 - u ** 2) * (0.7 + (0.5 * ((k * 3) % 4)) / 3);
      if (u >= 1) continue;
      if (q > 1.2) D[0] += cloud(x0 - 7 * u + 5 * Math.sin(k * 2 + u * 3), 33 - 30 * out(u, 1.4) * (0.6 + (0.5 * ((k * 5) % 3)) / 2), q, k + u * 3);
      const a = out(u / 0.6, 1.5), b = step((u - 0.3) / 0.7);
      if (k % 3 === 0 && a - b > 0.05) D[1] += strip(Array.from({ length: 13 }, (_, j) => { const w = b + ((a - b) * j) / 12; return [x0 - 16 * w + (7 * Math.sin(w * 6 - u * 7 + k) + 3 * Math.sin(w * 12 - u * 11 + k * 2)) * w ** 0.8, 34 - 58 * w]; }), (w) => 2.6 * (0.25 + 0.95 * Math.sin(Math.PI * (0.04 + 0.9 * w)) ** 0.8) * (1 - u * 0.55), same);
    }
    if (v > 0 && v < 1) {
      const burst = (k, w) => Array.from({ length: 8 }, (_, j) => { const a = -Math.PI - 0.15 + (j * (Math.PI + 0.3)) / 7, l = (13 + 15 * Math.abs(Math.sin(i * 2.3 + j * 1.9))) * k, c = Math.cos(a), s = Math.sin(a); return same([[x - s * w, 35 + c * w], [x + c * l, 35 + s * l], [x + s * w, 35 - c * w]], new Set([0, 1, 2])); }).join("") + disc(x, 35, w * 1.5);
      D[4] += burst(1.15, 4);
      D[5] += burst(0.66, 2.8);
      for (let k = 0; k < 16; k++) { // respingos
        const u = (i * 0.11 + k * 0.382) % 1, a = -0.25 - 2.4 * ((k * 0.618) % 1), l = (20 + (34 * ((k * 7) % 5)) / 5) * out(u, 2.4), q = 1.6 * (1 - u), px = x - 4 * u + Math.cos(a) * l, py = 35 + Math.sin(a) * l + 26 * u * u, d = Math.atan2(Math.sin(a) + 1.6 * u, Math.cos(a));
        if (q > 0.3 && py < 41) D[k % 3 ? 4 : 5] += same([[px - 4 * q * Math.cos(d), py - 4 * q * Math.sin(d)], [px - q * Math.sin(d), py + q * Math.cos(d)], [px + q * Math.cos(d), py + q * Math.sin(d)], [px + q * Math.sin(d), py - q * Math.cos(d)]], new Set([0]));
      }
    }
    D.forEach((d, j) => layers[j].push(d));
  }
  const rest = 42, seq = Array.from({ length: N / 2 }, (_, i) => (rest + i * 2) % N); // ao rolar a arma, a volta inteira no dobro da velocidade
  return { exp: Array(N).fill(1.5), wide: W, rest, seq, corner: 1, shift: 150, layers };
};

// Físico, à distância: tiro carregado. Um projétil recua devagar, tremendo, enquanto o ar se enrola em volta dele; não atira.
make.ranged = () => {
  const W = 528, N = 96, S = 2.3, layers = Array.from({ length: 8 }, () => []); // ar atrás (2), sombra, aço, pena, luz, ar na frente (2)
  const back = [38, 30, -14, 22, -24, 36, 12, -6, 40, -18, 26, 34, 0, 18, -28, 33];
  for (let i = 0; i < N; i++) {
    const t = i / N, D = layers.map(() => "");
    const p = t < 0.78 ? step(t / 0.78) : 1 - step((t - 0.78) / 0.2), cx = 286 - 46 * p + (p > 0.6 ? 0.7 * Math.sin(i * 2.6) : 0), cy = 11 + 1.5 * Math.sin(TAU * t * 2); // perto do fim, treme
    const part = (j, pts) => { D[j] += same(pts.map(([x, y]) => [cx + S * x, cy + S * y]), new Set(pts.keys())); };
    part(2, [[-20, -1.1], [7, -1.1], [7, 1.1], [-20, 1.1]]);
    part(4, [[-21, 0], [-25, -4.6], [-16, -4.2], [-11, -0.9], [-11, 0.9], [-16, 4.2], [-25, 4.6]]);
    part(3, [[22, 0], [9, -5.2], [4, -6.4], [7, 0]]);
    part(2, [[22, 0], [9, 5.2], [4, 6.4], [7, 0]]);
    const glint = p > 0.5 ? Math.abs(Math.sin(TAU * t * 3)) : 0;
    if (glint > 0.05) part(5, [[22, 0], [22 - 15 * glint, -4.9 * glint], [22 - 15 * glint, -4.9 * glint + 2.4], [7 + 15 * (1 - glint), 0]]);
    // Fio de ar em espiral: o que passa por trás do projétil vai nas camadas de trás.
    const coil = (phase, amp, w, len, x0, front) => {
      const P = Array.from({ length: 49 }, (_, j) => { const v = j / 48, a = phase + v * TAU * (2.1 + 1.5 * p) + TAU * t * 4, r = amp * (0.35 + 0.85 * Math.sin(Math.PI * Math.min(1, v * 1.05 + 0.06)) ** 0.8) * (1.35 - 0.5 * p); return { p: [cx + x0 - len * v + 2.5 * Math.cos(a), cy + r * Math.sin(a)], z: Math.cos(a), v }; });
      let g = [], side = null;
      const close = () => { if (g.length > 2) D[side ? front : 0] += strip(g.map((o) => o.p), (q) => { const o = g[Math.round(q * (g.length - 1))]; return w * (0.45 + 0.55 * p) * Math.max(0, Math.sin(Math.PI * (0.03 + 0.94 * o.v))) ** 0.7 * (0.7 + 0.3 * Math.abs(o.z)); }, same); };
      P.forEach((o) => { const s = o.z > 0; g.push(o); if (side !== null && s !== side) { close(); g = [o]; } side = s; });
      close();
    };
    coil(0, 15, 2.2, 128, 50, 6);
    coil(TAU / 2, 11.5, 1.6, 108, 39, 7);
    back.forEach((y0, k) => { // riscos de ar que correm para ele, dos dois lados
      const u = (t * 2 + k * 0.382) % 1, left = k % 3, xs = left ? -10 + ((k * 53) % 120) : W + 10 - ((k * 37) % 90), x1 = cx + (left ? -52 : 46), b = 1 - (1 - u) ** 1.4, a = Math.max(0, b - 0.22 * (1 - u * 0.4));
      if (b - a > 0.02) D[k % 4 ? 0 : 1] += strip(Array.from({ length: 7 }, (_, j) => { const v = a + ((b - a) * j) / 6; return [xs + (x1 - xs) * v, y0 + (cy - y0) * v ** 2.2]; }), (v) => 1.6 * (1 - u * 0.5) * Math.sin(Math.PI * (0.05 + 0.85 * v)), same);
    });
    D.forEach((d, j) => layers[j].push(d));
  }
  const rest = 62, seq = Array.from({ length: N / 2 }, (_, i) => (rest + i * 2) % N); // ao rolar a arma, uma volta no dobro da velocidade
  return { exp: Array(N).fill(1.5), wide: W, rest, seq, corner: 1, shift: 125, layers };
};

// Mãos livres: a força se junta. Pedrinhas tremem, se soltam do chão e sobem devagar; a poeira abre para os lados.
make.fist = () => {
  const W = 528, N = 96, r = rng(29), layers = [[], [], [], []]; // sombra, pedra, luz, pressão
  const kinds = [[[-10, 3], [-7, -6], [1, -9], [9, -5], [11, 3], [4, 8], [-5, 8]], [[-8, 4], [-9, -3], [-2, -8], [7, -6], [9, 2], [2, 7]], [[-11, 2], [-4, -7], [6, -6], [11, 0], [5, 7], [-6, 7]]];
  const born = [0.02, 0.55, 0.31, 0.78, 0.14, 0.9, 0.43, 0.66, 0.22, 0.5, 0.84, 0.08, 0.38, 0.71, 0.27, 0.95, 0.6, 0.18, 0.47, 0.87, 0.34, 0.75];
  const stones = born.map((p, k) => { const x = 20 + ((k * 0.618) % 1) * (W - 40), flip = k % 3 ? 1 : -1; return { x, p, s: [1.25, 0.5, 0.8, 0.36, 0.62][k % 5] * (0.85 + r() * 0.3), h: (34 + 48 * r()) * (1 - (0.45 * Math.abs(x - 264)) / 264), q: r() * TAU, shape: kinds[k % 3].map(([a, b]) => [a * flip, b]) }; }).sort((a, b) => a.s - b.s);
  for (let i = 0; i < N; i++) {
    const t = i / N, D = ["", "", "", ""];
    for (const side of [-1, 1]) for (let k = 0; k < 7; k++) { // poeira rente ao chão, do centro para fora
      const u = (t + k / 7 + (side > 0 ? 0.07 : 0)) % 1, x = 264 + side * (26 + 238 * u ** 0.85), q = (4 + 9 * Math.sin(Math.PI * u) ** 0.8) * (k % 2 ? 0.72 : 1) * (1 - u * 0.45), y = 42 - q * 0.35;
      if (x < 4 || x > W - 4) continue;
      D[0] += same([...Array.from({ length: 9 }, (_, j) => { const a = Math.PI + (j * Math.PI) / 8, w = 1 + 0.14 * Math.sin(j * 2.3 + u * 9 + k); return [x + q * 1.5 * w * Math.cos(a), y + q * w * Math.sin(a)]; }), [x + q * 1.5, 43], [x - q * 1.5, 43]]);
      D[1] += strip([[x - q * 0.9, y - q * 0.35], [x - q * 0.3, y - q * 0.8], [x + q * 0.4, y - q * 0.72]], (v) => q * 0.16 * Math.sin(Math.PI * (0.08 + 0.85 * v)), same);
    }
    for (let k = 0; k < 12; k++) { // pressão: riscos finos que sobem
      const u = (t * 2 + k * 0.382) % 1, x = 70 + ((k * 97) % 390), l = (20 + (24 * ((k * 3) % 5)) / 5) * Math.sin(Math.PI * u), y = 40 - 74 * u ** 1.2 * (1 - (0.4 * Math.abs(x - 264)) / 264);
      if (l > 5) D[k % 3 ? 0 : 3] += strip([[x, y], [x + 0.6, y - l / 2], [x, y - l]], (v) => 1.25 * Math.sin(Math.PI * (0.04 + 0.9 * v)), same);
    }
    for (const o of stones) {
      const u = (t - o.p + 1) % 1, k = u < 0.08 ? step(u / 0.08) : 1 - step((u - 0.84) / 0.16);
      if (k < 0.06) continue;
      const lift = u < 0.2 ? 0 : 0.12 * step((u - 0.2) / 0.06) + 0.88 * Math.max(0, (u - 0.26) / 0.74) ** 1.15, shake = Math.sin(i * 2.7 + o.q) * (u < 0.22 ? (u / 0.22) * 1.5 : 0.35); // treme mais e mais até se soltar
      const s = o.s * k, x = o.x + shake + 5 * Math.sin(u * 5 + o.q) * lift, y = 39 - 7 * s * (u < 0.2 ? 0.25 : 1) - o.h * lift, a = 0.35 * Math.sin(u * 4 + o.q) * lift;
      const at = ([p, q]) => [x + s * (p * Math.cos(a) - q * Math.sin(a)), y + s * (p * Math.sin(a) + q * Math.cos(a))], hi = o.shape.filter((p) => p[1] < 2.5).sort((p, q) => p[0] - q[0]);
      D[0] += poly(o.shape.map(at));
      D[1] += poly([...hi.map(([p, q]) => [p * 0.9, q * 0.88]), [2.5, 1.4]].map(at)); // a face de cima e, à esquerda, a que recebe a luz
      D[2] += poly([[hi[0][0] * 0.84, hi[0][1] * 0.8], [hi[1][0] * 0.84, hi[1][1] * 0.84], [hi[1][0] * 0.5 + 0.8, hi[1][1] * 0.45]].map(at));
    }
    D.forEach((d, j) => layers[j].push(d));
  }
  const rest = 14, seq = Array.from({ length: N / 2 }, (_, i) => (rest + i * 2) % N);
  return { exp: Array(N).fill(1.5), wide: W, rest, seq, corner: 1, shift: 60, layers };
};

// Sem elemento: fios de fumaça mágica. Cada feixe sobe ondulando, se enrola devagar e é comido de baixo para cima.
make.arcane = () => {
  const W = 528, N = 96, layers = [[], [], []]; // fundo, corpo, luz
  const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  // x, comprimento da haste, lado, quanto empina, voltas e raio do enrolar, quando nasce, grossura, abertura e fios do feixe
  const plumes = [[118, 104, 1, 1.5, 1.35, 15, 0, 5, 4.6, 4], [418, 88, -1, 1.45, 1.3, 13, 0.44, 4.4, 4.2, 4], [250, 62, -1, 1.3, 1.25, 10, 0.22, 3.4, 3.4, 3], [300, 70, 1, 1.35, 1.2, 10, 0.72, 3.6, 3.6, 3], [60, 38, -1, 1.2, 1.1, 6, 0.58, 2.3, 2.6, 2], [478, 40, 1, 1.2, 1.15, 6.5, 0.12, 2.3, 2.6, 2], [196, 36, 1, 1.25, 1.1, 6, 0.5, 2.2, 2.4, 2], [354, 34, -1, 1.2, 1.1, 6, 0.94, 2.2, 2.4, 2]].map(([x, len, side, up, turns, R, born, w, gap, count]) => {
    // O caminho: a haste empina e a ponta se enrola, com o passo encurtando. Em trechos iguais, para a velocidade ser uma só.
    const way = [[x, 45]], run = [0];
    const go = (a, s) => { const [px, py] = way.at(-1); way.push([px + Math.cos(a) * s * side, py - Math.sin(a) * s]); run.push(run.at(-1) + s); };
    let a = 0;
    for (let i = 0; i < 46; i++) { const v = i / 46; a = up * Math.sin(Math.PI * v * 1.05) * (1 - 0.25 * v); go(a, len / 46); }
    for (let i = 0; i < 40; i++) { const v = i / 40; go(a + TAU * turns * v ** 0.92 + 0.05, (TAU * R * (1 - 0.62 * v) * turns * 1.05) / 40); }
    const at = (v) => { const s = clamp(v) * run.at(-1); let i = 1; while (i < run.length - 1 && run[i] < s) i++; const k = (s - run[i - 1]) / (run[i] - run[i - 1]); return [way[i - 1][0] + (way[i][0] - way[i - 1][0]) * k, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * k]; };
    /** O mesmo caminho, `d` px ao lado: os fios saem juntos da borda e se abrem. */
    const beside = (v, d) => { const p = at(v), q = at(Math.min(1, v + 0.006)), o = at(Math.max(0, v - 0.006)), dx = q[0] - o[0], dy = q[1] - o[1], m = Math.hypot(dx, dy) || 1, k = d * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.95)) ** 0.8; return [p[0] - (dy / m) * k, p[1] + (dx / m) * k]; };
    return { x, len, side, born, w, gap, count, at, beside };
  });
  const thin = (w, peak) => (v) => w * (v < peak ? Math.sin((Math.PI / 2) * (v / peak)) ** 1.3 : Math.max(0, Math.cos((Math.PI / 2) * ((v - peak) / (1 - peak)))) ** 0.85) + 0.12;
  for (let i = 0; i < N; i++) {
    const t = i / N, D = ["", "", ""];
    plumes.forEach((o, z) => {
      const u = (t - o.born + 1) % 1;
      const thread = (d, from, to, half) => {
        const n = Math.max(10, Math.round(38 * (to - from)));
        const pts = Array.from({ length: n + 1 }, (_, j) => {
          const v = from + ((to - from) * j) / n, [x, y] = o.beside(v, d); // a onda corre para cima, e tudo é levado pelo ar
          return [x + (5 * Math.sin(v * 6 - u * 9 + z) + 3 * Math.sin(v * 11 - u * 13)) * Math.min(1, v * 2) * (o.len / 90), y - 11 * u * Math.min(1, v * 2.2)];
        });
        return strip(pts, half, (p) => same(p, new Set([n, n + 1])));
      };
      for (let k = 0; k < o.count; k++) {
        const v = (u - [0, 0.036, 0.06, 0.09][k]) / 0.84, reach = [1, 0.93, 0.86, 0.74][k];
        if (v <= 0 || v >= 1) continue;
        const a = (0.62 * (1 - (1 - clamp(v / 0.5)) ** 1.6) + 0.38 * step((v - 0.2) / 0.55)) * reach, b = step((v - 0.42) / 0.58) ** 1.1 * reach;
        if (a - b < 0.03) continue;
        D[[1, 0, 2, 0][k]] += thread([0, 1.3, -1.25, 2.3][k] * o.gap, b, a, thin(o.w * [1, 0.8, 0.42, 0.4][k] * (1 - 0.3 * v), b > 0 ? 0.5 : 0.16)); // presa à borda, a base é a parte larga
        if (!k && a - b > 0.2) D[2] += thread(-0.35 * o.w, b + (a - b) * 0.25, a - (a - b) * 0.06, thin(o.w * 0.33 * (1 - 0.3 * v), 0.6));
      }
      for (let k = 0; k < 4; k++) { // gotas que escapam enquanto o fio se desfaz
        const v = (u - 0.4 - k * 0.07) / 0.44, q = o.w * 0.43 * (1 - v) ** 0.8;
        if (v <= 0 || v >= 1 || q < 0.4) continue;
        const [px, py] = o.at(0.35 + k * 0.13), x = px + o.side * 8 * v + 4 * Math.sin(v * 6 + k), y = py - 10 - 22 * v;
        D[k % 3] += same([[x - 1.1 * q * o.side, y + 2.6 * q], [x - 0.9 * q, y + 0.2 * q], [x, y - q], [x + 0.9 * q, y - 0.2 * q]], new Set([0]));
      }
    });
    [0, 1].forEach((j) => { // a borda incha onde um fio está nascendo
      const skin = [[-20, 43]];
      for (let n = 0; n <= 48; n++) { const x = -14 + (n * (W + 28)) / 48; skin.push([x, 42 - ([3.4, 1.8][j] + 1.2 * Math.sin(x * 0.04 + TAU * t) + 0.7 * Math.sin(x * 0.1 - TAU * t) + plumes.reduce((s, o) => s + o.w * [1.15, 0.64][j] * bump(x, o.x, o.w * 3.3) * Math.sin(Math.PI * clamp(((t - o.born + 1.05) % 1) / 0.6)), 0)) * Math.min(1, n / 4, (48 - n) / 4)]); }
      D[j] += same([...skin, [W + 20, 43]]);
    });
    D.forEach((d, j) => layers[j].push(d));
  }
  return { exp: Array(N).fill(1.5), wide: W, rest: 52, corner: 1, shift: 60, layers };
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
  dark: ["#ed153e", "#ed153e", "#060205"], // fitas, anel e disco
  ice: ["#27414c", "#a9def3", "#f4fcff"], // névoa, estilhaços e brilhos
  earth: ["#5a4a3c", "#9a8872"], // a poeira; as pedras tiram os tons da cor do elemento
  poison: ["#5f9130", "#cdea88"],
  bolt: ["#f6da48", "#fdf6cf"],
  air: ["#61791b", "#9fc214", "#e2f292"], // avesso, corpo e luz
  light: ["#b9801a", "#dca02a", "#ffe074", "#fff6cf"], // avesso e frente da fita, cada um com a sua luz
  heal: ["#14735a", "#34d399", "#dcfff0", "#8fe6c6"], // caule, folha, pétala e a sombra dela
  physical: ["#4b5056", "#a8a6a3", "#f2b552", "#f6f4ee"], // sombra, aço, brasa e faísca
  ranged: ["#4b5056", "#a8a6a3", "#4b5056", "#a8a6a3", "#f0a93c", "#f6f4ee", "#a8a6a3", "#f6f4ee"], // ar atrás, sombra, aço, pena, luz, ar na frente
  blunt: ["#8a8178", "#4b5056", "#a8a6a3", "#f6f4ee"], // poeira, sombra, metal e luz
  chain: ["#8a8178", "#4b5056", "#a8a6a3", "#f6f4ee"], // poeira, sombra, aço e luz
  gun: ["#6f7379", "#a8a6a3", "#4b5056", "#a8a6a3", "#f28a2e", "#ffd98a"], // fumaça, fio dela, pólvora, grão claro, brasa e faísca
  fist: ["#4b5056", "#a8a6a3", "#f6f4ee", "#f6f4ee"], // sombra, pedra, luz e pressão
  arcane: ["#61508f", "#a78bfa", "#e4dcff"], // fundo, corpo e luz
  portrait: ["#a3361b", "#ee6b25"],
  pool: ["#f79010"],
};
