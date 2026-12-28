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

/** `paused` (modo simulação): a tela se solta do banco; ao voltar, o rascunho é descartado e vale o que está salvo. */
export function useAutoSave(ref, saved, draft, setDraft, enabled = true, paused = false) {
  const lastWritten = useRef(null);
  const refRef = useRef(ref);
  refRef.current = ref;
  const draftPrint = fingerprint(draft);
  const wasPaused = useRef(false);
  const discarded = useRef(null); // rascunho da simulação: não pode ser gravado

  // Banco -> tela
  useEffect(() => {
    if (!saved) return;
    if (paused) {
      wasPaused.current = true;
      return;
    }
    const savedPrint = fingerprint(saved);
    if (wasPaused.current) {
      wasPaused.current = false;
      discarded.current = draftPrint;
      lastWritten.current = savedPrint;
      setDraft(cloneValue(saved));
      return;
    }
    if (savedPrint === lastWritten.current) return; // eco do nosso próprio save
    lastWritten.current = savedPrint;
    if (draft && draftPrint !== savedPrint) discarded.current = draftPrint; // vale o que veio de fora
    setDraft(cloneValue(saved));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, paused]);

  // Tela -> banco (a cada alteração)
  useEffect(() => {
    if (!enabled || paused || !draft || !saved) return;
    if (discarded.current !== null) {
      if (discarded.current === draftPrint) return;
      discarded.current = null;
    }
    if (draftPrint === lastWritten.current) return;
    lastWritten.current = draftPrint;
    setDoc(refRef.current, draft).catch((e) =>
      console.error("Falha no auto-save:", e)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
    // `!!saved`: a ficha sumiu por um instante e voltou, e o que foi digitado nesse meio-tempo é gravado.
  }, [draftPrint, enabled, paused, !!saved]);

  const isUpdated = !paused && !!draft && !!saved && draftPrint !== fingerprint(saved);
  return { isUpdated };
}
