import React from "react";
import { emblemIcon, frameOf, frameShadow } from "@/libs/charLook";
import { cn } from "@/lib/utils";

/**
 * Moldura do retrato (player.portraitFrame): envolve o retrato com a borda escolhida e mostra o emblema
 * no canto. Sem moldura, devolve o retrato como está.
 */
export default function PortraitFrame({ frame, className, rounded = "rounded-xl", children, emblemSize = "size-5" }) {
  const fr = frameOf(frame);
  if (!fr) return children;
  const Emblem = emblemIcon(fr.emblem);
  return (
    <span className={cn("relative inline-block", rounded, className)} style={{ boxShadow: frameShadow(fr), lineHeight: 0 }}>
      {children}
      {Emblem && (
        <span
          aria-hidden="true"
          className={cn("absolute -bottom-1.5 -left-1.5 z-20 grid place-items-center rounded-full border-2 border-card text-white shadow-sm", emblemSize)}
          style={{ background: fr.color }}
        >
          <Emblem className="size-[62%]" />
        </span>
      )}
    </span>
  );
}
