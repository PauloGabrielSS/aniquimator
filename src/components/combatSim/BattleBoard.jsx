import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EyeOff, Locate, Maximize2, Minimize2, Minus, Plus, Redo2, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { frameAll, tokenPx } from "@/libs/scenes";
import ZoomRuler from "./ZoomRuler";

// Mapa temporário do combate (experimental): um quadro com fichas em posição livre.
// pins = [{ k: chave da ficha, x, y }] (x e y em % do quadro)
// tokens = [{ key, name, img?, side: "pc" | "npc", down?, hidden?, active? }]
// Câmera: roda do mouse ou pinça dão zoom, arrastar o fundo move (cada pessoa tem a sua).
// Tela cheia: o quadro ocupa a janela. `canMove` = chaves que a pessoa pode arrastar (jogador: só as suas).
// `fill` = o quadro é o fundo de outra tela (a HUD): ocupa todo o espaço, o mapa fica sempre em 16:9 e a câmera
// tem folga `pad` ({ top, bottom, areas }) para o que está por cima (`areas`: veja frameAll em libs/scenes.js). `focus` = onde a câmera começa.
// `scene` = id da cena: ao mudar, a câmera enquadra de novo. `dropAt` = ref que traduz um ponto da tela para % do mapa.
// `menu(chave, completo)` = itens do menu do token: o toque abre o curto; o botão direito ou o toque longo, o completo.
// Arrastar (token ou câmera) mexe direto no elemento, sem redesenhar a tela a cada movimento: o estado só muda ao soltar.
// O mestre (editable) arrasta as fichas (da bandeja ou do quadro); soltar fora do quadro tira do mapa.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round1 = (v) => Math.round(v * 10) / 10;

function Chip({ t, px = 44, className }) {
  return (
    <span style={{ width: px, height: px, fontSize: px * 0.36 }} className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2 bg-card font-bold text-foreground shadow-md", t.side === "npc" ? "border-rose-500" : "border-emerald-500", t.hidden && "border-dashed opacity-70", t.down && "grayscale", t.active && "ring-2 ring-amber-400 ring-offset-2 ring-offset-background", t.aimed && "ring-4 ring-rose-500/60", className)}>
      {t.img ? <img src={t.img} alt="" draggable={false} className="size-full object-cover" /> : (t.name || "?").trim()[0]?.toUpperCase()}
      {t.hidden && <EyeOff className="absolute bottom-0 right-0 size-3.5 rounded-full bg-background p-0.5" aria-hidden />}
    </span>
  );
}

const MAX_K = 4;
/** Imagem do mapa já enquadrada: ajuste, corte (zoom no ponto de foco), giro e inversão. */
export const MapImage = React.memo(function MapImage({ src, img = {} }) {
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
});
export const Tool = ({ label, onClick, pressed, disabled, className, children }) => (
  <button type="button" aria-pressed={pressed} aria-label={label} title={label} onPointerDown={(e) => e.stopPropagation()} disabled={disabled} onClick={(e) => (e.stopPropagation(), onClick())} className={cn("disabled:opacity-40 grid size-8 place-items-center rounded-md border bg-background/90 text-foreground shadow-sm transition-transform active:scale-95 hover:bg-accent pointer-coarse:size-11 [&_svg]:size-4", pressed && "border-primary bg-primary text-primary-foreground hover:bg-primary/90", className)}>
    {children}
  </button>
);

export default function BattleBoard({ pins = [], tokens = [], bg, editable = false, onChange, tv = false, canMove = [], onMove, startFull = false, img, fill = false, pad, focus, tools, menu, tok, scene, dropAt, history }) {
  const boardRef = useRef(null);
  const layerRef = useRef(null);
  const ghostRef = useRef(null);
  const drag = useRef(null); // { key, el, tray, x0, y0, x, y, moved, can, raf, hold }
  const [ghost, setGhost] = useState(null); // ficha da bandeja sendo arrastada para o mapa
  const [open, setOpen] = useState(null); // menu do token: { key, x, y, all }
  const [picked, setPicked] = useState(null); // toque na ficha e depois no quadro
  const [cam, setCam] = useState({ x: 0, y: 0, k: 1 });
  const [full, setFull] = useState(startFull);
  const [local, setLocal] = useState({}); // posição que o jogador acabou de pôr, até a mesa confirmar
  const quiet = useRef(false); // o clique que termina um arraste ou um toque longo não conta
  const latestPins = useRef(pins);
  useEffect(() => {
    latestPins.current = pins;
  });
  const touched = useRef(false); // a pessoa mexeu na câmera: mudar o tamanho não reenquadra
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

  const [area, setArea] = useState(null); // tamanho do quadro na tela
  // O mapa em k = 1: o próprio quadro ou, com `fill`, o 16:9 que cobre o quadro (assim as fichas ficam no mesmo ponto da imagem para todos).
  const world = (r) => {
    if (!fill) return { w: r.width, h: r.height };
    const w = Math.max(r.width, (r.height * 16) / 9);
    return { w, h: (w * 9) / 16 };
  };
  const minK = (r) => (fill ? Math.min(0.7, r.width / world(r).w, r.height / world(r).h) : 1);
  const axis = (v, size, len, before = 0, after = 0) => {
    const lo = size - len - after;
    return lo > before ? (lo + before) / 2 : clamp(v, lo, before);
  };
  const fit = (c, r) => {
    const m = world(r);
    return { k: c.k, x: axis(c.x, r.width, m.w * c.k), y: axis(c.y, r.height, m.h * c.k, pad?.top, pad?.bottom) };
  };
  // Régua do zoom: aparece ao aproximar ou afastar e some 1,6 s depois da última mudança.
  const [ruler, setRuler] = useState(false);
  const rulerOff = useRef(0);
  const showRuler = () => {
    setRuler(true);
    clearTimeout(rulerOff.current);
    rulerOff.current = setTimeout(() => setRuler(false), 1600);
  };
  useEffect(() => () => clearTimeout(rulerOff.current), []);
  /** Aproxima ou afasta com (px, py) parado. `next(k)` diz o zoom novo. */
  const zoomTo = (px, py, next) => {
    touched.current = true;
    showRuler();
    setCam((c) => {
      const r = boardRef.current.getBoundingClientRect();
      const k = clamp(next(c.k), minK(r), MAX_K);
      return fit({ k, x: px - ((px - c.x) * k) / c.k, y: py - ((py - c.y) * k) / c.k }, r);
    });
  };
  const zoomAt = (px, py, factor) => zoomTo(px, py, (k) => k * factor);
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
  // Soltar algo da lateral: quem recebe pergunta aqui em que ponto do mapa (em %) caiu.
  useEffect(() => {
    if (!dropAt) return undefined;
    dropAt.current = (x, y) => { const p = toPct(x, y); return { x: p.x, y: p.y }; };
    return () => (dropAt.current = null);
  });
  /** Põe a ficha em { x, y } (em %) já na tela e, no quadro seguinte, avisa quem guarda. */
  const settle = (key, pos) => {
    if (!editable && !onMove) return;
    setLocal((l) => ({ ...l, [key]: { ...pos, at: Date.now() } }));
    // Guardar redesenha a tela do combate inteira: espera a ficha aparecer no lugar.
    requestAnimationFrame(() =>
      setTimeout(() => {
        if (!editable) return onMove(key, pos);
        const now = latestPins.current;
        return onChange?.([...now.filter((p) => p.k !== key), { ...now.find((p) => p.k === key), k: key, ...pos }]);
      }, 0)
    );
  };
  const putAt = (key, cx, cy) => {
    const { inside, x, y } = toPct(cx, cy);
    if (inside) settle(key, { x, y });
    else if (editable) onChange?.(pins.filter((p) => p.k !== key));
  };
  const showMenu = (key, e, all) => {
    const r = boardRef.current.getBoundingClientRect();
    setPicked(null);
    setOpen({ key, all, x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const base = `translate(-50%, -50%) scale(${1 / cam.k})`;
  const paint = () => {
    const d = drag.current;
    if (!d) return;
    d.raf = 0;
    if (d.tray) {
      if (ghostRef.current) ghostRef.current.style.transform = `translate(${d.x}px, ${d.y}px) translate(-50%, -50%)`;
    } else d.el.style.transform = `translate(${(d.x - d.x0) / cam.k}px, ${(d.y - d.y0) / cam.k}px) ${base}`;
  };
  const down = (e, key, tray) => {
    e.stopPropagation();
    if (e.button > 0 || drag.current) return; // botão direito abre o menu; um segundo dedo não troca de ficha
    quiet.current = false;
    const can = movable(key);
    if (can) e.currentTarget.setPointerCapture?.(e.pointerId);
    const at = { clientX: e.clientX, clientY: e.clientY };
    const d = { key, tray, can, id: e.pointerId, el: e.currentTarget, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false, raf: 0 };
    // Toque longo: o mesmo que o botão direito.
    if (menu && !tray && e.pointerType !== "mouse")
      d.hold = setTimeout(() => {
        quiet.current = true;
        drag.current = null;
        navigator.vibrate?.(15);
        showMenu(key, at, true);
      }, 500);
    drag.current = d;
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.x = e.clientX;
    d.y = e.clientY;
    if (!d.moved) {
      if (Math.hypot(d.x - d.x0, d.y - d.y0) <= 5) return;
      d.moved = true;
      clearTimeout(d.hold);
      if (!d.can) return;
      if (d.tray) setGhost(d.key);
      else Object.assign(d.el.style, { transition: "none", willChange: "transform", zIndex: 30 });
    }
    if (d.can && !d.raf) d.raf = requestAnimationFrame(paint);
  };
  const up = (e, cancel) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    clearTimeout(d.hold);
    cancelAnimationFrame(d.raf);
    setGhost(null);
    quiet.current = d.moved;
    if (!d.moved || !d.can) return;
    setPicked(null);
    if (d.tray) return cancel ? undefined : putAt(d.key, e.clientX, e.clientY);
    const r = boardRef.current.getBoundingClientRect();
    const out = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    const from = shown.find((p) => p.k === d.key);
    const m = world(r);
    // Conta o quanto andou, não onde está o ponteiro: a ficha não pula para o centro do dedo.
    const pos = cancel || !from ? null : { x: round1(clamp(from.x + ((e.clientX - d.x0) / cam.k / m.w) * 100, 0, 100)), y: round1(clamp(from.y + ((e.clientY - d.y0) / cam.k / m.h) * 100, 0, 100)) };
    if (pos && !(out && editable && !fill)) {
      d.el.style.left = `${pos.x}%`;
      d.el.style.top = `${pos.y}%`;
      settle(d.key, pos);
    } else if (pos) onChange?.(pins.filter((p) => p.k !== d.key));
    Object.assign(d.el.style, { transform: base, zIndex: "", willChange: "" });
    // A animação de quem anda sozinho volta só depois de a ficha estar no lugar.
    requestAnimationFrame(() => requestAnimationFrame(() => (d.el.style.transition = "")));
  };
  const tap = (e, key, tray) => {
    e.stopPropagation();
    if (quiet.current) return void (quiet.current = false);
    if (menu && !tray) showMenu(key, e, false);
    else if (movable(key)) setPicked((p) => (p === key ? null : key)); // um toque só escolhe a ficha
  };
  const dropPicked = (e) => {
    if (pan.current?.moved || !picked || drag.current) return;
    putAt(picked, e.clientX, e.clientY);
    setPicked(null);
  };
  const handlers = (key, tray) => ({
    onPointerDown: (e) => down(e, key, tray),
    onPointerMove: move,
    onPointerUp: (e) => up(e),
    onPointerCancel: (e) => up(e, true),
    onClick: (e) => tap(e, key, tray),
    ...(menu && !tray && { onContextMenu: (e) => (e.preventDefault(), e.stopPropagation(), clearTimeout(drag.current?.hold), (drag.current = null), showMenu(key, e, true)) }),
  });

  // Câmera: um dedo move o fundo, dois dedos fazem pinça.
  const place = (c) => `translate(${c.x}px, ${c.y}px) scale(${c.k})`;
  const boardDown = (e) => {
    if (e.button > 0) return;
    boardRef.current.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const from = pan.current?.to || cam;
      setCam(from);
      pan.current = { pinch: true, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cam: from, moved: true };
    } else pan.current = { x: e.clientX, y: e.clientY, cam, moved: false };
  };
  const boardMove = (e) => {
    if (!pointers.current.has(e.pointerId) || !pan.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = boardRef.current.getBoundingClientRect();
    if (pan.current.pinch && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      touched.current = true;
      showRuler();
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
      touched.current = true;
      const to = fit({ ...pan.current.cam, x: pan.current.cam.x + dx, y: pan.current.cam.y + dy }, r);
      pan.current.to = to;
      layerRef.current.style.transform = place(to); // o estado muda só ao soltar
    }
  };
  const boardUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (pan.current?.to) setCam(pan.current.to);
    if (pointers.current.size < 2 && pan.current?.pinch) pan.current = { ...pan.current, pinch: false, x: e.clientX, y: e.clientY, cam, moved: true };
    // o "clique" que vem depois do arrasto não escolhe nem solta nada
    if (!pointers.current.size) setTimeout(() => (pan.current = null), 0);
  };
  // Com `fill`, enquadra todos os tokens no que sobra entre as faixas de cima e de baixo. Se nem de longe
  // couberem, fica na ficha em foco (a sua).
  const reset = () => {
    touched.current = false;
    if (!fill) return setCam({ x: 0, y: 0, k: 1 });
    const r = boardRef.current.getBoundingClientRect();
    return setCam(frameAll(onBoard, { focus, view: r, world: world(r), areas: pad?.areas, minK: minK(r), tok }));
  };
  useLayoutEffect(() => {
    const el = boardRef.current;
    if (!el) return undefined;
    const measure = () => setArea({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [full]);
  const placedCam = useRef(null); // cena e ficha em que a câmera já começou
  useEffect(() => {
    if (!fill || !area?.width) return;
    if (placedCam.current === `${scene}|${focus || "meio"}` && touched.current) setCam((c) => fit(c, area)); // só mudou o tamanho: mantém onde a pessoa deixou
    else reset();
    placedCam.current = `${scene}|${focus || "meio"}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fill, scene, area?.width, area?.height, focus, pad?.areas?.length, pad?.top]);
  const map = fill && area ? world(area) : null;
  const sizeOf = (p) => (area?.width ? tokenPx(world(area).w, cam.k, tok, p?.s) : 44);

  const view = (
    <div className={cn("relative flex flex-col gap-2", fill && "absolute inset-0", full && "tw fixed inset-0 z-[1110] bg-background p-3 text-foreground")}>
      <div
        ref={boardRef}
        {...(dropAt && { "data-npc-drop": "", "data-map-drop": "" })}
        onClick={dropPicked}
        onPointerDown={boardDown}
        onPointerMove={boardMove}
        onPointerUp={boardUp}
        onPointerCancel={boardUp}
        role="img"
        aria-label={`Mapa do combate com ${onBoard.length} ${onBoard.length === 1 ? "ficha" : "fichas"}`}
        className={cn("relative w-full touch-none select-none overflow-hidden rounded-xl border bg-muted/40", full || fill ? "min-h-0 flex-1" : tv ? "aspect-[16/8]" : "aspect-video", (fill || cam.k > 1) && "cursor-grab", fill && "rounded-none border-0 bg-neutral-900", picked && "cursor-crosshair ring-2 ring-primary/60")}
      >
        <div
          ref={layerRef}
          className="absolute inset-0 origin-top-left"
          style={{
            ...(map && { width: map.w, height: map.h, right: "auto", bottom: "auto" }),
            transform: place(cam),
            backgroundImage: bg ? undefined : "linear-gradient(to right, rgb(127 127 127 / 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgb(127 127 127 / 0.12) 1px, transparent 1px)",
            backgroundSize: "10% 10%",
          }}
        >
          {bg && <MapImage src={String(bg)} img={img} />}
          {onBoard.map((p) => {
            const t = byKey.get(p.k);
            const can = movable(p.k);
            const px = sizeOf(p);
            return (
              <div key={p.k} data-token={p.k} {...((can || menu) && handlers(p.k))} className={cn("absolute rounded-full transition-[left,top] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none", can ? "cursor-grab touch-none active:cursor-grabbing" : menu && "cursor-pointer", picked === p.k && "ring-2 ring-primary")} style={{ left: `${p.x}%`, top: `${p.y}%`, width: px, height: px, transform: base }}>
                <Chip t={t} px={px} />
                <span className={cn("pointer-events-none absolute left-1/2 top-full mt-0.5 max-w-28 -translate-x-1/2 truncate rounded bg-background/80 px-1 font-medium leading-tight", tv ? "text-base" : "text-[0.6875rem]")}>{t.name}</span>
              </div>
            );
          })}
        </div>
        {!onBoard.length && <p className="pointer-events-none absolute inset-0 m-0 grid place-items-center px-6 text-center text-sm text-muted-foreground">{editable ? (fill ? "Mapa vazio. Arraste personagens e NPCs para cá." : "Arraste as fichas de baixo para o mapa.") : "O mestre ainda não pôs ninguém no mapa."}</p>}
        {(fill || full) && area?.width > 0 && <ZoomRuler k={cam.k} min={minK(area)} max={MAX_K} show={ruler} onZoom={(k) => zoomTo(area.width / 2, area.height / 2, () => k)} />}
        <div onPointerEnter={(e) => e.pointerType === "mouse" && showRuler()} className={cn("absolute right-2 top-2 flex flex-col gap-1.5", fill && "right-3 top-3 z-10")}>
          <Tool label="Aproximar" className={fill && "pointer-coarse:hidden"} onClick={() => zoomCenter(1.5)}><Plus /></Tool>
          <Tool label="Afastar" className={fill && "pointer-coarse:hidden"} onClick={() => zoomCenter(1 / 1.5)}><Minus /></Tool>
          {fill ? <Tool label="Enquadrar todos os tokens" onClick={reset}><Locate /></Tool> : (cam.x !== 0 || cam.y !== 0 || cam.k !== 1) && <Tool label="Voltar ao mapa inteiro" onClick={reset}><Locate /></Tool>}
          {history && <Tool label="Desfazer no mapa" disabled={!history.canUndo} onClick={history.undo}><Undo2 /></Tool>}
          {history && <Tool label="Refazer no mapa" disabled={!history.canRedo} onClick={history.redo}><Redo2 /></Tool>}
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
                <li key={t.key} {...handlers(t.key, true)} className={cn("flex w-16 cursor-grab touch-none flex-col items-center gap-0.5 rounded-lg p-1 active:cursor-grabbing", picked === t.key && "bg-primary/15 ring-2 ring-primary", ghost === t.key && "opacity-30")}>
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

      {ghost && byKey.get(ghost) && createPortal(<div ref={ghostRef} className="pointer-events-none fixed left-0 top-0 z-[1125]" style={{ transform: `translate(${drag.current?.x || 0}px, ${drag.current?.y || 0}px) translate(-50%, -50%)`, willChange: "transform" }}><Chip t={byKey.get(ghost)} px={sizeOf()} className="shadow-xl" /></div>, document.body)}
      {menu && (
        <DropdownMenu open={!!open && byKey.has(open.key)} onOpenChange={(v) => !v && setOpen(null)}>
          <DropdownMenuTrigger asChild>
            <span aria-hidden="true" tabIndex={-1} className="pointer-events-none absolute size-px" style={{ left: open?.x || 0, top: open?.y || 0 }} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="tw w-56" onCloseAutoFocus={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()}>
            {open && byKey.has(open.key) && menu(open.key, open.all)}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
  // Em tela cheia o quadro sai do painel (que pode ter transformações) e vai para o corpo da página.
  return full ? createPortal(view, document.body) : view;
}
