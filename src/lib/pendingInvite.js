// Convite de mesa aberto por quem ainda não tem login: lembra o link para voltar
// a ele depois de entrar ou criar a conta (a confirmação por e-mail ou o login
// pelo navegador podem trazer a pessoa de volta em outra página).
const KEY = "aniq:pendingInvite";
const DAY = 86400000;
export const inviteCode = (hash = window.location.hash) => /^#\/join\/([A-Za-z0-9-]{4,20})/.exec(hash)?.[1] || null;

export function keepInvite(code = inviteCode()) {
  try {
    if (code) localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    /* só não lembra */
  }
}

/** O convite guardado (e esquece). Vale por um dia. */
export function takeInvite() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    localStorage.removeItem(KEY);
    return v && Date.now() - v.at < DAY ? v.code : null;
  } catch {
    return null;
  }
}
