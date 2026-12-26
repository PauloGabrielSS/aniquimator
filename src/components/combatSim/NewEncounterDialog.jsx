import React, { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Eye, Minus, Palette, Plus, Search, Swords, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { freshStats } from "@/libs/npcPhases";
import { GROUP_DEFAULTS } from "@/libs/combat";
import { Field, NativeSelect } from "../npc/forms/NpcBasicsForm";
import { Toggle } from "../player/equipment/GearEditor";
import { CombatIcon, CombatLookBody } from "./CombatLookDialog";

export const MAX_NPCS = 30;

const Section = ({ title, hint, children }) => (
  <section className="flex flex-col gap-2 border-t pt-4 first:border-t-0 first:pt-0">
    {(title || hint) && (
      <div>
        {title && <h3 className="m-0 text-sm font-semibold">{title}</h3>}
        {hint && <p className="m-0 text-xs text-muted-foreground">{hint}</p>}
      </div>
    )}
    {children}
  </section>
);

/** Opção recolhida: uma linha com o resumo; abre para editar. */
function More({ icon: Icon, title, summary, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("rounded-xl border", open ? "bg-card" : "bg-card/40")}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <span className="font-medium">{title}</span>
        <span className="ml-auto min-w-0 truncate text-xs text-muted-foreground">{summary}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && <div className="flex flex-col gap-3 border-t px-3 py-3">{children}</div>}
    </div>
  );
}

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
  const charIds = chars.map((c) => c.id).join();
  useEffect(() => {
    if (open) setPcs(chars.map((c) => c.id));
  }, [open, groupId, charIds]); // eslint-disable-line react-hooks/exhaustive-deps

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
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Swords className="size-5 text-primary" /> Novo encontro</DialogTitle>
          <DialogDescription>Tudo pode mudar depois, no combate.</DialogDescription>
        </DialogHeader>
        <form
          id="new-encounter"
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4"
        >
          <Section>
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
            <Section title={`Personagens${chars.length ? ` · ${pcs.length}/${chars.length}` : ""}`} hint={chars.length ? null : "Esta mesa ainda não tem personagens."}>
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

          <Section title={`Adversários${foes.length ? ` · ${foes.length}` : ""}`}>
            {npcList.length ? (
              <>
                {npcList.length > 6 && <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nos seus NPCs" className="pl-8" />
                </div>}
                <div className="grid max-h-44 gap-1 overflow-y-auto rounded-xl border p-1 sm:grid-cols-2">
                  {shown.map((n) => (
                    <div key={n.id} className={cn("flex min-h-11 items-center gap-1 rounded-lg pr-1", counts[n.id] && "bg-primary/10")}>
                      <button type="button" disabled={full} onClick={() => addFoe(n.id)} aria-label={`Pôr ${n.name || "NPC"}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-accent disabled:opacity-50">
                        <Face img={n.imgurl} name={n.name} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{n.name || "NPC"}</span>
                          <span className="block text-xs text-muted-foreground">Nível {n.lvl ?? "?"}</span>
                        </span>
                        {!counts[n.id] && <Plus className="size-4 shrink-0 text-muted-foreground" />}
                      </button>
                      {counts[n.id] > 0 && (
                        <>
                          <span className="min-w-5 text-center text-sm font-bold tabular-nums text-primary">{counts[n.id]}</span>
                          <button type="button" onClick={() => dropFoe(n.id)} aria-label={`Tirar um ${n.name || "NPC"}`} className="grid size-8 place-items-center rounded-full hover:bg-accent">
                            {counts[n.id] > 1 ? <Minus className="size-4" /> : <X className="size-4" />}
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                  {!shown.length && <p className="m-0 p-3 text-sm text-muted-foreground">Nenhum NPC com esse nome.</p>}
                </div>
              </>
            ) : (
              <p className="m-0 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Você ainda não tem NPCs. Crie em NPC's, ou adicione depois, no combate.</p>
            )}
          </Section>

          <div className="flex flex-col gap-2">
            <More icon={Users} title="Nomes dos lados" summary={`${sides.pc.trim() || GROUP_DEFAULTS.pc} × ${sides.npc.trim() || GROUP_DEFAULTS.npc}`}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Personagens">
                  <Input value={sides.pc} maxLength={40} onChange={(e) => setSides((x) => ({ ...x, pc: e.target.value }))} placeholder={GROUP_DEFAULTS.pc} />
                </Field>
                <Field label="Adversários">
                  <Input value={sides.npc} maxLength={40} onChange={(e) => setSides((x) => ({ ...x, npc: e.target.value }))} placeholder={GROUP_DEFAULTS.npc} />
                </Field>
              </div>
            </More>
            {GROUPS_AVAILABLE && (
              <More icon={Eye} title="O que a mesa vê" summary={[live.showHp ? "PV e PM" : "Só o estado", live.showConds !== false && "condições"].filter(Boolean).join(" · ")}>
                <Field label="Título para os jogadores">
                  <Input value={live.title} maxLength={80} onChange={(e) => setLive((l) => ({ ...l, title: e.target.value }))} placeholder={name.trim() || "O nome do encontro"} />
                </Field>
                <Toggle checked={!!live.showHp} onChange={(showHp) => setLive((l) => ({ ...l, showHp }))} label="Mostrar PV e PM dos NPCs" />
                <Toggle checked={live.showConds !== false} onChange={(showConds) => setLive((l) => ({ ...l, showConds }))} label="Mostrar condições dos NPCs" />
              </More>
            )}
            <More icon={Palette} title="Aparência" summary={<span className="inline-flex items-center gap-1.5"><span className="grid size-5 place-items-center overflow-hidden rounded"><CombatIcon look={look} className={look.img ? "" : "size-3.5"} /></span>{look.bg ? "com fundo" : ""}</span>}>
              <CombatLookBody look={look} onChange={setLook} />
            </More>
          </div>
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
