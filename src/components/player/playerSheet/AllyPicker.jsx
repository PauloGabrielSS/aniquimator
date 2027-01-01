import React, { useMemo, useState } from "react";
import { Check, Search, UserRoundSearch, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NPC_STATUS, npcName } from "../../../libs/groupNpcs";
import { cn } from "@/lib/utils";
import { useGroups, addGroupEffect, groupAllows } from "@local-db/groups";
import { toast } from "@/components/shell/toast";
import { addSelfEffect } from "../../../libs/selfEffects";
import { applyHeal, healFrom, healLabel, onlyHeals } from "../../../libs/healing";
import { createOffer } from "@local-db/offers";

export const SELF_ID = "__self";

/** Aplica em mim (se escolhido) e nos aliados escolhidos. */
export async function applyToTargets({ allies, ids, effect, setPlayer, kind, from }) {
  if (ids.includes(SELF_ID) && setPlayer) {
    const heal = healOf(effect, from);
    if (heal) healSelf(setPlayer, from, effect.title, heal);
    if (!heal || !onlyHeals(effect.text)) {
      addSelfEffect(setPlayer, { ...effect, kind });
      if (ids.length === 1) toast.success(`${effect.title} aplicado em você`);
    }
  }
  return applyToAllies(allies, ids.filter((x) => x !== SELF_ID), effect, from);
}

/** A cura de um efeito imediato; quem tem duração fica só como efeito. */
const healOf = (effect, from) => (from && /^(instant.*)?$/i.test(effect.duration || "") ? healFrom(effect.text, { level: Number(from.lvl) || 0, sl: effect.sl }) : null);

function healSelf(setPlayer, from, title, heal) {
  const { gain } = applyHeal(from.stats, heal);
  if (!gain.hp && !gain.mp) return void toast(`${title}: você já está com o máximo`);
  setPlayer((p) => ({ ...p, stats: applyHeal(p.stats, gain).stats }));
  const undo = () => setPlayer((p) => ({ ...p, stats: Object.entries(gain).reduce((s, [k, n]) => ({ ...s, [k]: { ...s[k], current: Math.max(0, s[k].current - n) } }), p.stats) }));
  toast(`${title}: você recuperou ${healLabel(gain)}`, "success", 8000, { action: { label: "Desfazer", run: undo } });
}

/** Personagens que estão em algum grupo junto com ESTE personagem (menos ele).
 *  Se o personagem não está em nenhum grupo, não há para quem enviar.
 *  `feature` é a função do grupo que precisa estar ligada (o mestre pode desligar).
 *  Para efeitos, entram também os NPCs que o mestre mostrou (`npc: true`).
 *  Usa o resumo do grupo, então funciona mesmo sem acesso à ficha dos outros. */
export function useGroupAllies(selfId, feature = "applyEffects") {
  const { groups } = useGroups();
  return useMemo(() => {
    const seen = new Set();
    const out = [];
    if (!selfId) return out;
    groups
      .filter((g) => (g.characters || []).some((c) => c?.id === selfId) && groupAllows(g, feature))
      .forEach((g) => {
        (g.characters || []).forEach((c) => {
          if (!c || c.id === selfId || seen.has(c.id)) return;
          seen.add(c.id);
          out.push({ id: c.id, name: c.name || "Sem nome", img: c.info?.imgurl, groupId: g.id, groupName: g.name });
        });
        if (feature === "applyEffects" || feature === null)
          (g.npcs || []).forEach((n) => out.push({ id: n.id, name: npcName(n), img: n.img, groupId: g.id, groupName: g.name, npc: true, status: n.status, hidden: !n.shown }));
      });
    return out.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [groups, selfId, feature]);
}

/** Envia o efeito para cada aliado escolhido (aparece na ficha deles). */
export async function applyToAllies(allies, selected, effect, from) {
  const targets = allies.filter((a) => selected.includes(a.id));
  if (!targets.length) return 0;
  let ok = 0;
  const heal = healOf(effect, from);
  const { sl, ...shown } = effect;
  for (const a of targets) {
    try {
      // Aliado com ficha: a cura vai direto para os PV/PM dele. Se não der, fica o efeito.
      const healed = heal && !a.npc && (await createOffer(a.groupId, { fromCharId: from.id, toCharId: a.id, kind: "heal", item: { name: effect.title, ...heal } }).then(() => true, () => false));
      if (!healed || !onlyHeals(effect.text)) await addGroupEffect(a.groupId, { ...shown, targetId: a.id });
      ok++;
    } catch (e) {
      toast.error(`${a.name}: ${e.message}`);
    }
  }
  if (ok) toast.success(`Efeito aplicado em ${targets.filter((_, i) => i < ok).map((a) => a.name).join(", ")}`);
  return ok;
}

/** Escolher aliados do grupo para receber um efeito. Some se não houver grupo com outros personagens. */
export default function AllyPicker({ allies, selected, onChange, label = "Aplicar em aliados da mesa", max, self }) {
  const [picking, setPicking] = useState(false);
  if (!allies.length && !self) return null;
  const npcs = allies.filter((a) => a.npc);
  // NPCs não enchem a lista: aparecem os escolhidos, e o resto fica na janela.
  const people = allies.filter((a) => !a.npc || selected.includes(a.id));
  const list = self ? [{ id: SELF_ID, name: "Em mim", img: self.img, self: true }, ...people] : people;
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
            title={a.groupName ? `Mesa: ${a.groupName}` : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2 transition-colors",
              on ? "border-violet-500 bg-violet-500/15 font-semibold text-violet-700 dark:text-violet-300" : "hover:bg-muted",
              a.self && !on && "border-dashed"
            )}
          >
            {a.img ? <img src={a.img} alt="" className="size-5 rounded-full object-cover" /> : <span className="grid size-5 place-items-center rounded-full bg-muted text-[0.5625rem] font-bold">{a.name.slice(0, 1)}</span>}
            {a.name}
          </button>
        );
      })}
      {npcs.length > 0 && (
        <button type="button" onClick={() => setPicking(true)} className="flex min-h-[26px] items-center gap-1.5 rounded-full border border-dashed px-2.5 py-0.5 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <UserRoundSearch className="size-3.5" /> NPCs da mesa <span className="tabular-nums">({npcs.length})</span>
        </button>
      )}
      <NpcWindow open={picking} onClose={() => setPicking(false)} npcs={npcs} selected={selected} onToggle={toggle} max={max} />
    </div>
  );
}

const plain = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Janela para escolher NPCs da mesa, com busca. */
function NpcWindow({ open, onClose, npcs, selected, onToggle, max }) {
  const [q, setQ] = useState("");
  const order = Object.keys(NPC_STATUS);
  const many = new Set(npcs.map((n) => n.groupId)).size > 1;
  const list = npcs.filter((n) => plain(n.name).includes(plain(q.trim()))).sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || a.name.localeCompare(b.name, "pt-BR"));
  const chosen = npcs.filter((n) => selected.includes(n.id)).length;
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) { onClose(); setQ(""); } }}>
      <DialogContent className="tw flex max-h-[85vh] flex-col gap-3 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>NPCs da mesa</DialogTitle>
          <DialogDescription>{max === 1 ? "Escolha o alvo." : max ? `Escolha até ${max} alvos.` : "Escolha um ou mais alvos."}</DialogDescription>
        </DialogHeader>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} aria-label="Buscar NPC" placeholder="Buscar pelo nome" onChange={(e) => setQ(e.target.value)} className="pl-8" />
        </label>
        <ul className="m-0 flex min-h-32 flex-1 flex-col gap-1 overflow-y-auto p-0">
          {list.map((n) => {
            const on = selected.includes(n.id);
            const st = NPC_STATUS[n.status] || NPC_STATUS.alive;
            return (
              <li key={n.id} className="list-none">
                <button type="button" aria-pressed={on} onClick={() => onToggle(n.id)} className={cn("flex min-h-12 w-full items-center gap-2.5 rounded-xl border p-1.5 pr-3 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-violet-500 bg-violet-500/12" : "hover:bg-muted")}>
                  {n.img ? <img src={n.img} alt="" loading="lazy" className={cn("size-10 shrink-0 rounded-lg object-cover", n.status === "dead" && "grayscale")} /> : <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-sm font-bold">{n.name.slice(0, 1)}</span>}
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-medium leading-tight">{n.name}</span>
                    <span className="block text-xs text-muted-foreground">{[n.status !== "alive" && st.label, n.hidden && "oculto dos jogadores", many && n.groupName].filter(Boolean).join(" · ")}</span>
                  </span>
                  {on && <Check className="size-4 shrink-0 text-violet-700 dark:text-violet-300" />}
                </button>
              </li>
            );
          })}
          {!list.length && <li className="list-none py-8 text-center text-sm text-muted-foreground">Nenhum NPC com esse nome.</li>}
        </ul>
        <Button onClick={() => { onClose(); setQ(""); }}>{chosen ? `Pronto (${chosen})` : "Pronto"}</Button>
      </DialogContent>
    </Dialog>
  );
}
