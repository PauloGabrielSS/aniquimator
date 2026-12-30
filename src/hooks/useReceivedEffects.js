import { useGroups, effectsOn } from "@local-db/groups";

/** Efeitos que a mesa aplicou num personagem (entram nas afinidades). */
export default function useReceivedEffects(charId) {
  const { groups } = useGroups();
  return charId ? effectsOn(groups, charId) : [];
}
