import React from "react";
import ReactMarkdown from "react-markdown";
import { Clock, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { SkillIcon } from "../../../libs/skillIcons";
import { useTranslate } from "../../../translation/translate";

// Danças do Dançarino (Atlas: Alta Fantasia, p. 140–141).
export const DANCE_KEYS = [
  ["dance_angel", "next"], ["dance_banshee", "instant"], ["dance_bat", "next"], ["dance_golem", "next"],
  ["dance_griffin", "next"], ["dance_hydra", "next"], ["dance_kraken", "instant"], ["dance_lion", "instant"],
  ["dance_maenad", "instant"], ["dance_myrmidon", "next"], ["dance_nightmare", "instant"], ["dance_ouroboros", "instant"],
  ["dance_peacock", "instant"], ["dance_phoenix", "next"], ["dance_satyr", "instant"], ["dance_unicorn", "instant"],
  ["dance_yeti", "next"],
];
// Cor de cada dança: a do elemento, nas que têm um; as outras seguem a criatura.
const DANCE_COLOR = {
  dance_angel: "#e0c84a", dance_bat: "#ed153e", dance_golem: "#e6c800", dance_griffin: "#9fc214", dance_myrmidon: "#cc8d2e", dance_phoenix: "#f79010", dance_yeti: "#5bc0eb",
  dance_hydra: "#14b8a6", dance_banshee: "#94a3b8", dance_kraken: "#0ea5e9", dance_lion: "#f59e0b", dance_maenad: "#a21caf", dance_nightmare: "#7c3aed", dance_ouroboros: "#10b981",
  dance_peacock: "#0891b2", dance_satyr: "#b45309", dance_unicorn: "#ec4899",
};
export const danceColor = (dan) => DANCE_COLOR[dan?.name] || "#d946ef";
export const durationKey = (k) => (k === "next" ? "dance_duration_next_turn" : "dance_duration_instant");
export const isLasting = (dan) => /next_turn|próximo turno/i.test(dan?.duration || "");

export function danceName(dan, t) {
  return dan.name === "dance_custom_name" ? dan.customName || "Dança personalizada" : t(dan.name);
}
export function danceEffect(dan, t) {
  return dan.name === "dance_custom_name" ? dan.effect || "" : t(dan.effect || `${dan.name}_desc`);
}

/** Selo redondo com o ícone da dança. */
export function DanceBadge({ name, active, size = "md" }) {
  const dims = size === "sm" ? "size-9" : "size-12";
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full border-2 transition-colors",
        dims,
        active ? "border-fuchsia-500 bg-gradient-to-br from-fuchsia-500 to-violet-600 text-white shadow-[0_0_18px_rgba(217,70,239,.45)]" : "border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-300"
      )}
    >
      <SkillIcon skillName={name} className={size === "sm" ? "size-5" : "size-7"} />
    </span>
  );
}

export function DurationChip({ dan, t }) {
  const lasting = isLasting(dan);
  const full = dan.name === "dance_custom_name" ? dan.duration || "—" : t(dan.duration);
  const label = lasting ? "Até seu próximo turno" : "Instantânea";
  return (
    <span title={full} className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold", lasting ? "bg-sky-500/12 text-sky-700 dark:text-sky-300" : "bg-amber-500/12 text-amber-700 dark:text-amber-300")}>
      {lasting ? <Clock className="size-3" /> : <Zap className="size-3" />}
      {label}
    </span>
  );
}

/** Card de uma dança (mesmo visual dos feitiços). */
export function DanceCard({ dan, action, active, className, children }) {
  const { t } = useTranslate();
  return (
    <article className={cn("relative isolate flex flex-col gap-2 rounded-xl border bg-background/40 p-3 transition-colors", active && "border-fuchsia-500 bg-fuchsia-500/5", className)}>
      {children}
      <div className="flex items-start gap-3">
        <DanceBadge name={dan.name} active={active} />
        <div className="min-w-0 flex-1">
          <h4 className="font-bold leading-tight">{danceName(dan, t)}</h4>
          <div className="mt-1 flex flex-wrap gap-1">
            <DurationChip dan={dan} t={t} />
          </div>
        </div>
        {action}
      </div>
      <div className="text-sm text-foreground/85 [&_p]:m-0 [&_strong]:text-foreground">
        <ReactMarkdown>{danceEffect(dan, t)}</ReactMarkdown>
      </div>
    </article>
  );
}
