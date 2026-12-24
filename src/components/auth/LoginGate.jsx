// Tela de entrada (modo nuvem). Cada pessoa entra com a própria conta:
// Google, Discord ou e-mail e senha (Neon Auth).
// No modo local, mostra o app direto.

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Alert,
  Button,
  TextField,
  Divider,
  CircularProgress,
  Link,
  Stack,
} from "@mui/material";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { Google } from "@mui/icons-material";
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
    <Box sx={{ mb: 2 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Contas salvas neste aparelho
      </Typography>
      <Stack spacing={1}>
        {list.map((a) => (
          <Button
            key={a.uid}
            variant="outlined"
            onClick={() => enterSaved(a.uid, false)}
            sx={{ justifyContent: "flex-start", textTransform: "none", gap: 1.5, py: 1 }}
          >
            {a.picture ? (
              <img src={a.picture} alt="" style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0 }} />
            ) : (
              <Box component="span" sx={{ width: 28, height: 28, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "action.selected", fontSize: 12, fontWeight: 600, flexShrink: 0 }}>
                {initials(a.name || a.email)}
              </Box>
            )}
            <Box component="span" sx={{ minWidth: 0, textAlign: "left" }}>
              <Box component="span" sx={{ display: "block", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {a.name || a.email}
              </Box>
              {a.email && a.name && (
                <Box component="span" sx={{ display: "block", fontSize: 12, color: "text.secondary", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {a.email}
                </Box>
              )}
            </Box>
          </Button>
        ))}
      </Stack>
      <Divider sx={{ mt: 2 }}>ou entre com outra conta</Divider>
    </Box>
  );
}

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

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 2,
        bgcolor: "background.default",
      }}
    >
      <Paper elevation={3} sx={{ p: 4, maxWidth: 420, width: "100%" }}>
        <Box sx={{ textAlign: "center", mb: 2 }}>
          <img src="/aniquimator-emblem.svg" alt="" style={{ width: 72 }} />
          <Typography variant="h4">Aniquimator</Typography>
          <Typography variant="body2" color="text.secondary">
            {mode === "signup"
              ? "Crie sua conta"
              : mode === "verify"
              ? "Confirme seu e-mail"
              : "Entre com a sua conta"}
          </Typography>
        </Box>
        {invited && mode !== "verify" && (
          <Alert severity="info" sx={{ mb: 2, textAlign: "left" }}>
            Você recebeu um convite para uma mesa. Entre ou crie a sua conta (é grátis): depois disso, o convite abre sozinho.
          </Alert>
        )}

        {busy && (
          <Box sx={{ display: "flex", justifyContent: "center", my: 2 }}>
            <CircularProgress size={32} />
          </Box>
        )}
        {busy && slow && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Acordando o servidor… no plano gratuito isso pode levar até 1 minuto.
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {info && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {info}
          </Alert>
        )}

        {!busy && mode === "signin" && <SavedAccounts />}

        {!busy && mode !== "verify" && (
          <>
            <Button fullWidth variant="outlined" size="large" startIcon={desktop && DISCORD_LOGIN ? <><Google /><DiscordIcon className="ml-1.5 size-[22px]" /></> : <Google />} onClick={() => signInWith("google")}>
              {!desktop ? "Entrar com Google" : DISCORD_LOGIN ? "Entrar com Google ou Discord pelo navegador" : "Entrar com Google pelo navegador"}
            </Button>
            {DISCORD_LOGIN && !desktop && (
              <Button fullWidth variant="outlined" size="large" startIcon={<DiscordIcon className="size-[22px]" />} onClick={() => signInWith("discord")} sx={{ mt: 1 }}>
                Entrar com Discord
              </Button>
            )}
            <Divider sx={{ my: 2 }}>ou</Divider>
          </>
        )}

        {!busy && mode === "signin" && (
          <form onSubmit={signInWithEmail}>
            <Stack spacing={2}>
              <TextField label="E-mail" type="email" autoComplete="email" required fullWidth
                value={email} onChange={(e) => setEmail(e.target.value)} />
              <TextField label="Senha" type="password" autoComplete="current-password" required fullWidth
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button type="submit" variant="contained" size="large" fullWidth>
                Entrar
              </Button>
              <Typography variant="body2" align="center">
                Não tem conta?{" "}
                <Link component="button" type="button" onClick={() => switchMode("signup")}>
                  Criar conta
                </Link>
              </Typography>
            </Stack>
          </form>
        )}

        {!busy && mode === "signup" && (
          <form onSubmit={signUp}>
            <Stack spacing={2}>
              <TextField label="Seu nome" autoComplete="name" fullWidth
                value={name} onChange={(e) => setName(e.target.value)} />
              <TextField label="E-mail" type="email" autoComplete="email" required fullWidth
                value={email} onChange={(e) => setEmail(e.target.value)} />
              <TextField label="Senha (mínimo 8 caracteres)" type="password" autoComplete="new-password"
                required fullWidth value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button type="submit" variant="contained" size="large" fullWidth>
                Criar conta
              </Button>
              <Typography variant="body2" align="center">
                Já tem conta?{" "}
                <Link component="button" type="button" onClick={() => switchMode("signin")}>
                  Entrar
                </Link>
              </Typography>
            </Stack>
          </form>
        )}

        {!busy && mode === "verify" && (
          <form onSubmit={verify}>
            <Stack spacing={2}>
              <TextField label="Código recebido por e-mail" inputMode="numeric" autoComplete="one-time-code"
                required fullWidth value={otp} onChange={(e) => setOtp(e.target.value)} />
              <Button type="submit" variant="contained" size="large" fullWidth>
                Confirmar
              </Button>
              <Typography variant="body2" align="center">
                <Link component="button" type="button" onClick={resendCode}>
                  Reenviar código
                </Link>
                {" · "}
                <Link component="button" type="button" onClick={() => switchMode("signin")}>
                  Voltar
                </Link>
              </Typography>
              <Typography variant="caption" color="text.secondary" align="center">
                Não chegou? Veja a caixa de spam. O remetente é auth@mail.myneon.app.
              </Typography>
            </Stack>
          </form>
        )}

        <Typography variant="caption" color="text.secondary" display="block" align="center" sx={{ mt: 3 }}>
          Cada pessoa entra com a própria conta e só altera as próprias fichas.
        </Typography>

        {mode !== "verify" && (
          <>
            <Divider sx={{ my: 2 }}>ou</Divider>
            <Button fullWidth variant="text" size="large" onClick={() => setGuestMode(true)}>
              Usar sem conta
            </Button>
            <Alert severity="warning" variant="outlined" sx={{ mt: 1, textAlign: "left" }}>
              Sem conta, as fichas ficam <b>só {desktop ? "neste aplicativo" : "neste navegador"}</b>. Limpar os dados{desktop ? "" : " do navegador,\n              usar aba anônima"} ou trocar de aparelho pode <b>apagar tudo</b>, e mesas não ficam
              disponíveis. Exporte backups com frequência. Dá para criar uma conta depois e enviar
              as fichas para ela.
            </Alert>
          </>
        )}
      </Paper>
    </Box>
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
