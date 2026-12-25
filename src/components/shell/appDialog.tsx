import * as React from "react";
import { AlertTriangle, Copy, Info } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Janelas de pergunta do próprio app, no lugar de alert, confirm e prompt do
 * navegador (que no app para Windows viram a caixa cinza do sistema).
 *   await appConfirm("Remover?")                       → true | false
 *   await appConfirm({ title, text, ok, danger: true }) → idem, com botão vermelho
 *   appAlert("Não deu.")                               → só avisa
 *   await appPrompt("Nome do mapa", "Atual")           → texto | null
 *   appCopy("Copie o link", url)                       → mostra o texto para copiar
 * Uma de cada vez: os pedidos seguintes esperam na fila. <AppDialogHost /> fica montado uma vez.
 */
type Opts = { title?: string; text?: string; ok?: string; cancel?: string; danger?: boolean; alt?: string };
type Req =
  | { kind: "confirm"; o: Opts; done: (v: boolean | "alt") => void }
  | { kind: "alert"; o: Opts; done: (v: boolean) => void }
  | { kind: "prompt"; o: Opts & { value?: string; placeholder?: string }; done: (v: string | null) => void }
  | { kind: "copy"; o: Opts & { value: string }; done: (v: boolean) => void };

const queue: Req[] = [];
let wake: (() => void) | null = null;
const push = (r: Req) => {
  queue.push(r);
  wake?.();
};
const opts = (m: string | Opts): Opts => (typeof m === "string" ? { title: m } : m);
// Palavras que pedem o botão vermelho, para quem chama só com a frase.
const DANGER = /\b(excluir|apagar|remover|tirar|descartar|sair|desfazer|limpar|deletar|delete|remove)\b/i;

/** Com `alt`, um terceiro botão (ao lado do principal) devolve "alt". */
export function appConfirm(m: string | Opts): Promise<boolean | "alt"> {
  const o = opts(m);
  return new Promise((done) => push({ kind: "confirm", o: { danger: DANGER.test(o.title || ""), ...o }, done }));
}
export function appAlert(m: string | Opts): Promise<boolean> {
  return new Promise((done) => push({ kind: "alert", o: opts(m), done }));
}
export function appPrompt(m: string | Opts, value = "", placeholder?: string): Promise<string | null> {
  return new Promise((done) => push({ kind: "prompt", o: { ...opts(m), value, placeholder }, done }));
}
export function appCopy(m: string | Opts, value: string): Promise<boolean> {
  return new Promise((done) => push({ kind: "copy", o: { ...opts(m), value }, done }));
}

export default function AppDialogHost() {
  const [cur, setCur] = React.useState<Req | null>(null);
  const [text, setText] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const busy = React.useRef(false);
  const next = React.useCallback(() => {
    if (busy.current) return;
    const r = queue.shift();
    if (!r) return;
    busy.current = true;
    setText(r.kind === "prompt" ? r.o.value || "" : "");
    setCur(r);
    setOpen(true);
  }, []);
  React.useEffect(() => {
    wake = next;
    next();
    return () => void (wake = null);
  }, [next]);
  const answered = React.useRef<Req | null>(null);
  const finish = (v: boolean | string | null | "alt") => {
    if (!cur || answered.current === cur) return; // Cancelar também fecha pelo onOpenChange
    answered.current = cur;
    (cur.done as (x: unknown) => void)(v);
    setOpen(false);
    // Espera a animação de saída antes de mostrar o próximo da fila.
    setTimeout(() => {
      busy.current = false;
      setCur(null);
      wake?.();
    }, 160);
  };
  const cancelValue = cur?.kind === "prompt" ? null : false;
  const o = cur?.o || {};
  const title = o.title || "";
  // Frase longa sem título próprio: vira o texto, com um título curto.
  const long = !o.text && title.length > 90;
  const heading = long ? (cur?.kind === "alert" ? "Aviso" : "Confirmar") : title;
  const body = long ? title : o.text;
  const Icon = cur?.kind === "alert" ? Info : o.danger ? AlertTriangle : null;
  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && finish(cancelValue)}>
      <AlertDialogContent className="tw sm:max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            finish(cur?.kind === "prompt" ? text : true);
          }}
          className="flex flex-col gap-4"
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-start gap-2 break-words">
              {Icon && <Icon className={cn("mt-0.5 size-5 shrink-0", o.danger ? "text-destructive" : "text-primary")} />}
              <span className="min-w-0">{heading}</span>
            </AlertDialogTitle>
            {body ? <AlertDialogDescription className="whitespace-pre-wrap break-words">{body}</AlertDialogDescription> : <AlertDialogDescription className="sr-only">{heading}</AlertDialogDescription>}
          </AlertDialogHeader>
          {cur?.kind === "prompt" && <Input autoFocus value={text} placeholder={o && "placeholder" in o ? (o as any).placeholder : undefined} aria-label={heading} onChange={(e) => setText(e.target.value)} />}
          {cur?.kind === "copy" && (
            <div className="flex gap-2">
              <Input readOnly autoFocus value={(o as any).value} aria-label={heading} onFocus={(e) => e.target.select()} />
              <button type="button" className={buttonVariants({ variant: "outline" })} onClick={() => navigator.clipboard?.writeText((o as any).value).catch(() => {})}>
                <Copy /> Copiar
              </button>
            </div>
          )}
          <AlertDialogFooter>
            {(cur?.kind === "confirm" || cur?.kind === "prompt") && <AlertDialogCancel type="button" onClick={() => finish(cancelValue)}>{o.cancel || "Cancelar"}</AlertDialogCancel>}
            {cur?.kind === "confirm" && o.alt && (
              <button type="button" className={buttonVariants({ variant: "outline" })} onClick={() => finish("alt")}>
                {o.alt}
              </button>
            )}
            <AlertDialogAction type="submit" autoFocus={cur?.kind !== "prompt" && cur?.kind !== "copy"} onClick={(e) => (e.preventDefault(), finish(cur?.kind === "prompt" ? text : true))} variant={o.danger ? "destructive" : "default"}>
              {o.ok || (cur?.kind === "confirm" ? (o.danger ? (/^\s*(remover|tirar)/i.test(title) ? "Remover" : /^\s*(excluir|apagar|deletar)/i.test(title) ? "Excluir" : "Confirmar") : "OK") : cur?.kind === "prompt" ? "Salvar" : "Entendi")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
