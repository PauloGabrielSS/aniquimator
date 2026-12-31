import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Swords, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { battlePath, liveKey, useOpenBattles } from "@local-db/battles";
import { useFloor } from "@/lib/floor";
import { useIslands } from "@/lib/islands";
import { osNotify } from "@/lib/desktopNotify";

const KEY = "aniq.battleSeen";
const FRESH = 15 * 60 * 1000; // o cenário fica sempre aberto: só avisa quando acaba de abrir
const seenBefore = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};

function Notice({ title, calm, onOpen, onClose }) {
  const box = useRef(null);
  useFloor("live", box);
  return (
    <div ref={box} role="status" data-slot="battle-notice" className="tw aq-above-card fixed left-1/2 z-[1200] flex w-[min(94vw,400px)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-emerald-500/40 bg-popover p-3 text-sm text-popover-foreground shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35)]">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white"><Swords className="size-4" /></span>
      <p className="m-0 min-w-0 flex-1">
        <b className="block break-words leading-tight">{title}</b>
        <span className="text-xs text-muted-foreground">{calm ? "O mestre abriu um cenário." : "O mestre abriu um combate."}</span>
      </p>
      <Button size="sm" className="aq-pulse" onClick={onOpen}>Entrar</Button>
      <Button size="icon-sm" variant="ghost" aria-label="Fechar aviso" onClick={onClose}><X /></Button>
    </div>
  );
}

/** Avisa o jogador, em qualquer tela, que o mestre abriu um combate. */
export default function LiveBattleNotice() {
  const battles = useOpenBattles();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [seen, setSeen] = useState(seenBefore);
  const id = (b) => `${liveKey(b)}:${b.openedAt}`;
  // Quem abriu o combate (o mestre) não precisa de aviso.
  // Dentro de uma tela de combate o aviso cobriria a barra de baixo: os outros combates ficam na aba Combates.
  const inFight = pathname.startsWith("/battle/") || pathname.startsWith("/combat-sim/");
  const b = inFight ? null : battles.find((x) => !x.own && !(x.calm && Date.now() - x.openedAt > FRESH) && !seen.includes(id(x)) && pathname !== battlePath(liveKey(x)) && pathname !== `/groups/${x.groupId}`);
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
  const inside = battles.find((x) => (pathname === battlePath(liveKey(x)) || pathname === `/battle/${x.groupId}`) && !seen.includes(id(x)));
  useEffect(() => {
    if (inside) hide(inside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inside && id(inside)]);
  // No app: aviso do Windows e ícone piscando, se a janela estiver atrás de outras.
  const bKey = b ? id(b) : "";
  useEffect(() => {
    if (b) osNotify({ key: `battle:${liveKey(b)}`, title: b.calm ? "O mestre abriu um cenário" : "O mestre abriu um combate", body: b.title, flash: true, open: () => (hide(b), navigate(battlePath(liveKey(b)))) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bKey]);
  // Na ficha de quem está nesse combate, a ilha de situação já avisa.
  const { fight } = useIslands();
  if (!b || fight?.id === liveKey(b)) return null;
  return (
    <Notice title={b.title} calm={b.calm} onOpen={() => (hide(b), navigate(battlePath(liveKey(b))))} onClose={() => hide(b)} />
  );
}
