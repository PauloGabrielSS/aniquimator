// Menus dos tokens do mapa. O toque abre o curto; botão direito ou toque longo, o completo (`all`).
import React from "react";
import { Crosshair, Eye, EyeOff, FileText, Hand, HeartPulse, Image as ImageIcon, MapPinOff, Scaling, SmilePlus, Swords, Target, Vote } from "lucide-react";
import { DropdownMenuItem as Item, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "@/components/ui/dropdown-menu";
import { REACTIONS } from "@/libs/tableFlash";
import { TOKEN_SCALES } from "@/libs/scenes";
import { REACT_ICON } from "@/components/table/TableFx";

/** `t`: { key, name, side, hidden, active, img }. `on`: as ações do mestre; as que faltam não aparecem. */
export function MasterTokenMenu({ t, pin, all, calm, on }) {
  const npc = t.side === "npc";
  return (
    <>
      <DropdownMenuLabel className="truncate">{t.name}</DropdownMenuLabel>
      <Item onSelect={() => on.open(t.key)}><FileText /> Abrir a ficha</Item>
      {npc && <Item onSelect={() => on.stat(t.key)}><HeartPulse /> Dano ou cura</Item>}
      {npc && <Item onSelect={() => on.actions(t.key)}><Swords /> Ataques e magias</Item>}
      {!npc && on.hit && <Item onSelect={() => on.hit(t.key)}><Swords /> Mandar dano ou efeito</Item>}
      {!calm && <Item onSelect={() => on.turn(t.key)}><Hand /> {t.active ? "Tirar a vez" : "Dar a vez"}</Item>}
      {all && (
        <>
          <DropdownMenuSeparator />
          {npc && <Item onSelect={() => on.hide(t.key)}>{t.hidden ? <><Eye /> Mostrar aos jogadores</> : <><EyeOff /> Esconder dos jogadores</>}</Item>}
          {t.img && <Item onSelect={() => on.portrait(t)}><ImageIcon /> Ver o retrato</Item>}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger><Scaling className="size-4" /> Tamanho do token</DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="tw">
              <DropdownMenuRadioGroup value={String(pin?.s || 1)} onValueChange={(v) => on.size(t.key, Number(v))}>
                {TOKEN_SCALES.map(([v, label]) => <DropdownMenuRadioItem key={v} value={String(v)}>{label}</DropdownMenuRadioItem>)}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          {on.takeOff && <Item onSelect={() => on.takeOff(t.key)}><MapPinOff /> Tirar do mapa</Item>}
        </>
      )}
    </>
  );
}

/** `w`: a linha de quem é (roundState), com `mine`. `vote`: { mine, n, onVote } na vez dos jogadores. */
export function PlayerTokenMenu({ w, all, calm, aimed, vote, onOpen, onAim, onEndTurn, onPortrait, onReact }) {
  const npc = !!w.ref.npc;
  const down = w.status === "down";
  return (
    <>
      <DropdownMenuLabel className="truncate">{w.name}</DropdownMenuLabel>
      {npc && !down && !calm && <Item onSelect={onAim}><Crosshair /> {aimed ? "Tirar a mira" : "Mirar neste alvo"}</Item>}
      <Item onSelect={onOpen}>{w.mine ? <><FileText /> Abrir a minha ficha</> : npc ? <><Target /> O que a mesa sabe</> : <><Eye /> Ver o resumo</>}</Item>
      {vote && <Item onSelect={vote.onVote}><Vote /> {vote.mine ? "Tirar o meu voto" : "Votar para agir"}</Item>}
      {onEndTurn && <Item onSelect={onEndTurn}><Hand /> Encerrar turno</Item>}
      {all && (
        <>
          <DropdownMenuSeparator />
          {w.img && <Item onSelect={onPortrait}><ImageIcon /> Ver o retrato</Item>}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger><SmilePlus className="size-4" /> Reagir</DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="tw">
              {REACTIONS.map(([r, label]) => {
                const Icon = REACT_ICON[r];
                return <Item key={r} onSelect={() => onReact(r)}><Icon /> {label}</Item>;
              })}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </>
      )}
    </>
  );
}
