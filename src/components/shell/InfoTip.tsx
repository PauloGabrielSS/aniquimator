import * as React from "react";
import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** Ícone (i) que abre uma explicação. Abre no toque, então também serve no celular. */
export default function InfoTip({ label, className, align = "end", children }: { label: string; className?: string; align?: "start" | "center" | "end"; children: React.ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Sobre: ${label}`} title="O que isto faz" className={cn("inline-grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted data-[state=open]:text-primary", className)}>
          <Info className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align={align} collisionPadding={12} className="tw flex max-h-[70vh] w-80 max-w-[calc(100vw-1.5rem)] flex-col gap-2 overflow-y-auto p-4 text-sm">
        <p className="m-0 font-semibold">{label}</p>
        {children}
      </PopoverContent>
    </Popover>
  );
}

/** Conteúdo padrão: o que faz, ligado e desligado, e uma dica. */
export function HelpText({ text, on, off, tips }: { text?: string; on?: string; off?: string; tips?: string[] }) {
  return (
    <div className="flex flex-col gap-2 text-sm text-muted-foreground">
      {text && <p className="m-0">{text}</p>}
      {on && <p className="m-0"><b className="font-semibold text-emerald-700 dark:text-emerald-300">Ligado:</b> {on}</p>}
      {off && <p className="m-0"><b className="font-semibold text-rose-700 dark:text-rose-300">Desligado:</b> {off}</p>}
      {!!tips?.length && <ul className="m-0 list-disc space-y-1 pl-4">{tips.map((x) => <li key={x}>{x}</li>)}</ul>}
    </div>
  );
}
