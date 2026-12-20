// Cliente do Neon Auth (login com Google, Discord ou e-mail e senha).
import { createAuthClient } from "@neon/neon-js/auth";
import { NEON_AUTH_URL } from "./config";

let client = null;

export function getNeonAuth() {
  if (!NEON_AUTH_URL) throw new Error("VITE_NEON_AUTH_URL não foi configurado no build do site.");
  if (!client) client = createAuthClient(NEON_AUTH_URL);
  return client;
}

// Token (JWT) da sessão atual no Neon Auth, ou null.
export async function getNeonToken() {
  const res = await getNeonAuth().getSession();
  return res?.data?.session?.token || null;
}

const SOCIAL_ERRORS = {
  account_not_linked: "Já existe uma conta com esse e-mail, e o Discord não o informou como confirmado. Confirme o e-mail no Discord ou entre do jeito que você já usava.",
  unable_to_link_account: "Não foi possível juntar com a conta que já usa esse e-mail. Entre do jeito que você já usava.",
  email_not_found: "Essa conta não tem um e-mail. Adicione um e-mail a ela e tente de novo.",
  email_not_verified: "Confirme o e-mail dessa conta e tente de novo.",
  access_denied: "O login foi cancelado.",
};

// Erro na volta do Google ou do Discord (?error=...). Tira do endereço para não repetir.
export function takeSocialError() {
  const url = new URL(window.location.href);
  const code = url.searchParams.get("error");
  if (!code) return null;
  url.searchParams.delete("error");
  url.searchParams.delete("error_description");
  window.history.replaceState(window.history.state, "", url);
  return SOCIAL_ERRORS[code] || "Não foi possível entrar. Tente de novo.";
}

// Mensagens em português para os erros mais comuns.
export function authErrorMessage(error) {
  const code = String(error?.code || error?.error?.code || "").toLowerCase();
  const msg = String(error?.message || error?.error?.message || "");
  if (code.includes("invalid_credentials") || /invalid (email|password)/i.test(msg)) return "E-mail ou senha incorretos.";
  if (code.includes("user_already_exists") || /already exists/i.test(msg)) return "Já existe uma conta com esse e-mail. Use \"Entrar\".";
  if (code.includes("email_not_verified") || /not verified/i.test(msg)) return "E-mail ainda não confirmado. Enviamos um código para você.";
  if (code.includes("password_too_short") || /too short/i.test(msg)) return "A senha precisa ter pelo menos 8 caracteres.";
  if (code.includes("invalid_otp") || /otp/i.test(msg)) return "Código inválido ou expirado.";
  if (code.includes("too_many") || /too many/i.test(msg)) return "Muitas tentativas. Espere um pouco e tente de novo.";
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(msg)) return "Sem conexão. Para entrar é preciso internet; sem conta, dá para usar agora mesmo.";
  return msg || "Não foi possível entrar. Tente de novo.";
}
