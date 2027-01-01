// Preferências do site guardadas na conta (modo nuvem): tema, paleta, fundo, animações, sons, tamanho do
// texto, acessibilidade e jeitos de ver listas. Cada aparelho continua lendo do localStorage como antes;
// este módulo copia as chaves da lista para a conta (/api/prefs) e traz de volta em outro aparelho.
//
// - Mudou aqui: grava a hora em `aniq:prefsAt` e envia ~1,5 s depois.
// - Ao abrir o site logado: se a conta tem uma versão mais nova, aplica e recarrega uma vez
//   (as telas leem essas chaves só ao carregar). Ao voltar para a aba, oferece aplicar.
// - Fica de fora o que é do aparelho: permissão de notificação, sessão, fila de gravações, abas abertas.
import { CLOUD } from "./config";
import { api, getSession, onSessionChange } from "./session";
import { toast } from "../components/shell/toast";

const EXACT = new Set([
  "aniq.mode",
  "aniq.palette",
  "aniq.customColor",
  "aniq.customBg",
  "aniq.style",
  "aniq.followGroupThemes",
  "aniq.followCharThemes",
  "aniq:motion",
  "aniq:sfx",
  "aniq:sfxVolume",
  "aniq:sfxUi",
  "aniq:textSize",
  "aniq.alerts",
  "aniq.compactSheet",
  "aniq.sheetVisual",
  "aniq.modernoAviso",
  "aniq.creationGuide",
  "aniq.miniStatus",
  "aniq.equipView",
  "aniq.inv.descClosed",
  "aniq.npcView",
  "aniq.tableEffects.view",
  "aniquimator.pcSort",
  // As quatro abaixo e customBg saíram das telas (01/2027); ficam aqui só para não apagar da conta o que já foi salvo.
  "aniq.fontTitle",
  "aniq.radius",
  "aniq.density",
  "aniq.cards",
  "aniq.fontBody",
  "aniq.color.hp",
  "aniq.color.mp",
  "aniq.color.ip",
  "aniq.sheetVisual",
  "aniq.combatLayout",
  "aniq.combatView",
  "aniq.combatDockCompact",
  "aniq.zonesView",
  "aniq.battleSheet",
  "aniq.battleSplit",
  "aniq.battleSheetBeside",
]);
const PREFIXES = ["aniq:a11y:", "aniq.battleNotes."];
export const isSyncedPref = (k) => typeof k === "string" && (EXACT.has(k) || PREFIXES.some((p) => k.startsWith(p)));

const AT_KEY = "aniq:prefsAt";
const RELOAD_KEY = "aniq:prefsReloaded";
const raw = { set: Storage.prototype.setItem, remove: Storage.prototype.removeItem, get: Storage.prototype.getItem };
let applying = false;
let timer = 0;

const localAt = () => Number(raw.get.call(localStorage, AT_KEY)) || 0;
const setLocalAt = (v) => raw.set.call(localStorage, AT_KEY, String(v));

function snapshot() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (isSyncedPref(k)) out[k] = raw.get.call(localStorage, k);
  }
  return out;
}

const signedIn = () => CLOUD && !!getSession();

async function push() {
  if (!signedIn()) return;
  try {
    const r = await api("PUT", "/api/prefs", { prefs: snapshot(), at: localAt() });
    if (r && r.saved === false && r.at > localAt()) offer(r);
  } catch {
    /* tenta de novo na próxima mudança ou ao abrir */
  }
}
function schedule() {
  window.clearTimeout(timer);
  timer = window.setTimeout(push, 1500);
}

/** Diferenças entre a versão da conta e a deste aparelho. */
function diff(prefs) {
  const local = snapshot();
  const keys = new Set([...Object.keys(local), ...Object.keys(prefs)]);
  return [...keys].filter((k) => isSyncedPref(k) && (local[k] ?? null) !== (prefs[k] ?? null));
}

function apply({ prefs, at }, reload) {
  const keys = diff(prefs);
  applying = true;
  try {
    keys.forEach((k) => (prefs[k] == null ? raw.remove.call(localStorage, k) : raw.set.call(localStorage, k, prefs[k])));
  } finally {
    applying = false;
  }
  setLocalAt(at);
  if (keys.length && reload) {
    // Uma vez por versão, para nunca entrar em laço de recarregar.
    if (sessionStorage.getItem(RELOAD_KEY) === String(at)) return;
    sessionStorage.setItem(RELOAD_KEY, String(at));
    window.location.reload();
  }
}

/** Versão nova vinda de outro aparelho com o site aberto: pergunta antes de recarregar. */
function offer(remote) {
  if (!diff(remote.prefs).length) return setLocalAt(remote.at);
  toast("Suas preferências mudaram em outro aparelho.", "info", 12000, {
    action: { label: "Aplicar", run: () => apply(remote, true) },
  });
}

async function pull(onOpen) {
  if (!signedIn()) return;
  try {
    const remote = await api("GET", "/api/prefs");
    const mine = localAt();
    if (remote.at > mine) {
      if (onOpen) apply(remote, true);
      else offer(remote);
    } else if (mine > remote.at || (!remote.at && Object.keys(snapshot()).length)) {
      if (!mine) setLocalAt(Date.now());
      push();
    }
  } catch {
    /* API dormindo: fica com o que há no aparelho */
  }
}

let started = false;
export function startPrefsSync() {
  if (started || !CLOUD || typeof window === "undefined") return;
  started = true;
  // Toda gravação de uma preferência da lista marca a hora e agenda o envio.
  // Gravar o mesmo valor (algumas telas regravam ao abrir) não conta como mudança.
  Storage.prototype.setItem = function (k, v) {
    const before = this === window.localStorage && isSyncedPref(k) ? raw.get.call(this, k) : null;
    raw.set.call(this, k, v);
    if (this === window.localStorage && !applying && isSyncedPref(k) && before !== String(v)) {
      setLocalAt(Date.now());
      schedule();
    }
  };
  Storage.prototype.removeItem = function (k) {
    const had = this === window.localStorage && isSyncedPref(k) && raw.get.call(this, k) != null;
    raw.remove.call(this, k);
    if (had && !applying) {
      setLocalAt(Date.now());
      schedule();
    }
  };
  pull(true);
  let was = !!getSession();
  onSessionChange((s) => {
    if (s && !was) pull(true);
    was = !!s;
  });
  let last = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || Date.now() - last < 60_000) return;
    last = Date.now();
    pull(false);
  });
}
