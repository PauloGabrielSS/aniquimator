import React, { useState } from "react";
import { Eye, FlaskConical, Map as MapIcon, Palette, RotateCcw } from "lucide-react";
import { CombatLookBody } from "./CombatLookDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { PLAYER_MODELS, setPlayerModel, usePlayerModel } from "@/lib/playerLayout";
import { COMPANION_MODES, DOCK_MODES, HEALTH_MODES, HUD_MODES, STATUS_MODES, TURN_FX, VIEW_GROUPS, VIEW_OPTIONS, resetCombatView, setCombatView, useCombatView } from "@/lib/combatView";

/** Configurações do painel de combate (pela engrenagem da lateral). */
/** Opções que valem na tela do jogador (as outras são de quem conduz). */
const PLAYER_KEYS = new Set(["roundTime", "fightTime", "timeline", "left", "actionTypes", "tags", "nickname", "ip"]);

export default function CombatPanelSettings({ open, onClose, look, onLook, player = false }) {
  const v = useCombatView();
  const [tab, setTab] = useState("vis");
  const model = usePlayerModel();
  return (
    <Dialog open={open} onOpenChange={(x) => !x && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Configurações do painel</DialogTitle>
          <DialogDescription>{player ? "Valem para a sua tela de combate, em todos os seus aparelhos. O mestre e os outros jogadores não são afetados." : "Valem para a sua tela de combate, em todos os seus aparelhos. Os jogadores não são afetados."}</DialogDescription>
        </DialogHeader>
        <div role="tablist" aria-label="Configurações do painel" className={cn("grid rounded-lg bg-muted p-0.5", onLook ? "grid-cols-4" : "grid-cols-3")}>
          {[["vis", "Visibilidade", Eye], ["look", "Aparência", Palette], ["hud", "HUD", MapIcon], ["extras", "Extras", FlaskConical]].filter(([k]) => k !== "look" || onLook).map(([k, label, I]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", tab === k ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              <I className="size-4 max-sm:hidden" /> {label}
            </button>
          ))}
        </div>
        {tab === "look" && onLook && (
          <section aria-label="Aparência" className="flex flex-col gap-3">
            <p className="m-0 text-xs text-muted-foreground">A aparência fica salva neste encontro. Com o combate aberto para a mesa, os jogadores veem o ícone e o plano de fundo.</p>
            <CombatLookBody look={look || {}} onChange={onLook} />
          </section>
        )}
        {tab === "hud" && (
          <section aria-label="HUD">
            <ul className="m-0 flex list-none flex-col divide-y rounded-xl border p-0">
              <Choice title="HUD no mapa" hint="O mapa ocupa a tela, com os adversários no alto e o grupo em cartas embaixo." list={HUD_MODES} value={v.hudMode} onPick={(hudMode) => setCombatView({ hudMode })} />
              <Choice title="Barra lateral" hint="Fixa ao lado do quadro ou escondida, aparecendo ao passar o mouse." list={DOCK_MODES} value={v.dockMode} onPick={(dockMode) => setCombatView({ dockMode })} />
              {player && <Choice title="Painel sem a HUD" hint="Como a ordem do combate aparece quando a HUD não está em uso. Vale só neste aparelho." list={PLAYER_MODELS.map((m) => [m.id, m.label, m.hint])} value={model} onPick={setPlayerModel} />}
            </ul>
          </section>
        )}
        {tab === "extras" && (
          <section aria-label="Extras" className="flex flex-col gap-2">
            <ul className="m-0 flex list-none flex-col divide-y rounded-xl border p-0">
              <Choice title="Efeito de turno atual" hint="Como o cartão de quem está com a vez é destacado." list={TURN_FX} value={v.turnFx} onPick={(turnFx) => setCombatView({ turnFx })} />
              {!player && (
                <Experimental
                  title="Mais de dois grupos"
                  hint={'Permite criar até 6 grupos no combate (botão "Novo grupo" na janela Grupos). Eles se alternam a partir de quem começou. Na tela dos jogadores, os grupos extras aparecem do lado dos adversários.'}
                  on={!!v.moreGroups}
                  onChange={(on) => setCombatView({ moreGroups: on })}
                />
              )}
            </ul>
          </section>
        )}
        {tab === "vis" && (
        <section aria-labelledby="vis-title" className="flex flex-col gap-2">
          <h3 id="vis-title" className="sr-only">Visibilidade</h3>
          {VIEW_GROUPS.filter(([cat]) => !player || cat === "cards" || VIEW_OPTIONS.some((o) => o[3] === cat && PLAYER_KEYS.has(o[0]))).map(([cat, title]) => (
            <div key={cat} className="flex flex-col gap-1.5">
              <h4 className="m-0 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h4>
              <ul className="m-0 flex list-none flex-col divide-y rounded-xl border p-0">
                {VIEW_OPTIONS.filter((o) => o[3] === cat && (!player || PLAYER_KEYS.has(o[0]))).map(([k, label, hint]) => (
                  <li key={k}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{label}</span>
                        <span className="block text-xs text-muted-foreground">{hint}</span>
                      </span>
                      <Switch checked={!!v[k]} onCheckedChange={(on) => setCombatView({ [k]: on })} aria-label={label} />
                    </label>
                  </li>
                ))}
                {cat === "cards" && (
                  <>
                    <Choice title="Barra de saúde" hint="Como aparecem PV, PM e PI nos cartões." list={HEALTH_MODES} value={v.health} onPick={(health) => setCombatView({ health })} />
                    <Choice title="Status dos personagens" hint="Condições (lento, fraco…) e Crise nos cartões." list={STATUS_MODES} value={v.statusMode} onPick={(statusMode) => setCombatView({ statusMode })} />
                    <Choice title="Companheiro do Andarilho" hint="Como o Companheiro Fiel aparece na ordem do combate." list={COMPANION_MODES} value={v.companion} onPick={(companion) => setCombatView({ companion })} />
                  </>
                )}
              </ul>
            </div>
          ))}
        </section>
        )}
        <div className="flex justify-between gap-2">
          <Button variant="ghost" onClick={resetCombatView}><RotateCcw /> Mostrar tudo de novo</Button>
          <Button onClick={onClose}>Pronto</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Função experimental, com liga e desliga. */
function Experimental({ title, hint, on, onChange }) {
  return (
    <li>
      <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-sm font-medium">
            {title}
            <span className="rounded-md border border-amber-500/50 bg-amber-500/10 px-1.5 text-[0.625rem] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">Experimental</span>
          </span>
          <span className="block text-xs text-muted-foreground">{hint}</span>
        </span>
        <Switch checked={on} onCheckedChange={onChange} aria-label={title} />
      </label>
    </li>
  );
}

/** Uma escolha de três opções lado a lado. */
function Choice({ title, hint, list, value, onPick }) {
  return (
    <li className="flex flex-col gap-2 px-3 py-2.5">
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <span role="radiogroup" aria-label={title} className="grid gap-1.5 sm:grid-cols-3">
        {list.map(([k, label, h]) => (
          <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onPick(k)} title={h} className={cn("rounded-lg border px-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", value === k ? "border-primary bg-primary/10" : "hover:bg-muted")}>
            <span className="block text-sm font-medium">{label}</span>
            <span className="block text-[0.6875rem] leading-snug text-muted-foreground">{h}</span>
          </button>
        ))}
      </span>
    </li>
  );
}
