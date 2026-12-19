// Quem mais está com a ficha aberta agora (dono e mestre).
import { useEffect, useRef, useState } from "react";
import { CLOUD } from "./config";
import { api, getSession } from "./session";

const BEAT_MS = 10 * 1000;

/**
 * [{ uid, name, isOwner, isMaster, editing? }] de quem está vendo a ficha além de você.
 * `editing`: você é o mestre e está no modo de edição.
 */
export function useSheetViewers(charId, enabled = true, editing = false) {
  const mode = useRef(editing);
  const beatNow = useRef(null);
  useEffect(() => {
    if (mode.current === editing) return;
    mode.current = editing;
    beatNow.current?.();
  }, [editing]);
  const [viewers, setViewers] = useState([]);
  useEffect(() => {
    setViewers([]);
    if (!CLOUD || !enabled || !charId) return undefined;
    let alive = true;
    const path = `/api/views/${encodeURIComponent(charId)}`;
    const leave = () => getSession() && api("POST", path, { leave: true }, { timeoutMs: 3000, keepalive: true }).catch(() => {});
    const beat = () => {
      if (document.visibilityState !== "visible" || !getSession()) return;
      api("POST", path, { editing: mode.current }, { timeoutMs: 15000 })
        .then((r) => {
          if (!alive) return;
          const next = r.viewers || [];
          setViewers((cur) => (JSON.stringify(cur) === JSON.stringify(next) ? cur : next));
        })
        .catch(() => {}); // sem conexão: tenta na próxima
    };
    const onVis = () => (document.visibilityState === "visible" ? beat() : leave());
    beatNow.current = beat;
    beat();
    const timer = window.setInterval(beat, BEAT_MS);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", leave);
    return () => {
      alive = false;
      beatNow.current = null;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [charId, enabled]);
  return viewers;
}
