// O login acontece na tela de entrada (LoginGate); este aviso só aparece se a
// sessão cair com a página aberta.
import { LogIn } from "lucide-react";

export function SignIn() {
  return (
    <div className="tw my-4 flex items-center gap-2.5 rounded-xl border bg-card px-4 py-3 text-sm text-card-foreground" role="status">
      <LogIn className="size-4 shrink-0 text-primary" /> Sua sessão terminou. Recarregue a página para entrar de novo.
    </div>
  );
}
