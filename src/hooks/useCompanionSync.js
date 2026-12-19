import { useEffect } from "react";
import { firestore } from "@/firebase";
import { doc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { same } from "@local-db/merge";

/**
 * A ficha guarda uma cópia do Companheiro Fiel (o mestre e os outros aparelhos
 * dependem dela). Com a ficha aberta pelo dono, a cópia acompanha o NPC original.
 */
export default function useCompanionSync(player, setPlayer, enabled) {
  const copy = enabled ? player?.classes?.find((c) => c.companion)?.companion : null;
  const [npc] = useDocumentData(copy?.id ? doc(firestore, "npc-personal", copy.id) : null, { idField: "id" });
  // Excluído, de outra pessoa ou sem a patente: a cópia fica como está.
  const stale = !!npc && npc.id === copy?.id && npc.uid === player?.uid && npc.rank === "companion" && !same(npc, copy);
  useEffect(() => {
    if (stale) setPlayer((p) => ({ ...p, classes: p.classes.map((c) => (c.companion?.id === npc.id ? { ...c, companion: npc } : c)) }));
  }, [stale, npc, setPlayer]);
}
