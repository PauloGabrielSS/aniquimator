// Percebe quando esta página é de uma versão antiga do site: a cópia do modo
// offline (public/sw.js), que entra quando o servidor demora, ou uma aba aberta
// desde antes da última publicação. `version.json` sai do build (vite.config.js).
import { dismissScope, toast } from "@/components/shell/toast";

const KEY = "aniq:reloadedTo";
const COPY_TRIES = 2;
const EVERY = 10 * 60 * 1000;
const JUST_OPENED = 20000;
// A página veio da cópia do service worker porque a rede demorou (public/sw.js).
const fromCopy = () => !!document.querySelector('meta[name="aniq-copy"]');
const mine = () => document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute("src")?.replace(/^.*\/(?=assets\/)/, "");

/** A próxima abertura espera mais pela rede, para não cair de novo na cópia. */
function reload() {
  navigator.serviceWorker?.controller?.postMessage({ type: "patient" });
  setTimeout(() => window.location.reload(), 50);
}

let last = 0;
let told = "";
async function check() {
  const entry = mine();
  if (!entry || document.hidden || Date.now() - last < EVERY) return;
  last = Date.now();
  try {
    const res = await fetch("/version.json", { cache: "no-store" });
    const { entry: newest } = await res.json();
    if (!newest || newest === entry || newest === told) return;
    // Acabou de abrir e ninguém mexeu: troca sozinho. Uma vez por versão; se a página
    // veio da cópia (rede lenta ao recarregar), tenta mais vezes, esperando mais pela rede.
    const tries = Number(sessionStorage.getItem(`${KEY}:${newest}`) || 0);
    const limit = fromCopy() ? COPY_TRIES : 1;
    if (performance.now() < JUST_OPENED && !navigator.userActivation?.hasBeenActive && tries < limit) {
      sessionStorage.setItem(`${KEY}:${newest}`, String(tries + 1));
      return reload();
    }
    told = newest;
    dismissScope("version"); // uma publicação atrás da outra: um aviso só
    toast("Há uma versão nova do site.", "info", 60000, { scope: "version", action: { label: "Atualizar", run: reload } });
  } catch {
    last = 0; // sem internet: confere de novo quando ela voltar
  }
}

export function watchVersion() {
  if (!import.meta.env.PROD) return;
  check();
  document.addEventListener("visibilitychange", check);
  window.addEventListener("online", check);
  setInterval(check, EVERY);
}
