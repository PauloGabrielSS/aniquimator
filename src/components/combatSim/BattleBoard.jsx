import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EyeOff, Locate, Maximize2, Minimize2, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

// Mapa temporário do combate (experimental): um quadro com fichas em posição livre.
// pins = [{ k: chave da ficha, x, y }] (x e y em % do quadro)
// tokens = [{ key, name, img?, side: "pc" | "npc", down?, hidden?, active? }]
// Câmera: roda do mouse ou pinça dão zoom, arrastar o fundo move (cada pessoa tem a sua).
// Tela cheia: o quadro ocupa a janela. `canMove` = chaves que a pessoa pode arrastar (jogador: só as suas).
// `fill` = o quadro é o fundo de outra tela (a HUD): ocupa todo o espaço, o mapa fica sempre em 16:9 e a câmera
// tem folga `pad` ({ top, bottom }) para o que está por cima. `onPick(chave)` = toque numa ficha; `focus` = onde a câmera começa.
// O mestre (editable) arrasta as fichas (da bandeja ou do quadro); soltar fora do quadro tira do mapa.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round1 = (v) => Math.round(v * 10) / 10;

function Chip({ t, tv, ghost }) {
  const size = tv ? "size-16 text-xl" : "size-11 text-sm";
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2 bg-card font-bold text-foreground shadow-md", size, t.side === "npc" ? "border-rose-500" : "border-emerald-500", t.hidden && "border-dashed opacity-70", t.down && "grayscale", t.active && "ring-2 ring-amber-400 ring-offset-2 ring-offset-background", t.aimed && "ring-4 ring-rose-500/60", ghost && "scale-110 shadow-xl")}>
      {t.img ? <img src={t.img} alt="" draggable={false} className="size-full object-cover" /> : (t.name || "?").trim()[0]?.toUpperCase()}
      {t.hidden && <EyeOff className="absolute bottom-0 right-0 size-3.5 rounded-full bg-background p-0.5" aria-hidden />}
    </span>
  );
}

const MAX_K = 4;
/** Imagem do mapa já enquadrada: ajuste, corte (zoom no ponto de foco), giro e inversão. */
export function MapImage({ src, img = {} }) {
  const { fit = "cover", x = 50, y = 50, zoom = 1, rot = 0, flipX = false, flipY = false } = img;
  const swap = rot === 90 || rot === 270;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ containerType: "size" }} aria-hidden="true">
      <div className="absolute left-1/2 top-1/2 overflow-hidden" style={{ width: swap ? "100cqh" : "100cqw", height: swap ? "100cqw" : "100cqh", transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` }}>
        <img src={src} alt="" draggable={false} className="size-full" style={{ objectFit: fit, objectPosition: `${x}% ${y}%`, transform: `scale(${zoom})`, transformOrigin: `${x}% ${y}%` }} />
      </div>
      <div className="absolute inset-0 bg-black/15" />
    </div>
  );
}
export const Tool = ({ label, onClick, children }) => (
  <button type="button" aria-label={label} title={label} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => (e.stopPropagation(), onClick())} className="grid size-8 place-items-center rounded-md border bg-background/90 text-foreground shadow-sm transition-transform active:scale-95 hover:bg-accent [&_svg]:size-4">
    {children}
  </button>
);

export default function BattleBoard({ pins = [], tokens = [], bg, editable = false, onChange, tv = false, canMove = [], onMove, startFull = false, img, fill = false, pad, onPick, focus, tools }) {
  const boardRef = useRef(null);
  const [drag, setDrag] = useState(null); // { key, x, y } em pixels da tela
  const [picked, setPicked] = useState(null); // toque na ficha e depois no quadro
  const [cam, setCam] = useState({ x: 0, y: 0, k: 1 });
  const [full, setFull] = useState(startFull);
  const [local, setLocal] = useState({}); // posição que o jogador acabou de pôr, até a mesa confirmar
  const moved = useRef(false);
  const pointers = useRef(new Map());
  const pan = useRef(null); // { x, y, cam, moved } | pinça: { d, cam, cx, cy }
  const byKey = new Map(tokens.map((t) => [t.key, t]));
  const placed = new Set(pins.map((p) => p.k));
  const mine = new Set(canMove);
  const movable = (key) => editable || mine.has(key);
  const shown = pins.map((p) => (local[p.k] ? { ...p, ...local[p.k] } : p));
  const onBoard = shown.filter((p) => byKey.has(p.k));
  const tray = tokens.filter((t) => !placed.has(t.key));

  // A posição confirmada pela mesa (ou 5 s) encerra a posição provisória.
  useEffect(() => {
    if (!Object.keys(local).length) return undefined;
    setLocal((l) => Object.fromEntries(Object.entries(l).filter(([k, v]) => { const p = pins.find((x) => x.k === k); return !(p && Math.abs(p.x - v.x) < 0.3 && Math.abs(p.y - v.y) < 0.3) && Date.now() - v.at < 5000; })));
    const t = setTimeout(() => setLocal((l) => Object.fromEntries(Object.entries(l).filter(([, v]) => Date.now() - v.at < 5000))), 5200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pins]);
  useEffect(() => {
    if (!full) return undefined;
    const esc = (e) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [full]);

  const [area, setArea] = useState(null); // tamanho do quadro na tela, só com `fill`
  // O mapa em k = 1: o próprio quadro ou, com `fill`, o 16:9 que cobre o quadro (assim as fichas ficam no mesmo ponto da imagem para todos).
  const world = (r) => {
    if (!fill) return { w: r.width, h: r.height };
    const w = Math.max(r.width, (r.height * 16) / 9);
    return { w, h: (w * 9) / 16 };
  };
  const minK = (r) => (fill ? Math.min(1, r.width / world(r).w, r.height / world(r).h) : 1);
  const axis = (v, size, len, before = 0, after = 0) => {
    const lo = size - len - after;
    return lo > before ? (lo + before) / 2 : clamp(v, lo, before);
  };
  const fit = (c, r) => {
    const m = world(r);
    return { k: c.k, x: axis(c.x, r.width, m.w * c.k), y: axis(c.y, r.height, m.h * c.k, pad?.top, pad?.bottom) };
  };
  const zoomAt = (px, py, factor) =>
    setCam((c) => {
      const r = boardRef.current.getBoundingClientRect();
      const k = clamp(c.k * factor, minK(r), MAX_K);
      return fit({ k, x: px - ((px - c.x) * k) / c.k, y: py - ((py - c.y) * k) / c.k }, r);
    });
  const zoomCenter = (factor) => {
    const r = boardRef.current.getBoundingClientRect();
    zoomAt(r.width / 2, r.height / 2, factor);
  };
  // A roda precisa de ouvinte não passivo para não rolar a página junto.
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return undefined;
    const wheel = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [full]);

  const toPct = (cx, cy) => {
    const r = boardRef.current.getBoundingClientRect();
    const inside = cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
    return { inside, x: round1(clamp(((cx - r.left - cam.x) / cam.k / world(r).w) * 100, 0, 100)), y: round1(clamp(((cy - r.top - cam.y) / cam.k / world(r).h) * 100, 0, 100)) };
  };
  const putAt = (key, cx, cy) => {
    const { inside, x, y } = toPct(cx, cy);
    if (editable) onChange?.(inside ? [...pins.filter((p) => p.k !== key), { k: key, x, y }] : pins.filter((p) => p.k !== key));
    else if (inside && onMove) {
      setLocal((l) => ({ ...l, [key]: { x, y, at: Date.now() } }));
      onMove(key, { x, y });
    }
  };
  const down = (e, key) => {
    e.stopPropagation();
    if (!movable(key)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = false;
    setDrag({ key, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
  };
  const move = (e) => {
    if (!drag) return;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) moved.current = true;
    setDrag({ ...drag, x: e.clientX, y: e.clientY });
  };
  const up = (e) => {
    if (!drag) return;
    const key = drag.key;
    setDrag(null);
    if (moved.current) {
      setPicked(null);
      putAt(key, e.clientX, e.clientY);
    } else if (onPick) onPick(key);
    else setPicked((p) => (p === key ? null : key)); // um toque só escolhe a ficha
  };
  const dropPicked = (e) => {
    if (pan.current?.moved || !picked || drag) return;
    putAt(picked, e.clientX, e.clientY);
    setPicked(null);
  };
  const dragging = drag && moved.current ? byKey.get(drag.key) : null;
  const handlers = (key) => ({ onPointerDown: (e) => down(e, key), onPointerMove: move, onPointerUp: up, onPointerCancel: () => (setDrag(null), (moved.current = false)) });

  // Câmera: um dedo move o fundo, dois dedos fazem pinça.
  const boardDown = (e) => {
    boardRef.current.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pan.current = { pinch: true, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cam, moved: true };
    } else pan.current = { x: e.clientX, y: e.clientY, cam, moved: false };
  };
  const boardMove = (e) => {
    if (!pointers.current.has(e.pointerId) || !pan.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = boardRef.current.getBoundingClientRect();
    if (pan.current.pinch && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const k = clamp(pan.current.cam.k * (Math.hypot(a.x - b.x, a.y - b.y) / pan.current.d), minK(r), MAX_K);
      const px = (a.x + b.x) / 2 - r.left;
      const py = (a.y + b.y) / 2 - r.top;
      const c0 = pan.current.cam;
      setCam(fit({ k, x: px - ((px - c0.x) * k) / c0.k, y: py - ((py - c0.y) * k) / c0.k }, r));
    } else if (!pan.current.pinch) {
      const dx = e.clientX - pan.current.x;
      const dy = e.clientY - pan.current.y;
      if (!pan.current.moved && Math.hypot(dx, dy) < 5) return;
      pan.current.moved = true;
      setCam(fit({ ...pan.current.cam, x: pan.current.cam.x + dx, y: pan.current.cam.y + dy }, r));
    }
  };
  const boardUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2 && pan.current?.pinch) pan.current = { ...pan.current, pinch: false, x: e.clientX, y: e.clientY, cam, moved: true };
    // o "clique" que vem depois do arrasto não escolhe nem solta nada
    if (!pointers.current.size) setTimeout(() => (pan.current = null), 0);
  };
  // Com `fill`, começa na ficha em foco (a sua), no meio do que sobra entre as faixas de cima e de baixo.
  const reset = () => {
    if (!fill) return setCam({ x: 0, y: 0, k: 1 });
    const r = boardRef.current.getBoundingClientRect();
    const m = world(r);
    const at = shown.find((p) => p.k === focus) || { x: 50, y: 50 };
    const top = pad?.top || 0;
    return setCam(fit({ k: 1, x: r.width / 2 - (at.x / 100) * m.w, y: top + (r.height - top - (pad?.bottom || 0)) / 2 - (at.y / 100) * m.h }, r));
  };
  useEffect(() => {
    const el = boardRef.current;
    if (!fill || !el) return undefined;
    const measure = () => setArea({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fill]);
  const placedCam = useRef(null); // ficha em que a câmera já começou
  useEffect(() => {
    if (!fill || !area?.width) return;
    if (placedCam.current === (focus || "meio")) setCam((c) => fit(c, area)); // só mudou o tamanho: mantém onde estava
    else reset();
    placedCam.current = focus || "meio";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fill, area?.width, area?.height, focus]);
  const map = fill && area ? world(area) : null;

  const view = (
    <div className={cn("flex flex-col gap-2", fill && "absolute inset-0", full && "tw fixed inset-0 z-[150] bg-background p-3 text-foreground")}>
      <div
        ref={boardRef}
        onClick={dropPicked}
        onPointerDown={boardDown}
        onPointerMove={boardMove}
        onPointerUp={boardUp}
        onPointerCancel={boardUp}
        role="img"
        aria-label={`Mapa do combate com ${onBoard.length} ${onBoard.length === 1 ? "ficha" : "fichas"}`}
        className={cn("relative w-full touch-none select-none overflow-hidden rounded-xl border bg-muted/40", full || fill ? "min-h-0 flex-1" : tv ? "aspect-[16/8]" : "aspect-video", (fill || cam.k > 1) && "cursor-grab", fill && "rounded-none border-0", picked && "cursor-crosshair ring-2 ring-primary/60")}
      >
        <div
          className="absolute inset-0 origin-top-left will-change-transform"
          style={{
            ...(map && { width: map.w, height: map.h, right: "auto", bottom: "auto" }),
            transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`,
            backgroundImage: bg ? undefined : "linear-gradient(to right, rgb(127 127 127 / 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgb(127 127 127 / 0.12) 1px, transparent 1px)",
            backgroundSize: "10% 10%",
          }}
        >
          {bg && <MapImage src={String(bg)} img={img} />}
          {onBoard.map((p) => {
            const t = byKey.get(p.k);
            const isDrag = drag?.key === p.k && moved.current;
            const can = movable(p.k);
            return (
              <div key={p.k} {...(can ? handlers(p.k) : { onPointerDown: (e) => e.stopPropagation(), ...(onPick && { onClick: (e) => (e.stopPropagation(), onPick(p.k)) }) })} className={cn("absolute flex w-24 flex-col items-center gap-0.5 transition-[left,top] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none", can ? "cursor-grab touch-none active:cursor-grabbing" : onPick && "cursor-pointer", isDrag && "opacity-30", picked === p.k && "ring-2 ring-primary rounded-lg")} style={{ left: `${p.x}%`, top: `${p.y}%`, transform: `translate(-50%, -50%) scale(${1 / cam.k})` }}>
                <Chip t={t} tv={tv} />
                <span className={cn("max-w-full truncate rounded bg-background/80 px-1 font-medium leading-tight", tv ? "text-base" : "text-[0.6875rem]")}>{t.name}</span>
              </div>
            );
          })}
        </div>
        {!onBoard.length && <p className="pointer-events-none absolute inset-0 m-0 grid place-items-center px-6 text-center text-sm text-muted-foreground">{editable ? "Arraste as fichas de baixo para o mapa." : "O mestre ainda não pôs ninguém no mapa."}</p>}
        <div className={cn("absolute right-2 top-2 flex flex-col gap-1.5", fill && "right-3 top-3")}>
          <Tool label="Aproximar" onClick={() => zoomCenter(1.5)}><Plus /></Tool>
          <Tool label="Afastar" onClick={() => zoomCenter(1 / 1.5)}><Minus /></Tool>
          {fill ? <Tool label="Centralizar na sua ficha" onClick={reset}><Locate /></Tool> : (cam.x !== 0 || cam.y !== 0 || cam.k !== 1) && <Tool label="Voltar ao mapa inteiro" onClick={reset}><Locate /></Tool>}
          {tools || <Tool label={full ? "Sair da tela cheia" : "Mapa em tela cheia"} onClick={() => (setFull((v) => !v), reset())}>{full ? <Minimize2 /> : <Maximize2 />}</Tool>}
        </div>
        {!editable && !fill && mine.size > 0 && onBoard.some((p) => mine.has(p.k)) && <p className="pointer-events-none absolute bottom-2 left-2 m-0 rounded bg-background/85 px-2 py-0.5 text-[0.6875rem] text-muted-foreground">Arraste a sua ficha para se mover.</p>}
      </div>

      {editable && !fill && (
        <div className="flex flex-col gap-1.5">
          <p className="m-0 text-xs font-semibold text-muted-foreground">Fora do mapa{tray.length ? ` (${tray.length})` : ""}</p>
          {tray.length ? (
            <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
              {tray.map((t) => (
                <li key={t.key} {...handlers(t.key)} className={cn("flex w-16 cursor-grab touch-none flex-col items-center gap-0.5 rounded-lg p-1 active:cursor-grabbing", picked === t.key && "bg-primary/15 ring-2 ring-primary", drag?.key === t.key && moved.current && "opacity-30")}>
                  <Chip t={t} />
                  <span className="max-w-full truncate text-[0.6875rem] font-medium leading-tight">{t.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-xs text-muted-foreground">Todos estão no mapa.</p>
          )}
          <p className="m-0 text-[0.6875rem] text-muted-foreground">Arraste, ou toque na ficha e depois no mapa. Soltar fora do mapa tira a ficha dele.</p>
        </div>
      )}

      {dragging && createPortal(<div className="pointer-events-none fixed z-[200] -translate-x-1/2 -translate-y-1/2" style={{ left: drag.x, top: drag.y }}><Chip t={dragging} tv={tv} ghost /></div>, document.body)}
    </div>
  );
  // Em tela cheia o quadro sai do painel (que pode ter transformações) e vai para o corpo da página.
  return full ? createPortal(view, document.body) : view;
}
