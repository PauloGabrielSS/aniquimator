import * as React from "react";
import { Clock3, PanelsTopLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { firstTime, popAlert } from "@/components/shell/alertStore";
import { NativeSelect } from "@/components/npc/forms/NpcBasicsForm";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { tableHasContent, tableWasThere, useTables } from "@local-db/table";
import TablePanel, { HandoutViewer, type Handout, type TableState } from "./TablePanel";

const FRESH_MS = 15 * 60 * 1000; // mostrado há mais tempo: fica só no botão da mesa

let view: { groupId?: string } | null = null;
const listeners = new Set<() => void>();
export function openTable(next: { groupId?: string } | null) {
  view = next;
  listeners.forEach((fn) => fn());
}
const useView = () => React.useSyncExternalStore((fn) => (listeners.add(fn), () => void listeners.delete(fn)), () => view);
const masterOf = (g: any) => g?.members?.find((m: any) => m.uid === g.ownerUid)?.name;

/** Grupos com algo na mesa (para o mestre, inclusive o que só ele vê). */
function useActive() {
  const tables = useTables() as Record<string, TableState>;
  const { groups } = useGroups() as { groups: any[] };
  return { tables, groups, active: groups.filter((g) => tableHasContent(tables[g.id])) };
}

/** Botão do topo: só existe enquanto algum grupo tem relógios ou itens mostrados. */
export function TableButton() {
  const { active } = useActive();
  if (!GROUPS_AVAILABLE || !active.length) return null;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button data-table-button="" variant="ghost" size="icon" aria-label="Mesa: relógios e itens mostrados" onClick={() => openTable({})}><PanelsTopLeft className="size-[18px]" /></Button>
      </TooltipTrigger>
      <TooltipContent>Mesa: relógios e itens mostrados</TooltipContent>
    </Tooltip>
  );
}

/** Em qualquer tela: abre o que o mestre acabou de mostrar e avisa quando um relógio anda. */
export default function TableLive() {
  const { tables, groups, active } = useActive();
  const open = useView();
  const [showing, setShowing] = React.useState<{ groupId: string; id: string } | null>(null);
  const clocks = React.useRef(new Map<string, string>());
  const known = React.useRef(new Set<string>());

  React.useEffect(() => {
    groups.forEach((g) => {
      const t = tables[g.id];
      if (!t || g.isOwner) return;
      const fresh = [...t.handouts].filter((h) => h.shownAt && Date.now() - h.shownAt < FRESH_MS).sort((a, b) => a.shownAt! - b.shownAt!);
      fresh.forEach((h) => firstTime(`handout:${h.id}:${h.shownAt}`) && setShowing({ groupId: g.id, id: h.id }));
      const first = !known.current.has(g.id) && tableWasThere(g.id);
      known.current.add(g.id);
      t.clocks.forEach((c) => {
        const mark = `${c.filled}/${c.sections}`;
        const was = clocks.current.get(c.id);
        clocks.current.set(c.id, mark);
        if (first || was === mark) return;
        popAlert({
          key: `clock:${c.id}`,
          icon: Clock3,
          title: `${c.name}: ${mark}`,
          text: `${c.filled === c.sections ? "O relógio completou" : was ? "O relógio mudou" : "Relógio novo na mesa"} · ${g.name}`,
          open: () => openTable({ groupId: g.id }),
        });
      });
    });
  }, [tables, groups]);

  if (!GROUPS_AVAILABLE) return null;
  const g = groups.find((x) => x.id === showing?.groupId);
  const handout = (showing && (tables[showing.groupId]?.handouts.find((h) => h.id === showing.id) as Handout)) || null;
  const current = groups.find((x) => x.id === open?.groupId) || active[0];
  return (
    <>
      <HandoutViewer handout={handout} from={`${masterOf(g) || "Quem mestra"} mostrou à mesa${g ? ` · ${g.name}` : ""}`} onClose={() => setShowing(null)} />
      <Dialog open={!!open && !!current} onOpenChange={(v) => !v && openTable(null)}>
        <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Mesa</DialogTitle>
            <DialogDescription>{current?.isOwner ? `Relógios e itens de ${current.name}.` : `O que está em jogo em ${current?.name || "seu grupo"}.`}</DialogDescription>
          </DialogHeader>
          {active.length > 1 && (
            <NativeSelect aria-label="Grupo" value={current?.id} onChange={(id: string) => openTable({ groupId: id })} className="">{active.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</NativeSelect>
          )}
          {current && <TablePanel groupId={current.id} master={!!current.isOwner} masterName={masterOf(current)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
