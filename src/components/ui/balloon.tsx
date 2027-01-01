import * as React from "react";
import { Popover as Primitive } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * Balão de fala que sai de um botão (`trigger`): ajustes rápidos sem abrir janela.
 * Janelas abertas de dentro dele continuam funcionando: o balão fica por baixo.
 */
export function Balloon({ trigger, children, className, align = "start", label, open, onOpenChange }: { trigger: React.ReactNode; children: React.ReactNode; className?: string; align?: "start" | "center" | "end"; label: string; open?: boolean; onOpenChange?: (v: boolean) => void }) {
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          aria-label={label}
          align={align}
          sideOffset={1}
          collisionPadding={12}
          arrowPadding={22}
          className={cn(
            "tw relative z-[1200] max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1.5rem)] origin-(--radix-popover-content-transform-origin) rounded-2xl border border-(--traco) bg-popover p-4 text-popover-foreground shadow-xl outline-none transition-[opacity,scale] duration-180 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-97 starting:opacity-0 motion-reduce:starting:scale-100 [--traco:color-mix(in_srgb,var(--foreground)_24%,var(--popover))]",
            className
          )}
        >
          {children}
          <Primitive.Arrow asChild width={20} height={10}>
            <svg viewBox="0 0 20 10" className="block overflow-visible"><path d="M0 0 L10 10 L20 0" className="fill-popover stroke-(--traco)" strokeWidth="1" strokeLinejoin="round" /></svg>
          </Primitive.Arrow>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
