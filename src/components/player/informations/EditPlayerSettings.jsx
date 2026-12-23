import React from "react";
import { Switch } from "@/components/ui/switch";
import { useBooks } from "../../../libs/tableBooks";
import { PLAYTEST_LABEL, playtestInUse } from "../../../libs/playtest";
import { useTranslate } from "../../../translation/translate";

/** Playtest e guia de criação: linhas da janela Configurações da ficha (menu "⋯"). */
export default function EditPlayerSettings({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const allowed = useBooks()("playtest");
  if (!isEditMode) return null;
  const on = allowed && !!player.playtest;
  const using = playtestInUse(player, t);
  return (
    <>
      <label className="flex cursor-pointer items-start justify-between gap-4 px-4 py-3">
        <span className="min-w-0">
          <span className="block text-sm font-medium">Conteúdo de playtest</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {PLAYTEST_LABEL}: Arcanista revisado, Arcanos com pulso, poderes heroicos, variantes de habilidades e regras revisadas de equipamento. São regras ainda em teste; combine com o mestre.
          </span>
          {!allowed && <span className="mt-1 block text-xs font-medium text-amber-700 dark:text-amber-300">A mesa deste personagem não usa o material de teste.</span>}
        </span>
        <Switch className="mt-0.5" aria-label="Conteúdo de playtest" checked={on} disabled={!allowed} onCheckedChange={(v) => setPlayer((p) => ({ ...p, playtest: v }))} />
      </label>
      <label className="flex cursor-pointer items-start justify-between gap-4 border-t px-4 py-3">
        <span className="min-w-0">
          <span className="block text-sm font-medium">Guia de criação</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">Passo a passo no alto da ficha, que marca sozinho o que já está pronto.</span>
        </span>
        <Switch className="mt-0.5" aria-label="Guia de criação" checked={!!player.guide} onCheckedChange={(v) => setPlayer(({ guide: _g, ...p }) => (v ? { ...p, guide: { open: true } } : p))} />
      </label>
      {!on && using.length > 0 && (
        <p className="m-3 mt-0 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
          Esta ficha já usa <b>{using.join(", ")}</b>. Nada sai da ficha nem para de funcionar; só não aparecem opções novas de playtest.
        </p>
      )}
    </>
  );
}
