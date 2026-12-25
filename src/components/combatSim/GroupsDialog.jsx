import React from "react";
import { ArrowLeftRight, RotateCcw, Skull, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { GROUP_DEFAULTS, groupKey, groupName, groupOf, npcLabel } from "../../libs/combat";

const TONE = {
  pc: { icon: Users, ring: "border-emerald-500/40 bg-emerald-500/5", text: "text-emerald-700 dark:text-emerald-300" },
  npc: { icon: Skull, ring: "border-rose-500/40 bg-rose-500/5", text: "text-rose-700 dark:text-rose-300" },
};

/**
 * Os dois grupos do combate: nome de cada um e quem está nele. Tocar em alguém o
 * passa para o outro grupo. Cada mudança grava na hora, como o resto do combate.
 */
export default function GroupsDialog({ open, onClose, enc, npcs, names, imgs = {}, onChange }) {
  const members = [
    ...(enc.party || []).map((m) => ({ ref: { pc: m.id }, name: names[m.id] || "Personagem", img: imgs[m.id] })),
    ...npcs.filter((n) => n.id).map((n) => ({ ref: { npc: n.combatId }, name: npcLabel(n), img: n.imgurl })),
  ];
  const groups = { pc: enc.groups?.pc || "", npc: enc.groups?.npc || "" };
  const setName = (g, v) => onChange({ groups: { ...groups, [g]: v.slice(0, 30) } });
  const move = (ref) => {
    const to = groupOf(enc, ref) === "pc" ? "npc" : "pc";
    const def = ref.pc ? "pc" : "npc";
    const next = { ...(enc.groupOf || {}) };
    // Só guarda quem está fora do grupo de sempre (jogadores num, NPCs no outro).
    if (to === def) delete next[groupKey(ref)];
    else next[groupKey(ref)] = to;
    onChange({ groupOf: next });
  };
  const custom = Object.keys(enc.groupOf || {}).length > 0 || groups.pc || groups.npc;
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Grupos do combate</DialogTitle>
          <DialogDescription>Os dois grupos se alternam na rodada. Dê um nome a cada um e toque em alguém para passar para o outro grupo.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          {["pc", "npc"].map((g) => {
            const { icon: Icon, ring, text } = TONE[g];
            const list = members.filter((x) => groupOf(enc, x.ref) === g);
            return (
              <section key={g} aria-label={groupName(enc, g)} className={cn("flex min-w-0 flex-col gap-2 rounded-2xl border p-3", ring)}>
                <label className="flex items-center gap-2">
                  <Icon className={cn("size-4 shrink-0", text)} />
                  <Input value={groups[g]} placeholder={GROUP_DEFAULTS[g]} maxLength={30} onChange={(e) => setName(g, e.target.value)} aria-label={`Nome do grupo ${g === "pc" ? "1" : "2"}`} className="h-8 font-semibold" />
                </label>
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {list.map((x) => (
                    <li key={groupKey(x.ref)}>
                      <button type="button" onClick={() => move(x.ref)} title={`Passar para ${groupName(enc, g === "pc" ? "npc" : "pc")}`} className="group flex min-h-10 w-full items-center gap-2 rounded-lg bg-background/70 px-2 text-left text-sm outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-ring">
                        <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-muted bg-cover bg-center text-[0.625rem] font-bold text-muted-foreground" style={x.img ? { backgroundImage: `url("${x.img}")` } : undefined}>{!x.img && x.name.slice(0, 2).toUpperCase()}</span>
                        <span className="min-w-0 flex-1 truncate">{x.name}</span>
                        <span className="shrink-0 text-[0.6875rem] text-muted-foreground">{x.ref.pc ? "Jogador" : "NPC"}</span>
                        <ArrowLeftRight className="size-3.5 shrink-0 text-muted-foreground opacity-50 group-hover:opacity-100" />
                      </button>
                    </li>
                  ))}
                  {!list.length && <li className="rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">Ninguém neste grupo.</li>}
                </ul>
              </section>
            );
          })}
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="ghost" disabled={!custom} onClick={() => onChange({ groups: { pc: "", npc: "" }, groupOf: {} })}>
            <RotateCcw /> Padrão: jogadores × adversários
          </Button>
          <Button onClick={onClose}>Pronto</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
