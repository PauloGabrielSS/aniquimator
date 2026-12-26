import React, { useRef, useState } from "react";
import { HoldButton } from "@/components/ui/fx-buttons";
import { appPrompt } from "@/components/shell/appDialog";
import { useSearchParams } from "react-router-dom";
import { BookOpen, Castle, Eye, EyeOff, Gem, Hand, ImagePlus, MapPin, MousePointer2, Pencil, Plus, Skull, Trash2, UserRound, Users, X, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { PRESETS, compressImage } from "@/lib/compressImage";
import { addMap, removeMap, setMap, useTable } from "@local-db/table";
import { NativeSelect } from "../../components/npc/forms/NpcBasicsForm";

// Mapas da campanha: uma imagem com marcadores que o mestre revela aos poucos,
// a posição do grupo e links para as páginas da wiki.

export const MARKER_KINDS = [
  ["place", "Lugar", Castle, "bg-sky-600"],
  ["danger", "Perigo", Skull, "bg-rose-600"],
  ["treasure", "Tesouro", Gem, "bg-amber-500"],
  ["person", "Personagem", UserRound, "bg-violet-600"],
  ["other", "Outro", MapPin, "bg-slate-600"],
];
const KIND = Object.fromEntries(MARKER_KINDS.map(([k, label, Icon, bg]) => [k, { label, Icon, bg }]));
const ZOOMS = [1, 1.5, 2, 3];
const newId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function NewMap({ gid, onClose, onDone }) {
  const [name, setName] = useState("");
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    try {
      setImage((await compressImage(file, PRESETS.worldMap)).dataUrl);
    } catch (e) {
      toast.error(e.message);
    }
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      onDone(await addMap(gid, { name, image }));
      toast.success("Mapa criado. Ele começa escondido dos jogadores.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo mapa</DialogTitle>
          <DialogDescription>A imagem é reduzida para caber no banco gratuito (até uns 420 KB).</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="flex flex-col gap-3">
          <label className="block space-y-1 text-sm font-medium">Nome<Input autoFocus required maxLength={80} value={name} placeholder="Reino de Valdória" onChange={(e) => setName(e.target.value)} /></label>
          {image && <img src={image} alt="" className="max-h-56 w-full rounded-xl border object-contain" />}
          <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">
            <ImagePlus className="size-4" /> {image ? "Trocar imagem" : "Escolher imagem do mapa"}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} />
          </label>
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={busy || !name.trim() || !image}>{busy ? "Enviando…" : "Criar mapa"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MarkerEditor({ marker, pages, onSave, onRemove, onClose }) {
  const [m, setM] = useState(marker);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Marcador</DialogTitle>
          <DialogDescription>Arraste o marcador no mapa para mudar o lugar.</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => (e.preventDefault(), onSave(m))} className="flex flex-col gap-3">
          <label className="block space-y-1 text-sm font-medium">Nome<Input autoFocus maxLength={60} value={m.label} onChange={(e) => setM({ ...m, label: e.target.value })} /></label>
          <label className="block space-y-1 text-sm font-medium">Tipo
            <NativeSelect value={m.kind} onChange={(v) => setM({ ...m, kind: v })}>{MARKER_KINDS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</NativeSelect>
          </label>
          <label className="block space-y-1 text-sm font-medium">Página da wiki
            <NativeSelect value={m.pageId || ""} onChange={(v) => setM({ ...m, pageId: v || null })}>
              <option value="">Nenhuma</option>
              {[...pages].sort((a, b) => a.title.localeCompare(b.title, "pt-BR")).map((p) => <option key={p.id} value={p.id}>{p.title}{p.revealed ? "" : " (escondida)"}</option>)}
            </NativeSelect>
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
            <span>
              <span className="block text-sm font-semibold">Revelado aos jogadores</span>
              <span className="block text-xs text-muted-foreground">O link para a wiki só aparece se a página também estiver revelada.</span>
            </span>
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

export default function WorldMaps({ group, onOpenPage }) {
  const gid = group.id;
  const master = !!group.isOwner;
  const t = useTable(gid);
  const maps = t.maps || [];
  const pages = t.wiki || [];
  const [params, setParams] = useSearchParams();
  const map = maps.find((m) => m.id === params.get("mapa")) || maps[0];
  const [creating, setCreating] = useState(false);
  const [mode, setMode] = useState("view"); // view | markers | party
  const [zoom, setZoom] = useState(1);
  const [editing, setEditing] = useState(null);
  const [focus, setFocus] = useState(null); // marcador aberto (ver)
  const [drag, setDrag] = useState(null); // { id, x, y, moved }
  const box = useRef(null);

  const choose = (id) => {
    const next = new URLSearchParams(params);
    next.set("mapa", id);
    setParams(next, { replace: true });
    setFocus(null);
  };
  const where = (e) => {
    const r = box.current.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  };
  const save = (fields) => setMap(gid, map.id, fields).catch((e) => toast.error(e.message));
  const putMarker = (m) => save({ markers: map.markers.some((x) => x.id === m.id) ? map.markers.map((x) => (x.id === m.id ? m : x)) : [...map.markers, m] });

  const clickMap = (e) => {
    if (!master || !map || e.target !== e.currentTarget) return;
    const p = where(e);
    if (mode === "party") {
      save({ party: p });
      setMode("view");
    } else if (mode === "markers") setEditing({ id: newId(), ...p, label: "", kind: "place", pageId: null, revealed: false });
    else setFocus(null);
  };
  const down = (e, k) => {
    e.stopPropagation();
    if (!(master && mode === "markers")) return setFocus(focus?.id === k.id ? null : k);
    e.currentTarget.setPointerCapture(e.pointerId);
    // Guarda a distância entre o dedo e a ponta do marcador: ele não pula para o dedo ao pegar.
    const p = where(e);
    setDrag({ id: k.id, x: k.x, y: k.y, ox: p.x - k.x, oy: p.y - k.y, sx: e.clientX, sy: e.clientY, moved: false });
  };
  const move = (e) => {
    if (!drag) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8; // folga antes de virar arrasto
    if (!moved) return;
    const p = where(e);
    setDrag({ ...drag, x: Math.max(0, Math.min(1, p.x - drag.ox)), y: Math.max(0, Math.min(1, p.y - drag.oy)), moved });
  };
  const up = (k) => {
    if (!drag) return;
    if (drag.moved) putMarker({ ...k, x: drag.x, y: drag.y });
    else setEditing(k);
    setDrag(null);
  };

  if (!maps.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-12 text-center">
        <p className="m-0 max-w-md text-sm text-muted-foreground">{master ? "Suba a imagem do mundo ou de uma região. Depois, ponha marcadores e revele aos poucos, com a posição do grupo e links para a wiki." : "O mestre ainda não mostrou nenhum mapa."}</p>
        {master && <Button onClick={() => setCreating(true)}><Plus /> Novo mapa</Button>}
        {creating && <NewMap gid={gid} onClose={() => setCreating(false)} onDone={(id) => (setCreating(false), choose(id))} />}
      </div>
    );
  }
  const visibleMarkers = map.markers;
  const page = focus && pages.find((p) => p.id === focus.pageId);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5" role="tablist" aria-label="Mapas">
          {maps.map((m) => (
            <button key={m.id} type="button" role="tab" aria-selected={m.id === map.id} onClick={() => choose(m.id)} className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm", m.id === map.id ? "border-primary bg-primary/12 font-semibold text-primary" : "hover:bg-muted")}>
              {m.name} {master && !m.revealed && <EyeOff className="size-3.5" aria-label="escondido" />}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ZoomIn className="size-4" />
          <select aria-label="Zoom do mapa" value={zoom} onChange={(e) => setZoom(+e.target.value)} className="h-8 rounded-lg border bg-background px-1.5 text-sm text-foreground">
            {ZOOMS.map((z) => <option key={z} value={z}>{z * 100}%</option>)}
          </select>
        </label>
        {master && <Button size="sm" variant="outline" onClick={() => setCreating(true)}><Plus /> Mapa</Button>}
      </div>

      {master && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2">
          <div className="flex gap-1 rounded-lg bg-muted p-1" role="group" aria-label="O que o clique faz">
            {[
              ["view", "Ver", MousePointer2],
              ["markers", "Marcadores", MapPin],
              ["party", "Posicionar o grupo", Users],
            ].map(([k, label, Icon]) => (
              <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={cn("inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium", mode === k ? "bg-background shadow-sm" : "text-muted-foreground")}>
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>
          <span className="min-w-40 flex-1 text-xs text-muted-foreground">
            {mode === "markers" ? "Clique no mapa para pôr um marcador. Arraste para mover; clique nele para editar." : mode === "party" ? "Clique no mapa onde o grupo está." : "Clique num marcador para ver."}
          </span>
          {map.party && <Button size="sm" variant="ghost" onClick={() => save({ party: null })}><X /> Tirar o grupo</Button>}
          <Button size="sm" variant="outline" onClick={() => save({ revealed: !map.revealed }).then(() => toast.success(map.revealed ? "Mapa escondido dos jogadores" : "Mapa revelado aos jogadores"))}>
            {map.revealed ? <><EyeOff /> Esconder</> : <><Eye /> Revelar</>}
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Renomear mapa" onClick={async () => { const n = await appPrompt("Nome do mapa", map.name); if (n?.trim()) save({ name: n.trim() }); }}><Pencil /></Button>
          <HoldButton size="icon-sm" variant="ghost" aria-label="Excluir mapa (segure)" title={`Segure para excluir o mapa “${map.name}” e os marcadores dele`} onConfirm={() => removeMap(gid, map.id).catch((e) => toast.error(e.message))}><Trash2 /></HoldButton>
        </div>
      )}

      <div className="max-h-[75vh] overflow-auto rounded-2xl border bg-muted/40">
        <div
          ref={box}
          className={cn("relative select-none", master && mode !== "view" && "cursor-crosshair")}
          style={{ width: `${zoom * 100}%` }}
          onClick={clickMap}
          onPointerMove={move}
        >
          <img src={map.image} alt={map.name} draggable={false} className="pointer-events-none block w-full" />
          {map.party && (
            <span className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full" style={{ left: `${map.party.x * 100}%`, top: `${map.party.y * 100}%` }}>
              <span className="flex flex-col items-center">
                <span className="grid size-9 place-items-center rounded-full border-2 border-white bg-emerald-600 text-white shadow-lg"><Users className="size-5" /></span>
                <span className="mt-0.5 rounded bg-black/70 px-1.5 text-[0.6875rem] font-semibold text-white">Grupo</span>
              </span>
            </span>
          )}
          {visibleMarkers.map((k) => {
            const kind = KIND[k.kind] || KIND.other;
            const at = drag && drag.id === k.id ? drag : k;
            return (
              <button
                key={k.id}
                type="button"
                aria-label={`${k.label} (${kind.label})${master && !k.revealed ? ", escondido" : ""}`}
                onPointerDown={(e) => down(e, k)}
                onPointerUp={() => up(k)}
                onClick={(e) => e.stopPropagation()}
                className={cn("absolute z-10 flex -translate-x-1/2 -translate-y-full touch-none flex-col items-center outline-none transition-transform duration-100 active:scale-95", master && mode === "markers" && "cursor-grab active:cursor-grabbing", drag?.id === k.id && "z-30", !k.revealed && "opacity-60")}
                style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%` }}
              >
                <span className={cn("grid size-7 place-items-center rounded-full border-2 border-white text-white shadow-md", kind.bg, !k.revealed && "border-dashed", focus?.id === k.id && "ring-2 ring-primary")}>
                  <kind.Icon className="size-3.5" />
                </span>
                <span className="mt-0.5 max-w-36 truncate rounded bg-black/70 px-1.5 text-[0.6875rem] font-medium text-white">{k.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {focus && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3">
          {React.createElement((KIND[focus.kind] || KIND.other).Icon, { className: "size-5 text-primary" })}
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{focus.label}</span>
            <span className="block text-xs text-muted-foreground">{(KIND[focus.kind] || KIND.other).label}</span>
          </span>
          {page && <Button size="sm" variant="outline" onClick={() => onOpenPage?.(page.id)}><BookOpen /> Abrir na wiki</Button>}
          {master && <Button size="sm" variant="ghost" onClick={() => setEditing(focus)}><Hand /> Editar</Button>}
        </div>
      )}

      {creating && <NewMap gid={gid} onClose={() => setCreating(false)} onDone={(id) => (setCreating(false), choose(id))} />}
      {editing && (
        <MarkerEditor
          marker={editing}
          pages={pages}
          onClose={() => setEditing(null)}
          onSave={(m) => (putMarker({ ...m, label: m.label.trim() || "Marcador" }), setEditing(null), setFocus(null))}
          onRemove={() => (save({ markers: map.markers.filter((x) => x.id !== editing.id) }), setEditing(null), setFocus(null))}
        />
      )}
    </div>
  );
}
