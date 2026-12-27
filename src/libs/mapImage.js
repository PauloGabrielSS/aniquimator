// Enquadramento da imagem do mapa do combate. Regra duplicada em server/src/battles.js (cleanMapImg): mude junto.
export const MAP_IMG_DEFAULT = { fit: "cover", x: 50, y: 50, zoom: 1, rot: 0, flipX: false, flipY: false };
const num = (v, min, max, d, step = 1) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(Math.max(min, Math.min(max, n)) / step) * step : d;
};
/** Confere o enquadramento: ajuste (cover/contain), foco x/y em %, zoom de 1 a 4, giro em múltiplos de 90 e inversões. undefined = padrão. */
export function cleanMapImg(v) {
  if (!v || typeof v !== "object") return undefined;
  const o = {
    fit: v.fit === "contain" ? "contain" : "cover",
    x: num(v.x, 0, 100, 50, 0.5),
    y: num(v.y, 0, 100, 50, 0.5),
    zoom: num(v.zoom, 1, 4, 1, 0.05),
    rot: ((Math.round(num(v.rot, -360, 720, 0) / 90) % 4) + 4) % 4 * 90,
    flipX: v.flipX === true,
    flipY: v.flipY === true,
  };
  return JSON.stringify(o) === JSON.stringify(MAP_IMG_DEFAULT) ? undefined : o;
}
