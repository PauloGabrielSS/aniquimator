// Ficha ou NPC vindo de um arquivo: arrastado para a janela, ou aberto com
// dois cliques num .aniq (app para Windows). Mesmas regras de "Importar JSON".
import { addDoc, collection } from "@local-db/firestore";
import { firestore } from "@/firebase";
import { getCurrentUser } from "@local-db/auth";
import { validateCharacter, validateNpc } from "@/utility/validateJson";

/** Extensões aceitas: .aniq (do app) e .json (do site e do Fultimator). */
export const SHEET_FILE = /\.(aniq|json)$/i;

/** Nome do arquivo exportado: no app, .aniq (abre com dois cliques); no navegador, .json. */
export const sheetFileName = (name) => `${name}.${typeof window !== "undefined" && window.aniqDesktop?.takeFile ? "aniq" : "json"}`;

/**
 * Cria a cópia da ficha ou do NPC na conta. Devolve { kind, id, name } ou
 * lança um erro com a mensagem para mostrar.
 */
export async function importSheet(text) {
  const user = getCurrentUser();
  if (!user) throw new Error("Entre na conta para importar.");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Este arquivo não é uma ficha do Aniquimator.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Este arquivo não é uma ficha do Aniquimator.");
  const pc = data.dataType === "pc" || (data.dataType !== "npc" && validateCharacter(data));
  if (pc ? !validateCharacter(data) : !validateNpc(data)) throw new Error("Este arquivo não é uma ficha de personagem nem um NPC válido.");
  delete data.id;
  data.uid = user.uid;
  data.published = false;
  const ref = await addDoc(collection(firestore, pc ? "player-personal" : "npc-personal"), data);
  return { kind: pc ? "pc" : "npc", id: ref.id, name: data.name || (pc ? "Personagem" : "NPC") };
}
