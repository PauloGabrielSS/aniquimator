import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, ChevronUp, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SectionCard } from "../informations/EditPlayerBasics";
import { removeGroupEffect } from "@local-db/groups";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { useLuxo } from "@/lib/look";
import { SELF_KIND, removeSelfStatus, selfStatusList } from "../../../libs/selfEffects";
import BoostChoice from "./BoostChoice";
import { boostSummary } from "../../../libs/effectBoosts";
import { useTranslate } from "../../../translation/translate";

const FOLD_KEY = "aniq.effectsFolded";
/** Retraído ou não: lembrado neste aparelho. */
function useFolded() {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(FOLD_KEY) === "1";
    } catch {
      return false;
    }
  });
  return [
    on,
    (v) => {
      setOn(v);
      try {
        localStorage.setItem(FOLD_KEY, v ? "1" : "0");
      } catch {
        /* só não lembra */
      }
    },
  ];
}

/**
 * Efeitos que outros personagens do grupo aplicaram nesta ficha (feitiços,
 * danças, símbolos…). Quem aplicou, o dono da ficha e o mestre podem remover.
 */
export default function ReceivedEffects({ effects = [], uid, player, setPlayer, isEditMode, compact = false }) {
  const { t } = useTranslate();
  const [confirm, setConfirm] = useState(null); // efeito a remover
  const [folded, fold] = useFolded();
  // Efeitos no estado contrário ao geral (abertos com tudo retraído, e vice-versa).
  const [flipped, setFlipped] = useState(() => new Set());
  const flip = (k) => setFlipped((s) => (s.has(k) ? new Set([...s].filter((x) => x !== k)) : new Set(s).add(k)));
  const mine = player ? selfStatusList(player, t) : [];
  if (!effects.length && !mine.length) return null;
  const total = effects.length + mine.length;
  const subtitle = [mine.length ? `${mine.length} em si mesmo` : "", effects.length ? `${effects.length} vindo${effects.length === 1 ? "" : "s"} da mesa` : ""].filter(Boolean).join(" · ") || `${total}`;
  const rows = [
    ...mine.map((e) => {
      const k = SELF_KIND[e.kind] || SELF_KIND.other;
      return {
        key: `s:${e.key}`, raw: { ...e, self: true }, title: e.title, text: e.text, duration: e.duration, icon: e.icon || k.icon, cls: k.cls, color: e.color,
        boost: e.boost,
        info: `${k.label} em si mesmo${e.duration ? ` · ${e.duration}` : ""}`,
        style: e.color ? { borderColor: e.color + "80", background: e.color + "14" } : undefined,
        can: isEditMode && !!setPlayer && !!e.remove,
      };
    }),
    ...effects.map((e) => ({
      key: `g:${e.id}`, raw: e, title: e.title, text: e.text, duration: e.duration, icon: Sparkles, cls: "border-violet-500/40 bg-violet-500/5 text-violet-700 dark:text-violet-300",
      boost: boostSummary(e, player),
      info: `de ${e.fromName}${e.duration ? ` · ${e.duration}` : ""} · ${e.groupName}`,
      can: e.isMaster || e.fromUid === uid || e.targetOwner === uid,
    })),
  ];
  const dialog = (
      <AlertDialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
      <AlertDialogContent className="tw">
        <AlertDialogHeader>
          <AlertDialogTitle>Remover “{confirm?.title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {confirm?.self
              ? "O efeito sai da sua ficha e dos ícones de status da mesa. Use quando ele tiver acabado."
              : "O efeito some desta ficha e da lista da mesa para todo mundo. Use quando ele tiver acabado."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={() => {
              const e = confirm;
              setConfirm(null);
              if (e.self) {
                removeSelfStatus(setPlayer, e);
                toast.success("Efeito removido");
                return;
              }
              removeGroupEffect(e.groupId, e.id)
                .then(() => toast.success("Efeito removido"))
                .catch((err) => toast.error(err.message));
            }}
          >
            Remover
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  if (compact) return <CompactEffects rows={rows} subtitle={subtitle} onRemove={setConfirm} dialog={dialog} choice={(e) => <BoostChoice effect={e.raw} player={player} setPlayer={isEditMode ? setPlayer : undefined} className="mt-2" />} />;
  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Sparkles}
        title="Efeitos ativos"
        action={
          (
            <Button variant="ghost" size="sm" aria-pressed={folded} onClick={() => (fold(!folded), setFlipped(new Set()))}>
              {folded ? <ChevronsUpDown /> : <ChevronsDownUp />} {folded ? "Expandir" : "Retrair"}
            </Button>
          )
        }
        subtitle={subtitle}
      >
        {(
        <ul className="m-0 flex flex-wrap gap-2 p-0">
          {rows.map((e) => {
            const open = folded === flipped.has(e.key);
            const Icon = e.icon;
            if (!open)
              return (
                <li key={e.key} className="max-w-full list-none">
                  <button type="button" aria-expanded={false} title="Mostrar o efeito" onClick={() => flip(e.key)} className={cn("flex min-h-9 max-w-full items-center gap-2 rounded-full border py-1 pl-2 pr-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", e.cls)} style={e.style}>
                    <Icon className="size-4 shrink-0" style={e.color ? { color: e.color } : undefined} />
                    <span className="min-w-0 truncate text-sm font-semibold text-foreground">{e.title}</span>
                    {e.boost && <span className="shrink-0 text-xs font-medium">{e.boost}</span>}
                    {e.duration && <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{e.duration}</span>}
                  </button>
                </li>
              );
            return (
              <li key={e.key} className={cn("flex w-full list-none items-start gap-3 rounded-xl border p-3", e.cls)} style={e.style}>
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-background/70" style={e.color ? { color: e.color } : undefined}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1 text-foreground">
                  <button type="button" aria-expanded={true} title="Retrair o efeito" onClick={() => flip(e.key)} className="flex w-full flex-wrap items-baseline gap-x-2 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="font-bold">{e.title}</span>
                    <span className="text-xs text-muted-foreground">{e.info}</span>
                    <ChevronUp className="ml-auto size-4 shrink-0 self-center text-muted-foreground" />
                  </button>
                  {e.boost && <p className="m-0 mt-1 text-sm font-semibold">{e.boost}</p>}
                  {e.text && <p className="m-0 mt-1 whitespace-pre-line text-sm text-foreground/85">{e.text}</p>}
                  <BoostChoice effect={e.raw} player={player} setPlayer={isEditMode ? setPlayer : undefined} className="mt-2" />
                </div>
                {e.can && (
                  <Button variant="ghost" size="sm" onClick={() => setConfirm(e.raw)} className="shrink-0 text-muted-foreground hover:text-destructive" title="Remover efeito (acabou)">
                    <Trash2 className="size-3.5" /> <span className="max-sm:sr-only">Remover</span>
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        )}
      </SectionCard>
      {dialog}
    </div>
  );
}

/** Ícone de um efeito; tocar mostra o que ele faz. */
function EffectIcon({ e, onRemove, choice, small = false }) {
  const Icon = e.icon;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`${e.title}${e.duration ? `, ${e.duration}` : ""}: ver o efeito`} title={e.title}
          onClick={(ev) => ev.stopPropagation()}
          className={cn("grid shrink-0 place-items-center border outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring", small ? "size-7 rounded-lg" : "size-11 rounded-xl", e.cls)} style={e.style}>
          <Icon className={small ? "size-4" : "size-5"} style={e.color ? { color: e.color } : undefined} />
        </button>
      </PopoverTrigger>
      <PopoverContent side="left" align="start" className="tw w-72 p-3">
        <p className="m-0 font-semibold">{e.title}</p>
        <p className="m-0 text-xs text-muted-foreground">{e.info}</p>
        {e.boost && <p className="m-0 mt-2 text-sm font-semibold">{e.boost}</p>}
        {e.text && <p className="m-0 mt-2 whitespace-pre-line text-sm">{e.text}</p>}
        {choice?.(e)}
        {e.can && (
          <Button variant="ghost" size="sm" onClick={() => onRemove(e.raw)} className="mt-2 -ml-2 text-muted-foreground hover:text-destructive">
            <Trash2 className="size-3.5" /> Remover (acabou)
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

const OPEN_KEY = "aniq.effectsOpen";

/**
 * Efeitos ativos na coluna da Principal (visual em abas), no mesmo estilo das
 * Ações rápidas. Retraído, os ícones vão para o lado do título; o que não cabe
 * vira um "+N" que abre o card.
 */
function CompactEffects({ rows, subtitle, onRemove, dialog, choice }) {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(OPEN_KEY) !== "closed";
    } catch {
      return true;
    }
  });
  const toggle = () =>
    setOpen((v) => {
      try {
        localStorage.setItem(OPEN_KEY, v ? "closed" : "open");
      } catch {
        /* só nesta página */
      }
      return !v;
    });
  // Quantos ícones de 28 px (com 4 px de folga) cabem ao lado do título.
  const luxo = useLuxo();
  const stripRef = useRef(null);
  const [fit, setFit] = useState(rows.length);
  useEffect(() => {
    const el = stripRef.current;
    if (!el || open) return;
    const measure = () => setFit(Math.max(1, Math.floor((el.clientWidth + 4) / 32)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);
  const over = rows.length > fit;
  const shown = over ? rows.slice(0, fit - 1) : rows;
  return (
    <section data-luxo="panel" className="tw mt-3 overflow-hidden rounded-2xl border border-primary/30 bg-card">
      <div data-luxo="head" data-open={open || undefined} className={cn("flex items-center bg-primary/10", open && "border-b border-primary/20", luxo && "dark")}>
        <button type="button" onClick={toggle} aria-expanded={open} className="flex shrink-0 items-center gap-2 py-2.5 pl-4 pr-2 text-left hover:bg-primary/15">
          <Sparkles className="size-4 text-primary" />
          <h2 className="m-0 text-sm font-semibold">Efeitos ativos</h2>
        </button>
        <div ref={stripRef} className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden py-1.5">
          {!open && shown.map((e) => <EffectIcon key={e.key} e={e} onRemove={onRemove} choice={choice} small />)}
          {!open && over && (
            <button type="button" onClick={toggle} title="Ver todos os efeitos" className="grid h-7 shrink-0 place-items-center rounded-lg border bg-background/60 px-1.5 text-xs font-semibold tabular-nums text-muted-foreground hover:text-foreground">
              +{rows.length - shown.length}
            </button>
          )}
          {open && <button type="button" onClick={toggle} aria-hidden tabIndex={-1} className="h-7 flex-1" />}
        </div>
        <button type="button" onClick={toggle} aria-label={open ? "Retrair efeitos ativos" : "Mostrar efeitos ativos"} className="grid size-10 shrink-0 place-items-center text-muted-foreground hover:bg-primary/15 hover:text-foreground">
          <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="overflow-hidden">
            <div className="p-3">
              <p className="m-0 mb-2 text-xs text-muted-foreground">{subtitle}</p>
              <ul className="m-0 flex flex-wrap gap-2 p-0">
                {rows.map((e) => (
                  <li key={e.key} className="list-none">
                    <EffectIcon e={e} onRemove={onRemove} choice={choice} />
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {dialog}
    </section>
  );
}
