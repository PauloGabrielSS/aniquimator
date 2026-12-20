import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CloudOff, LoaderCircle, TriangleAlert } from "lucide-react";
import { getSaveStatus, subscribeSaveStatus } from "@local-db/engine";
import { useDown } from "@local-db/connection";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type Status = { state: string; savedAt: number | null; error: string | null };

const time = (ms: number | null) =>
  ms ? new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

/** Indicador discreto do auto-save (some alguns segundos depois de salvar). */
export default function SaveStatus() {
  const [status, setStatus] = React.useState<Status>(getSaveStatus());
  const down = useDown();
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => subscribeSaveStatus(setStatus), []);
  React.useEffect(() => {
    if (status.state === "idle") return;
    setVisible(true);
    if (status.state !== "saved") return;
    const t = window.setTimeout(() => setVisible(false), 2500);
    return () => window.clearTimeout(t);
  }, [status]);

  const config = {
    saving: { label: "Salvando", icon: LoaderCircle, tone: "text-muted-foreground", spin: true },
    saved: { label: "Salvo", icon: Check, tone: "text-primary", spin: false },
    error: { label: "Erro ao salvar", icon: TriangleAlert, tone: "text-destructive", spin: false },
    offline: { label: down === "net" ? "Guardado no aparelho" : "Aguardando servidor", icon: CloudOff, tone: "text-amber-600 dark:text-amber-400", spin: false },
  }[status.state as "saving" | "saved" | "error" | "offline"];

  const tip =
    status.state === "error"
      ? `Não foi possível salvar: ${status.error}`
      : status.state === "offline"
      ? `${down === "net" ? "Sem internet." : "Sem resposta do servidor (pode estar acordando)."} Suas alterações estão guardadas neste aparelho e serão enviadas sozinhas.`
      : status.savedAt
      ? `Salvo às ${time(status.savedAt)}`
      : "Salvando suas alterações";

  return (
    <AnimatePresence>
      {visible && config && (
        <motion.div
          key="save"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.126 }}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                data-slot="save-status"
                role="status"
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium",
                  config.tone
                )}
              >
                <config.icon className={cn("size-3.5", config.spin && "animate-spin")} />
                <span className="hidden sm:inline">{config.label}</span>
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-64">{tip}</TooltipContent>
          </Tooltip>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
