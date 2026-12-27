import React from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { appConfirm } from "@/components/shell/appDialog";
import BattleBoard from "./BattleBoard";
import { desktop } from "@/lib/desktop";
import { ExternalLink } from "lucide-react";

const BGS = [["none", "Sem fundo"], ["combat", "Fundo do combate"], ["url", "Link"]];

/** Painel do mestre para o mapa temporário (experimental). enc.board = { shown, bg, url, pins }. */
export default function BoardPanel({ board = {}, tokens, combatBg, groupId, onChange }) {
  const set = (patch) => onChange({ ...board, ...patch });
  const bg = board.bg || "none";
  const shownBg = bg === "combat" ? combatBg : bg === "url" && /^https:\/\/\S+$/i.test(board.url || "") ? board.url : undefined;
  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 -mt-1 text-[0.6875rem] text-muted-foreground">
        <span className="mr-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">Experimental</span>
        Mapa temporário deste combate, com as fichas em posição livre.
      </p>
      <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm font-medium">
        Mostrar à mesa
        <Switch checked={!!board.shown} onCheckedChange={(v) => set({ shown: v })} aria-label="Mostrar o mapa à mesa" />
      </label>
      <div className="flex flex-col gap-1.5">
        <div role="radiogroup" aria-label="Fundo do mapa" className="inline-flex self-start rounded-lg bg-muted p-0.5 text-xs font-medium">
          {BGS.map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={bg === v} onClick={() => set({ bg: v })} className={`min-h-7 rounded-md px-2.5 ${bg === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{label}</button>
          ))}
        </div>
        {bg === "url" && <Input value={board.url || ""} onChange={(e) => set({ url: e.target.value.slice(0, 600) })} placeholder="https://… (link de uma imagem)" aria-label="Link da imagem do mapa" className="h-9" />}
        {bg === "combat" && !combatBg && <p className="m-0 text-xs text-muted-foreground">Este combate não tem plano de fundo. Ele é escolhido nas configurações do combate.</p>}
      </div>
      <BattleBoard pins={board.pins || []} tokens={tokens} bg={shownBg} editable onChange={(pins) => set({ pins })} />
      {desktop?.openWindow && groupId && (
        <Button variant="outline" size="sm" className="self-start" onClick={() => desktop.openWindow(`/mapa/${encodeURIComponent(groupId)}`)}>
          <ExternalLink /> Abrir o mapa em outra janela
        </Button>
      )}
      {(board.pins || []).length > 0 && (
        <Button variant="outline" size="sm" className="self-start" onClick={async () => (await appConfirm({ title: "Tirar todos do mapa?", text: "As fichas voltam para fora do mapa. O combate não muda.", ok: "Limpar" })) && set({ pins: [] })}>
          Limpar o mapa
        </Button>
      )}
    </div>
  );
}
