import React from "react";
import { sendAction } from "@local-db/battles";
import { toast } from "@/components/shell/toast";
import BattleBoard from "./BattleBoard";
import { zoneTokens } from "./ZonesBoard";

/** O mapa do combate como a mesa vê. Os donos arrastam as próprias fichas (o servidor mostra na hora e avisa o mestre). */
export default function PlayerBoard({ battle, chars, bref, tv = false, full = false, aim, ...rest }) {
  const tokens = zoneTokens(battle, chars).map((t) => (aim && t.key === aim ? { ...t, aimed: true } : t));
  const mine = tokens.filter((t) => t.mine).map((t) => t.key);
  const bg = battle.board.bg === "combat" ? battle.bg : battle.board.bg === "url" ? battle.board.url : undefined;
  const move = (key, pos) =>
    sendAction(bref, { ref: `move:${key}`, charId: key.slice(3), name: chars.get(key.slice(3))?.name || "Personagem", kind: "move", title: "Moveu no mapa", pos }).catch((e) => toast.error(e.message || "Não consegui mover a ficha."));
  return <BattleBoard tv={tv} startFull={full} pins={battle.board.pins} tokens={tokens} bg={bg} img={battle.board.img} tok={battle.board.tok} scene={battle.board.id} canMove={bref ? mine : []} onMove={move} {...rest} />;
}
