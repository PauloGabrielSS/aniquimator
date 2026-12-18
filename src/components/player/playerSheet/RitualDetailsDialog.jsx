import React from "react";
import { Ban, BookOpen, Calculator, Sparkles, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AREA_EXAMPLES, POWER_EXAMPLES, RITUAL_DETAILS, RITUAL_LIMITS } from "../../../libs/ritualDetails";

const Title = ({ children }) => <h4 className="m-0 text-sm font-semibold">{children}</h4>;

/** Tudo sobre uma disciplina de ritual: o que faz, exemplos do livro e limites. */
export default function RitualDetailsDialog({ disc, attrs, arcana = [], powers, areas, onClose, onUse }) {
  const d = disc && RITUAL_DETAILS[disc.key];
  return (
    <Dialog open={!!d} onOpenChange={(v) => !v && onClose()}>
      {d && (
        <DialogContent className="tw max-h-[88vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 max-sm:justify-center"><Sparkles className="size-4" style={{ color: disc.tone }} /> {disc.label}</DialogTitle>
            <DialogDescription>Teste de Magia 【{attrs}】 · Livro Básico, {d.page}</DialogDescription>
          </DialogHeader>
          <p className="m-0 text-sm leading-relaxed">{d.about}</p>

          <section className="flex flex-col gap-1.5">
            <Title>Para que serve</Title>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm">{d.uses.map((u) => <li key={u}>{u}</li>)}</ul>
            {disc.key === "arcanism" && arcana.length > 0 && (
              <ul className="m-0 flex flex-col gap-1.5 p-0">
                {arcana.map((a) => (
                  <li key={a.name} className="list-none rounded-lg bg-muted/50 px-3 py-2 text-sm"><b>{a.name}</b>: {a.domain}</li>
                ))}
              </ul>
            )}
            {d.note && <p className="m-0 text-xs text-muted-foreground">{d.note}</p>}
          </section>

          <section className="flex flex-col gap-2">
            <Title>Exemplos do livro</Title>
            {!d.examples.length && <p className="m-0 text-sm text-muted-foreground">O livro não traz um exemplo pronto desta disciplina. Parta dos domínios do seu Arcano e use os exemplos gerais abaixo para definir a potência.</p>}
            {d.examples.map((e) => {
              const P = powers.find((x) => x.id === e.power);
              const A = areas.find((x) => x.id === e.area);
              return (
                <article key={e.title} className="flex flex-col gap-1.5 rounded-xl border p-3">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <p className="m-0 text-sm font-semibold">{e.title}</p>
                    <span className="ml-auto text-xs text-muted-foreground">{e.page}</span>
                  </div>
                  <p className="m-0 text-sm">{e.text}</p>
                  {P && (
                    <p className="m-0 text-xs text-muted-foreground">
                      Potência {P.label.toLowerCase()}{A ? `, área ${A.label.toLowerCase()}` : ""} · <b className="text-foreground">{A ? `${P.pm * A.mult} PM` : `${P.pm} PM × a área`} · ND {P.nd}</b>
                    </p>
                  )}
                  {e.fail && <p className="m-0 flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300"><TriangleAlert className="mt-px size-3.5 shrink-0" /> Se falhar: {e.fail}</p>}
                  {P && <Button size="sm" variant="outline" className="self-start" onClick={() => onUse(e)}><Calculator /> Usar na calculadora</Button>}
                </article>
              );
            })}
          </section>

          <section className="flex flex-col gap-2">
            <Title>Medindo o seu ritual</Title>
            <p className="m-0 text-xs text-muted-foreground">Exemplos gerais do livro (p. 119), válidos para qualquer disciplina que combine com o efeito.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {[["Potência", powers, POWER_EXAMPLES, (x) => `${x.pm} PM · ND ${x.nd}`], ["Área", areas, AREA_EXAMPLES, (x) => `PM ×${x.mult}`]].map(([name, list, ex, info]) => (
                <dl key={name} className="m-0 flex flex-col gap-2 rounded-xl bg-muted/40 p-3 text-xs">
                  <dt className="font-semibold">{name}</dt>
                  {list.map((x) => (
                    <dd key={x.id} className="m-0"><b>{x.label}</b> <span className="text-muted-foreground">({info(x)})</span><br />{ex[x.id].join(", ")}</dd>
                  ))}
                </dl>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-1.5">
            <Title><span className="flex items-center gap-1.5"><Ban className="size-3.5 text-rose-500" /> O que nenhum ritual faz</span></Title>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-xs text-muted-foreground">{RITUAL_LIMITS.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
          <p className="m-0 flex items-start gap-1.5 text-xs text-muted-foreground"><BookOpen className="mt-px size-3.5 shrink-0" /> O mestre decide se o efeito é possível, a disciplina, a potência e a área.</p>
        </DialogContent>
      )}
    </Dialog>
  );
}
