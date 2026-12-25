import React from "react";
import { ArrowLeftRight, Plus, RotateCcw, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { GROUP_COLORS, GROUP_ICONS, groupStyle } from "./groupStyle";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { GROUP_DEFAULTS, MAX_GROUPS, groupIds, groupKey, groupName, groupOf, npcLabel } from "../../libs/combat";


/** Nome, cor e ícone de um grupo (na janela Grupos e ao tocar no nome do grupo na ordem). */
export function GroupLookEditor({ enc, g, onChange, autoFocus }) {
  const look = groupStyle(enc, g);
  const groups = { ...(enc.groups || {}) };
  const setStyle = (patch) => onChange({ groupStyle: { ...(enc.groupStyle || {}), [g]: { ...(enc.groupStyle?.[g] || {}), ...patch } } });
  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-2">
        <look.Icon className={cn("size-4 shrink-0", look.text)} />
        <Input autoFocus={autoFocus} value={groups[g] || ""} placeholder={groupName({ ...enc, groups: {} }, g)} maxLength={30} onChange={(e) => onChange({ groups: { ...groups, [g]: e.target.value.slice(0, 30) } })} aria-label={`Nome do grupo ${groupIds(enc).indexOf(g) + 1}`} className="h-8 font-semibold" />
      </label>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Cor do grupo">
        {GROUP_COLORS.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={look.color === c.id} aria-label={c.label} title={c.label} onClick={() => setStyle({ color: c.id })} className={cn("grid size-7 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring", look.color === c.id && "ring-2 ring-foreground/60 ring-offset-1 ring-offset-background")}>
            <span className={cn("size-5 rounded-full", c.dot)} />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Ícone do grupo">
        {GROUP_ICONS.map(([id, label, I]) => (
          <button key={id} type="button" role="radio" aria-checked={look.iconId === id} aria-label={label} title={label} onClick={() => setStyle({ icon: id })} className={cn("grid size-8 place-items-center rounded-lg border outline-none focus-visible:ring-2 focus-visible:ring-ring", look.iconId === id ? cn("bg-background", look.text, "border-current") : "border-transparent text-muted-foreground hover:bg-background")}>
            <I className="size-4" />
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Os grupos do combate: nome, cor e ícone de cada um e quem está nele. Com dois grupos,
 * tocar em alguém o passa para o outro; com mais (experimental), abre a escolha do grupo.
 * Cada mudança grava na hora, como o resto do combate.
 */
export default function GroupsDialog({ open, onClose, enc, npcs, names, imgs = {}, onChange, allowMore }) {
  const ids = groupIds(enc);
  const members = [
    ...(enc.party || []).map((m) => ({ ref: { pc: m.id }, name: names[m.id] || "Personagem", img: imgs[m.id] })),
    ...npcs.filter((n) => n.id).map((n) => ({ ref: { npc: n.combatId }, name: npcLabel(n), img: n.imgurl })),
  ];
  const moveTo = (ref, to) => {
    const def = ref.pc ? "pc" : "npc";
    const next = { ...(enc.groupOf || {}) };
    // Só guarda quem está fora do grupo de sempre (jogadores num, NPCs no outro).
    if (to === def) delete next[groupKey(ref)];
    else next[groupKey(ref)] = to;
    onChange({ groupOf: next });
  };
  const addGroup = () => {
    const used = new Set(ids);
    let n = 3;
    while (used.has(`g${n}`)) n++;
    onChange({ extraGroups: [...(enc.extraGroups || []), `g${n}`] });
  };
  // Apagar um grupo extra: quem estava nele volta para o grupo de sempre.
  const removeGroup = (g) => {
    const groupOf = Object.fromEntries(Object.entries(enc.groupOf || {}).filter(([, v]) => v !== g));
    const groups = { ...(enc.groups || {}) };
    delete groups[g];
    const groupStyle = { ...(enc.groupStyle || {}) };
    delete groupStyle[g];
    onChange({ extraGroups: (enc.extraGroups || []).filter((x) => x !== g), groupOf, groups, groupStyle, ...(enc.first === g && { first: null }) });
  };
  const custom = Object.keys(enc.groupOf || {}).length > 0 || Object.values(enc.groups || {}).some(Boolean) || Object.keys(enc.groupStyle || {}).length > 0 || ids.length > 2;
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className={cn("tw max-h-[90vh] overflow-y-auto", ids.length > 2 ? "sm:max-w-5xl" : "sm:max-w-2xl")}>
        <DialogHeader>
          <DialogTitle>Grupos do combate</DialogTitle>
          <DialogDescription>Os grupos se alternam na rodada. Escolha nome, cor e ícone de cada um e toque em alguém para mudar de grupo.</DialogDescription>
        </DialogHeader>
        <div className={cn("grid gap-3", ids.length > 2 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2")}>
          {ids.map((g) => {
            const look = groupStyle(enc, g);
            const { soft: ring } = look;
            const list = members.filter((x) => groupOf(enc, x.ref) === g);
            const others = ids.filter((o) => o !== g);
            return (
              <section key={g} aria-label={groupName(enc, g)} className={cn("relative flex min-w-0 flex-col gap-2 rounded-2xl border p-3", ring)}>
                {!["pc", "npc"].includes(g) && (
                  <Button size="icon-sm" variant="ghost" className="absolute right-1.5 top-1.5 size-7 text-muted-foreground" aria-label={`Apagar o grupo ${groupName(enc, g)}`} title="Apagar o grupo (quem está nele volta para o grupo de sempre)" onClick={() => removeGroup(g)}>
                    <Trash2 />
                  </Button>
                )}
                <div className={cn(!["pc", "npc"].includes(g) && "pr-8")}>
                  <GroupLookEditor enc={enc} g={g} onChange={onChange} />
                </div>
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {list.map((x) => {
                    const face = (
                      <>
                        <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-muted bg-cover bg-center text-[0.625rem] font-bold text-muted-foreground" style={x.img ? { backgroundImage: `url("${x.img}")` } : undefined}>{!x.img && x.name.slice(0, 2).toUpperCase()}</span>
                        <span className="min-w-0 flex-1 truncate">{x.name}</span>
                        <span className="shrink-0 text-[0.6875rem] text-muted-foreground">{x.ref.pc ? "Jogador" : "NPC"}</span>
                        <ArrowLeftRight className="size-3.5 shrink-0 text-muted-foreground opacity-50 group-hover:opacity-100" />
                      </>
                    );
                    const cls = "group flex min-h-10 w-full items-center gap-2 rounded-lg bg-background/70 px-2 text-left text-sm outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-ring";
                    return (
                      <li key={groupKey(x.ref)}>
                        {others.length === 1 ? (
                          <button type="button" onClick={() => moveTo(x.ref, others[0])} title={`Passar para ${groupName(enc, others[0])}`} className={cls}>{face}</button>
                        ) : (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button type="button" title="Mudar de grupo" className={cls}>{face}</button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {others.map((o) => {
                                const L = groupStyle(enc, o);
                                return <DropdownMenuItem key={o} onSelect={() => moveTo(x.ref, o)}><L.Icon className={L.text} /> Passar para {groupName(enc, o)}</DropdownMenuItem>;
                              })}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </li>
                    );
                  })}
                  {!list.length && <li className="rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">Ninguém neste grupo.</li>}
                </ul>
              </section>
            );
          })}
          {allowMore && ids.length < MAX_GROUPS && (
            <button type="button" onClick={addGroup} className="flex min-h-40 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed text-sm font-medium text-muted-foreground outline-none hover:border-primary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <Plus className="size-5" /> Novo grupo
              <span className="rounded-md border border-amber-500/50 bg-amber-500/10 px-1.5 text-[0.625rem] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">Experimental</span>
            </button>
          )}
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="ghost" disabled={!custom} onClick={() => onChange({ groups: { pc: "", npc: "" }, groupOf: {}, groupStyle: {}, extraGroups: [], ...(!["pc", "npc", null, undefined].includes(enc.first) && { first: null }) })}>
            <RotateCcw /> Padrão: jogadores × adversários
          </Button>
          <Button onClick={onClose}>Pronto</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
