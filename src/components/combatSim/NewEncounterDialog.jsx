import React, { useEffect, useMemo, useState } from "react";
import { Check, Minus, Plus, Search, Swords, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { freshStats } from "@/libs/npcPhases";
import { GROUP_DEFAULTS } from "@/libs/combat";
import { Field, NativeSelect } from "../npc/forms/NpcBasicsForm";
import { Toggle } from "../player/equipment/GearEditor";
import { CombatLookBody } from "./CombatLookDialog";

export const MAX_NPCS = 30;

const Section = ({ title, hint, children }) => (
  <section className="flex flex-col gap-2 border-t pt-4 first:border-t-0 first:pt-0">
    <div>
      <h3 className="m-0 text-sm font-semibold">{title}</h3>
      {hint && <p className="m-0 text-xs text-muted-foreground">{hint}</p>}
    </div>
    {children}
  </section>
);

const Face = ({ img, name, className }) => (
  <span className={cn("relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-[0.625rem] font-bold", className)}>
    {img ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${String(img).replace(/"/g, "%22")}")` }} /> : (name || "?").slice(0, 2).toUpperCase()}
  </span>
);

/**
 * Novo encontro: nome, mesa, personagens, adversários, nomes dos lados, o que a mesa vê
 * e a aparência, antes de criar. Tudo continua editável dentro do combate.
 * `onCreate(doc)` grava e devolve a promessa.
 */
export default function NewEncounterDialog({ open, onClose, npcList = [], onCreate, groupId: fixedGroup }) {
  const { groups, loaded } = useGroups();
  const mine = (groups || []).filter((g) => g.isOwner);
  const [name, setName] = useState("");
  const [groupId, setGroupId] = useState("");
  const [pcs, setPcs] = useState([]);
  const [foes, setFoes] = useState([]); // ids de NPC (repetidos = mais de um)
  const [q, setQ] = useState("");
  const [sides, setSides] = useState({ pc: "", npc: "" });
  const [live, setLive] = useState({ title: "", showHp: false, showConds: true });
  const [look, setLook] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setFoes([]);
    setQ("");
    setSides({ pc: "", npc: "" });
    setLive({ title: "", showHp: false, showConds: true });
    setLook({});
    setBusy(false);
    setGroupId((g) => (fixedGroup && mine.some((x) => x.id === fixedGroup) ? fixedGroup : mine.some((x) => x.id === g) ? g : mine[0]?.id || ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const group = mine.find((g) => g.id === groupId);
  const chars = group?.characters || [];
  // Ao trocar de mesa, todos os personagens dela entram marcados.
  useEffect(() => setPcs(chars.map((c) => c.id)), [groupId, chars.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const byId = useMemo(() => Object.fromEntries(npcList.map((n) => [n.id, n])), [npcList]);
  const counts = foes.reduce((o, id) => ({ ...o, [id]: (o[id] || 0) + 1 }), {});
  const shown = npcList
    .filter((n) => !q.trim() || String(n.name || "").toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "pt-BR"))
    .slice(0, 60);
  const full = foes.length >= MAX_NPCS;
  const addFoe = (id) => !full && setFoes((f) => [...f, id]);
  const dropFoe = (id) => setFoes((f) => {
    const i = f.lastIndexOf(id);
    return i < 0 ? f : [...f.slice(0, i), ...f.slice(i + 1)];
  });

  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    const now = new Date().toISOString();
    const t0 = Date.now();
    const groupsNames = Object.fromEntries(Object.entries(sides).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    try {
      await onCreate({
        name: name.trim(),
        round: 1,
        createdAt: now,
        updatedAt: now,
        clocks: [],
        notes: [],
        private: true,
        party: group ? pcs.filter((id) => chars.some((c) => c.id === id)).map((id) => ({ id, groupId: group.id, acted: false })) : [],
        selectedNPCs: foes.filter((id) => byId[id]).map((id, i) => ({ id, combatId: `${id}-${t0 + i}`, combatStats: freshStats(byId[id]) })),
        ...(Object.keys(groupsNames).length && { groups: groupsNames }),
        liveDefaults: { title: live.title.trim(), showHp: !!live.showHp, showConds: live.showConds !== false, groupId: group?.id || "" },
        ...((look.img || look.icon || look.bg) && { look }),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(x) => !x && onClose()}>
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Swords className="size-5 text-primary" /> Novo encontro</DialogTitle>
          <DialogDescription>Monte o confronto antes de entrar. Dá para mudar tudo depois, dentro do combate.</DialogDescription>
        </DialogHeader>
        <form
          id="new-encounter"
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4"
        >
          <Section title="Confronto">
            <div className={cn("grid gap-3", !fixedGroup && "sm:grid-cols-[1fr_14rem]")}>
              <Field label="Nome do encontro">
                <Input autoFocus value={name} maxLength={200} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Emboscada na ponte" />
              </Field>
              {GROUPS_AVAILABLE && mine.length > 0 && !fixedGroup && (
                <Field label="Mesa">
                  <NativeSelect value={groupId} onChange={setGroupId}>
                    {mine.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </NativeSelect>
                </Field>
              )}
            </div>
          </Section>

          {group && (
            <Section title="Personagens" hint={chars.length ? `${pcs.length} de ${chars.length} da mesa entram na luta.` : "Esta mesa ainda não tem personagens."}>
              {chars.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {chars.map((c) => {
                    const on = pcs.includes(c.id);
                    return (
                      <button key={c.id} type="button" aria-pressed={on} onClick={() => setPcs((l) => (on ? l.filter((x) => x !== c.id) : [...l, c.id]))} className={cn("inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm transition-colors", on ? "border-primary bg-primary/10" : "text-muted-foreground hover:bg-accent")}>
                        <Face img={c.info?.imgurl} name={c.name} className={cn(!on && "opacity-50 grayscale")} />
                        <span className="min-w-0 truncate">{c.name || "Personagem"}</span>
                        {on && <Check className="size-4 shrink-0 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </Section>
          )}

          <Section title="Adversários" hint={`${foes.length} de ${MAX_NPCS} NPCs. Toque para pôr; toque de novo para mais um igual.`}>
            {foes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(counts).map(([id, n]) => (
                  <span key={id} className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border bg-card py-0.5 pl-1 pr-1 text-sm">
                    <Face img={byId[id]?.imgurl} name={byId[id]?.name} className="size-7" />
                    <span className="min-w-0 truncate">{byId[id]?.name || "NPC"}</span>
                    {n > 1 && <span className="tabular-nums text-xs font-semibold text-muted-foreground">×{n}</span>}
                    <button type="button" onClick={() => dropFoe(id)} aria-label={`Tirar um ${byId[id]?.name || "NPC"}`} className="grid size-7 place-items-center rounded-full hover:bg-accent">
                      {n > 1 ? <Minus className="size-3.5" /> : <X className="size-3.5" />}
                    </button>
                  </span>
                ))}
              </div>
            )}
            {npcList.length ? (
              <>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nos seus NPCs" className="pl-8" />
                </div>
                <div className="grid max-h-56 gap-1 overflow-y-auto rounded-xl border p-1 sm:grid-cols-2">
                  {shown.map((n) => (
                    <button key={n.id} type="button" disabled={full} onClick={() => addFoe(n.id)} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-accent disabled:opacity-50">
                      <Face img={n.imgurl} name={n.name} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{n.name || "NPC"}</span>
                        <span className="block text-xs text-muted-foreground">Nível {n.lvl ?? "?"}</span>
                      </span>
                      {counts[n.id] ? <span className="rounded-md bg-primary px-1.5 text-xs font-bold tabular-nums text-primary-foreground">{counts[n.id]}</span> : <Plus className="size-4 text-muted-foreground" />}
                    </button>
                  ))}
                  {!shown.length && <p className="m-0 p-3 text-sm text-muted-foreground">Nenhum NPC com esse nome.</p>}
                </div>
              </>
            ) : (
              <p className="m-0 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Você ainda não tem NPCs. Crie em NPC's, ou adicione depois, no combate.</p>
            )}
          </Section>

          <Section title="Lados" hint="Os nomes dos dois grupos que se alternam.">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Grupo dos personagens">
                <Input value={sides.pc} maxLength={40} onChange={(e) => setSides((s) => ({ ...s, pc: e.target.value }))} placeholder={GROUP_DEFAULTS.pc} />
              </Field>
              <Field label="Grupo dos adversários">
                <Input value={sides.npc} maxLength={40} onChange={(e) => setSides((s) => ({ ...s, npc: e.target.value }))} placeholder={GROUP_DEFAULTS.npc} />
              </Field>
            </div>
          </Section>

          {GROUPS_AVAILABLE && (
            <Section title="Para a mesa" hint="Vale quando você abrir o combate para os jogadores.">
              <Field label="Título que os jogadores veem">
                <Input value={live.title} maxLength={80} onChange={(e) => setLive((l) => ({ ...l, title: e.target.value }))} placeholder={name.trim() || "O nome do encontro"} />
              </Field>
              <Toggle checked={!!live.showHp} onChange={(showHp) => setLive((l) => ({ ...l, showHp }))} label="Mostrar PV e PM dos NPCs" />
              <Toggle checked={live.showConds !== false} onChange={(showConds) => setLive((l) => ({ ...l, showConds }))} label="Mostrar as condições e mudanças de atributo dos NPCs" />
              {!live.showHp && <p className="m-0 text-xs text-muted-foreground">Sem isso, os jogadores veem só Ileso, Ferido, Em crise ou Caído. Um Estudo bem-sucedido mostra os PV e PM daquele momento.</p>}
            </Section>
          )}

          <Section title="Aparência">
            <CombatLookBody look={look} onChange={setLook} />
          </Section>
        </form>
        <DialogFooter className="flex-row items-center gap-2 border-t px-5 py-3">
          <span className="mr-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="size-3.5" /> {group ? `${pcs.length} personagem${pcs.length === 1 ? "" : "s"}` : loaded || !GROUPS_AVAILABLE ? "Sem mesa" : "…"} · {foes.length} NPC{foes.length === 1 ? "" : "s"}
          </span>
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="new-encounter" disabled={!name.trim() || busy}>
            <Plus /> Criar encontro
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
