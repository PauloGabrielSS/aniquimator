import React from "react";
import { Crown, Fingerprint, GraduationCap, Link2, NotebookPen, Pencil, Pin, Sparkle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { SectionCard } from "../informations/EditPlayerBasics";
import { BOND_AXES, bondStrength } from "../informations/EditPlayerBonds";
import { ProgressClock } from "../informations/EditPlayerNotes";
import { Markdown } from "../../shell/MarkdownField";
import { physicalParts } from "../../../libs/playerInfo";
import { ClassBadge } from "../../../libs/classIcons";

function EditLink({ onEdit, isEditMode, label = "Editar" }) {
  if (!isEditMode || !onEdit) return null;
  return (
    <Button type="button" variant="ghost" size="sm" onClick={onEdit} className="text-muted-foreground">
      <Pencil /> {label}
    </Button>
  );
}

function Empty({ children }) {
  return <p className="rounded-xl border border-dashed px-4 py-5 text-center text-sm text-muted-foreground">{children}</p>;
}

/** Quem é o personagem: Traços, aparência e descrição. */
export function InfoProfileCard({ player, isEditMode, onEdit }) {
  const info = player.info || {};
  const traits = [
    ["Identidade", info.identity],
    ["Tema", info.theme],
    ["Origem", info.origin],
  ];
  const physical = physicalParts(info);
  return (
    <SectionCard icon={Fingerprint} title="Traços e descrição" action={<EditLink onEdit={onEdit} isEditMode={isEditMode} />}>
      <div className="space-y-4">
        <dl className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
          {traits.map(([label, value]) => (
            <div key={label} className="min-w-0 rounded-xl border bg-background/40 px-3 py-2">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
              <dd className={cn("mt-0.5 text-sm font-medium", !value && "text-muted-foreground/60")}>{value || "—"}</dd>
            </div>
          ))}
        </dl>
        {physical.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {physical.map((p) => (
              <span key={p} className="rounded-md border bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {p}
              </span>
            ))}
          </div>
        )}
        {info.description?.trim() ? (
          <Markdown className="text-foreground/90">{info.description}</Markdown>
        ) : (
          <Empty>Sem descrição.</Empty>
        )}
      </div>
    </SectionCard>
  );
}

/** Classes com nível e marca de dominada. */
export function InfoClassesCard({ player, isEditMode, onEdit }) {
  const { t } = useTranslate();
  const classes = player.classes || [];
  const total = classes.reduce((n, c) => n + (parseInt(c.lvl, 10) || 0), 0);
  return (
    <SectionCard
      icon={GraduationCap}
      title="Classes"
      subtitle={classes.length ? `${total} de ${player.lvl} níveis distribuídos` : undefined}
      action={<EditLink onEdit={onEdit} isEditMode={isEditMode} />}
    >
      {classes.length === 0 ? (
        <Empty>Nenhuma classe ainda.</Empty>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c, i) => {
            const lvl = parseInt(c.lvl, 10) || 0;
            const mastered = lvl >= 10;
            return (
              <li key={`${c.name}-${i}`} className="flex flex-col gap-2 rounded-xl border bg-background/40 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <ClassBadge name={c.name} look={c.look} size="sm" mastered={mastered} />
                    <span className="break-words sm:truncate text-sm font-semibold">{t(c.name)}</span>
                  </span>
                  {mastered ? (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      <Crown className="size-3" /> Dominada
                    </span>
                  ) : (
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">Nv. {lvl}</span>
                  )}
                </div>
                <div className="flex gap-0.5" aria-label={`Nível ${lvl} de 10`}>
                  {Array.from({ length: 10 }, (_, k) => (
                    <span key={k} className={cn("h-1.5 flex-1 rounded-full", k < lvl ? (mastered ? "bg-amber-500" : "bg-primary") : "bg-muted")} />
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}

/** Laços com os sentimentos e a força. */
export function InfoBondsCard({ player, isEditMode, onEdit }) {
  const bonds = player.info?.bonds || [];
  return (
    <SectionCard icon={Link2} title="Laços" action={<EditLink onEdit={onEdit} isEditMode={isEditMode} />}>
      {bonds.length === 0 ? (
        <Empty>Nenhum laço ainda.</Empty>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {bonds.map((b, i) => {
            const strength = bondStrength(b);
            const feelings = BOND_AXES.flatMap((a) =>
              b[a.positive.key] ? [{ ...a.positive, good: true }] : b[a.negative.key] ? [{ ...a.negative, good: false }] : []
            );
            return (
              <li key={i} className="flex flex-col gap-2 rounded-xl border bg-background/40 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("break-words sm:truncate text-sm font-semibold", !b.name && "text-muted-foreground")}>{b.name || "Sem nome"}</span>
                  <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                    <span className="flex gap-0.5">
                      {[0, 1, 2].map((k) => (
                        <span key={k} className={cn("size-1.5 rounded-full", k < strength ? "bg-primary" : "bg-muted-foreground/25")} />
                      ))}
                    </span>
                    Força {strength}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {feelings.length ? (
                    feelings.map((f) => (
                      <span
                        key={f.key}
                        className={cn(
                          "rounded-md px-1.5 py-0.5 text-[11px] font-medium",
                          f.good ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        )}
                      >
                        {f.label}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-muted-foreground">Sem sentimentos marcados</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}

/** Peculiaridade (só aparece se existir). */
export function InfoQuirkCard({ player, isEditMode, onEdit }) {
  const q = player.quirk || {};
  if (!(q.name || q.description || q.effect)) return null;
  return (
    <SectionCard icon={Sparkle} title={q.name ? `Peculiaridade · ${q.name}` : "Peculiaridade"} action={<EditLink onEdit={onEdit} isEditMode={isEditMode} />}>
      <div className="grid gap-3 lg:grid-cols-2">
        {[
          ["Descrição", q.description],
          ["Efeito", q.effect],
        ].map(([label, text]) => (
          <div key={label} className="rounded-xl border bg-background/40 px-3 py-2.5">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
            {text?.trim() ? <Markdown>{text}</Markdown> : <p className="text-sm text-muted-foreground/60">—</p>}
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

const NOTE_DOTS = { amber: "bg-amber-500", rose: "bg-rose-500", sky: "bg-sky-500", emerald: "bg-emerald-500", violet: "bg-violet-500" };

/** Notas com os relógios (só aparece se houver alguma); as fixadas vêm primeiro. */
export function InfoNotesCard({ player, setPlayer, isEditMode, onEdit }) {
  // O índice original é o que vale para gravar os relógios, mesmo com a ordem trocada.
  const notes = (player.notes || []).map((n, i) => ({ n, i })).sort((a, b) => (b.n.pinned ? 1 : 0) - (a.n.pinned ? 1 : 0) || a.i - b.i);
  if (!notes.length) return null;
  const setClock = (i, ci, state) =>
    setPlayer((p) => ({
      ...p,
      notes: p.notes.map((n, j) => (j === i ? { ...n, clocks: n.clocks.map((c, k) => (k === ci ? { ...c, state } : c)) } : n)),
    }));
  return (
    <SectionCard icon={NotebookPen} title="Notas" action={<EditLink onEdit={onEdit} isEditMode={isEditMode} />}>
      <ul className="grid gap-2">
        {notes.map(({ n, i }) => (
          <li key={i} className="min-w-0 rounded-xl border bg-background/40 px-3 py-2.5">
            <div className="flex items-center gap-2">
              {NOTE_DOTS[n.color] && <span className={cn("size-2 shrink-0 rounded-full", NOTE_DOTS[n.color])} />}
              <h4 className={cn("min-w-0 break-words text-sm font-semibold", !n.name && "text-muted-foreground")}>{n.name || "Sem título"}</h4>
              {n.pinned && <Pin className="size-3 shrink-0 text-primary" />}
            </div>
            {n.description?.trim() && (
              <Markdown className="mt-1.5 text-foreground/90">{n.description}</Markdown>
            )}
            {n.clocks?.length > 0 && (
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {n.clocks.map((c, ci) => (
                  <ProgressClock key={ci} clock={c} onChange={setPlayer && isEditMode !== false ? (state) => setClock(i, ci, state) : undefined} />
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
