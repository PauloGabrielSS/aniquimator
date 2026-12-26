import { appConfirm } from "@/components/shell/appDialog";

/**
 * Pergunta antes de fechar uma janela com alterações que só valem ao clicar em Salvar.
 * Devolve true quando pode fechar (nada mudou, ou a pessoa escolheu descartar).
 */
export async function confirmDiscard(dirty) {
  if (!dirty) return true;
  return appConfirm({
    title: "Descartar alterações?",
    text: "O que você mudou nesta janela ainda não foi salvo.",
    ok: "Descartar",
    cancel: "Continuar editando",
    danger: true,
  });
}
