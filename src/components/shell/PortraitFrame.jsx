import React from "react";
import { frameOf, frameShadow } from "@/libs/charLook";
import { cn } from "@/lib/utils";

/**
 * Moldura do retrato (player.portraitFrame): envolve o retrato com a borda escolhida;
 * sem moldura, devolve o retrato como está.
 */
export default function PortraitFrame({ frame, className, rounded = "rounded-xl", children }) {
  const fr = frameOf(frame);
  if (!fr) return children;
  return (
    <span className={cn("relative inline-block", rounded, className)} style={{ boxShadow: frameShadow(fr), lineHeight: 0 }}>
      {children}
    </span>
  );
}
