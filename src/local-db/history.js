// Versões anteriores da ficha, guardadas pela API (só o dono vê).
import { CLOUD } from "./config";
import { api } from "./session";
import { settle } from "./engine-cloud";

export const HISTORY_AVAILABLE = CLOUD;
const path = (id) => `/api/history/${encodeURIComponent(id)}`;

/** { versions: [{ id, at, data }], more } da mais nova para a mais antiga. */
export const listVersions = (charId, before) => api("GET", `${path(charId)}${before ? `?before=${before}` : ""}`, undefined, { timeoutMs: 30000 });

/** Guarda a ficha como está agora, para dar para voltar de uma restauração. */
export async function keepVersion(charId) {
  await new Promise((r) => setTimeout(r, 50)); // deixa o salvamento automático entrar na fila
  await settle();
  return api("POST", path(charId), {}, { timeoutMs: 30000 });
}
