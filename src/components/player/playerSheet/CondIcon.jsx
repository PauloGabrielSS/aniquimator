import React from "react";
import { cn } from "@/lib/utils";

/** Ícone de condição; com `on`, se mexe conforme a condição (lento se arrasta, envenenado borbulha…). */
export default function CondIcon({ icon: Icon, cond, on, className }) {
  if (!Icon) return null;
  const key = String(cond).toLowerCase();
  return (
    <span className="relative inline-flex shrink-0">
      <Icon className={cn(className, on && `aq-cond aq-cond-${key}`)} />
      {on && key === "poisoned" && [0, 1, 2].map((i) => <i key={i} aria-hidden="true" className="aq-cond-bubble" style={{ "--i": i }} />)}
    </span>
  );
}
