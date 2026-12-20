import * as React from "react";
import { ChevronDown } from "lucide-react";
import InfoTip, { HelpText } from "@/components/shell/InfoTip";
import { cn } from "@/lib/utils";

/** Parte dos Ajustes: fechada, mostra só o título e o que tem dentro. */
export default function Fold({ icon: Icon, title, hint, start = false, help, children }: { icon: React.ElementType; title: string; hint: string; start?: boolean; help?: { text?: string; tips?: string[] }; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(start);
  return (
    <section aria-label={title} className="rounded-2xl border bg-card">
      <div className="flex items-center">
      <h2 className="m-0 min-w-0 flex-1">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Icon className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1"><b className="block text-sm font-semibold">{title}</b><span className="block text-xs font-normal text-muted-foreground">{hint}</span></span>
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
      </h2>
      {help && <InfoTip label={title} className="mr-3"><HelpText {...help} /></InfoTip>}
      </div>
      {open && <div className="space-y-5 border-t p-4">{children}</div>}
    </section>
  );
}
