import React from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { appConfirm } from "@/components/shell/appDialog";
import BattleBoard from "./BattleBoard";
import { desktop } from "@/lib/desktop";
import { ExternalLink, FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from "lucide-react";
import { MAP_IMG_DEFAULT, cleanMapImg } from "@/libs/mapImage";

const BGS = [["none", "Sem fundo"], ["combat", "Fundo do combate"], ["url", "Link"]];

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

/** Painel do mestre para o mapa temporário (experimental). enc.board = { shown, bg, url, pins }. */
export default function BoardPanel({ board = {}, tokens, combatBg, groupId, onChange }) {
  const set = (patch) => onChange({ ...board, ...patch });
  const bg = board.bg || "none";
  const img = { ...MAP_IMG_DEFAULT, ...(board.img || {}) };
  const setImg = (patch) => set({ img: cleanMapImg({ ...img, ...patch }) });
  const shownBg = bg === "combat" ? combatBg : bg === "url" && /^https:\/\/\S+$/i.test(board.url || "") ? board.url : undefined;
  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 -mt-1 text-[0.6875rem] text-muted-foreground">
        <span className="mr-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">Experimental</span>
        Mapa temporário deste combate, com as fichas em posição livre.
      </p>
      <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm font-medium">
        Mostrar à mesa
        <Switch checked={!!board.shown} onCheckedChange={(v) => set({ shown: v })} aria-label="Mostrar o mapa à mesa" />
      </label>
      <div className="flex flex-col gap-1.5">
        <div role="radiogroup" aria-label="Fundo do mapa" className="inline-flex self-start rounded-lg bg-muted p-0.5 text-xs font-medium">
          {BGS.map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={bg === v} onClick={() => set({ bg: v })} className={`min-h-7 rounded-md px-2.5 ${bg === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{label}</button>
          ))}
        </div>
        {bg === "url" && <Input value={board.url || ""} onChange={(e) => set({ url: e.target.value.slice(0, 600) })} placeholder="https://… (link de uma imagem)" aria-label="Link da imagem do mapa" className="h-9" />}
        {bg === "combat" && !combatBg && <p className="m-0 text-xs text-muted-foreground">Este combate não tem plano de fundo. Ele é escolhido nas configurações do combate.</p>}
      </div>
      {shownBg && (
        <details className="rounded-lg border px-3 py-2 text-sm" open={!!board.img}>
          <summary className="cursor-pointer select-none font-medium">Ajustar a imagem</summary>
          <div className="mt-2 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div role="radiogroup" aria-label="Como a imagem ocupa o quadro" className="inline-flex rounded-lg bg-muted p-0.5 text-xs font-medium">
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
            {board.img && <Button variant="ghost" size="sm" className="self-start" onClick={() => set({ img: undefined })}>Restaurar o padrão</Button>}
            <p className="m-0 text-[0.6875rem] text-muted-foreground">A posição e o corte mexem no ponto da imagem que fica à vista. A mesa vê o mesmo enquadramento.</p>
          </div>
        </details>
      )}
      <BattleBoard pins={board.pins || []} tokens={tokens} bg={shownBg} img={board.img} editable onChange={(pins) => set({ pins })} />
      {desktop?.openWindow && groupId && (
        <Button variant="outline" size="sm" className="self-start" onClick={() => desktop.openWindow(`/mapa/${encodeURIComponent(groupId)}`)}>
          <ExternalLink /> Abrir o mapa em outra janela
        </Button>
      )}
      {(board.pins || []).length > 0 && (
        <Button variant="outline" size="sm" className="self-start" onClick={async () => (await appConfirm({ title: "Tirar todos do mapa?", text: "As fichas voltam para fora do mapa. O combate não muda.", ok: "Limpar" })) && set({ pins: [] })}>
          Limpar o mapa
        </Button>
      )}
    </div>
  );
}
