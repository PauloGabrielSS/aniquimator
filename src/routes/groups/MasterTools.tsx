import * as React from "react";
import { BedDouble, CalendarCheck, Clapperboard, ClipboardList, Clock3, Dices, Flag, MonitorUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import CallCard, { CallDialog } from "@/components/table/RollCall";
import { Clocks, Handouts, type TableState } from "@/components/table/TablePanel";
import TableTools from "@/components/table/TableTools";
import NextSession from "@/components/table/NextSession";
import SessionPlan from "@/components/gm/SessionPlan";
import { useTable } from "@local-db/table";

const ENDS = [
  ["scene", "Fim da cena", Clapperboard, "As habilidades de uma vez por cena ou conflito voltam, e acabam os efeitos que duram até o fim da cena, inclusive Arcanos, transformações e contadores de cena."],
  ["rest", "Descanso", BedDouble, "Todos recuperam PV e PM, curam as condições e recebem de volta as habilidades de uma vez por descanso. A cena também é encerrada."],
  ["session", "Fim da sessão", CalendarCheck, "A cena é encerrada e as habilidades de uma vez por sessão voltam."],
] as const;

const box = "rounded-2xl border bg-card p-4";

/** As ferramentas do mestre durante o jogo, na aba Mesa: quatro botões e, abaixo, só o que está em uso. */
export default function MasterTools({ group, me, canEnd, onEnd }: { group: any; me?: string; canEnd: boolean; onEnd: (kind: "scene" | "rest" | "session", label: string, text: string) => void }) {
  const t = useTable(group.id) as TableState;
  const [asking, setAsking] = React.useState(false);
  const [adding, setAdding] = React.useState(false);
  const [showing, setShowing] = React.useState(false);
  const shown = t.handouts.filter((h) => h.shownAt);
  const btn = "h-11 justify-start sm:h-9 sm:justify-center";
  return (
    <section aria-label="Ferramentas do mestre" className="mb-6 flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Button variant="outline" className={btn} onClick={() => setAsking(true)}><Dices /> Pedir teste</Button>
        <Button variant="outline" className={btn} aria-expanded={adding} onClick={() => setAdding(!adding)}><Clock3 /> Relógio</Button>
        <Button variant="outline" className={btn} onClick={() => setShowing(true)}><MonitorUp /> Mostrar à mesa</Button>
        {canEnd && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline" className={btn}><Flag /> Encerrar…</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="tw w-64">
              {ENDS.map(([kind, label, Icon, text]) => (
                <DropdownMenuItem key={kind} title={text} onSelect={() => setTimeout(() => onEnd(kind, label, text), 0)} className="min-h-10"><Icon /> {label}</DropdownMenuItem>
              ))}
              <p className="m-0 border-t px-2 py-1.5 text-xs text-muted-foreground">Vale para todas as fichas da mesa. Cada jogador confirma na dele.</p>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <div className="empty:hidden"><TableTools group={group} master me={me} /></div>
      {t.call && <div className={box}><CallCard key={t.call.id} call={t.call} groupId={group.id} master /></div>}
      {(t.clocks.length > 0 || adding) && <div className={box}><Clocks groupId={group.id} list={t.clocks} master adding={adding} onAdding={setAdding} /></div>}
      {shown.length > 0 && <div className={box}><Handouts groupId={group.id} list={shown} master title="A mesa está vendo" /></div>}
      <CallDialog group={group} open={asking} onClose={() => setAsking(false)} />
      <Dialog open={showing} onOpenChange={setShowing}>
        <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Mostrar à mesa</DialogTitle>
            <DialogDescription>Cartas, retratos e mapas. Ao mostrar, abrem na tela dos jogadores.</DialogDescription>
          </DialogHeader>
          <Handouts groupId={group.id} list={t.handouts} master />
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** Preparar › Roteiro: a próxima sessão, as cenas e o que mostrar à mesa. */
export function SessionPrep({ group, me }: { group: any; me?: string }) {
  const t = useTable(group.id) as TableState;
  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Roteiro da sessão" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 [&>.tw]:mb-0">
          <h2 className="m-0 flex flex-1 items-center gap-2 text-base font-semibold"><ClipboardList className="size-4 text-primary" /> Roteiro da sessão</h2>
          <NextSession group={group} me={me} empty />
        </div>
        <SessionPlan groupId={group.id} />
      </section>
      <div className={box}><Handouts groupId={group.id} list={t.handouts} master /></div>
    </div>
  );
}
