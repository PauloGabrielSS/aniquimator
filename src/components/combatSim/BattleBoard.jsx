import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

// Mapa temporário do combate (experimental): um quadro com fichas em posição livre.
// pins = [{ k: chave da ficha, x, y }] (x e y em % do quadro)
// tokens = [{ key, name, img?, side: "pc" | "npc", down?, hidden?, active? }]
// O mestre arrasta as fichas (da bandeja ou do quadro); soltar fora do quadro tira do mapa.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round1 = (v) => Math.round(v * 10) / 10;

function Chip({ t, tv, ghost }) {
  const size = tv ? "size-16 text-xl" : "size-11 text-sm";
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2 bg-card font-bold text-foreground shadow-md", size, t.side === "npc" ? "border-rose-500" : "border-emerald-500", t.hidden && "border-dashed opacity-70", t.down && "grayscale", t.active && "ring-2 ring-amber-400 ring-offset-2 ring-offset-background", ghost && "scale-110 shadow-xl")}>
      {t.img ? <img src={t.img} alt="" draggable={false} className="size-full object-cover" /> : (t.name || "?").trim()[0]?.toUpperCase()}
      {t.hidden && <EyeOff className="absolute bottom-0 right-0 size-3.5 rounded-full bg-background p-0.5" aria-hidden />}
    </span>
  );
}

export default function BattleBoard({ pins = [], tokens = [], bg, editable = false, onChange, tv = false }) {
  const boardRef = useRef(null);
  const [drag, setDrag] = useState(null); // { key, x, y } em pixels da tela
  const [picked, setPicked] = useState(null); // toque na ficha e depois no quadro
  const moved = useRef(false);
  const byKey = new Map(tokens.map((t) => [t.key, t]));
  const placed = new Set(pins.map((p) => p.k));
  const onBoard = pins.filter((p) => byKey.has(p.k));
  const tray = tokens.filter((t) => !placed.has(t.key));

  const putAt = (key, cx, cy) => {
    const r = boardRef.current.getBoundingClientRect();
    const inside = cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
    const rest = pins.filter((p) => p.k !== key);
    onChange?.(inside ? [...rest, { k: key, x: round1(clamp(((cx - r.left) / r.width) * 100, 0, 100)), y: round1(clamp(((cy - r.top) / r.height) * 100, 0, 100)) }] : rest);
  };
  const down = (e, key) => {
    if (!editable) return;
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
    } else setPicked((p) => (p === key ? null : key)); // um toque só escolhe a ficha
  };
  const dropPicked = (e) => {
    if (!editable || !picked || drag) return;
    putAt(picked, e.clientX, e.clientY);
    setPicked(null);
  };
  const dragging = drag && moved.current ? byKey.get(drag.key) : null;

  const handlers = (key) => ({ onPointerDown: (e) => down(e, key), onPointerMove: move, onPointerUp: up, onPointerCancel: () => (setDrag(null), (moved.current = false)) });

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={boardRef}
        onClick={dropPicked}
        role="img"
        aria-label={`Mapa do combate com ${onBoard.length} ${onBoard.length === 1 ? "ficha" : "fichas"}`}
        className={cn("relative w-full select-none overflow-hidden rounded-xl border bg-muted/40", tv ? "aspect-[16/8]" : "aspect-video", picked && "cursor-crosshair ring-2 ring-primary/60")}
        style={{
          backgroundImage: bg ? `linear-gradient(rgb(0 0 0 / 0.18), rgb(0 0 0 / 0.18)), url("${String(bg).replace(/"/g, "%22")}")` : "linear-gradient(to right, rgb(127 127 127 / 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgb(127 127 127 / 0.12) 1px, transparent 1px)",
          backgroundSize: bg ? "cover" : "10% 10%",
          backgroundPosition: "center",
        }}
      >
        {onBoard.map((p) => {
          const t = byKey.get(p.k);
          const isDrag = drag?.key === p.k && moved.current;
          return (
            <div key={p.k} {...(editable ? handlers(p.k) : {})} className={cn("absolute flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 transition-[left,top] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none", editable && "cursor-grab touch-none active:cursor-grabbing", isDrag && "opacity-30", picked === p.k && "ring-2 ring-primary rounded-lg")} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              <Chip t={t} tv={tv} />
              <span className={cn("max-w-full truncate rounded bg-background/80 px-1 font-medium leading-tight", tv ? "text-base" : "text-[0.6875rem]")}>{t.name}</span>
            </div>
          );
        })}
        {!onBoard.length && <p className="absolute inset-0 m-0 grid place-items-center px-6 text-center text-sm text-muted-foreground">{editable ? "Arraste as fichas de baixo para o mapa." : "O mestre ainda não pôs ninguém no mapa."}</p>}
      </div>

      {editable && (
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
}
