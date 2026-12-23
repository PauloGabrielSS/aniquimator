import { appConfirm } from "@/components/shell/appDialog";

// Pergunta com a janela do próprio app (nunca a caixa do navegador ou do sistema).
export const globalConfirm = (message) => appConfirm(message);
