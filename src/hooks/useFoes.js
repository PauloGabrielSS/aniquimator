import { useEffect, useState } from "react";
import { sendAction, useMyBattle } from "@local-db/battles";
import { aimedIn, useAim } from "@/lib/aim";

/**
 * Adversários marcados no preparo de um feitiço, símbolo ou invenção. Fora de
 * combate aberto, `fight` é nulo. Tocar no cartão de um adversário também marca.
 */
export default function useFoes(player, { on = true, max = 1 } = {}) {
  const fight = useMyBattle(on ? player?.id : null, player?.groups);
  const npcs = fight?.battle?.npcs;
  const [foes, setFoes] = useState(() => aimedIn(npcs));
  const aim = useAim();
  useEffect(() => {
    if (!on || !aim || !aimedIn(npcs).length) return;
    setFoes((v) => (v.includes(aim) ? v : max > 1 ? [...v, aim].slice(-max) : [aim]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aim, on, !!npcs]);
  const marked = fight
    ? foes.map((k) => npcs.find((n) => n.key === k)).filter(Boolean).map((n) => ({ id: n.key, name: [n.name, n.note].filter(Boolean).join(" "), img: n.img, affs: n.known?.affinities }))
    : [];
  return { fight, foes, setFoes, marked };
}

/** Todos os adversários de pé (sem os NPCs do lado dos jogadores). */
export const standingFoes = (npcs) => npcs.filter((n) => n.state !== "down" && n.g !== "pc").map((n) => n.key);

/** Avisa o mestre, no combate aberto, do que foi usado e em quem (ele aplica à mão). `extra`: { conds, mploss } que entram sozinhos ao aceitar. */
export function tellMaster(fight, player, title, targets, extra) {
  const text = String(title).replace(/\*\*|[【】]/g, "").trim();
  return sendAction(fight.groupId, { charId: player.id, name: player.name, kind: "note", title: text.length > 120 ? `${text.slice(0, 119)}…` : text, targets, ...extra });
}
