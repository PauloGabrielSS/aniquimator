// Tela de entrada (modo nuvem). Cada pessoa entra com a própria conta:
// Google, Discord ou e-mail e senha (Neon Auth).
// No modo local, mostra o app direto.

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, ScrollText, Swords, UsersRound, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { Field } from "@/components/npc/forms/NpcBasicsForm";
import { API_URL, CLOUD, DISCORD_LOGIN, setGuestMode } from "@local-db/config";
import { inviteCode, keepInvite, takeInvite } from "@/lib/pendingInvite";
import { getSession, onSessionChange, loginWithDesktopCode, loginWithNeonToken } from "@local-db/session";
import { desktop } from "@/lib/desktop";
import { enterSaved, initials, useSavedAccounts } from "@/components/shell/SwitchAccountDialog";
import { getNeonAuth, getNeonToken, authErrorMessage, takeSocialError } from "@local-db/neon-auth";

/** Contas que já entraram neste aparelho: um toque e volta para ela, sem senha. */
function SavedAccounts() {
  const list = useSavedAccounts();
  if (!list.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs font-semibold text-muted-foreground">Contas salvas neste aparelho</p>
      {list.map((a) => (
        <button key={a.uid} type="button" onClick={() => enterSaved(a.uid, false)} className="flex min-h-12 w-full items-center gap-3 rounded-xl border bg-card px-3 py-2 text-left transition-colors hover:bg-accent">
          {a.picture ? (
            <img src={a.picture} alt="" className="size-8 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">{initials(a.name || a.email)}</span>
          )}
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{a.name || a.email}</span>
            {a.email && a.name && <span className="block truncate text-xs text-muted-foreground">{a.email}</span>}
          </span>
        </button>
      ))}
      <Or>ou entre com outra conta</Or>
    </div>
  );
}

const GoogleIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.66 4.1-5.5 4.1-3.3 0-6-2.74-6-6.1s2.7-6.1 6-6.1c1.88 0 3.14.8 3.86 1.49l2.63-2.54C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.54 0 9.2-3.9 9.2-9.38 0-.63-.07-1.11-.16-1.6H12z" />
  </svg>
);

const Or = ({ children = "ou" }) => (
  <div className="my-1 flex items-center gap-3 text-xs text-muted-foreground">
    <span className="h-px flex-1 bg-border" />
    {children}
    <span className="h-px flex-1 bg-border" />
  </div>
);

function Note({ kind = "info", children }) {
  const Icon = { info: Info, error: XCircle, success: CheckCircle2, warning: AlertTriangle }[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={cn("flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm", kind === "error" && "border-destructive/30 bg-destructive/10 text-destructive", kind === "success" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200", kind === "info" && "border-sky-500/30 bg-sky-500/10 text-sky-900 dark:text-sky-100", kind === "warning" && "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-100")}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const linkCls = "font-semibold text-primary underline-offset-4 hover:underline";

function LoginScreen() {
  const invited = !!inviteCode();
  const [mode, setMode] = useState("signin"); // signin | signup | verify
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(true); // começa verificando se já há login
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Troca o login do Neon por uma sessão do Aniquimator.
  const enterApp = useCallback(async () => {
    const token = await getNeonToken();
    if (!token) return false;
    const slowTimer = setTimeout(() => mounted.current && setSlow(true), 4000);
    // No plano gratuito a API dorme quando fica parada; acordar leva até ~1 min.
    // Enquanto ela não responde (status 0 ou 502/503 do Render), tenta de novo.
    const deadline = Date.now() + 120000;
    try {
      for (;;) {
        try {
          await loginWithNeonToken(token);
          return true;
        } catch (e) {
          const waking = e.status === 0 || e.status === 502 || e.status === 503 || e.status === 504;
          if (waking && Date.now() < deadline) {
            if (mounted.current) setSlow(true);
            await new Promise((r) => setTimeout(r, 4000));
            continue;
          }
          throw e;
        }
      }
    } catch (e) {
      if (e.status === 403 || e.status === 401) {
        // E-mail não liberado: sai do Neon para poder tentar outra conta.
        try {
          await getNeonAuth().signOut();
        } catch (_) {
          /* ignora */
        }
      }
      if (e.status === 0) {
        throw new Error("O servidor não respondeu depois de 2 minutos. Verifique sua internet e tente de novo.");
      }
      throw e;
    } finally {
      clearTimeout(slowTimer);
      if (mounted.current) setSlow(false);
    }
  }, []);

  // Ao abrir (inclusive na volta do Google ou do Discord): se já houver login no Neon, entra.
  useEffect(() => {
    const failed = takeSocialError();
    if (failed) setError(failed);
    enterApp()
      .catch((e) => mounted.current && setError(e.message))
      .finally(() => mounted.current && setBusy(false));
  }, [enterApp]);

  const run = async (fn) => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      if (mounted.current) setError(e.status !== undefined ? e.message : authErrorMessage(e));
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  // No app de computador: o navegador confirmou o login e devolveu um código.
  useEffect(
    () =>
      desktop?.onLogin((done) => {
        setError(null);
        setInfo(null);
        setBusy(true);
        loginWithDesktopCode(done)
          .catch((e) => mounted.current && setError(e.message))
          .finally(() => mounted.current && setBusy(false));
      }),
    []
  );

  const signInWith = (provider) =>
    run(async () => {
      if (desktop) {
        await desktop.login();
        setInfo("Abrimos o seu navegador. Entre por lá e confirme para voltar ao aplicativo.");
        return;
      }
      // O navegador vai para o Google ou o Discord e volta para esta mesma página.
      await getNeonAuth().signIn.social({ provider, callbackURL: window.location.href, errorCallbackURL: window.location.href });
    });

  const signInWithEmail = (e) => {
    e.preventDefault();
    run(async () => {
      try {
        await getNeonAuth().signIn.email({ email: email.trim(), password });
      } catch (err) {
        if (/not.?verified/i.test(`${err?.code} ${err?.message}`)) {
          setMode("verify");
          setInfo(`Enviamos um código de confirmação para ${email.trim()}.`);
          return;
        }
        throw err;
      }
      if (!(await enterApp())) throw new Error("Não foi possível entrar. Tente de novo.");
    });
  };

  const signUp = (e) => {
    e.preventDefault();
    run(async () => {
      if (password.length < 8) throw new Error("A senha precisa ter pelo menos 8 caracteres.");
      await getNeonAuth().signUp.email({
        name: name.trim() || email.trim().split("@")[0],
        email: email.trim(),
        password,
      });
      setMode("verify");
      setInfo(`Conta criada! Enviamos um código de confirmação para ${email.trim()}.`);
    });
  };

  const verify = (e) => {
    e.preventDefault();
    run(async () => {
      await getNeonAuth().emailOtp.verifyEmail({ email: email.trim(), otp: otp.trim() });
      if (await enterApp()) return;
      // Se o Neon não iniciou a sessão sozinho, entra com a senha digitada.
      await getNeonAuth().signIn.email({ email: email.trim(), password });
      if (!(await enterApp())) throw new Error("E-mail confirmado. Agora clique em Entrar.");
    });
  };

  const resendCode = () =>
    run(async () => {
      await getNeonAuth().emailOtp.sendVerificationOtp({ email: email.trim(), type: "email-verification" });
      setInfo(`Enviamos um novo código para ${email.trim()}.`);
    });

  const switchMode = (next) => {
    setMode(next);
    setError(null);
    setInfo(null);
  };

  const [guestInfo, setGuestInfo] = useState(false);
  return (
    <div className="tw grid min-h-dvh w-full place-items-center bg-background p-4 sm:p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border bg-card shadow-[0_24px_60px_-30px_rgb(0_0_0/0.35)] lg:grid-cols-[1fr_1.05fr]">
        {/* Apresentação (só em tela larga) */}
        <aside className="relative hidden flex-col justify-between gap-8 overflow-hidden bg-primary p-8 text-primary-foreground lg:flex">
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-32 -left-16 size-80 rounded-full bg-black/10" aria-hidden="true" />
          <div className="relative flex items-center gap-3">
            <img src="/aniquimator-emblem.svg" alt="" className="size-12" />
            <span className="text-xl font-bold tracking-tight">Aniquimator</span>
          </div>
          <div className="relative flex flex-col gap-4">
            <h1 className="m-0 text-3xl font-bold leading-tight tracking-tight">Sua mesa de Fabula Ultima, toda num lugar só.</h1>
            <ul className="m-0 flex list-none flex-col gap-3 p-0 text-sm text-primary-foreground/90">
              <li className="flex items-start gap-2.5"><ScrollText className="mt-0.5 size-4 shrink-0" /> Fichas que fazem as contas por você.</li>
              <li className="flex items-start gap-2.5"><UsersRound className="mt-0.5 size-4 shrink-0" /> Mesas com chat, diário e o mestre vendo tudo.</li>
              <li className="flex items-start gap-2.5"><Swords className="mt-0.5 size-4 shrink-0" /> Combates ao vivo, com turnos, relógios e dados.</li>
            </ul>
          </div>
          <p className="relative m-0 text-xs text-primary-foreground/70">Ferramenta de fãs, não oficial. Fabula Ultima © Need Games.</p>
        </aside>

        {/* Formulário */}
        <main className="flex flex-col gap-4 p-6 sm:p-8">
          <header className="flex flex-col items-center gap-1 text-center lg:items-start lg:text-left">
            <img src="/aniquimator-emblem.svg" alt="" className="mb-1 size-14 lg:hidden" />
            <h2 className="m-0 text-2xl font-bold tracking-tight">{mode === "signup" ? "Criar conta" : mode === "verify" ? "Confirme seu e-mail" : "Entrar"}</h2>
            <p className="m-0 text-sm text-muted-foreground">{mode === "signup" ? "É grátis. Leva um minuto." : mode === "verify" ? "Digite o código que enviamos." : "Bem-vindo de volta à mesa."}</p>
          </header>

          {invited && mode !== "verify" && <Note>Você recebeu um convite para uma mesa. Entre ou crie a sua conta (é grátis): depois disso, o convite abre sozinho.</Note>}
          {busy && (
            <div className="flex items-center justify-center gap-2 py-2 text-sm text-muted-foreground"><Loader2 className="size-5 animate-spin" /> Entrando…</div>
          )}
          {busy && slow && <Note>Acordando o servidor… no plano gratuito isso pode levar até 1 minuto.</Note>}
          {error && <Note kind="error">{error}</Note>}
          {info && <Note kind="success">{info}</Note>}

          {!busy && mode === "signin" && <SavedAccounts />}

          {!busy && mode !== "verify" && (
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="lg" className="w-full" onClick={() => signInWith("google")}>
                <GoogleIcon className="size-5" />
                {desktop && DISCORD_LOGIN && <DiscordIcon className="size-5" />}
                {!desktop ? "Entrar com Google" : DISCORD_LOGIN ? "Google ou Discord pelo navegador" : "Entrar com Google pelo navegador"}
              </Button>
              {DISCORD_LOGIN && !desktop && (
                <Button variant="outline" size="lg" className="w-full" onClick={() => signInWith("discord")}>
                  <DiscordIcon className="size-5" /> Entrar com Discord
                </Button>
              )}
              <Or />
            </div>
          )}

          {!busy && mode === "signin" && (
            <form onSubmit={signInWithEmail} className="flex flex-col gap-3">
              <Field label="E-mail"><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" /></Field>
              <Field label="Senha"><Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
              <Button type="submit" size="lg" className="w-full">Entrar</Button>
              <p className="m-0 text-center text-sm text-muted-foreground">Não tem conta? <button type="button" className={linkCls} onClick={() => switchMode("signup")}>Criar conta</button></p>
            </form>
          )}

          {!busy && mode === "signup" && (
            <form onSubmit={signUp} className="flex flex-col gap-3">
              <Field label="Seu nome"><Input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Como a mesa vai te chamar" /></Field>
              <Field label="E-mail"><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" /></Field>
              <Field label="Senha" hint="Mínimo de 8 caracteres."><Input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
              <Button type="submit" size="lg" className="w-full">Criar conta</Button>
              <p className="m-0 text-center text-sm text-muted-foreground">Já tem conta? <button type="button" className={linkCls} onClick={() => switchMode("signin")}>Entrar</button></p>
            </form>
          )}

          {!busy && mode === "verify" && (
            <form onSubmit={verify} className="flex flex-col gap-3">
              <Field label="Código recebido por e-mail" hint="Não chegou? Veja a caixa de spam. O remetente é auth@mail.myneon.app.">
                <Input inputMode="numeric" autoComplete="one-time-code" required value={otp} onChange={(e) => setOtp(e.target.value)} className="text-center text-lg tracking-[0.3em]" />
              </Field>
              <Button type="submit" size="lg" className="w-full">Confirmar</Button>
              <p className="m-0 text-center text-sm text-muted-foreground">
                <button type="button" className={linkCls} onClick={resendCode}>Reenviar código</button> · <button type="button" className={linkCls} onClick={() => switchMode("signin")}>Voltar</button>
              </p>
            </form>
          )}

          {mode !== "verify" && (
            <div className="mt-1 flex flex-col gap-2 border-t pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button variant="ghost" onClick={() => setGuestMode(true)}>Usar sem conta</Button>
                <button type="button" className="text-xs text-muted-foreground underline-offset-4 hover:underline" aria-expanded={guestInfo} onClick={() => setGuestInfo((v) => !v)}>
                  O que muda sem conta?
                </button>
              </div>
              {guestInfo && (
                <Note kind="warning">
                  As fichas ficam <b>só {desktop ? "neste aplicativo" : "neste navegador"}</b>. Limpar os dados{desktop ? "" : " do navegador, usar aba anônima"} ou trocar de aparelho pode <b>apagar tudo</b>, e mesas não ficam disponíveis. Exporte backups com frequência; dá para criar uma conta depois e enviar as fichas para ela.
                </Note>
              )}
              <p className="m-0 text-center text-xs text-muted-foreground lg:text-left">Cada pessoa entra com a própria conta e só altera as próprias fichas.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function LoginGate({ children }) {
  const [session, setSession] = useState(getSession());
  useEffect(() => onSessionChange(setSession), []);
  // Acorda a API assim que o app abre (no plano gratuito ela dorme quando parada).
  useEffect(() => {
    if (CLOUD && API_URL) fetch(`${API_URL}/health`, { cache: "no-store" }).catch(() => {});
  }, []);
  // Convite aberto antes do login: guarda e, com o login feito, volta para ele.
  useEffect(() => {
    if (!CLOUD) return;
    if (!session) return keepInvite();
    const code = takeInvite();
    if (code && inviteCode() !== code) window.location.hash = `#/join/${code}`;
  }, [session]);
  if (!CLOUD || session) return children;
  return <LoginScreen />;
}
