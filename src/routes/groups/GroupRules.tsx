import * as React from "react";
import { ChevronDown, ScrollText } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { updateGroup } from "@local-db/groups";
import { SHEET_SYSTEMS, TABLE_RULES, ruleOn } from "../../libs/tableRules";

/** O mestre escolhe as regras opcionais da mesa. Salva na hora. */
export default function GroupRules({ group }: { group: any }) {
  const [busy, setBusy] = React.useState<string | null>(null);
  const set = async (key: string, name: string, v: boolean) => {
    setBusy(key);
    try {
      const saved: any = await updateGroup(group.id, { rules: { [key]: v } } as any);
      if (saved?.rules?.[key] !== v) throw new Error("O servidor ainda está atualizando. Tente de novo em um minuto.");
      toast.success(`${name}: ${v ? "na mesa" : "fora da mesa"}`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return (
    <section aria-label="Regras opcionais" className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold">Regras opcionais dos livros</h3>
        <p className="text-xs text-muted-foreground">Combine com todos antes de ligar. A mesa vê a lista na página do grupo.</p>
      </div>
      {TABLE_RULES.map((s) => (
        <div key={s.title} className="space-y-1">
          <h4 className="text-xs font-semibold text-muted-foreground">{s.title}</h4>
          <div className="divide-y rounded-xl border">
            {s.items.map((r) => (
              <label key={r.key} className="flex cursor-pointer items-start justify-between gap-4 px-3 py-2.5">
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{r.name} <span className="text-xs font-normal text-muted-foreground">{r.page}</span></span>
                  <span className="block text-xs text-muted-foreground">{r.text}</span>
                  <span className="mt-0.5 block text-xs"><b className="font-semibold">No site:</b> {r.site}</span>
                </span>
                <Switch checked={ruleOn(group, r.key)} disabled={busy === r.key} onCheckedChange={(v: boolean) => set(r.key, r.name, v)} aria-label={r.name} />
              </label>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

/** Regras em uso, à vista de todos. Sem nenhuma mudança em relação ao livro, não aparece. */
export function TableRulesCard({ group }: { group: any }) {
  const [open, setOpen] = React.useState(false);
  const all = TABLE_RULES.flatMap((s) => s.items);
  const on = all.filter((r) => !SHEET_SYSTEMS.includes(r.key) && ruleOn(group, r.key));
  const off = all.filter((r) => SHEET_SYSTEMS.includes(r.key) && !ruleOn(group, r.key));
  if (!on.length && !off.length) return null;
  return (
    <section aria-label="Regras da mesa" className="tw mb-4 rounded-2xl border bg-card text-card-foreground">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2 rounded-2xl px-4 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ScrollText className="size-4 shrink-0 text-primary" />
        <span className="min-w-0 flex-1 text-sm"><b className="font-semibold">Regras da mesa</b> <span className="text-xs text-muted-foreground">{[on.length && `${on.length} ${on.length === 1 ? "opcional em uso" : "opcionais em uso"}`, off.length && `${off.length} fora`].filter(Boolean).join(" · ")}</span></span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="flex flex-col gap-2.5 border-t px-4 py-3">
          {on.map((r) => (
            <p key={r.key} className="m-0 text-sm"><b className="font-semibold">{r.name}.</b> {r.text} <span className="text-xs text-muted-foreground">{r.page}</span></p>
          ))}
          {off.length > 0 && <p className="m-0 text-sm text-muted-foreground">Esta mesa não usa: {off.map((r) => r.name).join(", ")}.</p>}
        </div>
      )}
    </section>
  );
}
