import { physicalParts } from "../../../libs/playerInfo";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Plus, Trash2, Crown, Fingerprint, GraduationCap, Link2, NotebookPen, Pencil, Pin, Sparkle, UserRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ThemeInput } from "../informations/EditPlayerTraits";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { SectionCard } from "../informations/EditPlayerBasics";
import { AxisPicker, BOND_AXES, EMPTY_BOND, MAX_BONDS, bondStrength } from "../informations/EditPlayerBonds";
import BondNameInput, { useBondSuggestions } from "../informations/BondNameInput";
import { removeAt } from "@/lib/undoRemove";
import { ProgressClock } from "../informations/EditPlayerNotes";
import { Markdown } from "../../shell/MarkdownField";
import { ClassBadge } from "../../../libs/classIcons";
import DetailPanel from "../../shell/DetailPanel";
import ImagePicker from "../../shell/ImagePicker";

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

/** Nome, identidade, tema e origem, com edição aqui mesmo (sem o cadeado da ficha). */
export function InfoWhoCard({ player, setPlayer }) {
  const { t } = useTranslate();
  const [editing, setEditing] = useState(false);
  const info = player.info || {};
  const set = (key, value) => setPlayer((p) => ({ ...p, info: { ...p.info, [key]: value } }));
  const label = "mb-1 block text-xs font-semibold text-muted-foreground";
  return (
    <SectionCard
      icon={UserRound}
      title="Quem é"
      action={setPlayer && (
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing((v) => !v)} className="text-muted-foreground">
          {editing ? <><Check /> Pronto</> : <><Pencil /> Editar</>}
        </Button>
      )}
    >
      {editing && setPlayer ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 sm:col-span-2"><span className={label}>Nome</span><Input value={player.name || ""} maxLength={50} onChange={(e) => setPlayer((p) => ({ ...p, name: e.target.value }))} /></label>
          <label className="min-w-0 sm:col-span-2"><span className={label}>Identidade</span><Input value={info.identity || ""} maxLength={300} onChange={(e) => set("identity", e.target.value)} /></label>
          <div className="min-w-0"><span className={label}>Tema</span><ThemeInput value={info.theme || ""} onChange={(v) => set("theme", v)} /></div>
          <label className="min-w-0"><span className={label}>Origem</span><Input value={info.origin || ""} maxLength={50} onChange={(e) => set("origin", e.target.value)} /></label>
        </div>
      ) : (
        <dl className="m-0 grid gap-3 sm:grid-cols-2">
          {[["Nome", player.name], ["Identidade", info.identity], ["Tema", info.theme && t(info.theme)], ["Origem", info.origin]].map(([k, v]) => (
            <div key={k} className="min-w-0"><dt className={label}>{k}</dt><dd className="m-0 break-words text-sm">{v || <span className="text-muted-foreground">Em branco</span>}</dd></div>
          ))}
        </dl>
      )}
    </SectionCard>
  );
}

/**
 * A descrição livre do personagem. Identidade, tema, origem, idade, altura e peso
 * já aparecem no topo da ficha (CharacterOverview), então não se repetem aqui.
 */
/** `physical`: mostra idade, altura e peso (na Principal do PC eles não aparecem). */
export function InfoProfileCard({ player, isEditMode, onEdit, physical = false }) {
  const body = physical ? physicalParts(player.info || {}) : [];
  const info = player.info || {};
  const text = info.description?.trim();
  if (!text && !body.length && player.sheetPrefs?.hideEmpty) return null;
  return (
    <SectionCard icon={Fingerprint} title="Descrição" action={<EditLink onEdit={onEdit} isEditMode={isEditMode} />}>
      {body.length > 0 && <p className="m-0 mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">{body.map((x) => <span key={x}>{x}</span>)}</p>}
      {text ? <Markdown className="text-foreground/90">{info.description}</Markdown> : <Empty>Sem descrição.</Empty>}
    </SectionCard>
  );
}

/** Classes com nível e marca de dominada. */
export function InfoClassesCard({ player, isEditMode, onEdit, onOpen }) {
  const { t } = useTranslate();
  const classes = player.classes || [];
  const total = classes.reduce((n, c) => n + (parseInt(c.lvl, 10) || 0), 0);
  if (!classes.length && player.sheetPrefs?.hideEmpty) return null;
  return (
    <SectionCard
      icon={GraduationCap}
      title="Classes"
      subtitle={classes.length ? `${total} de ${player.lvl} ${Number(player.lvl) === 1 ? "nível distribuído" : "níveis distribuídos"}` : undefined}
      action={<EditLink onEdit={onEdit} isEditMode={isEditMode} />}
    >
      {classes.length === 0 ? (
        <Empty>Nenhuma classe ainda.</Empty>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c, i) => ({ c, i, lvl: parseInt(c.lvl, 10) || 0 })).sort((a, b) => b.lvl - a.lvl).map(({ c, i, lvl }) => {
            const mastered = lvl >= 10;
            return (
              <li key={`${c.name}-${i}`} className="contents">
                {/* Clicar abre os detalhes e as configurações da classe. */}
                <button type="button" disabled={!onOpen} onClick={() => onOpen?.(i)} aria-label={`${t(c.name)}, nível ${lvl}: abrir detalhes`}
                  className="flex flex-col gap-2 rounded-xl border bg-background/40 px-3 py-2.5 text-left transition-colors enabled:hover:border-primary/50 enabled:hover:bg-primary/5 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <ClassBadge name={c.name} look={c.look} size="sm" level={lvl} mastered={mastered} />
                    <span className="break-words sm:truncate text-sm font-semibold">{t(c.name)}</span>
                  </span>
                  {mastered ? (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[0.6875rem] font-semibold text-amber-800 dark:text-amber-300">
                      <Crown className="size-3" /> Dominada
                    </span>
                  ) : (
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">Nv. {lvl}</span>
                  )}
                </div>
                <div className="flex gap-0.5" role="img" aria-label={`Nível ${lvl} de 10`}>
                  {Array.from({ length: 10 }, (_, k) => (
                    <span key={k} className={cn("h-1.5 flex-1 rounded-full", k < lvl ? (mastered ? "bg-amber-500" : "bg-primary") : "bg-muted")} />
                  ))}
                </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}

/** Laços com os sentimentos e a força. */
const bondFeelings = (b) => BOND_AXES.flatMap((a) => (b[a.positive.key] ? [{ ...a.positive, good: true }] : b[a.negative.key] ? [{ ...a.negative, good: false }] : []));

function Feelings({ list }) {
  if (!list.length) return <span className="text-[0.6875rem] text-muted-foreground">Sem sentimentos marcados</span>;
  return list.map((f) => (
    <span
      key={f.key}
      className={cn(
        "rounded-md px-1.5 py-0.5 text-[0.6875rem] font-medium",
        f.good ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
      )}
    >
      {f.label}
    </span>
  ));
}

function StrengthDots({ value }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-[0.6875rem] font-semibold text-muted-foreground">
      <span className="flex gap-0.5">
        {[0, 1, 2].map((k) => (
          <span key={k} className={cn("size-1.5 rounded-full", k < value ? "bg-primary" : "bg-muted-foreground/25")} />
        ))}
      </span>
      Força {value}
    </span>
  );
}

/** Painel do Laço: imagem, sentimentos e uma descrição rápida (quem é, o que aconteceu).
 * `quick` ({ player, start, onRemove }): abre para ler, e o lápis do rodapé troca para a edição de tudo ali mesmo. */
function BondPanel({ bond, open, onOpenChange, onChange, onEdit, quick }) {
  const strength = bondStrength(bond);
  const [editing, setEditing] = useState(!!quick?.start);
  const can = !!onChange && (!quick || editing);
  const suggestions = useBondSuggestions(quick?.player);
  return (
    <DetailPanel
      open={open}
      onOpenChange={onOpenChange}
      title={bond.name || "Laço"}
      hero={
        <div className="relative">
          {bond.image ? (
            <img src={bond.image} alt="" className="aspect-[16/10] w-full object-cover" />
          ) : (
            <div className={cn("grid w-full place-items-center bg-primary/10 text-primary", quick && editing ? "aspect-[16/5]" : "aspect-[16/10]")}>
              <Link2 className="size-12 opacity-60" />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-3 pt-10 text-white">
            <p className="m-0 text-xl font-semibold leading-tight drop-shadow">{bond.name || "Sem nome"}</p>
          </div>
        </div>
      }
      footer={
        quick ? (
          <>
            {editing && <Button type="button" variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={quick.onRemove}><Trash2 /> Remover</Button>}
            <Button type="button" variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={() => setEditing(!editing)}>
              {editing ? <><Check /> Pronto</> : <><Pencil /> Editar</>}
            </Button>
          </>
        ) : can && onEdit ? (
          <Button type="button" variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={onEdit}>
            <Pencil /> Editar nome e sentimentos
          </Button>
        ) : null
      }
    >
      {quick && editing && (
        <div className="mb-4 space-y-3">
          <BondNameInput value={bond.name || ""} suggestions={suggestions} onChange={(name) => onChange({ name })} onPick={(s) => onChange({ name: s.name.slice(0, 50), ...(s.img ? { image: s.img } : {}) })} />
          <div className="space-y-1.5">
            {BOND_AXES.map((axis) => <AxisPicker key={axis.positive.key} axis={axis} bond={bond} onPick={(v) => onChange({ [axis.positive.key]: v === "positive", [axis.negative.key]: v === "negative" })} />)}
          </div>
        </div>
      )}
      <div className={cn("mb-4 flex flex-wrap items-center justify-between gap-2", quick && editing && "hidden")}>
        <div className="flex flex-wrap gap-1">
          <Feelings list={bondFeelings(bond)} />
        </div>
        <StrengthDots value={strength} />
      </div>
      {can ? (
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Descrição rápida</span>
            <textarea
              value={bond.note || ""}
              onChange={(e) => onChange({ note: e.target.value.slice(0, 400) })}
              rows={4}
              placeholder="Quem é, como vocês se conheceram, o que pesa nesse laço…"
              className="w-full resize-y rounded-lg border bg-background px-3 py-2 font-sans text-sm outline-none focus:border-primary"
            />
            <span className="mt-1 block text-right text-[0.6875rem] tabular-nums text-muted-foreground">{(bond.note || "").length}/400</span>
          </label>
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Imagem</span>
            <ImagePicker preset="bond" compact value={bond.image || ""} onChange={(v) => onChange({ image: v || "" })} />
          </div>
        </div>
      ) : bond.note ? (
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{bond.note}</p>
      ) : (
        <p className="text-sm text-muted-foreground">Sem descrição.</p>
      )}
    </DetailPanel>
  );
}

/** `quick` (Moderno): clicar no laço abre o painel com o lápis, e um "+" discreto no fim cria outro, sem o cadeado. */
export function InfoBondsCard({ player, setPlayer, isEditMode, onEdit, quick = false }) {
  const bonds = player.info?.bonds || [];
  const [open, setOpen] = useState(null);
  const [fresh, setFresh] = useState(false); // laço recém-criado: já abre na edição
  const canQuick = quick && !!setPlayer;
  if (!bonds.length && player.sheetPrefs?.hideEmpty) return null;
  const change = (isEditMode || canQuick) && setPlayer
    ? (index) => (patch) =>
        setPlayer((p) => ({ ...p, info: { ...p.info, bonds: (p.info?.bonds || []).map((b, i) => (i === index ? { ...b, ...patch } : b)) } }))
    : null;
  const addBond = () => {
    setFresh(true);
    setOpen(bonds.length);
    setPlayer((p) => ({ ...p, info: { ...p.info, bonds: [...(p.info?.bonds || []), { ...EMPTY_BOND }] } }));
  };
  const close = () => {
    // Criado e fechado em branco: não fica um laço vazio na ficha.
    const b = bonds[open];
    if (canQuick && fresh && b && !b.name?.trim() && !bondStrength(b) && !b.note && !b.image) setPlayer((p) => ({ ...p, info: { ...p.info, bonds: p.info.bonds.filter((_, i) => i !== open) } }));
    setOpen(null);
    setFresh(false);
  };
  const plus = canQuick && bonds.length < MAX_BONDS && (
    <button type="button" aria-haspopup="dialog" onClick={addBond} className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground outline-none transition-colors hover:border-primary/60 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
      <Plus className="size-4" /> Novo laço
    </button>
  );
  return (
    <SectionCard icon={Link2} title="Laços" action={<EditLink onEdit={onEdit} isEditMode={isEditMode} />}>
      {bonds.length === 0 ? (
        plus || <Empty>Nenhum laço ainda.</Empty>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {bonds.map((b, i) => (
            <li key={i}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOpen(i)}
                className="group/bond relative flex h-full w-full items-start gap-3 rounded-xl border bg-background/40 px-3 py-2.5 text-left outline-none transition-colors hover:border-primary/40 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                {canQuick && <Pencil aria-hidden="true" className="absolute bottom-2.5 right-3 size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover/bond:opacity-70 group-focus-visible/bond:opacity-70" />}
                {b.image && <img src={b.image} alt="" className="size-11 shrink-0 rounded-lg object-cover" />}
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="flex items-center justify-between gap-2">
                    <span className={cn("break-words text-sm font-semibold sm:truncate", !b.name && "text-muted-foreground")}>{b.name || "Sem nome"}</span>
                    <StrengthDots value={bondStrength(b)} />
                  </span>
                  <span className="flex flex-wrap gap-1">
                    <Feelings list={bondFeelings(b)} />
                  </span>
                  {b.note && <span className="line-clamp-1 text-xs text-muted-foreground">{b.note}</span>}
                </span>
              </button>
            </li>
          ))}
          {plus && <li>{plus}</li>}
        </ul>
      )}
      {bonds.length > 0 && player.groups?.[0] && (
        <Link to={`/groups/${player.groups[0]}?aba=lacos`} className="mt-3 inline-flex text-xs font-medium text-primary underline-offset-4 hover:underline">
          Ver no céu da mesa
        </Link>
      )}
      {open != null && bonds[open] && (
        <BondPanel bond={bonds[open]} open onOpenChange={(v) => !v && close()} onChange={change?.(open)} onEdit={onEdit} quick={canQuick ? { player, start: fresh, onRemove: () => { removeAt(setPlayer, ["info", "bonds"], open, bonds[open]?.name || "laço"); setOpen(null); setFresh(false); } } : undefined} />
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
            <p className="mb-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
            {text?.trim() ? <Markdown>{text}</Markdown> : <p className="text-sm text-muted-foreground/60">—</p>}
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

const NOTE_DOTS = { amber: "bg-amber-500", rose: "bg-rose-500", sky: "bg-sky-500", emerald: "bg-emerald-500", violet: "bg-violet-500" };

/** Notas com os relógios (só aparece se houver alguma); as fixadas vêm primeiro. */
export function InfoNotesCard({ player, setPlayer, isEditMode, onEdit, pinnedOnly = false }) {
  // O índice original é o que vale para gravar os relógios, mesmo com a ordem trocada.
  const notes = (player.notes || [])
    .map((n, i) => ({ n, i }))
    .filter(({ n }) => !pinnedOnly || n.pinned)
    .sort((a, b) => (b.n.pinned ? 1 : 0) - (a.n.pinned ? 1 : 0) || a.i - b.i);
  if (!notes.length) return null;
  const setClock = (i, ci, state) =>
    setPlayer((p) => ({
      ...p,
      notes: p.notes.map((n, j) => (j === i ? { ...n, clocks: n.clocks.map((c, k) => (k === ci ? { ...c, state } : c)) } : n)),
    }));
  return (
    <SectionCard icon={pinnedOnly ? Pin : NotebookPen} title={pinnedOnly ? "Notas fixadas" : "Notas"} action={<EditLink onEdit={onEdit} isEditMode={isEditMode} label={pinnedOnly ? "Ver todas" : "Editar"} />}>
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
