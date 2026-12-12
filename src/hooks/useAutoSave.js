// Auto-save: grava a ficha no banco local a cada alteração.
//
// - `saved`  : versão que está no banco (vem do useDocumentData)
// - `draft`  : versão sendo editada na tela
// Quando o banco muda por fora (outra aba, importação), a tela é atualizada.
// Quando a mudança é o "eco" do nosso próprio salvamento, a tela é mantida,
// para não perder o que foi digitado nesse meio-tempo.

import { useEffect, useRef } from "react";
import { setDoc } from "@local-db/firestore";
import { serialize, cloneValue } from "@local-db/serialize";

function fingerprint(value) {
  if (!value) return null;
  const copy = { ...value };
  delete copy.id;
  return serialize(copy);
}

export function useAutoSave(ref, saved, draft, setDraft, enabled = true) {
  const lastWritten = useRef(null);
  const refRef = useRef(ref);
  refRef.current = ref;

  // Banco -> tela
  useEffect(() => {
    if (!saved) return;
    const savedPrint = fingerprint(saved);
    if (savedPrint === lastWritten.current) return; // eco do nosso próprio save
    lastWritten.current = savedPrint;
    setDraft(cloneValue(saved));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  // Tela -> banco (a cada alteração)
  const draftPrint = fingerprint(draft);
  useEffect(() => {
    if (!enabled || !draft || !saved) return;
    if (draftPrint === lastWritten.current) return;
    lastWritten.current = draftPrint;
    setDoc(refRef.current, draft).catch((e) =>
      console.error("Falha no auto-save:", e)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftPrint, enabled]);

  const isUpdated = !!draft && !!saved && draftPrint !== fingerprint(saved);
  return { isUpdated };
}
