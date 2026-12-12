// Tela de entrada (modo nuvem). Cada pessoa entra com a própria conta:
// Google ou e-mail e senha (Neon Auth). Só e-mails liberados acessam o app.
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
import { Google } from "@mui/icons-material";
import { CLOUD } from "@local-db/config";
import { getSession, onSessionChange, loginWithNeonToken } from "@local-db/session";
import { getNeonAuth, getNeonToken, authErrorMessage } from "@local-db/neon-auth";

function LoginScreen() {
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
    try {
      await loginWithNeonToken(token);
      return true;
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
        throw new Error("O servidor não respondeu. Se ele estava dormindo, tente de novo em 1 minuto.");
      }
      throw e;
    } finally {
      clearTimeout(slowTimer);
      if (mounted.current) setSlow(false);
    }
  }, []);

  // Ao abrir (inclusive na volta do Google): se já houver login no Neon, entra.
  useEffect(() => {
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

  const signInWithGoogle = () =>
    run(async () => {
      // O navegador vai para o Google e volta para esta mesma página.
      await getNeonAuth().signIn.social({ provider: "google", callbackURL: window.location.href });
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
          <img src="/fultimatorlogo.webp" alt="" style={{ width: 88 }} />
          <Typography variant="h4">Aniquimator</Typography>
          <Typography variant="body2" color="text.secondary">
            {mode === "signup"
              ? "Crie sua conta"
              : mode === "verify"
              ? "Confirme seu e-mail"
              : "Entre com a sua conta"}
          </Typography>
        </Box>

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

        {!busy && mode !== "verify" && (
          <>
            <Button fullWidth variant="outlined" size="large" startIcon={<Google />} onClick={signInWithGoogle}>
              Entrar com Google
            </Button>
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
          Só e-mails liberados pelo dono do Aniquimator conseguem entrar.
        </Typography>
      </Paper>
    </Box>
  );
}

export default function LoginGate({ children }) {
  const [session, setSession] = useState(getSession());
  useEffect(() => onSessionChange(setSession), []);
  if (!CLOUD || session) return children;
  return <LoginScreen />;
}
