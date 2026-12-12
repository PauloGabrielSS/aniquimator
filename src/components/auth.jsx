import { Alert } from "@mui/material";

// Antes era o botão de login do Firebase. Agora o login acontece na tela de
// entrada (LoginGate), então este aviso só aparece se a sessão cair.
export function SignIn() {
  return (
    <Alert severity="info">
      Sua sessão terminou. Recarregue a página para entrar de novo com o Google.
    </Alert>
  );
}
