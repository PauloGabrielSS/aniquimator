// Fichas e NPCs vindos de arquivos: escolhidos em "Importar", arrastados para a janela
// ou abertos com dois cliques num .aniq (app para Windows). Aceita vários de uma vez,
// listas dentro de um JSON e o .zip de "Exportar todos".
import { addDoc, collection } from "@local-db/firestore";
import { firestore } from "@/firebase";
import { getCurrentUser } from "@local-db/auth";
import { validateCharacter, validateNpc } from "@/utility/validateJson";
import { fixNpc } from "@/libs/npcShape";
import { toast } from "@/components/shell/toast";
import { newPlayer } from "@/libs/newPlayer";

/** Extensões aceitas: .aniq (do app) e .json (do site). */
export const SHEET_FILE = /\.(aniq|json)$/i;
/** Também o .zip de "Exportar todos". */
export const IMPORT_FILE = /\.(aniq|json|zip)$/i;
export const IMPORT_ACCEPT = ".json,.aniq,.zip,application/json,application/zip";
const MAX_FILE = 5_000_000;
const MAX_ZIP = 30_000_000;

/** Nome do arquivo exportado: no app, .aniq (abre com dois cliques); no navegador, .json. */
export const sheetFileName = (name) => `${name}.${typeof window !== "undefined" && window.aniqDesktop?.takeFile ? "aniq" : "json"}`;

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);

/**
 * Fichas antigas ou exportadas por versões anteriores podem não ter campos que o modelo
 * atual tem (ex.: `modifiers: {}`). Completa com os valores da ficha em branco, sem mudar
 * nada do que já veio, para a ficha não ser recusada à toa.
 */
function completeSheet(data) {
  const looksPc = data.dataType === "pc" || (data.dataType !== "npc" && Array.isArray(data.classes) && isObj(data.attributes) && isObj(data.info));
  if (!looksPc) return data;
  const base = newPlayer({ uid: "", name: data.name || "-" });
  const out = { ...base, ...data };
  for (const k of ["info", "modifiers", "attributes", "stats", "statuses"]) {
    if (isObj(base[k])) out[k] = { ...base[k], ...(isObj(data[k]) ? data[k] : {}) };
  }
  for (const k of ["classes", "weapons", "armor", "notes"]) if (!Array.isArray(out[k])) out[k] = base[k] || [];
  return out;
}

/** Ficha (pc), NPC (npc) ou nada. Devolve [tipo, dados completos]. */
function classify(raw) {
  if (!isObj(raw)) return [null, raw];
  const data = completeSheet(raw);
  const pc = data.dataType === "pc" || (data.dataType !== "npc" && validateCharacter(data));
  if (pc) return [validateCharacter(data) ? "pc" : null, data];
  return validateNpc(raw) ? ["npc", fixNpc(raw)] : [null, raw];
}

async function save(data, kind, folder) {
  const user = getCurrentUser();
  if (!user) throw new Error("Entre na conta para importar.");
  const copy = { ...data };
  delete copy.id;
  copy.uid = user.uid;
  copy.published = false;
  if (folder !== undefined) copy.folder = folder || copy.folder || "";
  const ref = await addDoc(collection(firestore, kind === "pc" ? "player-personal" : "npc-personal"), copy);
  return { kind, id: ref.id, name: copy.name || (kind === "pc" ? "Personagem" : "NPC") };
}

/**
 * Cria a cópia de uma ficha ou NPC a partir do texto de um arquivo. Devolve { kind, id, name } ou
 * lança um erro com a mensagem para mostrar.
 */
export async function importSheet(text) {
  if (!getCurrentUser()) throw new Error("Entre na conta para importar.");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Este arquivo não é uma ficha do Aniquimator.");
  }
  const [kind, full] = classify(data);
  if (!kind) throw new Error("Este arquivo não é uma ficha de personagem nem um NPC válido.");
  return save(full, kind);
}

/** Abre os arquivos (o .zip vira os arquivos de dentro) em [{ name, text }]. */
async function readAll(files) {
  const out = [];
  const bad = [];
  for (const file of files) {
    const name = file.name || "arquivo";
    if (/\.zip$/i.test(name)) {
      if (file.size > MAX_ZIP) { bad.push(`${name} (grande demais)`); continue; }
      try {
        const { default: JSZip } = await import("jszip");
        const zip = await JSZip.loadAsync(file);
        const entries = Object.values(zip.files).filter((f) => !f.dir && SHEET_FILE.test(f.name) && !f.name.startsWith("__MACOSX/"));
        if (!entries.length) bad.push(`${name} (sem fichas dentro)`);
        for (const e of entries) out.push({ name: e.name.split("/").pop(), text: await e.async("string") });
      } catch {
        bad.push(name);
      }
    } else if (SHEET_FILE.test(name)) {
      if (file.size > MAX_FILE) { bad.push(`${name} (grande demais)`); continue; }
      out.push({ name, text: await file.text() });
    } else bad.push(name);
  }
  return { out, bad };
}

/**
 * Importa vários arquivos de uma vez. `only` = "pc" ou "npc" limita ao tipo da tela;
 * `folder` põe tudo na pasta aberta. Devolve { pcs, npcs, bad, other }.
 */
export async function importFiles(files, { only, folder } = {}) {
  const res = { pcs: [], npcs: [], bad: [], other: [] };
  if (!getCurrentUser()) {
    toast.error("Entre na conta para importar.");
    return res;
  }
  const { out, bad } = await readAll(Array.from(files || []));
  res.bad.push(...bad);
  for (const f of out) {
    let data;
    try {
      data = JSON.parse(f.text);
    } catch {
      res.bad.push(f.name);
      continue;
    }
    const list = Array.isArray(data) ? data : [data];
    let any = false;
    for (const raw of list) {
      const [kind, item] = classify(raw);
      if (!kind) continue;
      any = true;
      if (only && kind !== only) {
        res.other.push(item.name || f.name);
        continue;
      }
      try {
        const r = await save(item, kind, folder);
        (kind === "pc" ? res.pcs : res.npcs).push(r);
      } catch {
        res.bad.push(f.name);
      }
    }
    if (!any) res.bad.push(f.name);
  }
  return res;
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Aviso com o resumo do que entrou e do que ficou de fora. */
export function reportImport({ pcs, npcs, bad, other }, { only } = {}) {
  const parts = [];
  if (pcs.length) parts.push(plural(pcs.length, "ficha", "fichas"));
  if (npcs.length) parts.push(plural(npcs.length, "NPC", "NPCs"));
  const fem = pcs.length && !npcs.length; // "fichas importadas", "NPCs importados"
  const done = parts.length ? `${parts.join(" e ")} ${pcs.length + npcs.length === 1 ? (fem ? "importada" : "importado") : fem ? "importadas" : "importados"}` : "";
  const single = pcs.length + npcs.length === 1 ? (pcs[0] || npcs[0]).name : "";
  const notes = [];
  if (other.length) notes.push(`${plural(other.length, only === "pc" ? "NPC ficou" : "ficha ficou", only === "pc" ? "NPCs ficaram" : "fichas ficaram")} de fora (importe na tela de ${only === "pc" ? "NPCs" : "Personagens"})`);
  if (bad.length) notes.push(`não deu para ler: ${bad.slice(0, 4).join(", ")}${bad.length > 4 ? ` e mais ${bad.length - 4}` : ""}`);
  if (!done) return toast.error(notes.length ? notes.join("; ") : "Nenhuma ficha ou NPC nos arquivos.");
  const text = `${single ? `${single} ${fem ? "importada" : "importado"}` : done}${notes.length ? `. ${notes.join("; ")}.` : ""}`;
  (notes.length ? toast : toast.success)(text);
}
