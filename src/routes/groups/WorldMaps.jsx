import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { HoldButton } from "@/components/ui/fx-buttons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { PRESETS, compressImage } from "@/lib/compressImage";
import { addMap, removeMap, setMap, useTable } from "@local-db/table";
import { useMedia } from "@/hooks/useMedia";
import { MapStage } from "./MapViewer";
import PlaceCard from "./PlaceCard";

// Locais da campanha: um cartão por lugar (PlaceCard), com um recorte do mapa. O mapa inteiro
// só abre quando a pessoa entra no local.

function PlaceForm({ gid, place, onClose, onDone }) {
  const [name, setName] = useState(place?.name || "");
  const [desc, setDesc] = useState(place?.desc || "");
  const [revealed, setRevealed] = useState(!!place?.revealed);
  const [image, setImage] = useState(undefined); // undefined: não mexeu
  const [busy, setBusy] = useState(false);
  const shown = image === undefined ? place?.image : image;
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
      const body = { name: name.trim(), desc, revealed, ...(image === undefined ? {} : { image }) };
      if (place) await setMap(gid, place.id, body);
      else await addMap(gid, body);
      toast.success(place ? "Local salvo" : "Local criado");
      onDone();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{place ? "Editar local" : "Novo local"}</DialogTitle>
          <DialogDescription>O mapa é opcional e pode entrar depois.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="flex flex-col gap-3">
          <label className="block space-y-1 text-sm font-medium">Nome<Input autoFocus required maxLength={80} value={name} placeholder="Reino de Valdória" onChange={(e) => setName(e.target.value)} /></label>
          <label className="block space-y-1 text-sm font-medium">Descrição<Textarea rows={4} maxLength={1000} value={desc} placeholder="O que há neste lugar?" onChange={(e) => setDesc(e.target.value)} /></label>
          {shown && <img src={shown} alt="" className="max-h-44 w-full rounded-xl border object-contain" />}
          <div className="flex gap-2">
            <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">
              <ImagePlus className="size-4" /> {shown ? "Trocar mapa" : "Escolher mapa"}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} />
            </label>
            {shown && <Button type="button" variant="ghost" onClick={() => setImage(null)}>Tirar mapa</Button>}
          </div>
          <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
            <span className="text-sm font-semibold">Revelado aos jogadores</span>
            <Switch checked={revealed} onCheckedChange={setRevealed} aria-label="Revelado aos jogadores" />
          </label>
          <DialogFooter className={cn(place && "sm:justify-between")}>
            {place && <HoldButton variant="ghost" aria-label="Excluir local (segure)" title="Segure para excluir o local, o mapa e os marcadores" onConfirm={() => removeMap(gid, place.id).then(onDone).catch((e) => toast.error(e.message))}><Trash2 /> Excluir (segure)</HoldButton>}
            <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Salvando…" : place ? "Salvar" : "Criar local"}</Button>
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
  const places = t.maps || [];
  const pages = t.wiki || [];
  const [params, setParams] = useSearchParams();
  const wide = useMedia("(min-width: 48rem)");
  const open = places.find((m) => m.id === params.get("mapa"));
  const [form, setForm] = useState(null); // {} novo, ou o local
  const show = (id) => {
    const next = new URLSearchParams(params);
    if (id) next.set("mapa", id);
    else next.delete("mapa");
    setParams(next, { replace: true });
  };
  const reveal = (p) =>
    setMap(gid, p.id, { revealed: !p.revealed })
      .then(() => toast.success(p.revealed ? "Local escondido dos jogadores" : "Local revelado aos jogadores"))
      .catch((e) => toast.error(e.message));

  return (
    <div className="flex flex-col gap-3">
      {master && places.length > 0 && <Button size="sm" variant="outline" className="self-end" onClick={() => setForm({})}><Plus /> Novo local</Button>}
      {!places.length && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-12 text-center">
          <p className="m-0 max-w-md text-sm text-muted-foreground">{master ? "Crie cidades, masmorras e regiões, com descrição e mapa. Revele aos jogadores quando quiser." : "O mestre ainda não mostrou nenhum local."}</p>
          {master && <Button onClick={() => setForm({})}><Plus /> Novo local</Button>}
        </div>
      )}
      <div className={cn("grid", wide ? "grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] gap-5" : "gap-4")}>
        {places.map((p) => <PlaceCard key={p.id} place={p} master={master} wide={wide} onOpen={() => show(p.id)} onEdit={() => setForm(p)} onReveal={() => reveal(p)} />)}
      </div>

      {open && (
        <Dialog open onOpenChange={(v) => !v && show(null)}>
          <DialogContent className={cn("tw flex w-[96vw] max-w-none flex-col gap-2 p-3 sm:max-w-none", open.image ? "h-[92vh]" : "max-h-[92vh] sm:w-[32rem]")}>
            <DialogHeader className="pr-8">
              <DialogTitle className="break-words">{open.name}</DialogTitle>
              <DialogDescription className={cn("m-0 overflow-y-auto text-left whitespace-pre-line break-words", open.image ? "max-h-20" : "max-h-[60vh]")}>{open.desc || "Sem descrição."}</DialogDescription>
            </DialogHeader>
            {open.image ? (
              <MapStage key={open.id} gid={gid} map={open} master={master} pages={pages} onOpenPage={onOpenPage} />
            ) : (
              master && <Button variant="outline" onClick={() => setForm(open)}><ImagePlus /> Adicionar mapa</Button>
            )}
          </DialogContent>
        </Dialog>
      )}
      {form && <PlaceForm gid={gid} place={form.id ? form : null} onClose={() => setForm(null)} onDone={() => setForm(null)} />}
    </div>
  );
}
