import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Botão com efeito "líquido" (inspirado no Liquid Button do Animate UI): ao passar
 * o mouse ou focar, um líquido com superfície ondulada sobe e enche o botão.
 * Aceita todas as props do Button. `liquid` muda a cor do líquido.
 */
export function LiquidButton({
  className,
  liquid,
  style,
  ...props
}: React.ComponentProps<typeof Button> & { liquid?: string }) {
  return (
    <Button
      data-liquid=""
      className={cn("aq-liquid", className)}
      style={liquid ? ({ ...style, "--liquid": liquid } as React.CSSProperties) : style}
      {...props}
    />
  );
}

export default LiquidButton;
