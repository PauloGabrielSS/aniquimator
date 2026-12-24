import * as React from "react";
import { BookOpen, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GLOSSARY, sourceOf } from "@/libs/glossary";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Glossário inteiro, com busca. Nos textos da ficha, os termos também abrem sozinhos. */
/** `open`/`onOpenChange`: aberto de fora (menu "⋯" da ficha); `trigger={false}` esconde o botão. */
export default function GlossaryButton({ open: openProp, onOpenChange, trigger = true }: { open?: boolean; onOpenChange?: (v: boolean) => void; trigger?: boolean } = {}) {
  const [own, setOwn] = React.useState(false);
  const open = openProp ?? own;
  const setOpen = onOpenChange ?? setOwn;
  const [q, setQ] = React.useState("");
  const list = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, "pt-BR")).filter((g) => !q.trim() || norm(`${g.term} ${g.text}`).includes(norm(q.trim())));
  return (
    <>
{trigger && (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} title="Termos de regra: Crise, condições, Precisão, Laços…">
        <BookOpen /> Glossário
      </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw flex max-h-[85vh] flex-col sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Glossário de regras</DialogTitle>
            <DialogDescription>Resumos próprios para consulta rápida. Nos poderes, feitiços e qualidades da ficha, os termos sublinhados abrem a explicação.</DialogDescription>
          </DialogHeader>
          <label className="relative block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar termo" aria-label="Buscar termo" className="pl-8" />
          </label>
          <dl className="m-0 -mr-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-2">
            {list.map((g) => (
              <div key={g.key} className="rounded-xl border bg-card px-3 py-2">
                <dt className="text-sm font-semibold">{g.term}</dt>
                <dd className="m-0 text-sm text-muted-foreground">{g.text}</dd>
                <dd className="m-0 mt-1 text-[0.6875rem] text-muted-foreground/80">{sourceOf(g)}</dd>
              </div>
            ))}
            {!list.length && <p className="m-0 py-6 text-center text-sm text-muted-foreground">Nenhum termo com esse nome.</p>}
          </dl>
        </DialogContent>
      </Dialog>
    </>
  );
}
