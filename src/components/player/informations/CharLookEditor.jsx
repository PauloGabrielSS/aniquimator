import React from "react";
import ColorPopover from "@/components/shell/ColorPopover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import PortraitFrame from "@/components/shell/PortraitFrame";
import { Die } from "@/components/roller/RollBuilder";
import { DICE_LOOKS, EMBLEMS, FRAMES, diceOf, frameOf } from "@/libs/charLook";

// Ouro, prata, bronze e cores de joias primeiro: o que costuma ficar bem numa moldura.
const FRAME_SWATCHES = ["#d4a017", "#c0c0c0", "#b87333", "#e11d48", "#7c3aed", "#0284c7", "#059669", "#1c1917", "#f5f5f4", "#db2777", "#f97316", "#0891b2"];
const chip = (on) => cn("min-h-8 rounded-md border px-2.5 text-xs transition-colors", on ? "border-primary bg-primary/10 font-semibold text-primary" : "hover:bg-muted");

/** Moldura do retrato e emblema: nas Informações e na janela da foto. */
export function FrameEditor({ player, setPlayer }) {
  const frame = frameOf(player.portraitFrame);
  const setFrame = (patch) =>
    setPlayer((p) => {
      const cur = frameOf(p.portraitFrame) || { style: "simple", color: "#d4a017" };
      const next = { ...cur, ...patch };
      return { ...p, portraitFrame: next.style ? next : undefined };
    });
  return (
    <div className="space-y-2.5 rounded-xl border p-3">
      <div className="flex items-center gap-3">
        <PortraitFrame frame={frame} emblemSize="size-5">
          <Avatar className="size-14 rounded-xl">
            {player.info?.imgurl && <AvatarImage src={player.info.imgurl} alt="" className="object-cover" />}
            <AvatarFallback className="rounded-xl">{(player.name || "?").slice(0, 1)}</AvatarFallback>
          </Avatar>
        </PortraitFrame>
        <div className="min-w-0">
          <p className="m-0 text-sm font-semibold">Moldura do retrato</p>
          <p className="m-0 text-xs text-muted-foreground">Aparece no card do personagem, na mesa e na ficha.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Moldura">
        {FRAMES.map((f) => (
          <button key={f.id || "none"} type="button" role="radio" aria-checked={(frame?.style || "") === f.id} className={chip((frame?.style || "") === f.id)} onClick={() => (f.id ? setFrame({ style: f.id }) : setPlayer((p) => ({ ...p, portraitFrame: undefined })))}>
            {f.name}
          </button>
        ))}
      </div>
      {frame && (
        <>
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <ColorPopover value={frame.color} onChange={(c) => setFrame({ color: c })} label="Cor da moldura" swatches={FRAME_SWATCHES} />
            Cor da moldura
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">Emblema</p>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => setFrame({ emblem: undefined })} aria-pressed={!frame.emblem} className={cn("grid size-8 place-items-center rounded-md border text-[0.625rem]", !frame.emblem && "border-primary bg-primary/10")}>
                —
              </button>
              {EMBLEMS.map(([k, label, I]) => (
                <button key={k} type="button" title={label} aria-label={label} aria-pressed={frame.emblem === k} onClick={() => setFrame({ emblem: k })} className={cn("grid size-8 place-items-center rounded-md border hover:bg-muted", frame.emblem === k && "border-primary bg-primary/10")}>
                  <I className="size-4" style={{ color: frame.color }} />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Identidade do personagem na mesa: moldura do retrato (com emblema) e estilo dos dados.
 * Fica em player.portraitFrame e player.diceStyle (libs/charLook.js).
 */
export default function CharLookEditor({ player, setPlayer }) {
  const dice = diceOf(player.diceStyle);
  const setDice = (patch) => setPlayer((p) => ({ ...p, diceStyle: { ...(diceOf(p.diceStyle) || { color: "#7c3aed", look: "solid" }), ...patch } }));
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FrameEditor player={player} setPlayer={setPlayer} />

      <div className="space-y-2.5 rounded-xl border p-3">
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            <Die size={20} value={20} skin={dice} className="size-11 text-sm" />
            <Die size={8} value={6} skin={dice} className="size-11 text-sm" />
          </div>
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold">Dados do personagem</p>
            <p className="m-0 text-xs text-muted-foreground">Cor dos dados nas rolagens da ficha e na sala de dados.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className={chip(!dice)} onClick={() => setPlayer((p) => ({ ...p, diceStyle: undefined }))}>
            Padrão
          </button>
          {DICE_LOOKS.map((l) => (
            <button key={l.id} type="button" className={chip(dice?.look === l.id)} onClick={() => setDice({ look: l.id })}>
              {l.name}
            </button>
          ))}
        </div>
        {dice && (
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <ColorPopover value={dice.color} onChange={(c) => setDice({ color: c })} label="Cor dos dados" />
            Cor dos dados
          </div>
        )}
        {dice && (
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setPlayer((p) => ({ ...p, diceStyle: undefined }))}>
            Voltar ao padrão
          </Button>
        )}
      </div>
    </div>
  );
}
