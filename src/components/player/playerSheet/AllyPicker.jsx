import React, { useMemo } from "react";
import { Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGroups, addGroupEffect, groupAllows } from "@local-db/groups";
import { toast } from "@/components/shell/toast";
import { addSelfEffect } from "../../../libs/selfEffects";

export const SELF_ID = "__self";

/** Aplica em mim (se escolhido) e nos aliados escolhidos. */
export async function applyToTargets({ allies, ids, effect, setPlayer, kind }) {
  if (ids.includes(SELF_ID) && setPlayer) {
    addSelfEffect(setPlayer, { ...effect, kind });
    if (ids.length === 1) toast.success(`${effect.title} aplicado em você`);
  }
  return applyToAllies(allies, ids.filter((x) => x !== SELF_ID), effect);
}

/** Personagens que estão em algum grupo junto com ESTE personagem (menos ele).
 *  Se o personagem não está em nenhum grupo, não há para quem enviar.
 *  `feature` é a função do grupo que precisa estar ligada (o mestre pode desligar).
 *  Usa o resumo do grupo, então funciona mesmo sem acesso à ficha dos outros. */
export function useGroupAllies(selfId, feature = "applyEffects") {
  const { groups } = useGroups();
  return useMemo(() => {
    const seen = new Set();
    const out = [];
    if (!selfId) return out;
    groups
      .filter((g) => (g.characters || []).some((c) => c?.id === selfId) && groupAllows(g, feature))
      .forEach((g) =>
      (g.characters || []).forEach((c) => {
        if (!c || c.id === selfId || seen.has(c.id)) return;
        seen.add(c.id);
        out.push({ id: c.id, name: c.name || "Sem nome", img: c.info?.imgurl, groupId: g.id, groupName: g.name });
      })
    );
    return out.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [groups, selfId, feature]);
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
export default function AllyPicker({ allies, selected, onChange, label = "Aplicar em aliados do grupo", max, self }) {
  if (!allies.length && !self) return null;
  const list = self ? [{ id: SELF_ID, name: "Em mim", img: self.img, self: true }, ...allies] : allies;
  const toggle = (id) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : max && selected.length >= max ? [...selected.slice(1), id] : [...selected, id]);
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="flex items-center gap-1 font-medium text-muted-foreground">
        <Users className="size-3.5" /> {label}:
      </span>
      {list.map((a) => {
        const on = selected.includes(a.id);
        return (
          <button
            key={a.id}
            type="button"
            onClick={() => toggle(a.id)}
            title={a.groupName ? `Grupo: ${a.groupName}` : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2 transition-colors",
              on ? "border-violet-500 bg-violet-500/15 font-semibold text-violet-700 dark:text-violet-300" : "hover:bg-muted",
              a.self && !on && "border-dashed"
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
