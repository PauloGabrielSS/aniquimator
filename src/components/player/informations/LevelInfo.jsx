import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsUp, Crown, Dices, GraduationCap, HeartPulse, Info, PenLine, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { MAX_LVL, MIN_LVL, classOptions, levelMilestones } from "../../../libs/levelGains";
import { useTranslate } from "../../../translation/translate";

function Gain({ icon: Icon, strong, title, children }) {
  return (
    <li className="flex list-none items-start gap-2.5 text-sm">
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-md border", strong ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
        <Icon className="size-3.5" />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block font-semibold leading-snug">{title}</b>
        {children && <span className="block text-[0.8125rem] leading-snug text-muted-foreground">{children}</span>}
      </span>
    </li>
  );
}

function ClassRow({ c, t }) {
  return (
    <li className={cn("list-none rounded-lg border px-3 py-2", c.masters && "border-amber-500/50 bg-amber-500/10")}>
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <b className="text-sm font-semibold">{c.name}</b>
        <span className="text-xs tabular-nums text-muted-foreground">
          {c.lvl} → <b className="text-foreground">{c.lvl + 1}</b>
        </span>
      </span>
      {c.masters && (
        <span className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
          <Crown className="size-3.5 shrink-0" /> Domina a classe: além do poder, ganha um poder heroico.
        </span>
      )}
      {c.skills.length > 0 ? (
        <span className="mt-1.5 flex flex-wrap gap-1">
          {c.skills.map((s) => (
            <span key={s.name} className={cn("rounded-md px-1.5 py-0.5 text-xs", s.cur ? "bg-primary/15" : "bg-muted")}>
              {t(s.name)} {s.max > 1 && <span className="tabular-nums text-muted-foreground">{s.cur}/{s.max}</span>}
            </span>
          ))}
        </span>
      ) : (
        <span className="block text-xs text-muted-foreground">Escolha um poder da classe.</span>
      )}
    </li>
  );
}

/** Botão discreto (i) com o que o personagem ganha em cada nível. */
export default function LevelInfo({ player, className }) {
  const { t } = useTranslate();
  const [open, setOpen] = useState(false);
  const current = Number(player.lvl) || MIN_LVL;
  const [level, setLevel] = useState(current);
  // Só calcula com a janela aberta: percorre os textos de todos os poderes.
  const milestones = useMemo(() => (open ? levelMilestones(player, t) : {}), [open, player, t]);
  const classes = useMemo(() => (open ? classOptions(player, t) : null), [open, player, t]);
  const changes = milestones[level] || [];
  const attribute = level === 20 || level === 40;
  const marks = [...new Set([20, 40, ...Object.keys(milestones).map(Number)])].sort((a, b) => a - b);
  const when = level === current ? "Nível atual" : level === current + 1 ? "Próximo nível" : level < current ? "Já alcançado" : `Faltam ${level - current} níveis`;
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className={cn("text-muted-foreground/70 hover:text-foreground", className)}
        aria-label="O que este nível dá"
        title="O que este nível dá"
        onClick={() => {
          setLevel(current);
          setOpen(true);
        }}
      >
        <Info />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw flex max-h-[88vh] flex-col gap-3 sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>O que você ganha</DialogTitle>
            <DialogDescription>Use as setas para ver outros níveis.</DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-between gap-2 rounded-xl border bg-muted/40 p-1.5">
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Nível anterior" disabled={level <= MIN_LVL + 1} onClick={() => setLevel(level - 1)}>
              <ChevronLeft />
            </Button>
            <span className="text-center leading-tight" aria-live="polite">
              <b className="block text-lg font-bold tabular-nums">Nível {level}</b>
              <span className="text-xs text-muted-foreground">{when}</span>
            </span>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Próximo nível" disabled={level >= MAX_LVL} onClick={() => setLevel(level + 1)}>
              <ChevronRight />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            Níveis marcantes:
            {marks.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === level}
                onClick={() => setLevel(n)}
                className={cn("min-w-8 rounded-md border px-2 py-1 font-semibold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", n === level ? "border-primary bg-primary/15 text-foreground" : "hover:text-foreground")}
              >
                {n}
              </button>
            ))}
          </div>

          <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1">
            {level <= MIN_LVL ? (
              <p className="m-0 text-sm text-muted-foreground">Todo personagem começa no nível {MIN_LVL}, com 5 níveis divididos em duas ou três classes.</p>
            ) : (
              <ul className="m-0 flex flex-col gap-3 p-0">
                {attribute && (
                  <Gain icon={Dices} strong title="Aumente um atributo">
                    Suba o dado básico de um atributo em um passo, até d12.
                  </Gain>
                )}
                <Gain icon={GraduationCap} title="1 nível de classe">
                  Em uma classe que já tem ou em uma nova. Ele dá um poder dessa classe.
                </Gain>
                <Gain icon={HeartPulse} title="+1 PV e +1 PM máximos">Os atuais não mudam.</Gain>
                <Gain icon={PenLine} title="Identidade e Tema">Você pode trocar um deles ou os dois.</Gain>
              </ul>
            )}

            {changes.length > 0 && (
              <section className="flex flex-col gap-2 border-t pt-3">
                <h3 className="m-0 flex items-center gap-1.5 text-sm font-semibold">
                  <Sparkles className="size-4 text-amber-500" /> O que você já tem melhora
                </h3>
                <ul className="m-0 flex flex-col gap-2 p-0">
                  {changes.map((x) => (
                    <li key={x.name + x.text} className="list-none rounded-lg border px-3 py-2">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <b className="text-sm font-semibold">{x.name}</b>
                        <span className="text-xs text-muted-foreground">{x.from}</span>
                      </span>
                      <span className="block text-[0.8125rem] leading-snug text-muted-foreground">{x.text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {classes && level >= current && (
              <section className="flex flex-col gap-2 border-t pt-3">
                <h3 className="m-0 flex items-center gap-1.5 text-sm font-semibold">
                  <ChevronsUp className="size-4 text-primary" /> Suas classes: próximo nível em cada uma
                </h3>
                <p className={cn("m-0 text-xs", classes.left > 0 ? "font-medium text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
                  {classes.left > 0
                    ? `Você tem ${classes.left} ${classes.left === 1 ? "nível" : "níveis"} para distribuir na aba Classes.`
                    : "Os níveis que você já tem estão todos distribuídos. O próximo pode ir para uma destas:"}
                </p>
                <ul className="m-0 flex flex-col gap-2 p-0">
                  {classes.open.map((c) => (
                    <ClassRow key={c.key} c={c} t={t} />
                  ))}
                  <li className="flex list-none items-start gap-2 rounded-lg border border-dashed px-3 py-2 text-[0.8125rem] leading-snug text-muted-foreground">
                    <Plus className="mt-0.5 size-3.5 shrink-0" />
                    {classes.canStartNew
                      ? "Classe nova: dá um poder e os benefícios iniciais dela, como PV, PM ou PI máximos e equipamento marcial."
                      : "Classe nova: só depois de dominar uma das atuais. O limite é de 3 classes não dominadas."}
                  </li>
                </ul>
                {classes.mastered.length > 0 && (
                  <p className="m-0 text-xs text-muted-foreground">Dominadas (nível 10, não sobem mais): {classes.mastered.map((c) => c.name).join(", ")}.</p>
                )}
              </section>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
