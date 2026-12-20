import * as React from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import InfoTip, { HelpText } from "@/components/shell/InfoTip";
import { cn } from "@/lib/utils";
import { GUIDE, TAB_HELP } from "@/libs/groupHelp";
import { TAB_LABEL } from "./groupTabs";

const NAME: Record<string, string> = { mesa: "Mesa", painel: "Painel", chat: "Chat", ...TAB_LABEL };

/** (i) ao lado das abas, só para o mestre: explica a aba aberta e leva ao guia de configuração. */
export default function MasterGuide({ group, characters, tab, onGo }: { group: any; characters: any[]; tab: string; onGo: (tab: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const help = (TAB_HELP as any)[tab];
  return (
    <>
      <InfoTip label={help ? `Aba ${help.title}` : "Este grupo"} className="size-9 border" align="start">
        {help && <HelpText {...help} />}
        <Button size="sm" variant="outline" className="w-full" onClick={() => setOpen(true)}>Guia para configurar o grupo</Button>
      </InfoTip>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Guia do mestre</DialogTitle>
            <DialogDescription>Nada aqui é obrigatório: um grupo novo já funciona. Use a ordem como sugestão.</DialogDescription>
          </DialogHeader>
          <ol className="m-0 flex flex-col gap-2 p-0">
            {GUIDE.map((s, i) => {
              const done = s.done?.(group, characters);
              return (
                <li key={s.title} className="flex list-none items-start gap-3 rounded-xl border p-3">
                  <span aria-label={done ? "Feito" : `Passo ${i + 1}`} className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold", done ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground")}>{done ? <Check className="size-4" /> : i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-sm font-semibold">{s.title}</p>
                    <p className="m-0 mt-0.5 text-xs text-muted-foreground">{s.text}</p>
                  </div>
                  <Button size="sm" variant="ghost" aria-label={`Ir para ${NAME[s.tab]}: ${s.title}`} onClick={() => { setOpen(false); onGo(s.tab); }}>{NAME[s.tab]} <ArrowRight /></Button>
                </li>
              );
            })}
          </ol>
        </DialogContent>
      </Dialog>
    </>
  );
}
