import React from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { appConfirm } from "@/components/shell/appDialog";
import BattleBoard from "./BattleBoard";
import { desktop } from "@/lib/desktop";
import { ExternalLink, FlipHorizontal2, FlipVertical2, Image as ImageIcon, ImagePlus, RotateCcw, RotateCw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapImage } from "./BattleBoard";
import { MAP_IMG_DEFAULT, cleanMapImg } from "@/libs/mapImage";
import { TOKEN_SIZES, placeAll } from "@/libs/scenes";

const BGS = [["none", "Sem fundo"], ["combat", "Fundo do combate"], ["url", "Imagem do mapa"]];

const Range = ({ label, value, min, max, step, onChange, unit = "" }) => (
  <label className="flex items-center gap-2 text-xs">
    <span className="w-16 shrink-0 text-muted-foreground">{label}</span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="min-w-0 flex-1 accent-primary" />
    <span className="w-10 shrink-0 text-right tabular-nums">{Math.round(value * 100) / 100}{unit}</span>
  </label>
);
const Tog = ({ on, label, onClick, children }) => (
  <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={onClick} className={`grid size-8 place-items-center rounded-md border transition-transform active:scale-95 [&_svg]:size-4 ${on ? "border-primary bg-primary/15 text-primary" : "bg-background text-foreground hover:bg-accent"}`}>{children}</button>
);

/**
 * Painel do mestre para o mapa do combate. `board` é a cena em foco (libs/scenes.js); `scenes`, a lista de cenas.
 * `hideBoard`: a HUD já mostra o mapa, então aqui ficam só as opções.
 */
export default function BoardPanel({ board = {}, tokens, combatBg, groupId, onChange, menu, scenes, hideBoard = false }) {
  const set = (patch) => onChange({ ...board, ...patch });
  const bg = board.bg || "none";
  const img = { ...MAP_IMG_DEFAULT, ...(board.img || {}) };
  const [editing, setEditing] = React.useState(null); // { step: "link" | "edit", url, src, img }
  const shownBg = bg === "combat" ? combatBg : bg === "url" && /^https:\/\/\S+$/i.test(board.url || "") ? board.url : undefined;
  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 -mt-1 text-[0.6875rem] text-muted-foreground">
        {hideBoard ? "A cena em foco está na tela do combate. Aqui ficam a imagem, os tokens e as outras cenas." : "O mapa deste combate, com os tokens em posição livre. Com uma imagem à mostra, a tela muda para a HUD."}
      </p>
      {scenes}
      <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm font-medium">
        <span>Mostrar à mesa<span className="block text-xs font-normal text-muted-foreground">Escondido, o combate volta ao painel de blocos.</span></span>
        <Switch checked={!!board.shown} onCheckedChange={(v) => set({ shown: v })} aria-label="Mostrar o mapa à mesa" />
      </label>
      <div className="flex flex-col gap-1.5">
        <div role="radiogroup" aria-label="Fundo do mapa" className="inline-flex self-start rounded-lg bg-muted p-0.5 text-xs font-medium">
          {BGS.map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={bg === v} onClick={() => set({ bg: v, ...(v !== "none" && board.shown == null && { shown: true }), ...(v !== "none" && !(board.pins || []).length && { pins: placeAll([], tokens) }) })} className={`min-h-7 rounded-md px-2.5 ${bg === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{label}</button>
          ))}
        </div>
        <Button size="sm" className="self-start" onClick={() => setEditing({ step: "link", url: bg === "url" ? board.url || "" : "", img: bg === "url" ? img : { ...MAP_IMG_DEFAULT } })}>
          <ImagePlus /> Inserir imagem do mapa
        </Button>
        {bg === "combat" && !combatBg && <p className="m-0 text-xs text-muted-foreground">Este combate não tem plano de fundo. Ele é escolhido nas configurações do combate.</p>}
      </div>
      {shownBg && (
        <Button variant="outline" size="sm" className="self-start" onClick={() => setEditing({ step: "edit", url: bg === "url" ? board.url : "", src: shownBg, img })}>
          <ImageIcon /> Editar o mapa
        </Button>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>Tamanho dos tokens</span>
        <div role="radiogroup" aria-label="Tamanho dos tokens" className="inline-flex rounded-lg bg-muted p-0.5 text-xs font-medium">
          {TOKEN_SIZES.map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={(board.tok || 4) === v} onClick={() => set({ tok: v })} className={`min-h-7 rounded-md px-2.5 ${(board.tok || 4) === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{label}</button>
          ))}
        </div>
      </div>
      {!hideBoard && <BattleBoard pins={board.pins || []} tokens={tokens} bg={shownBg} img={board.img} tok={board.tok} editable menu={menu} onChange={(pins) => set({ pins })} />}
      {desktop?.openWindow && groupId && (
        <Button variant="outline" size="sm" className="self-start" onClick={() => desktop.openWindow(`/mapa/${encodeURIComponent(groupId)}`)}>
          <ExternalLink /> Abrir o mapa em outra janela
        </Button>
      )}
      <MapImageDialog
        state={editing}
        onState={setEditing}
        onConfirm={(e) => {
          // Mapa novo: quem ainda não tem lugar entra em duas fileiras, para ninguém começar fora dele.
          set(e.url ? { shown: true, bg: "url", url: e.url, img: cleanMapImg(e.img), pins: placeAll(board.pins, tokens) } : { img: cleanMapImg(e.img) });
          setEditing(null);
        }}
      />
      {(board.pins || []).length > 0 && (
        <Button variant="outline" size="sm" className="self-start" onClick={async () => (await appConfirm({ title: "Tirar todos do mapa?", text: "As fichas voltam para fora do mapa. O combate não muda.", ok: "Limpar" })) && set({ pins: [] })}>
          Limpar o mapa
        </Button>
      )}
    </div>
  );
}

const okUrl = (u) => /^https:\/\/\S+$/i.test((u || "").trim());

/** Janela do mapa: 1) colar o link e enviar; 2) editar (ajuste, corte, posição, giro, inversão) e confirmar. Nada muda antes de confirmar. */
function MapImageDialog({ state, onState, onConfirm }) {
  const [err, setErr] = React.useState("");
  const [checking, setChecking] = React.useState(false);
  if (!state) return <Dialog open={false} />;
  const img = state.img || MAP_IMG_DEFAULT;
  const setImg = (patch) => onState({ ...state, img: { ...img, ...patch, rot: ((((patch.rot ?? img.rot) % 360) + 360) % 360) } });
  const send = () => {
    const url = state.url.trim();
    if (!okUrl(url)) return setErr("Use um link que comece com https://.");
    setErr("");
    setChecking(true);
    const probe = new Image();
    probe.onload = () => (setChecking(false), onState({ ...state, url, src: url, step: "edit" }));
    probe.onerror = () => (setChecking(false), setErr("Não consegui abrir essa imagem. Confira se o link leva direto a uma imagem."));
    probe.src = url;
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onState(null)}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{state.step === "link" ? "Inserir imagem do mapa" : "Editar o mapa"}</DialogTitle>
          <DialogDescription>{state.step === "link" ? "Por enquanto, cole o link de uma imagem da internet." : "Ajuste como a imagem ocupa o mapa. A mesa só vê depois de confirmar."}</DialogDescription>
        </DialogHeader>
        {state.step === "link" ? (
          <form className="flex flex-col gap-2" onSubmit={(e) => (e.preventDefault(), send())}>
            <Input autoFocus value={state.url} onChange={(e) => (onState({ ...state, url: e.target.value.slice(0, 600) }), setErr(""))} placeholder="https://… (link de uma imagem)" aria-label="Link da imagem do mapa" aria-invalid={!!err} className="h-10" />
            {err && <p role="alert" className="m-0 text-xs text-destructive">{err}</p>}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onState(null)}>Cancelar</Button>
              <Button type="submit" disabled={!state.url.trim() || checking}>{checking ? "Abrindo…" : "Enviar"}</Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border bg-muted/40" style={{ backgroundImage: "linear-gradient(to right, rgb(127 127 127 / 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgb(127 127 127 / 0.12) 1px, transparent 1px)", backgroundSize: "10% 10%" }}>
              <MapImage src={state.src} img={img} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div role="radiogroup" aria-label="Como a imagem ocupa o mapa" className="inline-flex rounded-lg bg-muted p-0.5 text-xs font-medium">
                {[["cover", "Preencher"], ["contain", "Caber inteira"]].map(([v, label]) => (
                  <button key={v} type="button" role="radio" aria-checked={img.fit === v} onClick={() => setImg({ fit: v })} className={`min-h-7 rounded-md px-2.5 ${img.fit === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{label}</button>
                ))}
              </div>
              <Tog label="Girar 90° para a esquerda" onClick={() => setImg({ rot: img.rot - 90 })}><RotateCcw /></Tog>
              <Tog label="Girar 90° para a direita" onClick={() => setImg({ rot: img.rot + 90 })}><RotateCw /></Tog>
              <Tog on={img.flipX} label="Inverter na horizontal" onClick={() => setImg({ flipX: !img.flipX })}><FlipHorizontal2 /></Tog>
              <Tog on={img.flipY} label="Inverter na vertical" onClick={() => setImg({ flipY: !img.flipY })}><FlipVertical2 /></Tog>
            </div>
            <Range label="Corte (zoom)" min={1} max={4} step={0.05} value={img.zoom} unit="x" onChange={(zoom) => setImg({ zoom })} />
            <Range label="Posição ←→" min={0} max={100} step={0.5} value={img.x} unit="%" onChange={(x) => setImg({ x })} />
            <Range label="Posição ↑↓" min={0} max={100} step={0.5} value={img.y} unit="%" onChange={(y) => setImg({ y })} />
            <DialogFooter className="flex-wrap gap-2 sm:justify-between">
              <div className="flex gap-2">
                {state.url !== undefined && state.url !== "" && <Button type="button" variant="ghost" onClick={() => onState({ ...state, step: "link" })}>Trocar o link</Button>}
                <Button type="button" variant="ghost" onClick={() => onState({ ...state, img: { ...MAP_IMG_DEFAULT } })}>Restaurar o padrão</Button>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => onState(null)}>Cancelar</Button>
                <Button type="button" onClick={() => onConfirm(state)}>Confirmar</Button>
              </div>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
