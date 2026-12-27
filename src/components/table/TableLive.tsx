import * as React from "react";
import { osNotify } from "@/lib/desktopNotify";
import { BarChart3, CalendarClock, Clock3, Dices, Hand, PanelsTopLeft, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { firstTime, popAlert } from "@/components/shell/alertStore";
import { NativeSelect } from "@/components/npc/forms/NpcBasicsForm";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { openShops, tableHasContent, tableWasThere, useTables } from "@local-db/table";
import { whenText } from "./NextSession";
import { auth } from "@/firebase";
import { goTo } from "@/lib/appUrl";
import { useAuthState } from "@local-db/hooks-auth";
import { HandoutViewer, type Handout, type TableState } from "./HandoutViewer";
// O painel da mesa (testes, lojas, relógios, notas) só carrega quando alguém abre a janela da mesa.
const TablePanel = React.lazy(() => import("./TablePanel"));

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
        <Button data-table-button="" variant="ghost" size="icon" aria-label="Mesa: relógios, itens, testes e lojas" onClick={() => openTable({})}><PanelsTopLeft className="size-[18px]" /></Button>
      </TooltipTrigger>
      <TooltipContent>Mesa: relógios, itens, testes e lojas</TooltipContent>
    </Tooltip>
  );
}

/** Em qualquer tela: abre o que o mestre acabou de mostrar e avisa quando um relógio anda. */
export default function TableLive() {
  const { tables, groups, active } = useActive();
  const open = useView();
  const [user] = useAuthState(auth);
  const shops = React.useRef(new Map<string, string[]>());
  const [showing, setShowing] = React.useState<{ groupId: string; id: string } | null>(null);
  const clocks = React.useRef(new Map<string, string>());
  const known = React.useRef(new Set<string>());

  React.useEffect(() => {
    groups.forEach((g) => {
      const t = tables[g.id];
      if (!t) return;
      const tt = t as any;
      // Carta X: o mestre fica sabendo onde estiver (e pelo Windows); os outros, num aviso.
      if (tt.xcard && g.features?.safetyTools === true && firstTime(`xcard:${g.id}:${tt.xcard.at}`)) {
        if (g.isOwner) {
          popAlert({ key: `xcard:${g.id}`, icon: Hand, title: "Carta X tocada", text: `Mude ou corte a cena · ${g.name}`, open: () => openTable({ groupId: g.id }) });
          osNotify({ key: `xcard:${g.id}`, title: "Carta X tocada", body: `Mude ou corte a cena · ${g.name}`, flash: true, open: () => openTable({ groupId: g.id }) });
        }
        else if (!tt.xcard.mine) popAlert({ key: `xcard:${g.id}`, icon: Hand, title: "Carta X tocada", text: `O mestre vai mudar a cena · ${g.name}`, open: () => openTable({ groupId: g.id }) });
      }
      // Enquete nova de outra pessoa, ainda sem o seu voto.
      if (tt.poll && !tt.poll.closed && tt.poll.by !== user?.uid && tt.poll.mine == null && firstTime(`poll:${tt.poll.id}`)) {
        popAlert({ key: `poll:${g.id}`, icon: BarChart3, title: tt.poll.question, text: `Enquete · ${g.name}`, open: () => openTable({ groupId: g.id }) });
      }
      if (g.isOwner) {
        // Todos rolaram: o mestre fica sabendo onde estiver.
        if (t.call?.targets.length > 0 && t.call.targets.every((c: any) => t.call.rolls[c.id]) && firstTime(`called:${t.call.id}`)) {
          popAlert({ key: `call:${g.id}`, icon: Dices, title: t.call.text || "Teste pedido", text: `Todos rolaram · ${g.name}`, open: () => openTable({ groupId: g.id }) });
        }
        return;
      }
      if (t.call?.targets.some((c: any) => c.uid === user?.uid && !t.call.rolls[c.id]) && firstTime(`call:${t.call.id}`)) {
        openTable({ groupId: g.id });
        osNotify({ key: `call:${g.id}`, title: "O mestre pediu um teste", body: `${t.call.text || "Role agora"} · ${g.name}`, flash: true, open: () => openTable({ groupId: g.id }) });
      }
      if (t.next && t.next.at > Date.now() && !t.next.rsvp[user?.uid || ""] && firstTime(`next:${g.id}:${t.next.at}`)) {
        popAlert({ key: `next:${g.id}`, icon: CalendarClock, title: whenText(t.next.at), text: `Próxima sessão de ${g.name}. Você vai?`, open: () => goTo(`/groups/${g.id}`) });
      }
      const fresh = [...t.handouts].filter((h) => h.shownAt && Date.now() - h.shownAt < FRESH_MS).sort((a, b) => a.shownAt! - b.shownAt!);
      fresh.forEach((h) => firstTime(`handout:${h.id}:${h.shownAt}`) && setShowing({ groupId: g.id, id: h.id }));
      const first = !known.current.has(g.id) && tableWasThere(g.id);
      known.current.add(g.id);
      const opened = openShops(t) as any[];
      const before = shops.current.get(g.id) || [];
      if (!first) opened.filter((x) => !before.includes(x.id)).forEach((x) => popAlert({ key: `shop:${x.id}`, icon: Store, title: x.name || "Loja", text: `Abriu, já dá para comprar · ${g.name}`, open: () => openTable({ groupId: g.id }) }));
      shops.current.set(g.id, opened.map((x) => x.id));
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
  }, [tables, groups, user?.uid]);

  if (!GROUPS_AVAILABLE) return null;
  const g = groups.find((x) => x.id === showing?.groupId);
  const handout = (showing && (tables[showing.groupId]?.handouts.find((h) => h.id === showing.id) as Handout)) || null;
  const current = groups.find((x) => x.id === open?.groupId) || active[0];
  return (
    <>
      <HandoutViewer handout={handout} from={`${masterOf(g) || "Quem mestra"} mostrou à mesa${g ? ` · ${g.name}` : ""}`} onClose={() => setShowing(null)} />
      <Dialog open={!!open && !!current} onOpenChange={(v) => !v && openTable(null)}>
        <DialogContent className="tw flex max-h-[92vh] flex-col overflow-hidden sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Mesa</DialogTitle>
            <DialogDescription>{current?.isOwner ? `Testes, relógios, itens e lojas abertas de ${current.name}.` : `O que está em jogo em ${current?.name || "sua mesa"}.`}</DialogDescription>
          </DialogHeader>
          {active.length > 1 && (
            <NativeSelect aria-label="Mesa" value={current?.id} onChange={(id: string) => openTable({ groupId: id })} className="">{active.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</NativeSelect>
          )}
          {current && (
            <div className="aq-scroll-fade -mx-6 min-h-0 flex-1 overflow-y-auto px-6 pb-2">
              <React.Suspense fallback={<p className="py-6 text-center text-sm text-muted-foreground">Carregando a mesa…</p>}>
                <TablePanel group={current} master={!!current.isOwner} masterName={masterOf(current)} shops />
              </React.Suspense>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
