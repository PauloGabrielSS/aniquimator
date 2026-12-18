// Excluir com volta: some na hora e o aviso traz um "Desfazer" por alguns segundos.
import { deleteDoc, getDoc, setDoc } from "@local-db/firestore";
import { toast } from "@/components/shell/toast";

const UNDO_MS = 7000;

/** Mostra "Excluído: X" com o botão Desfazer. `scope`: some junto com a tela que o criou. */
export const toastUndo = (label, undo, scope) => toast(`Excluído: ${label}`, "info", UNDO_MS, { action: { label: "Desfazer", run: undo }, scope });

const getIn = (o, path) => path.reduce((x, k) => x?.[k], o);
function setIn(o, [k, ...rest], value) {
  const copy = Array.isArray(o) ? [...o] : { ...o };
  copy[k] = rest.length ? setIn(copy[k], rest, value) : value;
  return copy;
}

/**
 * Tira o item `index` da lista em `path` (ex.: ["classes", 0, "skills"]) de uma
 * ficha aberta. `set` é o setState da ficha; `after` roda depois de tirar e de devolver.
 */
export function removeAt(set, path, index, label, after) {
  let gone;
  set((p) => {
    const list = getIn(p, path);
    if (!Array.isArray(list) || index >= list.length) return p;
    gone = { item: list[index] };
    return setIn(p, path, list.filter((_, i) => i !== index));
  });
  after?.();
  toastUndo(
    label || "item",
    () => {
      if (!gone) return;
      set((p) => {
        const list = getIn(p, path);
        // A lista pode não existir mais (ex.: a classe inteira saiu depois).
        if (!Array.isArray(list)) return path.length === 1 ? { ...p, [path[0]]: [gone.item] } : p;
        return setIn(p, path, [...list.slice(0, index), gone.item, ...list.slice(index)]);
      });
      after?.();
    },
    "sheet"
  );
}

/** Exclui documentos inteiros. `restore` ajusta os dados antes de devolver. */
export async function removeDocs(refs, label, { restore = (d) => d, onUndo } = {}) {
  const saved = [];
  for (const ref of [refs].flat()) {
    const snap = await getDoc(ref);
    const data = snap.data();
    if (data) saved.push([ref, data]);
    await deleteDoc(ref);
  }
  if (!saved.length) return;
  toastUndo(label, async () => {
    try {
      for (const [ref, data] of saved) await setDoc(ref, restore({ ...data }));
      await onUndo?.();
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível desfazer");
    }
  });
}
