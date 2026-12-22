import * as React from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { a11y } from "@/lib/a11y";

/**
 * "Confirmar antes de ações importantes" (Configurações > acessibilidade).
 * `await confirmAction({ title, text })` devolve true na hora quando a opção está desligada;
 * ligada, mostra a pergunta e espera a resposta. <ConfirmHost /> fica montado uma vez no app.
 */
interface Ask {
  title: string;
  text?: string;
  ok?: string;
}
let show: ((ask: Ask, done: (v: boolean) => void) => void) | null = null;

export function confirmAction(ask: Ask): Promise<boolean> {
  if (!a11y("confirm") || !show) return Promise.resolve(true);
  return new Promise((resolve) => show!(ask, resolve));
}

/** Atalho para quem só precisa saber se segue: `guard(ask, () => fazer())`. */
export const guard = (ask: Ask, run: () => void) => void confirmAction(ask).then((ok) => ok && run());

export default function ConfirmHost() {
  const [cur, setCur] = React.useState<{ ask: Ask; done: (v: boolean) => void } | null>(null);
  React.useEffect(() => {
    show = (ask, done) => setCur((old) => (old?.done(false), { ask, done }));
    return () => void (show = null);
  }, []);
  const close = (v: boolean) => {
    cur?.done(v);
    setCur(null);
  };
  return (
    <AlertDialog open={!!cur} onOpenChange={(o) => !o && close(false)}>
      <AlertDialogContent className="tw">
        <AlertDialogHeader>
          <AlertDialogTitle>{cur?.ask.title}</AlertDialogTitle>
          <AlertDialogDescription>{cur?.ask.text || "Você ligou a confirmação de ações importantes nas Configurações."}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => close(false)}>Cancelar</AlertDialogCancel>
          <AlertDialogAction autoFocus onClick={() => close(true)}>{cur?.ask.ok || "Confirmar"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Gastar Pontos de Fabula: pergunta antes, se a pessoa pediu confirmação. */
export const askFabula = (run: () => void, why = "") =>
  guard({ title: "Gastar 1 Ponto de Fabula?", text: why || undefined, ok: "Gastar" }, run);
