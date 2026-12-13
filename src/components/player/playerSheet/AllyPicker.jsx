import React, { useMemo } from "react";
import { Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { firestore } from "@/firebase";
import { collection } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { GROUPS_AVAILABLE, useGroups, addGroupEffect } from "@local-db/groups";
import { toast } from "@/components/shell/toast";

/** Personagens dos seus grupos (menos este), com o grupo em comum. */
export function useGroupAllies(selfId) {
  const { groups } = useGroups();
  const ref = useMemo(() => (GROUPS_AVAILABLE ? collection(firestore, "player-personal") : null), []);
  const [chars = []] = useCollectionData(ref);
  return useMemo(() => {
    const ids = groups.map((g) => g.id);
    const out = [];
    chars.forEach((c) => {
      if (!c || c.id === selfId) return;
      const common = (Array.isArray(c.groups) ? c.groups : []).find((g) => ids.includes(g));
      if (common) out.push({ id: c.id, name: c.name || "Sem nome", img: c.info?.imgurl, groupId: common, groupName: groups.find((g) => g.id === common)?.name });
    });
    return out.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [chars, groups, selfId]);
}

/** Envia o efeito para cada aliado escolhido (aparece na ficha deles). */
export async function applyToAllies(allies, selected, effect) {
  const targets = allies.filter((a) => selected.includes(a.id));
  if (!targets.length) return 0;
  let ok = 0;
  for (const a of targets) {
    try {
      await addGroupEffect(a.groupId, { ...effect, targetId: a.id });
      ok++;
    } catch (e) {
      toast.error(`${a.name}: ${e.message}`);
    }
  }
  if (ok) toast.success(`Efeito aplicado em ${targets.filter((_, i) => i < ok).map((a) => a.name).join(", ")}`);
  return ok;
}

/** Escolher aliados do grupo para receber um efeito. Some se não houver grupo com outros personagens. */
export default function AllyPicker({ allies, selected, onChange, label = "Aplicar em aliados do grupo", max }) {
  if (!allies.length) return null;
  const toggle = (id) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : max && selected.length >= max ? [...selected.slice(1), id] : [...selected, id]);
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="flex items-center gap-1 font-medium text-muted-foreground">
        <Users className="size-3.5" /> {label}:
      </span>
      {allies.map((a) => {
        const on = selected.includes(a.id);
        return (
          <button
            key={a.id}
            type="button"
            onClick={() => toggle(a.id)}
            title={a.groupName ? `Grupo: ${a.groupName}` : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2 transition-colors",
              on ? "border-violet-500 bg-violet-500/15 font-semibold text-violet-700 dark:text-violet-300" : "hover:bg-muted"
            )}
          >
            {a.img ? <img src={a.img} alt="" className="size-5 rounded-full object-cover" /> : <span className="grid size-5 place-items-center rounded-full bg-muted text-[9px] font-bold">{a.name.slice(0, 1)}</span>}
            {a.name}
          </button>
        );
      })}
    </div>
  );
}
