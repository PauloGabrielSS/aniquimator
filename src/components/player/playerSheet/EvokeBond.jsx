import React, { useState } from "react";
import { Link2 } from "lucide-react";
import { askFabula } from "@/components/shell/ConfirmHost";
import { fabulaPoints } from "../../../libs/fabula";
import { bondsOf } from "../../battle/CheckForm";
import { IslandChips } from "./PrepIsland";

/**
 * Evocar um Laço antes de rolar (Livro Básico, p. 47): um só, por 1 Ponto de Fabula, soma a força dele ao teste.
 * `row` é a linha da ilha; `confirm(run)` pergunta antes de gastar, se a pessoa pediu. Quem rola desconta o ponto.
 */
export default function useEvokeBond(player) {
  const [name, setName] = useState("");
  const bonds = bondsOf(player).filter((b) => b.value > 0);
  const fp = fabulaPoints(player);
  const bond = fp > 0 ? bonds.find((b) => b.name === name) || null : null;
  const row = bonds.length > 0 && (
    <div className="flex min-w-0 items-center gap-2 px-4 pt-2 text-xs">
      <span className="flex shrink-0 items-center gap-1 font-semibold"><Link2 className="size-3.5 text-primary" /> Evocar Laço</span>
      <span className="shrink-0 tabular-nums text-muted-foreground">{fp > 0 ? `gasta 1 de ${fp} PF` : "sem Pontos de Fabula"}</span>
      <IslandChips label="Laço para evocar" value={bond?.name || ""} onChange={(v) => setName(v === name ? "" : v)} items={bonds.map((b) => ({ v: b.name, label: `${b.name} +${b.value}`, disabled: fp < 1 }))} />
    </div>
  );
  return { bond, row, clear: () => setName(""), confirm: (run) => (bond ? askFabula(run, `Para somar o Laço com ${bond.name} (+${bond.value}) ao teste.`) : run()) };
}
