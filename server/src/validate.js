// Validação de entrada comum às rotas: nomes de coleção e id, documentos, textos, imagens e webhooks.
// Cada rota limpa os próprios campos; aqui ficam só as regras usadas em vários lugares.
import { httpError } from "./auth.js";
import { COLLECTIONS } from "./store.js";
import { LIMITS } from "./groups.js";

export const NAME_RE = /^[A-Za-z0-9_.-]{1,100}$/;

export function checkName(value, what) {
  if (!NAME_RE.test(value || "")) throw httpError(400, `${what} inválido.`);
  return value;
}

export function checkCollection(value) {
  checkName(value, "Coleção");
  if (!COLLECTIONS.includes(value)) throw httpError(400, "Coleção desconhecida.");
  return value;
}

export function cleanData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw httpError(400, "O documento precisa ser um objeto.");
  }
  const copy = { ...data };
  delete copy.id; // o id fica na URL
  return copy;
}

export function cleanText(value, max, what, required = false) {
  const text = String(value ?? "").trim();
  if (required && !text) throw httpError(400, `Informe ${what}.`);
  if (text.length > max) throw httpError(400, `${what} pode ter até ${max} caracteres.`);
  return text;
}

export function cleanImage(value) {
  if (value == null || value === "") return null;
  const v = String(value);
  const isData = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v);
  const isUrl = /^https:\/\/[^\s"'<>]{4,2000}$/.test(v);
  if (!isData && !isUrl) throw httpError(400, "Imagem inválida.");
  if (v.length > LIMITS.image) throw httpError(400, "Imagem grande demais (até ~450 KB).");
  return v;
}

// Só aceita webhooks do próprio Discord (evita usar a API para chamar outros sites).
export function cleanWebhook(value) {
  if (value == null || value === "") return null;
  const v = String(value).trim();
  if (!/^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(v)) {
    throw httpError(400, "Cole o link de webhook do canal do Discord (https://discord.com/api/webhooks/...).");
  }
  return v;
}
