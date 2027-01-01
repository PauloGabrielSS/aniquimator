import { useMemo } from "react";
import { derivePlayer } from "../libs/playerDerived";
import { useTableEffects } from "../libs/tableEffects";

/** `derivePlayer` com memória: refaz a conta se a ficha ou os efeitos da mesa mudarem. */
export default function useDerived(player) {
  const table = useTableEffects();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (player ? derivePlayer(player) : null), [player, table]);
}
