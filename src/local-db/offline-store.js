// Cópias guardadas no aparelho para o modo nuvem funcionar sem internet
// (IndexedDB "aniquimator-offline", chave -> valor). Se o navegador não deixar
// guardar, tudo aqui vira "não tem cópia".

let opening = null;

function open() {
  opening ??= new Promise((ok, no) => {
    const req = indexedDB.open("aniquimator-offline", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
  return opening;
}

async function run(mode, fn) {
  try {
    const db = await open();
    return await new Promise((ok, no) => {
      const tx = db.transaction("kv", mode);
      const req = fn(tx.objectStore("kv"));
      tx.oncomplete = () => ok(req?.result);
      tx.onabort = tx.onerror = () => no(tx.error);
    });
  } catch (e) {
    console.warn("Cópia sem internet indisponível:", e);
    return undefined;
  }
}

export const getCopy = (key) => run("readonly", (s) => s.get(key));
export const putCopy = (key, value) => run("readwrite", (s) => s.put(value, key));
export const dropCopy = (key) => run("readwrite", (s) => s.delete(key));
/** Ao sair da conta: apaga as cópias de `prefix` (fichas, grupos). */
export const dropCopies = (prefix) => run("readwrite", (s) => s.delete(IDBKeyRange.bound(prefix, `${prefix}\uffff`)));
