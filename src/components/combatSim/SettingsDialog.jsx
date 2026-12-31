import React, { useState } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { t } from "../../translation/translate";
import { useCombatSettings, useCombatSimSettingsStore } from "../../stores/combatSimSettingsStore";
import { SETTINGS_CONFIG } from "../../utility/combatSimSettings";
import { globalConfirm } from "../../utility/globalConfirm";
import { Segmented } from "../player/equipment/GearEditor";

const ORDER = [["dragAndDrop", "Arrastar"], ["moveButtons", "Setas"]];
const GROUPS = [
  ["Automático", [
    ["autosaveEnabled", "Salvar sozinho", "Guarda cada mudança cerca de 1 segundo depois."],
    ["autoUseMP", "Gastar PM ao lançar feitiço"],
    ["autoRollSpellOneTarget", "Não perguntar alvos", "Feitiços de um alvo só rolam direto."],
    ["autoCheckTurnAfterRoll", "Marcar o turno depois de rolar"],
    ["autoOpenLogs", "Abrir o registro ao rolar"],
    ["autoRemoveNPCFaint", "Tirar do encontro quem chegar a 0 PV"],
  ]],
  ["Turno dos inimigos", [
    ["enemyTarget", "Sortear o alvo", "Na aba Rolagens do NPC, escolhe ao acaso quem ele ataca."],
    ["enemyRoutine", "Sugerir a ação", "Sorteia um ataque ou feitiço, com o peso que você der a cada um."],
  ]],
  ["Antes de remover", [
    ["askBeforeRemoveNpc", "Confirmar ao tirar um NPC"],
    ["askBeforeRemoveClock", "Confirmar ao excluir um relógio"],
  ]],
  ["Tela", [
    ["npcReorderingMethod", "Ordenar NPCs", null, ORDER],
    ["noteReorderingMethod", "Ordenar anotações", null, ORDER],
    ["studyValues", "Dificuldades da ação Estudo", null, [["default", "10 / 13 / 16"], ["playtest", "7 / 10 / 13"]]],
    ["showSaveSnackbar", "Avisar quando salvar"],
  ]],
  ["Registro", [
    ["hideLogs", "Esconder o registro de combate"],
    ["showBaseAttackEffect", "Mostrar o efeito dos ataques básicos"],
    ["showWeaponAttackEffect", "Mostrar o efeito dos ataques com arma"],
    ["showSpellEffect", "Mostrar o efeito dos feitiços"],
  ]],
];
const LOGS = Object.entries(SETTINGS_CONFIG).filter(([, c]) => c.category === "logVisibility");

function Row({ name, label, hint, options, value, onChange }) {
  if (options)
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
        <span>{label}</span>
        <Segmented value={value} onChange={(v) => onChange(name, v)} options={options} />
      </div>
    );
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-sm hover:bg-muted/40">
      <span className="min-w-0">{label}{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
      <Switch checked={!!value} onCheckedChange={(v) => onChange(name, v)} aria-label={label} />
    </label>
  );
}

/** As opções, sem a janela: também entram na criação de uma simulação. */
export function CombatSettingsBody() {
  const s = useCombatSettings();
  const { updateSetting, updateSettings, resetToDefaults } = useCombatSimSettingsStore.getState();
  const [types, setTypes] = useState(false);
  const on = LOGS.filter(([k]) => s[k]).length;
  const all = (v) => updateSettings(Object.fromEntries(LOGS.map(([k]) => [k, v])));
  const reset = async () => (await globalConfirm("Voltar todas as configurações do combate para o padrão?")) && resetToDefaults();
  return (
    <>
      {GROUPS.map(([title, rows]) => (
        <section key={title}>
          <h3 className="m-0 mb-1.5 text-xs font-semibold text-muted-foreground">{title}</h3>
          <div className="divide-y overflow-hidden rounded-xl border">
            {rows.filter(([k]) => !s.hideLogs || title !== "Registro" || k === "hideLogs").map(([k, label, hint, options]) => <Row key={k} name={k} label={label} hint={hint} options={options} value={s[k]} onChange={updateSetting} />)}
            {title === "Registro" && !s.hideLogs && (
              <div>
                <button type="button" aria-expanded={types} onClick={() => setTypes((v) => !v)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-muted/40">
                  <span>O que entra no registro<span className="block text-xs text-muted-foreground">{on} de {LOGS.length} tipos</span></span>
                  <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", types && "rotate-180")} />
                </button>
                {types && (
                  <div className="border-t bg-muted/20">
                    <div className="flex gap-2 px-3 py-2">
                      <Button type="button" size="sm" variant="outline" disabled={on === LOGS.length} onClick={() => all(true)}>Marcar tudo</Button>
                      <Button type="button" size="sm" variant="ghost" disabled={!on} onClick={() => all(false)}>Desmarcar tudo</Button>
                    </div>
                    <div className="divide-y border-t">{LOGS.map(([k, c]) => <Row key={k} name={k} label={t(c.label)} value={s[k]} onChange={updateSetting} />)}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      ))}
      <Button type="button" variant="ghost" className="justify-self-start text-muted-foreground" onClick={reset}><RotateCcw /> Voltar ao padrão</Button>
    </>
  );
}

/** Preferências do combate, guardadas neste aparelho. Cada troca vale na hora. */
export default function SettingsDialog({ open, onClose }) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Configurações do combate</DialogTitle>
          <DialogDescription>Valem neste aparelho, assim que você troca.</DialogDescription>
        </DialogHeader>
        <CombatSettingsBody />
      </DialogContent>
    </Dialog>
  );
}
