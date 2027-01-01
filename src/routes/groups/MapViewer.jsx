import React, { useEffect, useRef, useState } from "react";
import { BookOpen, Castle, Eye, EyeOff, Flag, Gem, List, LocateFixed, MapPin, Maximize, MousePointer2, Pencil, Redo2, Search, Skull, Tag, Trash2, Undo2, UserRound, Users, X, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { setMap } from "@local-db/table";
import { applyStep, diffList, emptyHistory, historyKey, pushStep, walk } from "../../libs/listHistory";
import { NativeSelect } from "../../components/npc/forms/NpcBasicsForm";

// O mapa de um local, em tela grande: arrastar move, roda/pinça dá zoom, e o
// mestre põe marcadores e a posição do grupo.

export const MARKER_KINDS = [
  ["place", "Lugar", Castle, "bg-sky-600"],
  ["danger", "Perigo", Skull, "bg-rose-600"],
  ["treasure", "Tesouro", Gem, "bg-amber-500"],
  ["person", "Personagem", UserRound, "bg-violet-600"],
  ["other", "Outro", MapPin, "bg-slate-600"],
];
export const KIND = Object.fromEntries(MARKER_KINDS.map(([k, label, Icon, bg]) => [k, { label, Icon, bg }]));
const MAX_ZOOM = 8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const plain = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
// A história trata o grupo como mais um item da lista.
const GROUP = "grupo";
const asList = (markers, party) => [...markers, ...(party ? [{ id: GROUP, x: party.x, y: party.y }] : [])];
const newId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function MarkerEditor({ marker, pages, onSave, onRemove, onClose }) {
  const [m, setM] = useState(marker);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Marcador</DialogTitle>
          <DialogDescription>No modo Marcadores, arraste para mudar o lugar.</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => (e.preventDefault(), onSave(m))} className="flex flex-col gap-3">
          <label className="block space-y-1 text-sm font-medium">Nome<Input autoFocus maxLength={60} value={m.label} onChange={(e) => setM({ ...m, label: e.target.value })} /></label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo">
            {MARKER_KINDS.map(([k, label, Icon, bg]) => (
              <button key={k} type="button" aria-pressed={m.kind === k} onClick={() => setM({ ...m, kind: k })} className={cn("inline-flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1 text-xs font-medium", m.kind === k ? "border-primary bg-primary/12 text-primary" : "hover:bg-muted")}>
                <span className={cn("grid size-5 place-items-center rounded-full text-white", bg)}><Icon className="size-3" /></span>{label}
              </button>
            ))}
          </div>
          <label className="block space-y-1 text-sm font-medium">Anotação<Textarea rows={3} maxLength={300} value={m.note || ""} onChange={(e) => setM({ ...m, note: e.target.value })} /></label>
          {pages.length > 0 && (
            <label className="block space-y-1 text-sm font-medium">Página da wiki
              <NativeSelect value={m.pageId || ""} onChange={(v) => setM({ ...m, pageId: v || null })}>
                <option value="">Nenhuma</option>
                {[...pages].sort((a, b) => a.title.localeCompare(b.title, "pt-BR")).map((p) => <option key={p.id} value={p.id}>{p.title}{p.revealed ? "" : " (escondida)"}</option>)}
              </NativeSelect>
            </label>
          )}
          <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
            <span className="text-sm font-semibold">Revelado aos jogadores</span>
            <Switch checked={m.revealed} onCheckedChange={(v) => setM({ ...m, revealed: v })} aria-label="Revelado aos jogadores" />
          </label>
          <DialogFooter className="sm:justify-between">
            <Button type="button" variant="ghost" onClick={onRemove}><Trash2 /> Excluir</Button>
            <Button type="submit" disabled={!m.label.trim()}>Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Pin({ k, style, selected, dim, names, draggable, ...props }) {
  const kind = KIND[k.kind] || KIND.other;
  return (
    <button
      type="button"
      aria-label={`${k.label} (${kind.label})${k.revealed ? "" : ", escondido"}`}
      className={cn("absolute z-10 flex -translate-x-1/2 -translate-y-4 touch-none flex-col items-center outline-none", draggable && "cursor-grab active:cursor-grabbing", selected && "z-30", !k.revealed && "opacity-70", dim && "opacity-25")}
      style={style}
      {...props}
    >
      <span className={cn("grid size-8 place-items-center rounded-full border-2 border-white text-white shadow-md transition-transform duration-150", kind.bg, !k.revealed && "border-dashed", selected && "scale-125 ring-2 ring-primary")}>
        <kind.Icon className="size-4" />
      </span>
      {(names || selected) && <span className="mt-0.5 max-w-36 truncate rounded bg-black/75 px-1.5 text-[0.6875rem] font-medium text-white">{k.label}</span>}
    </button>
  );
}

export function MapStage({ gid, map, master, pages, onOpenPage }) {
  const stage = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 }); // área de visão
  const [nat, setNat] = useState(null); // imagem
  const [view, setView] = useState({ z: 1, x: 0, y: 0 });
  const [smooth, setSmooth] = useState(false);
  const [mode, setMode] = useState("view"); // view | markers | party
  const [sel, setSel] = useState(null);
  const [editing, setEditing] = useState(null);
  const [list, setList] = useState(false);
  const [names, setNames] = useState(true);
  const [drag, setDrag] = useState(null); // { id | "party", x, y, moved }
  const [find, setFind] = useState("");
  const [off, setOff] = useState(() => new Set()); // tipos escondidos, só nesta tela
  const [history, setHistory] = useState(emptyHistory);
  const pointers = useRef(new Map());
  const gesture = useRef(null);

  const fit = nat && size.w ? Math.min(size.w / nat.w, size.h / nat.h) : 0;
  const base = { w: (nat?.w || 0) * fit, h: (nat?.h || 0) * fit };
  // Menor que a área: fica no meio. Maior: não deixa sobrar borda.
  const bound = (v) => {
    const z = clamp(v.z, 1, MAX_ZOOM);
    const axis = (pos, content, area) => (content <= area ? (area - content) / 2 : clamp(pos, area - content, 0));
    return { z, x: axis(v.x, base.w * z, size.w), y: axis(v.y, base.h * z, size.h) };
  };
  const at = bound(view);
  const screen = (p) => ({ left: at.x + p.x * base.w * at.z, top: at.y + p.y * base.h * at.z });
  const local = (e) => {
    const r = stage.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const toMap = (p) => ({ x: clamp((p.x - at.x) / (base.w * at.z), 0, 1), y: clamp((p.y - at.y) / (base.h * at.z), 0, 1) });
  const zoomTo = (z, c = { x: size.w / 2, y: size.h / 2 }, animate = true) => {
    const nz = clamp(z, 1, MAX_ZOOM);
    setSmooth(animate);
    setView(bound({ z: nz, x: c.x - ((c.x - at.x) / at.z) * nz, y: c.y - ((c.y - at.y) / at.z) * nz }));
  };
  const centerOn = (p, z = Math.max(at.z, 2.5)) => {
    setSmooth(true);
    setView(bound({ z, x: size.w / 2 - p.x * base.w * z, y: size.h / 2 - p.y * base.h * z }));
  };

  useEffect(() => {
    const el = stage.current;
    if (!el) return undefined;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  // A roda precisa de um ouvinte não passivo para a página não rolar junto.
  const wheel = useRef(null);
  wheel.current = (e) => {
    e.preventDefault();
    zoomTo(at.z * Math.exp(-e.deltaY * 0.0015), local(e), false);
  };
  useEffect(() => {
    const el = stage.current;
    const on = (e) => wheel.current(e);
    el?.addEventListener("wheel", on, { passive: false });
    return () => el?.removeEventListener("wheel", on);
  }, []);

  const markers = map.markers || [];
  const send = (fields) => setMap(gid, map.id, fields).catch((e) => toast.error(e.message));
  /** Grava marcadores ou grupo e guarda o passo para desfazer. */
  const save = (fields) => {
    const after = asList(fields.markers || markers, "party" in fields ? fields.party : map.party);
    const changes = diffList(asList(markers, map.party), after);
    if (changes.length) setHistory((h) => pushStep(h, { changes }));
    return send(fields);
  };
  const step = (back) => {
    const r = walk(history, back, ({ changes }) => applyStep(asList(markers, map.party), changes, back));
    setHistory(r.history);
    if (!r.result) return;
    const ids = new Set(r.entry.changes.map((c) => c.id));
    const group = r.result.find((x) => x.id === GROUP);
    const next = r.result.filter((x) => x.id !== GROUP);
    send({ ...(ids.has(GROUP) && { party: group ? { x: group.x, y: group.y } : null }), ...([...ids].some((id) => id !== GROUP) && { markers: next }) });
    reveal(next.filter((k) => ids.has(k.id)));
  };
  /** Mostra de novo o tipo de um marcador que acabou de mudar: senão a mudança não apareceria. */
  const reveal = (list) => setOff((was) => (list.some((k) => was.has(k.kind)) ? new Set([...was].filter((t) => !list.some((k) => k.kind === t))) : was));
  const keys = useRef(null);
  keys.current = (e) => {
    const what = master && !editing && historyKey(e);
    if (!what) return;
    e.preventDefault();
    step(what === "undo");
  };
  useEffect(() => {
    const on = (e) => keys.current(e);
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, []);
  const seen = markers.filter((k) => !off.has(k.kind));
  const asked = plain(find);
  const match = (k) => !asked || plain(`${k.label} ${k.note || ""}`).includes(asked);
  const found = seen.filter(match);
  const putMarker = (m) => (reveal([m]), save({ markers: markers.some((x) => x.id === m.id) ? markers.map((x) => (x.id === m.id ? m : x)) : [...markers, m] }));
  const picked = seen.find((k) => k.id === sel);
  const page = picked && pages.find((p) => p.id === picked.pageId);

  const down = (e) => {
    if (e.target.closest("[data-over]")) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, local(e));
    const [a, b] = [...pointers.current.values()];
    gesture.current = b
      ? { pinch: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, view: at, moved: true }
      : { from: a, view: at, moved: false };
    setSmooth(false);
  };
  const move = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) return;
    const [a, b] = [...pointers.current.values()];
    if (g.pinch && b) {
      const nz = clamp(g.view.z * (Math.hypot(a.x - b.x, a.y - b.y) / g.pinch), 1, MAX_ZOOM);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      setView(bound({ z: nz, x: mid.x - ((g.mid.x - g.view.x) / g.view.z) * nz, y: mid.y - ((g.mid.y - g.view.y) / g.view.z) * nz }));
    } else if (g.from && (g.moved || Math.hypot(p.x - g.from.x, p.y - g.from.y) > 6)) {
      g.moved = true;
      setView(bound({ z: g.view.z, x: g.view.x + p.x - g.from.x, y: g.view.y + p.y - g.from.y }));
    }
  };
  const up = (e) => {
    if (!pointers.current.delete(e.pointerId)) return;
    const g = gesture.current;
    if (pointers.current.size) {
      // Sobrou um dedo da pinça: continua arrastando de onde está.
      gesture.current = { from: [...pointers.current.values()][0], view: at, moved: true };
      return;
    }
    gesture.current = null;
    if (!g || g.moved || e.type === "pointercancel" || !base.w) return;
    const p = local(e);
    const inside = p.x >= at.x && p.x <= at.x + base.w * at.z && p.y >= at.y && p.y <= at.y + base.h * at.z;
    if (master && inside && mode === "party") return void (save({ party: toMap(p) }), setMode("view"));
    if (master && inside && mode === "markers") return void setEditing({ id: newId(), ...toMap(p), label: "", note: "", kind: "place", pageId: null, revealed: false });
    setSel(null);
  };

  // Marcador ou grupo: arrasta quando o modo permite; senão, só escolhe.
  const pinProps = (id, point, can, onTap) => ({
    "data-over": true,
    onPointerDown: (e) => {
      e.stopPropagation();
      if (!can) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const p = toMap(local(e));
      setDrag({ id, x: point.x, y: point.y, ox: p.x - point.x, oy: p.y - point.y, sx: e.clientX, sy: e.clientY, moved: false });
    },
    onPointerMove: (e) => {
      if (!drag || drag.id !== id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) <= 8) return;
      const p = toMap(local(e));
      setDrag({ ...drag, x: clamp(p.x - drag.ox, 0, 1), y: clamp(p.y - drag.oy, 0, 1), moved: true });
    },
    onPointerUp: () => {
      if (drag?.id === id && drag.moved) id === "party" ? save({ party: { x: drag.x, y: drag.y } }) : putMarker({ ...markers.find((m) => m.id === id), x: drag.x, y: drag.y });
      setDrag(null);
    },
    onClick: (e) => {
      e.stopPropagation();
      if (!drag?.moved) onTap();
    },
  });
  const key = (e) => {
    const step = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (e.target !== e.currentTarget) return;
    if (step) setView(bound({ z: at.z, x: at.x + step[0], y: at.y + step[1] }));
    else if (e.key === "+" || e.key === "=") zoomTo(at.z * 1.4);
    else if (e.key === "-") zoomTo(at.z / 1.4);
    else if (e.key === "0") zoomTo(1);
    else return;
    e.preventDefault();
  };
  const moved = smooth && "transition-[left,top,width,height] duration-300 ease-out motion-reduce:transition-none";
  const party = map.party && (drag?.id === "party" ? drag : map.party);
  const tool = "grid size-9 place-items-center rounded-lg text-sm hover:bg-muted disabled:opacity-40";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {master && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg bg-muted p-1" role="group" aria-label="O que o clique faz">
            {[["view", "Ver", MousePointer2], ["markers", "Marcadores", MapPin], ["party", "Posicionar grupo", Users]].map(([k, label, Icon]) => (
              <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={cn("inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium", mode === k ? "bg-background shadow-sm" : "text-muted-foreground")}>
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>
          <span className="min-w-40 flex-1 text-xs text-muted-foreground">
            {mode === "markers" ? "Clique para pôr um marcador. Arraste para mover." : mode === "party" ? "Clique onde o grupo está, ou arraste o grupo." : "Arraste para mover o mapa. Roda ou pinça dá zoom."}
          </span>
          <span className="flex gap-1">
            <Button size="icon-sm" variant="ghost" disabled={!history.past.length} aria-label="Desfazer" title="Desfazer (Ctrl+Z)" onClick={() => step(true)}><Undo2 /></Button>
            <Button size="icon-sm" variant="ghost" disabled={!history.future.length} aria-label="Refazer" title="Refazer (Ctrl+Shift+Z)" onClick={() => step(false)}><Redo2 /></Button>
          </span>
          {map.party && mode === "party" && <Button size="sm" variant="ghost" onClick={() => save({ party: null })}><X /> Tirar o grupo</Button>}
        </div>
      )}
      <div className="relative min-h-0 flex-1">
      <div
        ref={stage}
        tabIndex={0}
        aria-label={`Mapa de ${map.name}. Setas movem, mais e menos dão zoom.`}
        className={cn("absolute inset-0 touch-none overflow-hidden rounded-xl border bg-muted/40 outline-none select-none focus-visible:ring-2 focus-visible:ring-primary", master && mode !== "view" ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing")}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
      >
        <img
          src={map.image}
          alt={map.name}
          draggable={false}
          onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          className={cn("pointer-events-none absolute max-w-none", moved, !nat && "opacity-0")}
          style={{ left: at.x, top: at.y, width: base.w * at.z || undefined, height: base.h * at.z || undefined }}
        />
        {nat && seen.map((k) => (
          <Pin key={k.id} k={k} dim={asked && !match(k) && sel !== k.id} names={names} selected={sel === k.id} draggable={master && mode === "markers"} style={screen(drag?.id === k.id ? drag : k)}
            {...pinProps(k.id, k, master && mode === "markers", () => (master && mode === "markers" ? setEditing(k) : setSel(sel === k.id ? null : k.id)))} />
        ))}
        {nat && party && (
          <button type="button" aria-label="Grupo" className={cn("absolute z-20 flex -translate-x-1/2 -translate-y-5 touch-none flex-col items-center outline-none", master && mode === "party" && "cursor-grab active:cursor-grabbing")} style={screen(party)}
            {...pinProps("party", party, master && mode === "party", () => centerOn(party))}>
            <span className="grid size-10 place-items-center rounded-full border-2 border-white bg-emerald-600 text-white shadow-lg ring-4 ring-emerald-500/35"><Users className="size-5" /></span>
            <span className="mt-0.5 rounded bg-black/75 px-1.5 text-[0.6875rem] font-semibold text-white">Grupo</span>
          </button>
        )}
      </div>

        <div className="absolute right-2 bottom-2 z-40 flex cursor-default flex-col rounded-xl border bg-card/95 p-1 shadow-md">
          <button type="button" className={tool} aria-label="Aproximar" title="Aproximar" disabled={at.z >= MAX_ZOOM} onClick={() => zoomTo(at.z * 1.4)}><ZoomIn className="size-4" /></button>
          <span className="text-center text-[0.6875rem] font-semibold tabular-nums" aria-live="polite">{Math.round(at.z * 100)}%</span>
          <button type="button" className={tool} aria-label="Afastar" title="Afastar" disabled={at.z <= 1} onClick={() => zoomTo(at.z / 1.4)}><ZoomOut className="size-4" /></button>
          <button type="button" className={tool} aria-label="Ver o mapa inteiro" title="Ver o mapa inteiro" onClick={() => zoomTo(1)}><Maximize className="size-4" /></button>
          {map.party && <button type="button" className={tool} aria-label="Ir até o grupo" title="Ir até o grupo" onClick={() => centerOn(map.party)}><LocateFixed className="size-4" /></button>}
          <button type="button" className={cn(tool, names && "text-primary")} aria-pressed={names} aria-label="Nomes dos marcadores" title="Nomes dos marcadores" onClick={() => setNames(!names)}><Tag className="size-4" /></button>
          {markers.length > 0 && <button type="button" className={cn(tool, (list || off.size > 0) && "text-primary")} aria-pressed={list} aria-label="Buscar e filtrar marcadores" title="Buscar e filtrar marcadores" onClick={() => (setList(!list), setFind(""))}><List className="size-4" /></button>}
        </div>

        {list && markers.length > 0 && (
          <section aria-label="Marcadores do mapa" className="absolute top-2 left-2 z-40 flex max-h-[min(60%,26rem)] w-[min(15rem,calc(100%-4.5rem))] flex-col gap-2 rounded-xl border bg-card/95 p-2 shadow-md">
            <label className="relative block">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" aria-label="Buscar marcador" placeholder="Buscar marcador" value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => e.key === "Enter" && found[0] && (setSel(found[0].id), centerOn(found[0]))} className="h-9 pl-8" />
            </label>
            <div role="group" aria-label="Tipos à vista" className="flex flex-wrap gap-1">
              {MARKER_KINDS.map(([k, label, Icon, bg]) => {
                const n = markers.filter((m) => m.kind === k).length;
                if (!n) return null;
                const on = !off.has(k);
                return (
                  <button key={k} type="button" aria-pressed={on} title={`${on ? "Esconder" : "Mostrar"}: ${label}`} aria-label={`${label}: ${n}`} onClick={() => setOff((was) => { const next = new Set(was); if (!next.delete(k)) next.add(k); return next; })} className={cn("inline-flex h-8 items-center gap-1 rounded-full border pr-2 pl-1 text-xs font-medium tabular-nums hover:bg-muted", !on && "opacity-45")}>
                    <span className={cn("grid size-5 place-items-center rounded-full text-white", bg)}><Icon className="size-3" /></span>{n}{!on && <EyeOff className="size-3" />}
                  </button>
                );
              })}
            </div>
            {found.length ? (
              <ul className="m-0 min-h-0 flex-1 list-none overflow-y-auto overscroll-contain p-0">
                {found.map((k) => {
                  const kind = KIND[k.kind] || KIND.other;
                  return (
                    <li key={k.id}>
                      <button type="button" onClick={() => (setSel(k.id), centerOn(k))} className={cn("flex min-h-10 w-full items-center gap-2 rounded-lg p-1.5 text-left text-sm hover:bg-muted", sel === k.id && "bg-primary/12")}>
                        <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-white", kind.bg)}><kind.Icon className="size-3" /></span>
                        <span className="min-w-0 flex-1 truncate">{k.label}</span>
                        {!k.revealed && <EyeOff className="size-3.5 shrink-0 text-muted-foreground" aria-label="escondido" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="m-0 px-1 pb-1 text-xs text-muted-foreground">{asked ? "Nenhum marcador com esse nome." : "Todos os tipos estão escondidos."}</p>
            )}
          </section>
        )}

        {picked && (
          <div className="absolute bottom-2 left-2 z-40 w-[min(20rem,calc(100%-4.5rem))] cursor-default rounded-xl border bg-card p-3 shadow-lg">
            <div className="flex items-start gap-2">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold break-words">{picked.label}</span>
                <span className="block text-xs text-muted-foreground">{(KIND[picked.kind] || KIND.other).label}</span>
              </span>
              <button type="button" aria-label="Fechar" onClick={() => setSel(null)}><X className="size-4" /></button>
            </div>
            {picked.note && <p className="mt-1.5 mb-0 max-h-28 overflow-y-auto text-sm whitespace-pre-line">{picked.note}</p>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {page && <Button size="sm" variant="outline" onClick={() => onOpenPage?.(page.id)}><BookOpen /> Wiki</Button>}
              {master && (
                <>
                  <Button size="sm" variant="outline" onClick={() => setEditing(picked)}><Pencil /> Editar</Button>
                  <Button size="sm" variant="outline" onClick={() => save({ party: { x: picked.x, y: picked.y } })}><Flag /> Grupo aqui</Button>
                  <Button size="sm" variant="ghost" onClick={() => putMarker({ ...picked, revealed: !picked.revealed })}>{picked.revealed ? <><EyeOff /> Esconder</> : <><Eye /> Revelar</>}</Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {editing && (
        <MarkerEditor
          marker={editing}
          pages={pages}
          onClose={() => setEditing(null)}
          onSave={(m) => (putMarker({ ...m, label: m.label.trim() || "Marcador" }), setEditing(null), setSel(m.id))}
          onRemove={() => (save({ markers: markers.filter((x) => x.id !== editing.id) }), setEditing(null), setSel(null))}
        />
      )}
    </div>
  );
}
