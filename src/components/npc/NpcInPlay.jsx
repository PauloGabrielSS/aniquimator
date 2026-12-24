import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Swords } from "lucide-react";
import { cn } from "@/lib/utils";
import { collection, query, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { firestore } from "../../firebase";
import { npcLabel } from "../../libs/combat";
import NpcSheet from "./NpcSheet";

/** Combates da pessoa, para mostrar na ficha o que o NPC está sofrendo neles. */
export function useMyEncounters(uid) {
  const mine = useMemo(() => query(collection(firestore, "encounters"), where("uid", "==", uid || "")), [uid]);
  return useCollectionData(mine, { idField: "id" })[0];
}

/** Onde este NPC está de pé e com alguma condição: do combate mexido por último ao mais antigo. */
export function sufferingIn(encounters, npc) {
  const time = (e) => new Date(e.updatedAt || 0).getTime() || 0;
  return [...(encounters || [])]
    .sort((a, b) => time(b) - time(a))
    .flatMap((e) =>
      (e.selectedNPCs || [])
        .filter((r) => r.id === npc?.id && r.combatStats?.statusEffects?.length && !(r.combatStats.currentHp <= 0))
        .map((r) => ({ key: `${e.id}:${r.combatId}`, combat: e.id, title: e.name || "Combate", label: npcLabel({ name: npc.name, combatStats: r.combatStats }), stats: r.combatStats }))
    );
}

const chip = (on) => cn("rounded-full border px-2.5 py-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground");

/**
 * A ficha do NPC com as condições do combate em que ele está (e os dados já
 * reduzidos por elas). Só leitura: quem põe e tira é o combate.
 */
export default function NpcInPlay({ npc, encounters, ...sheet }) {
  const list = useMemo(() => sufferingIn(encounters, npc), [encounters, npc]);
  const [picked, setPicked] = useState(null); // "off" = ficha sem condições
  const now = picked === "off" ? null : list.find((x) => x.key === picked) || list[0];
  const shown = now ? { ...npc, combatStats: { statusEffects: now.stats.statusEffects, dice: now.stats.dice } } : npc;
  return (
    <>
      {list.length > 0 && (
        <div role="group" aria-label="Condições do combate" className="tw mb-2 flex flex-wrap items-center gap-1.5 text-xs">
          <Swords className="size-3.5 text-rose-700 dark:text-rose-400" />
          {now ? <span className="text-muted-foreground">Como está em <Link to={`/combat-sim/${now.combat}`} className="font-semibold text-foreground underline underline-offset-2">{now.title}</Link></span> : <span className="text-muted-foreground">Sem as condições do combate</span>}
          <span className="ml-auto flex flex-wrap gap-1">
            {list.map((x) => (
              <button key={x.key} type="button" title={x.title} aria-pressed={now?.key === x.key} onClick={() => setPicked(x.key)} className={chip(now?.key === x.key)}>{list.length > 1 ? x.label : "Em combate"}</button>
            ))}
            <button type="button" aria-pressed={!now} onClick={() => setPicked("off")} className={chip(!now)}>Normal</button>
          </span>
        </div>
      )}
      <NpcSheet npc={shown} {...sheet} />
    </>
  );
}
