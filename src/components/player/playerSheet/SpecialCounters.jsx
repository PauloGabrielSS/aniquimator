import React, { useState } from "react";
import { toastUndo } from "@/lib/undoRemove";
import { Info, Minus, Plus, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import NumberField from "./NumberField";
import AnimatedStatBar from "./AnimatedStatBar";
import { counterColor, counterIcon } from "./CharacterOverview";
import { classResources, clampCounter, playerCounters } from "../../../libs/classResources";

/**
 * Pontos especiais (Comércio, Túmulo, Alma…) no painel de controles.
 * Os da ficha aparecem sozinhos; outros podem ser adicionados à mão.
 */
/** `stacked`: um por linha, para o balão da barra do alto. */
export default function SpecialCounters({ player, setPlayer, isEditMode = true, stacked = false }) {
  const counters = playerCounters(player);
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customMax, setCustomMax] = useState("");

  const setValue = (key, value, max) =>
    setPlayer((prev) => ({
      ...prev,
      counters: { ...(prev.counters || {}), [key]: clampCounter(value, max) },
    }));

  const addCatalog = (key) =>
    setPlayer((prev) => ({
      ...prev,
      counterKeys: Array.from(new Set([...(prev.counterKeys || []), key])),
    }));

  const remove = (c) => {
    let gone;
    setPlayer((prev) => {
      gone = { value: prev.counters?.[c.key], key: (prev.counterKeys || []).includes(c.key), custom: (prev.customCounters || []).find((x) => x.id === c.key) };
      const values = { ...(prev.counters || {}) };
      delete values[c.key];
      return {
        ...prev,
        counters: values,
        counterKeys: (prev.counterKeys || []).filter((k) => k !== c.key),
        customCounters: (prev.customCounters || []).filter((x) => x.id !== c.key),
      };
    });
    toastUndo(
      c.label || c.name || gone?.custom?.name || "contador",
      () =>
        setPlayer((prev) => ({
          ...prev,
          counters: { ...(prev.counters || {}), ...(gone.value !== undefined && { [c.key]: gone.value }) },
          counterKeys: gone.key ? [...(prev.counterKeys || []), c.key] : prev.counterKeys || [],
          customCounters: gone.custom ? [...(prev.customCounters || []), gone.custom] : prev.customCounters || [],
        })),
      "sheet"
    );
  };

  const addCustom = (e) => {
    e?.preventDefault();
    const name = customName.trim().slice(0, 40);
    if (!name) return;
    const max = customMax === "" ? null : Math.max(1, Math.min(999, Number(customMax) || 1));
    setPlayer((prev) => ({
      ...prev,
      customCounters: [...(prev.customCounters || []), { id: "c" + Date.now().toString(36), name, max }],
    }));
    setCustomOpen(false);
    setCustomName("");
    setCustomMax("");
  };

  const shown = new Set(counters.map((c) => c.key));
  const available = classResources.filter((r) => !shown.has(r.key));

  if (!counters.length && !isEditMode) return null;

  return (
    <div data-slot="special-counters">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">
          <Sparkles className="size-4" style={{ color: "var(--brand)" }} /> Pontos especiais
        </h3>
        {isEditMode && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <Plus /> Adicionar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-80 w-72 overflow-y-auto">
              <DropdownMenuLabel>Dos livros</DropdownMenuLabel>
              {available.map((r) => (
                <DropdownMenuItem key={r.key} onSelect={() => addCatalog(r.key)} className="flex-col items-start gap-0">
                  <span className="font-medium">{r.name}</span>
                  <span className="text-xs text-muted-foreground">{r.sourceLabel}</span>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setCustomOpen(true)}>
                <Plus /> Criar contador personalizado
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {!counters.length && (
        <p className="rounded-xl border border-dashed px-3 py-3 text-sm text-muted-foreground">
          Nenhum por enquanto. Eles aparecem sozinhos quando o personagem tem um poder que os usa
          (ex.: Mercador com Ventos do Comércio, Necromante, Forjador de Almas, Maré Crescente e algumas
          peculiaridades).
        </p>
      )}

      <div className={cn("grid gap-2", !stacked && "md:grid-cols-2")}>
        {counters.map((c) => {
          const CIcon = counterIcon(player, c.key);
          const color = counterColor(c.key);
          return (
          <div key={c.key} className="flex flex-col gap-2 rounded-xl border px-3 py-2" style={{ borderColor: `color-mix(in oklab, ${color} 35%, var(--border))` }}>
          {/* Sem espaço, os botões descem para a linha de baixo (à direita) em vez de sair do card. */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg" style={{ color, background: `color-mix(in oklab, ${color} 14%, transparent)` }}>
              <CIcon className="size-5" />
            </span>
            <div className="min-w-[min(8rem,100%)] flex-1">
              <div className="flex items-center gap-1">
                <span className="break-words sm:truncate text-sm font-semibold">{c.name}</span>
                {c.resource && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-muted-foreground" aria-label={`Sobre ${c.name}`}>
                        <Info className="size-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-72">
                      <p className="font-semibold">{c.resource.sourceLabel}</p>
                      <p>{c.resource.hint}</p>
                      <p className="opacity-75">{c.resource.book}</p>
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
              <p className="break-words sm:truncate text-xs text-muted-foreground">
                {c.auto ? (c.resource.maxLabel ? `Máx. ${c.resource.maxLabel}` : "Da ficha") : c.custom ? "Personalizado" : "Adicionado à mão"}
                {c.resource?.resetOnScene ? " · zera no fim da cena" : ""}
              </p>
            </div>
            {isEditMode ? (
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <Button variant="outline" size="icon-sm" aria-label={`Diminuir ${c.name}`} onClick={() => setValue(c.key, c.current - 1, c.max)}>
                  <Minus />
                </Button>
                <NumberField value={c.current} max={c.max} ariaLabel={c.name} className="h-8 w-11" onCommit={(v) => setValue(c.key, v, c.max)} />
                {c.max !== null && <span className="text-xs text-muted-foreground tabular-nums">/{c.max}</span>}
                <Button variant="outline" size="icon-sm" aria-label={`Aumentar ${c.name}`} onClick={() => setValue(c.key, c.current + 1, c.max)}>
                  <Plus />
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={`Zerar ${c.name}`} onClick={() => setValue(c.key, 0, c.max)}>
                      <RotateCcw />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Zerar</TooltipContent>
                </Tooltip>
                {!c.auto && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Remover ${c.name}`} onClick={() => remove(c)}>
                        <X />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Remover contador</TooltipContent>
                  </Tooltip>
                )}
              </div>
            ) : (
              <span className="text-sm font-semibold tabular-nums">
                {c.current}
                {c.max !== null && <span className="text-muted-foreground">/{c.max}</span>}
              </span>
            )}
          </div>
          {/* Com máximo, uma barra na cor da classe: os mesmos efeitos de PV/PM/PI, e o ícone cai ou sobe a cada ponto. */}
          {c.max ? (
            <AnimatedStatBar barOnly label={c.name} value={c.current} max={c.max} color={color} trail={`color-mix(in oklab, ${color} 30%, transparent)`} particle={CIcon} />
          ) : null}
          </div>
          );
        })}
      </div>

      <Dialog open={customOpen} onOpenChange={setCustomOpen}>
        <DialogContent className="tw sm:max-w-sm">
          <form onSubmit={addCustom} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Novo contador</DialogTitle>
              <DialogDescription>Para regras da casa, itens com cargas, munição…</DialogDescription>
            </DialogHeader>
            <Input autoFocus placeholder="Nome" maxLength={40} value={customName} onChange={(e) => setCustomName(e.target.value)} />
            <Input
              placeholder="Máximo (opcional)"
              inputMode="numeric"
              value={customMax}
              onChange={(e) => setCustomMax(e.target.value.replace(/\D/g, "").slice(0, 3))}
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCustomOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={!customName.trim()}>
                Criar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
