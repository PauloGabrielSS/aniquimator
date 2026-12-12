// Tela de entrada (modo nuvem): só quem estiver na lista do grupo entra.
// No modo local, mostra o app direto.

import React, { useEffect, useRef, useState } from "react";
import { Box, Paper, Typography, Alert, CircularProgress } from "@mui/material";
import { CLOUD, GOOGLE_CLIENT_ID } from "@local-db/config";
import { getSession, onSessionChange, loginWithGoogleCredential } from "@local-db/session";

const GSI_SRC = "https://accounts.google.com/gsi/client";
let gsiPromise = null;

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = GSI_SRC;
      s.async = true;
      s.defer = true;
      s.onload = resolve;
      s.onerror = () => {
        gsiPromise = null;
        reject(new Error("Não foi possível carregar o login do Google. Verifique a internet."));
      };
      document.head.appendChild(s);
    });
  }
  return gsiPromise;
}

function LoginScreen() {
  const buttonRef = useRef(null);
  const [error, setError] = useState(
    GOOGLE_CLIENT_ID ? null : "VITE_GOOGLE_CLIENT_ID não foi configurado no build do site."
  );
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonRef.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async ({ credential }) => {
            setError(null);
            setBusy(true);
            setSlow(false);
            const slowTimer = setTimeout(() => setSlow(true), 4000);
            try {
              await loginWithGoogleCredential(credential);
            } catch (e) {
              setError(
                e.status === 0
                  ? "O servidor não respondeu. Se ele estava dormindo, tente de novo em 1 minuto."
                  : e.message
              );
            } finally {
              clearTimeout(slowTimer);
              setBusy(false);
            }
          },
          auto_select: true,
          cancel_on_tap_outside: false,
        });
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: "outline",
          size: "large",
          text: "signin_with",
          locale: "pt-BR",
          shape: "pill",
        });
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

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
      <Paper elevation={3} sx={{ p: 4, maxWidth: 420, width: "100%", textAlign: "center" }}>
        <img src="/fultimatorlogo.webp" alt="" style={{ width: 96, marginBottom: 8 }} />
        <Typography variant="h4" gutterBottom>
          Aniquimator
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Entre com a sua conta Google. Só e-mails liberados para o grupo têm acesso.
        </Typography>

        <Box sx={{ display: "flex", justifyContent: "center", minHeight: 44, mb: 2 }}>
          {busy && <CircularProgress size={32} />}
          {/* Fica sempre montado: o Google desenha o botão dentro dele uma vez só. */}
          <div ref={buttonRef} style={{ display: busy ? "none" : "block" }} />
        </Box>

        {busy && slow && (
          <Alert severity="info" sx={{ textAlign: "left" }}>
            Acordando o servidor… no plano gratuito isso pode levar até 1 minuto.
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ textAlign: "left" }}>
            {error}
          </Alert>
        )}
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
