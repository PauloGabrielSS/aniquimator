import React from "react";
import { Dices, EyeOff, Pencil, Settings2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import InlineMd from "../../shell/InlineMd";
import { cn } from "@/lib/utils";
import attributes from "../../../libs/attributes";
import { useTranslate } from "../../../translation/translate";

/** Cores das faixas (na ordem em que aparecem). */
export const GAMBLE_TONES = [
  { bg: "bg-violet-500", soft: "bg-violet-500/12", text: "text-violet-700 dark:text-violet-300", ring: "ring-violet-500" },
  { bg: "bg-sky-500", soft: "bg-sky-500/12", text: "text-sky-700 dark:text-sky-300", ring: "ring-sky-500" },
  { bg: "bg-emerald-500", soft: "bg-emerald-500/12", text: "text-emerald-700 dark:text-emerald-300", ring: "ring-emerald-500" },
  { bg: "bg-amber-500", soft: "bg-amber-500/12", text: "text-amber-700 dark:text-amber-300", ring: "ring-amber-500" },
  { bg: "bg-rose-500", soft: "bg-rose-500/12", text: "text-rose-700 dark:text-rose-300", ring: "ring-rose-500" },
  { bg: "bg-fuchsia-500", soft: "bg-fuchsia-500/12", text: "text-fuchsia-700 dark:text-fuchsia-300", ring: "ring-fuchsia-500" },
  { bg: "bg-teal-500", soft: "bg-teal-500/12", text: "text-teal-700 dark:text-teal-300", ring: "ring-teal-500" },
  { bg: "bg-orange-500", soft: "bg-orange-500/12", text: "text-orange-700 dark:text-orange-300", ring: "ring-orange-500" },
];
export const gambleTone = (i) => GAMBLE_TONES[i % GAMBLE_TONES.length];

const sortTargets = (g) => [...(g?.targets || [])].sort((a, b) => (a.rangeFrom || 0) - (b.rangeFrom || 0));
export const rangeLabel = (r) => (r.rangeFrom === r.rangeTo ? `${r.rangeFrom}` : `${r.rangeFrom}–${r.rangeTo}`);

const md = { p: ({ node, ...props }) => <p className="m-0" {...props} /> };

/** Faixa das 12 faces do dado, cada face pintada com a cor do resultado. */
export function FaceStrip({ targets, highlight = [], size, className }) {
  const list = [...(targets || [])].sort((a, b) => (a.rangeFrom || 0) - (b.rangeFrom || 0));
  const idxOf = (f) => list.findIndex((r) => f >= r.rangeFrom && f <= r.rangeTo);
  return (
    <div className={cn("grid grid-cols-12 gap-0.5", className)}>
      {Array.from({ length: 12 }, (_, i) => {
        const f = i + 1;
        const k = idxOf(f);
        const hit = highlight.includes(f);
        const out = size && f > size;
        return (
          <span
            key={f}
            title={out ? `O d${size} não chega a ${f}` : undefined}
            className={cn(
              "grid h-6 place-items-center rounded text-[0.6875rem] font-bold tabular-nums transition-all",
              k >= 0 ? cn(gambleTone(k).soft, gambleTone(k).text) : "bg-muted text-muted-foreground",
              out && "opacity-30",
              hit && cn("scale-110 text-white ring-2 ring-offset-1 ring-offset-background", k >= 0 ? cn(gambleTone(k).bg, gambleTone(k).ring) : "bg-foreground")
            )}
          >
            {f}
          </span>
        );
      })}
    </div>
  );
}

/** Tabela de efeitos da Aposta. `highlight` marca as faces roladas; `chosen` o resultado escolhido. */
export function GambleTable({ gamble, highlight = [], secondHighlight = {}, size, compact }) {
  const { t } = useTranslate();
  const list = sortTargets(gamble);
  return (
    <div className="space-y-2">
      <FaceStrip targets={list} highlight={highlight} size={size} />
      <ul className="space-y-1">
        {list.map((r, i) => {
          const tone = gambleTone(i);
          const hit = highlight.some((h) => h >= r.rangeFrom && h <= r.rangeTo);
          const sec = secondHighlight[i];
          return (
            <li key={i} className={cn("rounded-lg border px-2.5 py-1.5 text-sm transition-colors", hit ? cn(tone.soft, "border-current", tone.text) : "border-transparent bg-muted/30")}>
              <div className="flex gap-2.5">
                <span className={cn("mt-px inline-flex h-6 min-w-10 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-black tabular-nums text-white", tone.bg)}>{rangeLabel(r)}</span>
                <div className={cn("min-w-0 flex-1 leading-snug", hit ? "text-foreground" : "", compact && "text-xs")}>
                  <ReactMarkdown components={md}>{t(r.effect || "")}</ReactMarkdown>
                </div>
              </div>
              {r.secondRoll && r.secondEffects?.length > 0 && (
                <div className="mt-1.5 grid grid-cols-2 gap-1 pl-12 sm:grid-cols-3">
                  {[...r.secondEffects]
                    .sort((a, b) => a.dieValue - b.dieValue)
                    .map((e) => (
                      <span
                        key={e.dieValue}
                        className={cn("flex items-center gap-1.5 rounded-md border bg-background/70 px-1.5 py-0.5 text-xs", sec === e.dieValue && "border-primary bg-primary/15 font-semibold text-foreground")}
                      >
                        <span className="grid size-4 shrink-0 place-items-center rounded bg-muted text-[0.625rem] font-bold tabular-nums">{e.dieValue}</span>
                        <InlineMd className="min-w-0 break-words">{t(e.effect)}</InlineMd>
                      </span>
                    ))}
                  <span className="col-span-full text-[0.625rem] text-muted-foreground">Rola-se 1d6 para o efeito extra.</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Cartão da Aposta (aba Feitiços e ficha completa). */
export default function SpellEntropistGamble({ gamble, onEdit, isEditMode }) {
  const { t } = useTranslate();
  const attr = attributes[gamble.attr]?.shortcaps || "";
  return (
    <article className="tw mb-2 overflow-hidden rounded-xl border border-l-[3px] border-l-purple-500 bg-card">
      <header className="flex flex-wrap items-center gap-3 px-3 py-2.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-300">
          <Dices className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 break-words font-bold">
            {gamble.isMagisphere && <Settings2 className="size-4 shrink-0 text-emerald-600" aria-label="Magisfera" />}
            {gamble.spellName || t("Gamble")}
          </p>
          <p className="text-xs text-muted-foreground">Aposta · role até {gamble.maxTargets || 1} dado{(gamble.maxTargets || 1) > 1 ? "s" : ""} de {attr} e escolha um resultado</p>
        </div>
        <div className="order-last flex w-full items-center gap-1.5 *:flex-1 sm:order-none sm:w-auto sm:*:flex-none">
          <Stat label="PM / dado" value={gamble.mp ?? 0} className="bg-sky-500/12 text-sky-700 dark:text-sky-300" />
          <Stat label="Dados" value={`até ${gamble.maxTargets || 1}`} />
          <Stat label="Atributo" value={attr} />
        </div>
        {isEditMode && (
          <div className="flex items-center gap-1">
            {gamble.showInPlayerSheet === false && <EyeOff className="size-4 text-muted-foreground" aria-label="Escondido na ficha" />}
            <button type="button" onClick={onEdit} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Editar aposta">
              <Pencil className="size-4" />
            </button>
          </div>
        )}
      </header>
      <div className="border-t border-dashed px-3 py-2.5">
        <GambleTable gamble={gamble} />
      </div>
    </article>
  );
}

function Stat({ label, value, className }) {
  return (
    <span className={cn("flex flex-col items-center rounded-lg bg-muted/60 px-2 py-0.5", className)}>
      <span className="text-sm font-bold leading-tight tabular-nums">{value}</span>
      <span className="text-[0.5625rem] font-semibold uppercase opacity-80">{label}</span>
    </span>
  );
}
