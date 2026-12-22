import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Swords, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLiveBattles } from "@local-db/battles";
import { osNotify } from "@/lib/desktopNotify";

const KEY = "aniq.battleSeen";
const seenBefore = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};

/** Avisa o jogador, em qualquer tela, que o mestre abriu um combate. */
export default function LiveBattleNotice() {
  const battles = useLiveBattles();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [seen, setSeen] = useState(seenBefore);
  const id = (b) => `${b.groupId}:${b.openedAt}`;
  // encounterId só vem para o mestre, que não precisa de aviso.
  const b = battles.find((x) => !x.encounterId && !seen.includes(id(x)) && !pathname.startsWith(`/battle/${x.groupId}`) && pathname !== `/groups/${x.groupId}`);
  const hide = (x) => {
    const next = [...seen, id(x)].slice(-20);
    setSeen(next);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* só volta a avisar ao recarregar */
    }
  };
  // Quem já entrou no combate não precisa do aviso quando sair da tela.
  const inside = battles.find((x) => pathname === `/battle/${x.groupId}` && !seen.includes(id(x)));
  useEffect(() => {
    if (inside) hide(inside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inside && id(inside)]);
  // No app: aviso do Windows e ícone piscando, se a janela estiver atrás de outras.
  const bKey = b ? id(b) : "";
  useEffect(() => {
    if (b) osNotify({ key: `battle:${b.groupId}`, title: "O mestre abriu um combate", body: b.title, flash: true, open: () => (hide(b), navigate(`/battle/${b.groupId}`)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bKey]);
  if (!b) return null;
  return (
    <div role="status" data-slot="battle-notice" className="tw aq-above-dock fixed left-1/2 z-[1200] flex w-[min(94vw,400px)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-emerald-500/40 bg-popover p-3 text-sm text-popover-foreground shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35)]">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white"><Swords className="size-4" /></span>
      <p className="m-0 min-w-0 flex-1">
        <b className="block break-words leading-tight">{b.title}</b>
        <span className="text-xs text-muted-foreground">O mestre abriu um combate.</span>
      </p>
      <Button size="sm" onClick={() => (hide(b), navigate(`/battle/${b.groupId}`))}>Entrar</Button>
      <Button size="icon-sm" variant="ghost" aria-label="Fechar aviso" onClick={() => hide(b)}><X /></Button>
    </div>
  );
}
