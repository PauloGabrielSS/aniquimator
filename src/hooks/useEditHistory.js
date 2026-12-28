import { useCallback, useEffect, useRef, useState } from "react";

const MAX = 40;
const PAUSE = 900; // ms: digitar ou arrastar sem parar conta como uma mudança só

/**
 * Desfazer e refazer de uma ficha com auto-save. Só entra na história o que passa por
 * `edit`; quando a ficha muda por fora (outra aba, publicar), a história recomeça, para
 * desfazer nunca apagar o que veio de lá.
 */
export default function useEditHistory(draft, setDraft) {
  const h = useRef({ past: [], future: [], last: draft, mine: null, at: 0 });
  const [, redraw] = useState(0);
  const edit = useCallback((next) => {
    h.current.mine = "edit";
    setDraft(next);
  }, [setDraft]);
  useEffect(() => {
    const s = h.current;
    const { last, mine } = s;
    s.mine = null;
    if (draft === last) return;
    s.last = draft;
    if (mine === "edit" && last) {
      const now = Date.now();
      if (now - s.at > PAUSE || !s.past.length) s.past = [...s.past, last].slice(-MAX);
      s.at = now;
      s.future = [];
    } else if (mine !== "walk") {
      s.past = [];
      s.future = [];
    }
    redraw((n) => n + 1);
  }, [draft]);
  const walk = useCallback((from, to) => {
    const s = h.current;
    if (!s[from].length) return;
    s[to] = [...s[to], s.last];
    const target = s[from][s[from].length - 1];
    s[from] = s[from].slice(0, -1);
    s.mine = "walk";
    s.at = 0;
    setDraft(target);
  }, [setDraft]);
  const undo = useCallback(() => walk("past", "future"), [walk]);
  const redo = useCallback(() => walk("future", "past"), [walk]);
  // Ctrl+Z fora dos campos de texto (dentro deles vale o do navegador).
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.target?.closest?.("input, textarea, [contenteditable=true]")) return;
      const k = e.key.toLowerCase();
      if (k !== "z" && k !== "y") return;
      e.preventDefault();
      if (k === "y" || e.shiftKey) redo();
      else undo();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [undo, redo]);
  return { edit, undo, redo, canUndo: h.current.past.length > 0, canRedo: h.current.future.length > 0 };
}
