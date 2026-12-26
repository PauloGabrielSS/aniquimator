import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { shake } from "@/lib/buttonFx";
import { toast } from "@/components/shell/toast";

let hinted = 0;

type BtnProps = React.ComponentProps<typeof Button>;

/**
 * Segurar para confirmar: troca a janela de confirmação nas ações destrutivas (excluir,
 * encerrar). Um preenchimento corre enquanto a pessoa segura (mouse, dedo, Enter ou Espaço);
 * soltar antes cancela e o botão treme. `holdMs` é quanto segurar.
 */
export function HoldButton({ onConfirm, holdMs = 1100, className, children, onClick, title, ...props }: Omit<BtnProps, "onClick"> & { onConfirm: () => void; holdMs?: number; onClick?: BtnProps["onClick"] }) {
  const ref = React.useRef<HTMLButtonElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [holding, setHolding] = React.useState(false);
  const start = () => {
    if (props.disabled || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      navigator.vibrate?.(30);
      onConfirm();
    }, holdMs);
  };
  const stop = (early = true) => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
    if (early) {
      shake(ref.current);
      // Quem só clicou fica sabendo que é para segurar (no máximo uma vez a cada 20 s).
      if (Date.now() - hinted > 20000) {
        hinted = Date.now();
        toast("Segure o botão até encher para confirmar.", "info");
      }
    }
  };
  React.useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  return (
    <Button
      ref={ref}
      {...props}
      title={title || "Segure para confirmar"}
      data-holding={holding ? "" : undefined}
      className={cn("aq-hold-btn", className)}
      style={{ ...(props.style || {}), ["--aq-hold-ms" as string]: `${holdMs}ms` }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        start();
      }}
      onPointerUp={() => stop()}
      onPointerCancel={() => stop(false)}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") stop();
      }}
      onBlur={() => stop(false)}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
      }}
    >
      <span data-hold-fill="" aria-hidden="true" />
      {children}
    </Button>
  );
}

/**
 * Botão com estado: ao clicar mostra `busy` enquanto a promessa corre e depois `done` com um
 * visto, no próprio lugar; se der erro, treme e volta. `onClick` pode devolver uma promessa.
 */
export function StatefulButton({ onClick, busy = "Salvando…", done = "Salvo", doneMs = 1400, children, className, disabled, ...props }: Omit<BtnProps, "onClick"> & { onClick: (e: React.MouseEvent<HTMLButtonElement>) => unknown; busy?: React.ReactNode; done?: React.ReactNode; doneMs?: number }) {
  const ref = React.useRef<HTMLButtonElement>(null);
  const [state, setState] = React.useState<"idle" | "busy" | "done">("idle");
  const alive = React.useRef(true);
  React.useEffect(() => () => void (alive.current = false), []);
  return (
    <Button
      ref={ref}
      {...props}
      disabled={disabled || state === "busy"}
      aria-live="polite"
      className={cn(state === "done" && "bg-emerald-600 text-white hover:bg-emerald-600", className)}
      onClick={async (e) => {
        if (state !== "idle") return;
        setState("busy");
        try {
          const r = await onClick(e);
          if (!alive.current) return;
          if (r === false) return setState("idle");
          setState("done");
          setTimeout(() => alive.current && setState("idle"), doneMs);
        } catch {
          if (!alive.current) return;
          setState("idle");
          shake(ref.current);
        }
      }}
    >
      {state === "idle" ? children : state === "busy" ? busy : (
        <span className="aq-done inline-flex items-center gap-1.5"><Check /> {done}</span>
      )}
    </Button>
  );
}

/** Etiqueta discreta ao lado do botão ("Enviado") que aparece e some sozinha. */
export function useSentTag(ms = 1600): [boolean, () => void] {
  const [on, setOn] = React.useState(false);
  const t = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => void (t.current && clearTimeout(t.current)), []);
  return [
    on,
    () => {
      setOn(true);
      if (t.current) clearTimeout(t.current);
      t.current = setTimeout(() => setOn(false), ms);
    },
  ];
}
export const SentTag = ({ show, children = "Enviado" }: { show: boolean; children?: React.ReactNode }) =>
  show ? (
    <span role="status" className="aq-tag-in inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
      <Check className="size-3" /> {children}
    </span>
  ) : null;
