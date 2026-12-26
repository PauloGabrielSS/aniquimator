import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LayoutGroup, motion } from "motion/react";
import { EyeOff, Plus, Skull, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { SPRING } from "@/lib/motion";
import ZonesBoard, { MAX_ZONES } from "./ZonesBoard";

const VIEW_KEY = "aniq.zonesView";
const readView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "map";
  } catch {
    return "map";
  }
};

/** Zonas em mapa (padrão) ou em lista, à escolha de cada pessoa (vai para a conta). */
export function ZonesView(props) {
  const [view, setView] = useState(readView);
  const pick = (v) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* sem armazenamento */
    }
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <div role="radiogroup" aria-label="Ver as zonas como" className="inline-flex rounded-lg bg-muted p-0.5 text-xs font-medium">
          {[["map", "Mapa"], ["list", "Lista"]].map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => pick(v)} className={cn("min-h-7 rounded-md px-2.5", view === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {view === "map" ? <ZoneMap {...props} /> : <ZonesBoard {...props} />}
    </div>
  );
}

// Mapa de zonas: cada zona é uma área desenhada (posição e tamanho em % do mapa),
// com os retratos de quem está nela. O mestre arrasta zonas (mover e redimensionar)
// e retratos (de uma zona para outra); os jogadores veem o mesmo mapa, só para olhar.
// zones = [{ id, name, tokens: [chave], box?: { x, y, w, h } }]
// tokens = [{ key, name, img?, side: "pc" | "npc", down?, hidden?, active?, mine? }]

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const zid = () => `z${Date.now().toString(36)}${Math.random().toString(36).slice(2, 4)}`;

/** Caixa de cada zona: a guardada ou uma posição automática (até 4 por linha). */
export function boxOf(z, i, n) {
  if (z.box) return z.box;
  const cols = Math.min(4, Math.max(1, n));
  const rows = Math.ceil(n / cols);
  const w = 100 / cols;
  const h = 100 / rows;
  return { x: (i % cols) * w + 2, y: Math.floor(i / cols) * h + 3, w: w - 4, h: h - 6 };
}

const TONE = ["border-sky-500/60 bg-sky-500/10", "border-amber-500/60 bg-amber-500/10", "border-emerald-500/60 bg-emerald-500/10", "border-violet-500/60 bg-violet-500/10", "border-rose-500/60 bg-rose-500/10", "border-teal-500/60 bg-teal-500/10", "border-orange-500/60 bg-orange-500/10", "border-fuchsia-500/60 bg-fuchsia-500/10"];

function Portrait({ t, size = 40, ghost }) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2 bg-muted text-xs font-bold shadow-sm",
        t.side === "pc" ? "border-sky-500" : "border-rose-500",
        t.mine && "ring-2 ring-primary ring-offset-1 ring-offset-background",
        t.active && "ring-2 ring-emerald-500 ring-offset-1 ring-offset-background",
        t.down && !ghost && "opacity-50 grayscale",
        t.hidden && "border-dashed"
      )}
      style={{ width: size, height: size }}
    >
      {t.img ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${t.img}")` }} /> : (t.name || "?").trim().charAt(0).toUpperCase()}
      {t.down && <Skull className="absolute size-1/2 text-white drop-shadow" aria-hidden="true" />}
      {t.hidden && <EyeOff className="absolute bottom-0 right-0 size-3 rounded-full bg-background p-px text-muted-foreground" aria-hidden="true" />}
    </span>
  );
}

function ZoneMap({ zones = [], tokens = [], editable = false, onChange, bg, tv = false }) {
  const map = useRef(null);
  const [draft, setDraft] = useState(null); // { id, box } enquanto uma zona é arrastada
  const [drag, setDrag] = useState(null); // { key, x, y } enquanto um retrato é arrastado
  const [picked, setPicked] = useState(null);
  const byKey = new Map(tokens.map((t) => [t.key, t]));
  const placed = new Set(zones.flatMap((z) => z.tokens));
  const loose = tokens.filter((t) => !placed.has(t.key));
  const pctPoint = (e) => {
    const r = map.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, r };
  };
  const zoneAt = (p) => {
    // A de cima (última desenhada) ganha.
    for (let i = zones.length - 1; i >= 0; i -= 1) {
      const b = boxOf(zones[i], i, zones.length);
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return zones[i].id;
    }
    return null;
  };
  const moveTo = (key, zoneId) => {
    const next = zones.map((z) => ({ ...z, tokens: z.tokens.filter((k) => k !== key) }));
    onChange(zoneId ? next.map((z) => (z.id === zoneId ? { ...z, tokens: [...z.tokens, key] } : z)) : next);
    setPicked(null);
  };

  // Zona: arrastar pelo fundo move; pela alça do canto redimensiona. Segue o ponteiro 1:1, sem animação.
  const startZone = (e, z, i, mode) => {
    if (!editable || e.button !== 0) return;
    e.stopPropagation();
    if (picked) return; // com um retrato escolhido, o toque na zona é para colocá-lo nela
    const start = pctPoint(e);
    const b0 = boxOf(z, i, zones.length);
    let moved = false;
    let box = b0;
    const el = e.currentTarget;
    el.setPointerCapture?.(e.pointerId);
    const onMove = (ev) => {
      const p = pctPoint(ev);
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      if (!moved && Math.hypot(dx, dy) < 0.8) return;
      moved = true;
      box =
        mode === "resize"
          ? { ...b0, w: clamp(b0.w + dx, 10, 100 - b0.x), h: clamp(b0.h + dy, 12, 100 - b0.y) }
          : { ...b0, x: clamp(b0.x + dx, 0, 100 - b0.w), y: clamp(b0.y + dy, 0, 100 - b0.h) };
      setDraft({ id: z.id, box });
    };
    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      setDraft(null);
      if (moved) {
        const r = (v) => Math.round(v * 10) / 10;
        onChange(zones.map((x, j) => (x.id === z.id ? { ...x, box: { x: r(box.x), y: r(box.y), w: r(box.w), h: r(box.h) } } : x.box ? x : { ...x, box: boxOf(x, j, zones.length) })));
      }
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  };

  // Retrato: arrastar leva um "fantasma" com o ponteiro; soltar numa zona muda de zona,
  // soltar fora do mapa tira da zona. Tocar sem arrastar escolhe o retrato (depois, tocar na zona).
  const startToken = (e, t) => {
    if (!editable || e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    const onMove = (ev) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      moved = true;
      setDrag({ key: t.key, x: ev.clientX, y: ev.clientY });
    };
    const onUp = (ev) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setDrag(null);
      if (!moved) return setPicked((p) => (p === t.key ? null : t.key));
      const p = pctPoint(ev);
      const inside = p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100;
      const target = inside ? zoneAt(p) : null;
      const from = zones.find((z) => z.tokens.includes(t.key))?.id || null;
      if (target !== from) moveTo(t.key, target);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const addZone = () => {
    if (zones.length >= MAX_ZONES) return;
    const n = zones.length;
    onChange([...zones.map((z, j) => (z.box ? z : { ...z, box: boxOf(z, j, n) })), { id: zid(), name: `Zona ${n + 1}`, tokens: [], box: { x: (n % 4) * 25 + 1, y: Math.floor(n / 4) * 50 + 2, w: 23, h: 46 } }]);
  };
  const size = tv ? 56 : 40;

  return (
    <LayoutGroup id="zone-map">
      <div className="flex flex-col gap-2">
        <div
          ref={map}
          role="group"
          aria-label="Mapa de zonas"
          className={cn("relative aspect-[16/10] w-full touch-none select-none overflow-hidden rounded-xl border bg-muted/30", drag && "cursor-grabbing")}
          style={bg ? { backgroundImage: `linear-gradient(color-mix(in oklab, var(--card) 70%, transparent), color-mix(in oklab, var(--card) 70%, transparent)), url("${bg}")`, backgroundSize: "cover", backgroundPosition: "center" } : { backgroundImage: "radial-gradient(color-mix(in oklab, var(--foreground) 12%, transparent) 1px, transparent 1px)", backgroundSize: "18px 18px" }}
        >
          {zones.map((z, i) => {
            const b = draft?.id === z.id ? draft.box : boxOf(z, i, zones.length);
            const list = z.tokens.map((k) => byKey.get(k)).filter(Boolean);
            return (
              <section
                key={z.id}
                aria-label={`Zona ${z.name}: ${list.map((t) => t.name).join(", ") || "vazia"}`}
                onPointerDown={(e) => startZone(e, z, i, "move")}
                onClick={() => picked && moveTo(picked, z.id)}
                className={cn("absolute flex flex-col gap-1 rounded-2xl border-2 border-dashed p-1.5", TONE[i % TONE.length], editable && !picked && "cursor-move", picked && "cursor-pointer ring-2 ring-primary/50", draft?.id === z.id && "shadow-lg")}
                style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
              >
                <h4 className={cn("pointer-events-none m-0 truncate text-[0.6875rem] font-semibold uppercase tracking-wide text-foreground/70", tv && "text-sm")}>{z.name}</h4>
                <div className="flex min-h-0 flex-1 flex-wrap content-start gap-1 overflow-hidden">
                  {list.map((t) => (
                    <motion.button
                      key={t.key}
                      type="button"
                      layoutId={`map-${t.key}`}
                      layoutDependency={z.id}
                      transition={SPRING}
                      disabled={!editable}
                      aria-pressed={editable ? picked === t.key : undefined}
                      title={t.name}
                      aria-label={t.name}
                      onPointerDown={(e) => startToken(e, t)}
                      onClick={(e) => e.stopPropagation()}
                      className={cn("rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default", editable && "cursor-grab", drag?.key === t.key && "opacity-30", picked === t.key && "ring-2 ring-primary ring-offset-2")}
                    >
                      <Portrait t={t} size={size} />
                    </motion.button>
                  ))}
                </div>
                {editable && (
                  <>
                    <button type="button" aria-label={`Excluir a zona ${z.name}`} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => (e.stopPropagation(), onChange(zones.filter((x) => x.id !== z.id)))} className="absolute right-1 top-1 grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-background/70">
                      <Trash2 className="size-3.5" />
                    </button>
                    <span aria-hidden="true" onPointerDown={(e) => startZone(e, z, i, "resize")} className="absolute bottom-0.5 right-0.5 size-4 cursor-se-resize rounded-br-xl border-b-2 border-r-2 border-foreground/40" />
                  </>
                )}
              </section>
            );
          })}
          {!zones.length && <p className="absolute inset-0 m-0 grid place-items-center p-4 text-center text-sm text-muted-foreground">Nenhuma zona ainda.</p>}
        </div>

        {editable && loose.length > 0 && (
          <div aria-label="Fora das zonas" className="flex flex-wrap items-center gap-1.5 rounded-xl border border-dashed p-2">
            <span className="text-[0.6875rem] font-semibold uppercase tracking-wide text-muted-foreground">Fora · {loose.length}</span>
            {loose.map((t) => (
              <motion.button key={t.key} type="button" layoutId={`map-${t.key}`} layoutDependency="fora" transition={SPRING} title={`${t.name}: arraste para uma zona`} aria-label={t.name} aria-pressed={picked === t.key} onPointerDown={(e) => startToken(e, t)} className={cn("cursor-grab rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring", drag?.key === t.key && "opacity-30", picked === t.key && "ring-2 ring-primary ring-offset-2")}>
                <Portrait t={t} size={32} />
              </motion.button>
            ))}
          </div>
        )}
        {editable && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={zones.length >= MAX_ZONES} onClick={addZone} className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted disabled:opacity-50">
              <Plus className="size-4" /> {zones.length >= MAX_ZONES ? `Limite de ${MAX_ZONES} zonas` : "Nova zona"}
            </button>
            <span className="text-[0.6875rem] text-muted-foreground">Arraste a zona para mover, o canto para mudar o tamanho e os retratos para trocar de zona.</span>
          </div>
        )}
        {drag &&
          createPortal(
            <span className="pointer-events-none fixed z-[1300] -translate-x-1/2 -translate-y-1/2" style={{ left: drag.x, top: drag.y }}>
              <Portrait t={byKey.get(drag.key) || { name: "?" }} size={size} ghost />
            </span>,
            document.body
          )}
      </div>
    </LayoutGroup>
  );
}

export default ZoneMap;
