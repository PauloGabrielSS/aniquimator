import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CloudOff, WifiOff, X } from "lucide-react";
import { CLOUD } from "@local-db/config";
import { useDown } from "@local-db/connection";
import { getSession } from "@local-db/session";
import { pendingCount, subscribeSaveStatus } from "@local-db/engine";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";

const changes = (n: number) => (n === 1 ? "1 mudança" : `${n} mudanças`);

const Line = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => (
  <li className="flex gap-2">
    {ok ? <Check className="mt-0.5 size-3.5 shrink-0 text-primary" /> : <X className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />}
    <span>{children}</span>
  </li>
);

/** Aviso enquanto não há internet ou o servidor não responde. Ao tocar, explica o que continua funcionando. */
export default function OfflineNotice() {
  const down = useDown();
  const [shown, setShown] = React.useState<string | null>(null);
  const [small, setSmall] = React.useState(false);
  const waiting = React.useSyncExternalStore(subscribeSaveStatus, pendingCount);

  // Uma falha solta do servidor não merece aviso; a falta de internet aparece na hora.
  React.useEffect(() => {
    const t = window.setTimeout(() => setShown(down), down === "server" ? 3000 : 0);
    return () => window.clearTimeout(t);
  }, [down]);

  const before = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (before.current && !shown) {
      const n = pendingCount();
      toast(n ? `Conexão de volta. Enviando ${changes(n)}.` : "Conexão de volta.", "success");
      setSmall(false);
    }
    before.current = shown;
  }, [shown]);

  const net = shown === "net";
  const Icon = net ? WifiOff : CloudOff;
  const label = net ? "Sem internet" : "Servidor sem resposta";

  return (
    <div className="tw pointer-events-none fixed inset-x-0 top-[62px] z-[1090] flex justify-center px-3" role="status">
      <AnimatePresence>
        {shown && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="pointer-events-auto">
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-slot="offline-notice"
                  aria-label={`${label}. Saiba o que continua funcionando`}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border border-amber-500/50 bg-popover text-sm font-medium text-popover-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    small ? "size-9 justify-center" : "h-9 px-3.5"
                  )}
                >
                  <Icon className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  {!small && (
                    <span>
                      {label}
                      {waiting > 0 && <span className="text-muted-foreground"> · {changes(waiting)} para enviar</span>}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent className="tw flex w-80 max-w-[calc(100vw-24px)] flex-col gap-3 text-sm">
                <p className="m-0 font-semibold">{label}</p>
                {!CLOUD ? (
                  <p className="m-0 text-muted-foreground">Você usa o site sem conta: suas fichas, NPCs e combates ficam neste aparelho e funcionam normalmente.</p>
                ) : !getSession() ? (
                  <p className="m-0 text-muted-foreground">Para entrar na conta é preciso conexão. Dá para usar o site sem conta agora mesmo.</p>
                ) : (
                  <>
                    {!net && <p className="m-0 text-muted-foreground">Ele pode estar acordando, o que leva até um minuto.</p>}
                    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                      <Line ok>Ver e editar suas fichas, NPCs e combates. Tudo fica guardado aqui e é enviado quando a conexão voltar.</Line>
                      <Line ok>Ver a lista, o diário e as classes dos grupos que você já abriu.</Line>
                      <Line ok={false}>Chat, Mesa, combate da mesa, ofertas, rolagens no Discord e mudanças no grupo.</Line>
                    </ul>
                    <p className="m-0 font-medium">
                      {waiting ? `${changes(waiting)} esperando para ${waiting === 1 ? "ser enviada" : "serem enviadas"}. Não saia da conta nem limpe os dados do navegador.` : "Nenhuma mudança esperando."}
                    </p>
                  </>
                )}
                <button type="button" className="self-start rounded text-xs font-medium text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setSmall((v) => !v)}>
                  {small ? "Mostrar o aviso inteiro" : "Diminuir o aviso"}
                </button>
              </PopoverContent>
            </Popover>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
