import { useReducer, useEffect, useCallback, useMemo, useRef, useState } from "react";
import { AlertCircle, Bot, ChevronDown, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoldButton } from "@/components/ui/fx-buttons";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import MarkdownField from "@/components/shell/MarkdownField";
import { Field, NativeSelect, Stepper } from "../../npc/forms/NpcBasicsForm";
import { Toggle } from "../equipment/GearEditor";
import { useTranslate } from "../../../translation/translate";
import { confirmDiscard } from "@/lib/confirmDiscard";
import { dismissScope } from "@/components/shell/toast";
import { toastUndo } from "@/lib/undoRemove";
import ReactMarkdown from "react-markdown";
import { availableFrames } from "../../../libs/pilotVehicleData";
import VehicleModule from "./VehicleModule";
import {
  vehicleReducer,
  createInitialState,
  VEHICLE_ACTIONS,
} from "./vehicleReducer";


/** Bloco recolhível de um veículo (aberto por padrão). */
function Fold({ title, badge, children }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-2xl border bg-card">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-12 w-full items-center gap-2 px-4 text-left text-sm font-semibold">
        <Bot className="size-4 text-primary" />
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {badge}
        <ChevronDown className={"size-4 text-muted-foreground transition-transform " + (open ? "rotate-180" : "")} />
      </button>
      {open && <div className="flex flex-col gap-4 border-t px-4 py-4">{children}</div>}
    </div>
  );
}

export default function SpellPilotVehiclesModal({
  open,
  onClose,
  onSave,
  pilot,
}) {
  const { t } = useTranslate();
  const [state, dispatch] = useReducer(vehicleReducer, pilot, createInitialState);

  // Carrega os veículos da ficha ao abrir. Enquanto a janela está aberta, a ficha pode
  // re-renderizar (salvamento, sincronização) e trazer um `pilot` novo: isso não pode apagar o
  // veículo recém-criado e ainda não salvo, então só recarrega quando a janela abre.
  const pilotRef = useRef(pilot);
  pilotRef.current = pilot;
  const loadedRef = useRef("");
  useEffect(() => {
    const p = pilotRef.current;
    if (!open || !p) return;
    const vehicles = (p.vehicles || []).map((v) => ({ ...v, maxEnabledModules: v.maxEnabledModules ?? 3, modules: (v.modules || []).map((m) => ({ ...m })) }));
    loadedRef.current = JSON.stringify([vehicles, !!p.showInPlayerSheet]);
    dispatch({ type: VEHICLE_ACTIONS.SET_VEHICLES, payload: { vehicles } });
    dispatch({
      type: VEHICLE_ACTIONS.SET_SHOW_IN_PLAYER_SHEET,
      payload: !!p.showInPlayerSheet,
    });
  }, [open]);

  const handleAddVehicle = useCallback(() => {
    dispatch({ type: VEHICLE_ACTIONS.ADD_VEHICLE });
  }, []);

  const handleVehicleChange = useCallback((index, field, value) => {
    dispatch({
      type: VEHICLE_ACTIONS.UPDATE_VEHICLE,
      payload: { vehicleIndex: index, field, value },
    });
  }, []);

  const handleDeleteVehicle = useCallback((index) => {
    dispatch({
      type: VEHICLE_ACTIONS.DELETE_VEHICLE,
      payload: { index },
    });
  }, []);

  const handleAddModule = useCallback((vehicleIndex, moduleType) => {
    dispatch({
      type: VEHICLE_ACTIONS.ADD_MODULE,
      payload: { vehicleIndex, moduleType },
    });
  }, []);

  const handleModuleChange = useCallback((vehicleIndex, moduleIndex, field, value) => {
    dispatch({
      type: VEHICLE_ACTIONS.UPDATE_MODULE,
      payload: { vehicleIndex, moduleIndex, field, value, t },
    });
  }, [t]);

  const vehiclesRef = useRef(state.currentVehicles);
  vehiclesRef.current = state.currentVehicles;
  const handleDeleteModule = useCallback((vehicleIndex, moduleIndex) => {
    const module = vehiclesRef.current[vehicleIndex]?.modules?.[moduleIndex];
    if (!module) return;
    dispatch({ type: VEHICLE_ACTIONS.DELETE_MODULE, payload: { vehicleIndex, moduleIndex } });
    toastUndo(module.customName || t(module.name), () => dispatch({ type: VEHICLE_ACTIONS.INSERT_MODULE, payload: { vehicleIndex, moduleIndex, module } }), "pilot-vehicles");
  }, [t]);

  const handleCloneModule = useCallback((vehicleIndex, moduleIndex) => {
    dispatch({
      type: VEHICLE_ACTIONS.CLONE_MODULE,
      payload: { vehicleIndex, moduleIndex, t },
    });
  }, [t]);

  const handleShowInPlayerSheetChange = useCallback((e) => {
    dispatch({
      type: VEHICLE_ACTIONS.SET_SHOW_IN_PLAYER_SHEET,
      payload: e.target.checked,
    });
  }, []);

  const getFrameLimits = useCallback((frameName) => {
    const frame = availableFrames.find(f => f.name === frameName);
    
    return frame ? frame.limits : { weapon: 2, armor: 1, support: -1 };
  }, []);

  const getModuleTypeForLimits = useCallback((module) => {
    if (module.type === "pilot_module_armor") return "armor";
    if (module.type === "pilot_module_weapon") return "weapon";
    if (module.type === "pilot_module_support") return "support";
    return "custom";
  }, []);

  const canEquipModule = useCallback((vehicle, moduleIndex) => {
    const module = vehicle.modules[moduleIndex];
    const maxEnabledModules = vehicle.maxEnabledModules || 3; // Default to 3 if not set

    // Determine slot cost using isComplex from pilotVehicleData
    const frameType = getModuleTypeForLimits(module);
    const slotsNeeded = (frameType === "support" && module.isComplex) ? 2 : 1;

    // Count total slots used, excluding this module if it is already equipped.
    const totalUsedSlots = vehicle.modules.reduce((count, m, idx) => {
      if (!m.equipped || idx === moduleIndex) return count;
      const mType = getModuleTypeForLimits(m);
      return count + ((mType === "support" && m.isComplex) ? 2 : 1);
    }, 0);

    // Block equip when slots needed would push over the limit
    if (!module.equipped && totalUsedSlots + slotsNeeded > maxEnabledModules) {
      return false;
    }

    const frameLimits = getFrameLimits(vehicle.frame || "pilot_frame_exoskeleton");

    if (frameType === "custom") return true;
    if (frameLimits[frameType] === -1) return true;

    // For weapons, check hand slot availability
    if (frameType === "weapon") {
      const equippedWeapons = vehicle.modules.filter((m, idx) =>
        idx !== moduleIndex &&
        m.equipped &&
        getModuleTypeForLimits(m) === "weapon"
      );

      // Check if any equipped weapon uses both hands (M+O)
      const hasBothHandsWeapon = equippedWeapons.some(m => 
        m.equippedSlot === "both"
      );

      // If there's a both-hands weapon, no other weapons can be equipped
      if (hasBothHandsWeapon) return false;

      // For unequipped modules
      if (!module.equipped) {
        const mainOccupied = equippedWeapons.some(m => (m.equippedSlot || (m.isShield ? "off" : "main")) === "main");
        const offOccupied = equippedWeapons.some(m => (m.equippedSlot || (m.isShield ? "off" : "main")) === "off");

        if (module.isShield) {
          // Shield can be equipped if off hand is free or if off hand is taken by another shield (so it goes to main)
          if (!offOccupied) return true;
          
          const offHandShield = equippedWeapons.find(m => m.isShield && (m.equippedSlot === "off" || !m.equippedSlot));
          return !!offHandShield && !mainOccupied;
        }

        // Regular weapon needs either hand free
        return !mainOccupied || !offOccupied;
      }
      
      // For already equipped modules being re-evaluated
      const proposedSlot = module.equippedSlot || (module.isShield ? "off" : "main");
      
      if (proposedSlot === "both") {
        return equippedWeapons.length === 0;
      }

      const occupiedSlots = equippedWeapons.map(m => 
        m.equippedSlot || (m.isShield ? "off" : "main")
      );
      
      return !occupiedSlots.includes(proposedSlot);
    }
    
    const currentlyEquippedSlots = vehicle.modules.filter((m, idx) => 
      idx !== moduleIndex && 
      m.equipped && 
      getModuleTypeForLimits(m) === frameType
    ).reduce((count, m) => {
      return count + ((getModuleTypeForLimits(m) === "support" && m.isComplex) ? 2 : 1);
    }, 0);
    
    return currentlyEquippedSlots + slotsNeeded <= frameLimits[frameType];
  }, [getFrameLimits, getModuleTypeForLimits]);

  /** Por que o módulo não pode ser equipado agora (para mostrar ao lado do botão). */
  const equipBlockReason = (vehicle, moduleIndex) => {
    const module = vehicle.modules[moduleIndex];
    if (module.equipped || canEquipModule(vehicle, moduleIndex)) return null;
    const max = vehicle.maxEnabledModules || 3;
    const need = getModuleTypeForLimits(module) === "support" && module.isComplex ? 2 : 1;
    const used = vehicle.modules.reduce((n, m, i) => (!m.equipped || i === moduleIndex ? n : n + (getModuleTypeForLimits(m) === "support" && m.isComplex ? 2 : 1)), 0);
    if (used + need > max) return `Limite de módulos equipados (${used} de ${max}${need === 2 ? "; este ocupa 2" : ""}).`;
    if (getModuleTypeForLimits(module) === "weapon") return "As mãos do veículo já estão ocupadas.";
    return "A estrutura não aceita mais módulos deste tipo.";
  };

  const getEquippedCount = useCallback((vehicle, moduleType) => {
    if (!vehicle.modules) return 0;
    return vehicle.modules.filter(m => 
      m.equipped && getModuleTypeForLimits(m) === moduleType
    ).reduce((count, module) => {
      return count + ((getModuleTypeForLimits(module) === "support" && module.isComplex) ? 2 : 1);
    }, 0);
  }, [getModuleTypeForLimits]);

  const getSlotUsageText = useCallback((vehicle, moduleType) => {
    const frameLimits = getFrameLimits(vehicle.frame || "pilot_frame_exoskeleton", vehicle);
    const equipped = getEquippedCount(vehicle, moduleType);
    const limit = frameLimits[moduleType];
    
    if (limit === -1) return `(${equipped}/∞)`;
    return `(${equipped}/${limit})`;
  }, [getFrameLimits, getEquippedCount]);

  const isSlotUsageOverLimit = useCallback((vehicle, moduleType) => {
    const frameLimits = getFrameLimits(vehicle.frame || "pilot_frame_exoskeleton", vehicle);
    const equipped = getEquippedCount(vehicle, moduleType);
    const limit = frameLimits[moduleType];
    
    return limit !== -1 && equipped > limit;
  }, [getFrameLimits, getEquippedCount]);

  const isAnyVehicleIllegal = useMemo(() => {
    return state.currentVehicles.some((vehicle) => {
      const frameLimits = getFrameLimits(vehicle.frame || "pilot_frame_exoskeleton");
      
      // Total slots used must not exceed maxEnabledModules
      const totalSlots = (vehicle.modules || []).reduce((count, m) => {
        if (!m.equipped) return count;
        const mType = getModuleTypeForLimits(m);
        return count + ((mType === "support" && m.isComplex) ? 2 : 1);
      }, 0);
      const maxLimit = vehicle.maxEnabledModules || 3;
      if (totalSlots > maxLimit) return true;

      // Category slots used must not exceed frame limits
      const categories = ["armor", "weapon", "support"];
      for (const cat of categories) {
        const equipped = getEquippedCount(vehicle, cat);
        const limit = frameLimits[cat];
        if (limit !== -1 && equipped > limit) return true;
      }
      
      return false;
    });
  }, [state.currentVehicles, getFrameLimits, getModuleTypeForLimits, getEquippedCount]);

  const handleSave = useCallback(() => {
    if (isAnyVehicleIllegal) return;
    dismissScope("pilot-vehicles");
    onSave(pilot.index, {
      ...pilot,
      vehicles: state.currentVehicles,
      showInPlayerSheet: state.showInPlayerSheet,
    });
  }, [onSave, pilot, state.currentVehicles, state.showInPlayerSheet, isAnyVehicleIllegal]);


  const dirty = open && loadedRef.current !== "" && JSON.stringify([state.currentVehicles, !!state.showInPlayerSheet]) !== loadedRef.current;
  const requestClose = async () => {
    if (!(await confirmDiscard(dirty))) return;
    dismissScope("pilot-vehicles");
    onClose();
  };

  const passengersText = (n) => ({ 1: t("pilot_passengers_up_1"), 2: t("pilot_passengers_up_2"), 3: t("pilot_passengers_up_3") }[n] || t("None"));
  const slotsUsed = (vehicle) =>
    (vehicle.modules || []).reduce((n, m) => (!m.equipped ? n : n + (getModuleTypeForLimits(m) === "support" && m.isComplex ? 2 : 1)), 0);

  return (
    <Dialog open={!!open} onOpenChange={(v) => !v && requestClose()}>
      <DialogContent className="tw flex max-h-[94vh] flex-col gap-0 p-0 sm:max-w-4xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Bot className="size-5 text-primary" /> {t("pilot_vehicles_edit")}</DialogTitle>
          <DialogDescription>Estrutura, módulos e limites de cada veículo.</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4">
          {state.currentVehicles.map((vehicle, vi) => {
            const frame = availableFrames.find((f) => f.name === (vehicle.frame || "pilot_frame_exoskeleton"));
            const used = slotsUsed(vehicle);
            const max = vehicle.maxEnabledModules || 3;
            return (
              <Fold key={vi} title={vehicle.customName || t("pilot_vehicle")} badge={<span className={"rounded-md px-1.5 py-0.5 text-xs tabular-nums " + (used > max ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground")}>{used}/{max} módulos</span>}>
                  <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                    <Field label={t("pilot_vehicles_name")}>
                      <Input value={vehicle.customName || ""} maxLength={60} onChange={(e) => handleVehicleChange(vi, "customName", e.target.value)} />
                    </Field>
                    <HoldButton variant="ghost" className="text-destructive" onConfirm={() => handleDeleteVehicle(vi)} title="Segure para remover o veículo"><Trash2 /> {t("pilot_vehicles_remove")}</HoldButton>
                  </div>
                  <MarkdownField label={t("pilot_vehicles_description")} value={vehicle.description || ""} onChange={(v) => handleVehicleChange(vi, "description", v)} maxLength={1500} minRows={2} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label={t("pilot_frame_type")}>
                      <NativeSelect value={vehicle.frame || "pilot_frame_exoskeleton"} onChange={(v) => handleVehicleChange(vi, "frame", v)}>
                        {availableFrames.map((f) => <option key={f.name} value={f.name}>{t(f.name)}</option>)}
                      </NativeSelect>
                    </Field>
                    <Field label={t("pilot_max_enabled_modules")} hint={used > max ? `${t("Total slots used")}: ${used} / ${max}` : undefined}>
                      <Stepper value={max} onChange={(v) => handleVehicleChange(vi, "maxEnabledModules", v)} min={3} max={20} label={t("pilot_max_enabled_modules")} />
                    </Field>
                  </div>
                  {frame && (
                    <div className="rounded-xl bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
                      <p className="m-0"><b className="text-foreground">{t("pilot_passengers")}:</b> {passengersText(frame.passengers)} · <b className="text-foreground">{t("pilot_distance")}:</b> {frame.distance === 1 ? t("pilot_distance_no_mod") : `×${frame.distance}`}</p>
                      <div className="mt-1.5 [&_p]:my-1"><ReactMarkdown>{t(frame.description)}</ReactMarkdown></div>
                    </div>
                  )}
                  <section className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="m-0 mr-1 text-sm font-semibold">{t("pilot_modules")}</h3>
                      {["armor", "weapon", "support"].map((k) => (
                        <Button key={k} size="sm" variant="outline" className={isSlotUsageOverLimit(vehicle, k) ? "border-destructive text-destructive" : undefined} onClick={() => handleAddModule(vi, k)}>
                          <Plus /> {t(`pilot_module_${k}`)} <span className="tabular-nums text-muted-foreground">{getSlotUsageText(vehicle, k)}</span>
                        </Button>
                      ))}
                    </div>
                    {(vehicle.modules || []).map((module, mi) => (
                      <VehicleModule key={mi} module={module} moduleIndex={mi} vehicleIndex={vi} canEquip={canEquipModule(vehicle, mi)} blockReason={equipBlockReason(vehicle, mi)} onModuleChange={handleModuleChange} onDeleteModule={handleDeleteModule} onCloneModule={handleCloneModule} vehicle={vehicle} />
                    ))}
                    {!vehicle.modules?.length && <p className="m-0 text-sm text-muted-foreground">Nenhum módulo ainda. Use os botões acima.</p>}
                  </section>
              </Fold>
            );
          })}
          <Button variant="outline" onClick={handleAddVehicle}><Plus /> {t("pilot_vehicles_add")}</Button>
          <Toggle checked={!!state.showInPlayerSheet} onChange={(v) => handleShowInPlayerSheetChange({ target: { checked: v } })} label={t("Show in Character Sheet")} />
        </div>
        <DialogFooter className="flex-row flex-wrap items-center gap-2 border-t px-5 py-3">
          {isAnyVehicleIllegal && <span role="alert" className="mr-auto flex items-center gap-1.5 text-xs text-destructive"><AlertCircle className="size-4" /> {t("Illegal module configuration detected")}</span>}
          <Button variant="ghost" onClick={requestClose}>{t("Cancel")}</Button>
          <Button onClick={handleSave} disabled={isAnyVehicleIllegal}>{t("Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
