// Backup em arquivo .sqlite, nos dois modos.
//
// Local: o arquivo é o próprio banco do navegador.
// Nuvem: o arquivo é montado com as SUAS fichas do servidor; ao importar,
//        as fichas do arquivo são enviadas para o servidor em seu nome.
//        Serve também para subir o que foi criado na versão local.

import initSqlJs from "sql.js";
import wasmUrl from "sql.js/dist/sql-wasm.wasm?url";
import { CLOUD } from "./config";
import * as local from "./engine-local";
import * as cloud from "./engine-cloud";

let sqlPromise = null;
const getSQL = () => {
  if (!sqlPromise) sqlPromise = initSqlJs({ locateFile: () => wasmUrl });
  return sqlPromise;
};

function downloadBytes(bytes, filename, type = "application/x-sqlite3") {
  const blob = new Blob([bytes], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function backupName() {
  return `aniquimator-backup-${new Date().toISOString().slice(0, 10)}.sqlite`;
}

async function docsToSqlite(docs) {
  const SQL = await getSQL();
  const db = new SQL.Database();
  db.run(`CREATE TABLE docs (
    collection TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL,
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
    PRIMARY KEY (collection, id))`);
  const now = Date.now();
  db.run("BEGIN");
  docs.forEach((d) =>
    db.run("INSERT INTO docs VALUES (?, ?, ?, ?, ?)", [
      d.collection,
      d.id,
      JSON.stringify(d.data),
      d.created_at || now,
      d.updated_at || now,
    ])
  );
  db.run("COMMIT");
  const bytes = db.export();
  db.close();
  return bytes;
}

async function sqliteToDocs(bytes) {
  const SQL = await getSQL();
  const db = new SQL.Database(new Uint8Array(bytes));
  try {
    const res = db.exec("SELECT collection, id, data FROM docs");
    const rows = res.length ? res[0].values : [];
    return rows.map(([collection, id, data]) => ({ collection, id, data: JSON.parse(data) }));
  } catch (e) {
    throw new Error("Este arquivo não é um backup do Aniquimator.");
  } finally {
    db.close();
  }
}

/** Monta o arquivo de backup (sem baixar). count = nº de fichas (só na nuvem); docs = os documentos dele. */
export async function buildBackup() {
  if (CLOUD) {
    const docs = await cloud.exportMine();
    return { bytes: await docsToSqlite(docs), count: docs.length, docs };
  }
  await local.flush();
  const bytes = await local.exportDatabase();
  return { bytes, count: null, docs: await sqliteToDocs(bytes) };
}

/** Baixa um .zip com as fichas no formato do Fultimator. Sem ficha, não baixa nada. */
export async function exportFultimator() {
  const { docs } = await buildBackup();
  const { buildFultimatorZip } = await import("@/lib/fultimator");
  const zip = await buildFultimatorZip(docs);
  if (zip.players || zip.npcs) downloadBytes(zip.bytes, `aniquimator-para-fultimator-${new Date().toISOString().slice(0, 10)}.zip`, "application/zip");
  return zip;
}

export async function exportBackup() {
  const { bytes, count } = await buildBackup();
  downloadBytes(bytes, backupName());
  return count;
}

// Junta o arquivo aos dados atuais. Retorna uma mensagem para mostrar.
export async function importBackup(bytes) {
  if (CLOUD) {
    const docs = await sqliteToDocs(bytes);
    const { imported, skipped } = await cloud.importDocs(docs);
    return skipped
      ? `${imported} ficha(s) enviada(s); ${skipped} ignorada(s) (pertencem a outra pessoa)`
      : `${imported} ficha(s) enviada(s) para a nuvem`;
  }
  const count = await local.mergeDatabase(bytes);
  return `${count} registro(s) mesclado(s)`;
}

// Só no modo local: troca tudo pelo arquivo.
export async function restoreBackup(bytes) {
  await local.importDatabase(bytes);
}

/* ---------- Fichas criadas sem conta → conta na nuvem ---------- */

const LOCAL_COLLECTIONS = ["player-personal", "npc-personal", "encounters", "rolls-prepared", "pc-folders", "gm-tools"];
const MIGRATION_KEY = "aniquimator.localUpload";

/** Quantas fichas existem no banco deste navegador (modo sem conta). */
export async function countLocalDocs() {
  let total = 0;
  for (const c of LOCAL_COLLECTIONS) {
    try {
      total += (await local.readCollection(c)).length;
    } catch {
      /* coleção vazia ou banco indisponível */
    }
  }
  return total;
}

/** "done" (já enviado), "dismissed" (não perguntar) ou null. */
export function localUploadState() {
  try {
    return localStorage.getItem(MIGRATION_KEY);
  } catch {
    return "dismissed";
  }
}
export function setLocalUploadState(v) {
  try {
    localStorage.setItem(MIGRATION_KEY, v);
  } catch {
    /* ignora */
  }
}

/** Envia para a conta (nuvem) tudo o que foi criado sem conta neste navegador. */
export async function uploadLocalData() {
  await local.flush();
  const docs = (await sqliteToDocs(await local.exportDatabase())).filter((d) =>
    LOCAL_COLLECTIONS.includes(d.collection)
  );
  const result = await cloud.importDocs(docs);
  setLocalUploadState("done");
  return result;
}
