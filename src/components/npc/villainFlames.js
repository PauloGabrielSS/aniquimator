// Fogo em estilo de desenho: labaredas de curvas simples, em cores chapadas, com contorno.
const OUTLINE = "#2a040b";
const COLORS = ["#8f0d26", "#ee2f4c", "#ffb0a6"]; // de fora para dentro
// Largura e altura de cada camada, em relação à labareda inteira.
const LAYERS = [[1, 1], [0.74, 0.68], [0.46, 0.38]];

const { sin, floor, min, max, round } = Math;
const rnd = (k) => {
  const s = sin(k * 127.1 + 11.7) * 43758.5453;
  return s - floor(s);
};

/** Uma labareda com a base em 0,0: meia largura `w`, altura `h` e ponta deslocada em `k`. */
function tongue(c, w, h, k) {
  c.moveTo(-w, 0);
  c.bezierCurveTo(-w * 1.25, -h * 0.42, k * 0.15 - w * 0.05, -h * 0.5, k, -h);
  c.bezierCurveTo(k * 0.55 + w * 0.35, -h * 0.66, w * 1.35, -h * 0.44, w, 0);
  c.bezierCurveTo(w * 0.9, w * 0.95, -w * 0.9, w * 0.95, -w, 0);
  c.closePath();
}

function frame(c, x, y, w, h, r) {
  const q = max(0, min(r, w / 2, h / 2));
  c.moveTo(x + q, y);
  c.arcTo(x + w, y, x + w, y + h, q);
  c.arcTo(x + w, y + h, x, y + h, q);
  c.arcTo(x, y + h, x, y, q);
  c.arcTo(x, y, x + w, y, q);
  c.closePath();
}

/**
 * Desenha o fogo em volta do cartão `box` ({ x, y, w, h, r }) e deixa o miolo vazio.
 * `top`, `side`, `base`: quanto ele passa da borda. `grow` (0 a 1): fogo nascendo.
 * `view` ({ from, to }): faixa do desenho à vista; labaredas dos lados fora dela são puladas.
 */
export function drawFlames(c, box, { top, side, base, grow = 1, view }, t) {
  const { x, y, w, h, r } = box;
  const flames = [];
  const add = (fx, fy, fw, fh, angle, sway, seed) => {
    const s = rnd(seed);
    const flicker = 1 + 0.2 * sin(t * (4 + 3 * s) + s * 30) + 0.08 * sin(t * 11 + s * 50);
    flames.push([fx, fy, fw, fh * flicker * grow, angle, sway * sin(t * (2.4 + 1.6 * s) + s * 20)]);
  };

  // Largura das labaredas conforme a altura do fogo: no botão e na linha elas são menores.
  const size = min(1, max(0.55, top / 50));
  const across = max(4, round(w / (30 * size)));
  for (let i = 0; i <= across; i++) {
    const s = rnd(i + 1);
    const tall = (i % 2 ? 1 : 0.55) * (0.68 + 0.32 * rnd(i + 40));
    add(x + 9 + ((w - 18) * i) / across + (s - 0.5) * 6, y + 6, (15 + 7 * s) * size, top * 0.78 * tall + 8, (i / across - 0.5) * 0.35, (9 + 7 * s) * size, i + 1);
  }
  const down = max(2, round(h / 34));
  for (let i = 0; i < down; i++) {
    for (const d of [-1, 1]) {
      const seed = i * 2 + d + 70;
      const s = rnd(seed);
      const p = (((((i + 0.5) / down - (t * 3.4) / max(h, 34) + d * 0.06) % 1) + 1) % 1); // sobem devagar pela lateral
      const fy = y + 14 + max(0, h - 22) * p;
      if (view && (fy < view.from - 60 || fy > view.to + 60)) continue;
      const fade = min(1, p * 6, (1 - p) * 6);
      add(d < 0 ? x + 5 : x + w - 5, fy, (8 + 3 * s) * (0.4 + 0.6 * fade), side * (1.4 + 0.5 * s) * fade + 3, d * 0.55, side * 0.2 * d, seed);
    }
  }

  // Faíscas
  c.lineJoin = "round";
  const sparks = max(2, min(9, round(w / 70)));
  for (let i = 0; i < sparks && grow === 1; i++) {
    const s = rnd(i + 200);
    const q = t * (0.45 + 0.25 * s) + s * 5;
    const v = q - floor(q);
    const g = (5.5 * (1 - v) + 0.6) * size;
    c.save();
    c.translate(x + w * (0.06 + 0.88 * rnd(i + floor(q) * 7 + 300)) + sin(v * 6 + i) * 5, y - top * (0.5 + 0.42 * v));
    c.beginPath();
    tongue(c, g * 0.8, g * 2.2, sin(t * 5 + i) * 3 * size);
    c.lineWidth = 3;
    c.strokeStyle = OUTLINE;
    c.stroke();
    c.fillStyle = COLORS[1];
    c.fill();
    c.restore();
  }

  LAYERS.forEach(([lw, lh], n) => {
    const g = base * 0.55 * lh;
    c.beginPath();
    frame(c, x - g, y - g, w + 2 * g, h + 2 * g, r + g);
    for (const [fx, fy, fw, fh, angle, sway] of flames) {
      c.save();
      c.translate(fx, fy);
      c.rotate(angle);
      tongue(c, fw * lw, fh * lh, sway * lh);
      c.restore();
    }
    if (!n) {
      c.lineWidth = 5 * max(0.7, size);
      c.strokeStyle = OUTLINE;
      c.stroke();
    }
    c.fillStyle = COLORS[n];
    c.fill();
  });

  // O cartão aparece inteiro: o fogo fica só do lado de fora.
  c.save();
  c.globalCompositeOperation = "destination-out";
  c.beginPath();
  frame(c, x, y, w, h, r);
  c.fill();
  c.restore();
}
