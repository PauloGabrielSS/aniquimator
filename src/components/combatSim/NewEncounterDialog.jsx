import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, Eye, FlaskConical, Palette, Plus, Settings2, Swords, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { GROUP_DEFAULTS } from "@/libs/combat";
import { Field, NativeSelect } from "../npc/forms/NpcBasicsForm";
import { Toggle } from "../player/equipment/GearEditor";
import { CombatIcon, CombatLookBody } from "./CombatLookDialog";
import { CombatSettingsBody } from "./SettingsDialog";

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

/**
 * Novo encontro: nome, mesa, nomes dos lados, o que a mesa vê e a aparência. Personagens
 * e adversários entram depois, no painel do combate, onde se escolhe o lado de cada um.
 * `onCreate(doc)` grava e devolve a promessa. `simulation`: um combate só da pessoa, sem mesa; as
 * configurações do combate, que na mesa ficam na aba Combates, aparecem aqui.
 */
export default function NewEncounterDialog({ open, onClose, onCreate, groupId: fixedGroup, simulation = false }) {
  const { groups, loaded } = useGroups();
  const mine = (groups || []).filter((g) => g.isOwner);
  const [name, setName] = useState("");
  const [groupId, setGroupId] = useState("");
  const [sides, setSides] = useState({ pc: "", npc: "" });
  const [live, setLive] = useState({ title: "", showHp: false, showConds: true });
  const [look, setLook] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setSides({ pc: "", npc: "" });
    setLive({ title: "", showHp: false, showConds: true });
    setLook({});
    setBusy(false);
    setGroupId((g) => (fixedGroup && mine.some((x) => x.id === fixedGroup) ? fixedGroup : mine.some((x) => x.id === g) ? g : mine[0]?.id || ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const group = mine.find((g) => g.id === groupId);
  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    const now = new Date().toISOString();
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
        party: [],
        selectedNPCs: [],
        ...(Object.keys(groupsNames).length && { groups: groupsNames }),
        ...(simulation ? { simulation: true } : { liveDefaults: { title: live.title.trim(), showHp: !!live.showHp, showConds: live.showConds !== false, groupId: group?.id || "" } }),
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
          <DialogTitle className="flex items-center gap-2">{simulation ? <><FlaskConical className="size-5 text-primary" /> Nova simulação</> : <><Swords className="size-5 text-primary" /> Novo encontro</>}</DialogTitle>
          <DialogDescription>{simulation ? "Um combate só seu, para testar. Ele não abre para uma mesa." : "Depois, no painel do combate, você põe os personagens e os adversários em cada lado."}</DialogDescription>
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
            <div className={cn("grid gap-3", !fixedGroup && !simulation && "sm:grid-cols-[1fr_14rem]")}>
              <Field label={simulation ? "Nome da simulação" : "Nome do encontro"}>
                <Input autoFocus value={name} maxLength={200} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Emboscada na ponte" />
              </Field>
              {GROUPS_AVAILABLE && mine.length > 0 && !fixedGroup && !simulation && (
                <Field label="Mesa">
                  <NativeSelect value={groupId} onChange={setGroupId}>
                    {mine.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </NativeSelect>
                </Field>
              )}
            </div>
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
            {GROUPS_AVAILABLE && !simulation && (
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
            {simulation && (
              <More icon={Settings2} title="Configurações do combate" summary="Valem neste aparelho">
                <CombatSettingsBody />
              </More>
            )}
          </div>
        </form>
        <DialogFooter className="flex-row items-center justify-end gap-2 border-t px-5 py-3">

          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="new-encounter" disabled={!name.trim() || busy}>
            <Plus /> {simulation ? "Criar simulação" : "Criar encontro"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
