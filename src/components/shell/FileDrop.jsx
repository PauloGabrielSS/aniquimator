import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileUp } from "lucide-react";

const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes("Files");

/**
 * Soltar arquivos em qualquer lugar da tela enquanto ela está aberta. Mostra uma camada
 * "Solte para importar" e entrega todos os arquivos de uma vez. Trata o evento antes do
 * app para Windows (que só importa quando ninguém tratou).
 */
export function useFileDrop(onFiles, { enabled = true } = {}) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const cb = useRef(onFiles);
  cb.current = onFiles;
  useEffect(() => {
    if (!enabled) return undefined;
    const enter = (e) => {
      if (!hasFiles(e)) return;
      depth.current += 1;
      setOver(true);
    };
    const leave = (e) => {
      if (!hasFiles(e)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (!depth.current) setOver(false);
    };
    const overFn = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    };
    const drop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length) cb.current(files);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", overFn);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", overFn);
      window.removeEventListener("drop", drop);
    };
  }, [enabled]);
  return over;
}

/** Camada que aparece enquanto há arquivos sendo arrastados sobre a tela. */
export function FileDropOverlay({ show, title = "Solte para importar", hint }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="tw pointer-events-none fixed inset-0 z-[2000] grid place-items-center bg-background/70 p-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="flex max-w-sm flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-primary bg-card px-8 py-7 text-center shadow-lg">
            <FileUp className="size-8 text-primary" />
            <p className="m-0 text-base font-semibold">{title}</p>
            {hint && <p className="m-0 text-sm text-muted-foreground">{hint}</p>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
