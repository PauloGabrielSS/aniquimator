import React from "react";
import { EyeOff, Pencil, Settings2, TriangleAlert } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import attributes from "../../../libs/attributes";
import { availableFrames } from "../../../libs/pilotVehicleData";
import { ModuleBadge, VehicleBadge } from "./VehicleBadge";
import { HowItWorks } from "./TinkererParts";

const CUSTOM = ["pilot_custom_armor", "pilot_custom_weapon", "pilot_custom_support"];
const GROUPS = [
  ["armor", "Armadura"],
  ["weapon", "Armas"],
  ["support", "Suporte"],
  ["custom", "Personalizados"],
];
const PASSENGERS = { 1: "pilot_passengers_up_1", 2: "pilot_passengers_up_2", 3: "pilot_passengers_up_3" };
const plus = (n) => `${n < 0 ? "−" : "+"}${Math.abs(n)}`;

/** Veículos do Piloto (aba Feitiços): estrutura, módulos e o que está equipado. */
export default function SpellPilot({ pilot, onEditVehicles, isEditMode, onEdit, onModuleChange, onVehicleChange }) {
  const { t } = useTranslate();
  const hidden = pilot.showInPlayerSheet === false;
  const vehicles = pilot.vehicles || [];

  const getFrameLimits = (vehicle) => {
    const frame = availableFrames.find(f => f.name === (vehicle.frame || "pilot_frame_exoskeleton"));
    
    return frame ? frame.limits : { weapon: 2, armor: 1, support: -1 };
  };

  const getModuleTypeForLimits = (module) => {
    if (module.type === "pilot_module_armor") return "armor";
    if (module.type === "pilot_module_weapon") return "weapon";
    if (module.type === "pilot_module_support") return "support";
    return "custom";
  };

  const getEquippedCount = (vehicle, moduleType) => {
    if (!vehicle.modules) return 0;
    return vehicle.modules.filter(m =>
      m.equipped && getModuleTypeForLimits(m) === moduleType
    ).reduce((count, module) => {
      // Complex support modules take 2 slots
      return count + ((getModuleTypeForLimits(module) === "support" && module.isComplex) ? 2 : 1);
    }, 0);
  };

  const canEquipModule = (vehicle, moduleIndex) => {
    const module = vehicle.modules[moduleIndex];
    const frameLimits = getFrameLimits(vehicle);
    const maxEnabledModules = vehicle.maxEnabledModules || 3;

    // Determine slot cost using isComplex from pilotVehicleData
    const frameType = getModuleTypeForLimits(module);
    const slotsNeeded = (frameType === "support" && module.isComplex) ? 2 : 1;

    // Count total slots used
    const totalUsedSlots = vehicle.modules.reduce((count, m, idx) => {
      if (!m.equipped || idx === moduleIndex) return count;
      const mType = getModuleTypeForLimits(m);
      return count + ((mType === "support" && m.isComplex) ? 2 : 1);
    }, 0);

    // Block when slots needed would exceed the limit
    if (!module.equipped && totalUsedSlots + slotsNeeded > maxEnabledModules) {
      return false;
    }

    // Check if unlimited slots for this type
    if (frameLimits[frameType] === -1) return true; // Unlimited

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
      // Complex support modules take 2 slots
      return count + ((getModuleTypeForLimits(m) === "support" && m.isComplex) ? 2 : 1);
    }, 0);

    // Check if this module would fit
    return currentlyEquippedSlots + slotsNeeded <= frameLimits[frameType];
  };

  const moduleName = (m) => (CUSTOM.includes(m.name) ? m.customName || t(m.name) : t(m.name));
  const moduleText = (m) => (CUSTOM.includes(m.name) ? m.description : m.description ? t(m.description) : "");
  const stats = (m) => {
    if (m.type === "pilot_module_weapon") {
      const prec = Number(m.prec) || 0;
      return [
        ["Precisão", `【${t(attributes[m.att1 || "might"].shortcaps)} + ${t(attributes[m.att2 || "dexterity"].shortcaps)}】${prec ? ` ${plus(prec)}` : ""}`],
        ["Dano", `【RA ${plus(Number(m.damage) || 0)}】`],
      ];
    }
    if (m.type === "pilot_module_armor") {
      const value = (n, die) => (m.martial ? String(n || 0) : n > 0 ? `${t(die)} + ${n}` : t(die));
      return [
        ["DEF", value(Number(m.def) || 0, "DEX die")],
        ["DEF M.", value(Number(m.mdef) || 0, "INS die")],
      ];
    }
    return [];
  };

  return (
    <div className="tw flex flex-col gap-3">
      <HowItWorks title="Como o veículo funciona">
        <ReactMarkdown>{t("pilot_details_1")}</ReactMarkdown>
      </HowItWorks>
      {isEditMode && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={onEditVehicles}><Pencil className="size-4" /> Editar veículos</Button>
          <Button size="sm" variant="outline" onClick={onEdit}><Settings2 className="size-4" /> Configurar</Button>
          {hidden && <span className="flex items-center gap-1 text-xs text-muted-foreground"><EyeOff className="size-3.5" /> Oculto na ficha</span>}
        </div>
      )}
      {vehicles.length === 0 && (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("pilot_vehicles_not_available")}</p>
      )}
      {vehicles.map((vehicle, i) => {
        const frame = availableFrames.find((f) => f.name === (vehicle.frame || "pilot_frame_exoskeleton"));
        const modules = (vehicle.modules || []).map((m, originalIndex) => ({ ...m, originalIndex }));
        const used = ["weapon", "armor", "support"].reduce((n, k) => n + getEquippedCount(vehicle, k), 0);
        const max = vehicle.maxEnabledModules || 3;
        const limits = getFrameLimits(vehicle);
        return (
          <article key={i} className={cn("overflow-hidden rounded-2xl border bg-card text-left", vehicle.enabled && "border-primary/50")}>
            <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-primary/10 px-3 py-2.5">
              <VehicleBadge vehicle={vehicle} />
              <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-0">
                <h4 className="m-0 break-words font-bold leading-tight">{vehicle.customName || t("pilot_vehicle")}</h4>
                <p className="m-0 text-xs text-muted-foreground">
                  {t(vehicle.frame || "pilot_frame_exoskeleton")}
                  {frame && ` · ${t("pilot_passengers")}: ${PASSENGERS[frame.passengers] ? t(PASSENGERS[frame.passengers]).toLowerCase() : "nenhum"} · ${t("pilot_distance")}: ${frame.distance === 1 ? "normal" : `×${frame.distance}`}`}
                </p>
              </div>
              <span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums", used > max ? "bg-destructive/15 text-destructive" : "bg-background/70")}>
                {used}/{max} módulos
              </span>
              {isEditMode && (
                <Button size="sm" variant={vehicle.enabled ? "default" : "outline"} aria-pressed={!!vehicle.enabled} onClick={() => onVehicleChange?.(i, "enabled", !vehicle.enabled)}>
                  {vehicle.enabled ? "Em uso" : "Usar"}
                </Button>
              )}
            </header>
            {modules.length === 0 && <p className="px-3 py-4 text-center text-sm text-muted-foreground">{t("pilot_module_no_available")}</p>}
            {GROUPS.map(([type, label]) => {
              const list = modules.filter((m) => getModuleTypeForLimits(m) === type);
              if (!list.length) return null;
              return (
                <section key={type}>
                  <h5 className="m-0 flex items-center justify-between bg-muted/50 px-3 py-1 text-xs font-semibold text-muted-foreground">
                    {label}
                    {type !== "custom" && <span className="tabular-nums">{getEquippedCount(vehicle, type)}/{limits[type] === -1 ? "∞" : limits[type]}</span>}
                  </h5>
                  <ul className="m-0 divide-y">
                    {list.map((m) => {
                      const set = (field, value) => onModuleChange?.(i, m.originalIndex, field, value);
                      const slot = m.equippedSlot || (m.isShield ? "off" : "main");
                      // Escudo só vai à mão principal com outro escudo na secundária.
                      const blocked = {
                        main: m.isShield && !modules.some((o) => o.originalIndex !== m.originalIndex && o.equipped && o.isShield && (o.equippedSlot || "off") === "off"),
                        off: !m.isShield && modules.some((o) => o.equipped && o.isShield && o.equippedSlot === "off"),
                      };
                      const text = moduleText(m);
                      return (
                        <li key={m.originalIndex} className={cn("px-3 py-2.5", m.equipped ? "bg-primary/5" : "opacity-80")}>
                          <div className="flex flex-wrap items-center gap-2">
                            <ModuleBadge module={m} />
                            <span className={cn("min-w-0 flex-1 break-words text-sm font-semibold", isEditMode && type === "weapon" && m.equipped && "basis-[calc(100%-3.5rem)] sm:basis-0")}>
                              {moduleName(m)}
                              {m.cumbersome && (
                                <span className="ml-1.5 inline-flex items-center gap-0.5 text-[0.6875rem] font-medium text-amber-700 dark:text-amber-300"><TriangleAlert className="size-3" /> Volumoso</span>
                              )}
                              {m.isComplex && <span className="ml-1.5 text-[0.6875rem] font-medium text-muted-foreground">2 espaços</span>}
                            </span>
                            {isEditMode && m.equipped && type === "weapon" && (
                              m.cumbersome ? (
                                <span className="rounded-md bg-muted px-2 py-1 text-xs">Duas mãos</span>
                              ) : (
                                <span role="radiogroup" aria-label={`Mão de ${moduleName(m)}`} className="flex gap-0.5 rounded-lg bg-muted p-0.5">
                                  {[["main", "Principal"], ["off", "Secundária"]].map(([v, name]) => (
                                    <button key={v} type="button" role="radio" aria-checked={slot === v} disabled={blocked[v] && slot !== v} onClick={() => slot !== v && set("equippedSlot", v)} className={cn("min-h-7 rounded-md px-2 text-xs font-medium disabled:opacity-40", slot === v ? "bg-background shadow-sm" : "text-muted-foreground")}>
                                      {name}
                                    </button>
                                  ))}
                                </span>
                              )
                            )}
                            {isEditMode ? (
                              <Button size="sm" variant={m.equipped ? "default" : "outline"} aria-pressed={!!m.equipped} disabled={!m.equipped && !canEquipModule(vehicle, m.originalIndex)} onClick={() => set("equipped", !m.equipped)}>
                                {m.equipped ? "Equipado" : "Equipar"}
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">{m.equipped ? "Equipado" : "Guardado"}</span>
                            )}
                          </div>
                          {stats(m).length > 0 && (
                            <p className="m-0 mt-1.5 flex flex-wrap gap-1">
                              {stats(m).map(([k, v]) => (
                                <span key={k} className="rounded-md bg-muted/70 px-1.5 py-0.5 text-xs"><span className="text-muted-foreground">{k}</span> <b>{v}</b></span>
                              ))}
                            </p>
                          )}
                          {text?.trim() && <div className="mt-1 text-sm text-foreground/85 [&_p]:m-0"><ReactMarkdown>{text}</ReactMarkdown></div>}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </article>
        );
      })}
    </div>
  );
}
