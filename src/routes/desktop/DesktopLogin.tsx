import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { AppWindow, ArrowLeftRight, LogIn } from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { addAccount, getCurrentUser } from "@local-db/auth";
import { CLOUD, setGuestMode } from "@local-db/config";
import { desktopLoginCode } from "@local-db/session";

/** Aberta pelo app no navegador: confirma a conta e devolve o login ao app. */
export default function DesktopLogin() {
  const [params] = useSearchParams();
  const challenge = params.get("c") || "";
  const valid = /^[\w-]{43}$/.test(challenge);
  // O beta em Tauri (desktop-tauri/) tem o próprio protocolo, para ficar instalado junto com o app normal.
  const scheme = params.get("app") === "beta" ? "aniquimator-beta" : "aniquimator";
  const user = getCurrentUser() as { displayName?: string; email?: string } | null;
  const [state, setState] = React.useState<"ask" | "busy" | "sent">("ask");
  const [error, setError] = React.useState("");
  const confirm = async () => {
    setState("busy");
    setError("");
    try {
      const code = await desktopLoginCode(challenge);
      setState("sent");
      window.location.href = `${scheme}://login?code=${code}`;
    } catch (e) {
      setError((e as Error).message);
      setState("ask");
    }
  };
  return (
    <Layout>
      <div className="tw mx-auto mt-6 flex max-w-md flex-col items-center gap-3 rounded-2xl border bg-card p-6 text-center text-card-foreground">
        <span className="mx-auto grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground"><AppWindow className="size-6" /></span>
        {!valid ? (
          <>
            <h1 className="m-0 text-xl font-semibold">Link de login incompleto</h1>
            <p className="m-0 text-sm text-muted-foreground">Volte ao aplicativo e toque em entrar outra vez.</p>
          </>
        ) : !CLOUD ? (
          <>
            <h1 className="m-0 text-xl font-semibold">Entre na sua conta primeiro</h1>
            <p className="m-0 text-sm text-muted-foreground">Este navegador está usando o Aniquimator sem conta.</p>
            <Button onClick={() => setGuestMode(false)}><LogIn /> Entrar ou criar conta</Button>
          </>
        ) : state === "sent" ? (
          <>
            <h1 className="m-0 text-xl font-semibold">Pronto, volte ao aplicativo</h1>
            <p className="m-0 text-sm text-muted-foreground">Se o navegador perguntar, permita abrir o Aniquimator. Depois pode fechar esta aba.</p>
            <Button variant="outline" onClick={confirm}>O aplicativo não abriu, tentar de novo</Button>
          </>
        ) : (
          <>
            <h1 className="m-0 text-xl font-semibold">Entrar no aplicativo?</h1>
            <p className="m-0 text-sm text-muted-foreground">
              O Aniquimator deste computador vai usar a conta <b className="text-foreground">{user?.displayName}</b>
              {user?.email ? ` (${user.email})` : ""}. Confirme só se foi você que pediu para entrar.
            </p>
            {error && <p role="alert" className="m-0 text-sm text-destructive">{error}</p>}
            <Button className="w-full" disabled={state === "busy"} onClick={confirm}>{state === "busy" ? "Confirmando…" : "Entrar no aplicativo"}</Button>
            {/* A conta atual fica salva; depois de entrar com a outra, esta página volta sozinha. */}
            <Button variant="ghost" className="w-full" disabled={state === "busy"} onClick={() => addAccount()}><ArrowLeftRight /> Usar outra conta</Button>
          </>
        )}
      </div>
    </Layout>
  );
}
