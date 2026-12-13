import * as React from "react";
import { motion } from "motion/react";
import { Check, Monitor, Moon, Palette, Sun } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { PALETTES, getPalette, type PaletteId } from "@/theme/palettes";
import { mix } from "@/theme/build";
import { useThemeContext, type ThemeMode } from "@/ThemeContext";

const MODES: { id: ThemeMode; label: string; icon: React.ElementType }[] = [
  { id: "light", label: "Claro", icon: Sun },
  { id: "dark", label: "Escuro", icon: Moon },
  { id: "system", label: "Sistema", icon: Monitor },
];

/** Bolinha com a cor da paleta (usada aqui e na escolha de tema do grupo). */
export function Swatch({
  id,
  selected,
  onSelect,
  size = 36,
}: {
  id: PaletteId;
  selected: boolean;
  onSelect: (id: PaletteId) => void;
  size?: number;
}) {
  const p = getPalette(id);
  return (
    <button
      type="button"
      data-slot="swatch"
      onClick={() => onSelect(id)}
      aria-pressed={selected}
      aria-label={`${p.name} — ${p.hint}`}
      title={`${p.name} · ${p.hint}`}
      className={cn(
        "relative grid place-items-center rounded-full outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      )}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${mix(p.base, "#ffffff", 0.35)} 0%, ${p.base} 60%)`,
      }}
    >
      {selected && (
        <motion.span
          layoutId={`swatch-ring-${size}`}
          className="absolute -inset-[3px] rounded-full border-2 border-foreground/70"
          transition={{ type: "spring", stiffness: 500, damping: 35 }}
        />
      )}
      {selected && <Check className="size-4 text-white drop-shadow" strokeWidth={3} />}
    </button>
  );
}

export function ModeSwitch() {
  const { mode, setMode } = useThemeContext();
  return (
    <div data-slot="mode-switch" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
      {MODES.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => setMode(id)}
          aria-pressed={mode === id}
          className={cn(
            "relative flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
            mode === id ? "text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {mode === id && (
            <motion.span
              layoutId="mode-pill"
              className="absolute inset-0 rounded-md bg-background shadow-sm"
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
            />
          )}
          <Icon className="relative size-3.5" />
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}

export default function ThemePanel() {
  const { palette, setPalette, groupPalette, followGroupThemes, setFollowGroupThemes } =
    useThemeContext();
  const current = getPalette(palette);

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Aparência">
              <Palette className="size-[18px]" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>Aparência</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-[300px] p-4">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold">Aparência</p>
            <p className="text-xs text-muted-foreground">Fica salva neste aparelho.</p>
          </div>

          <ModeSwitch />

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-muted-foreground">Paleta</span>
              <span className="text-xs text-muted-foreground">
                {current.name} · {current.hint}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-3 px-1 py-1">
              {PALETTES.map((p) => (
                <Swatch key={p.id} id={p.id} selected={palette === p.id} onSelect={setPalette} />
              ))}
            </div>
          </div>

          <label className="flex items-start justify-between gap-3 rounded-lg border p-3">
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">Usar o tema do grupo</span>
              <span className="block text-xs text-muted-foreground">
                {groupPalette && followGroupThemes
                  ? `Agora: ${getPalette(groupPalette).name}, do grupo aberto.`
                  : "Dentro de um grupo, usa a paleta que o mestre escolheu."}
              </span>
            </span>
            <Switch checked={followGroupThemes} onCheckedChange={setFollowGroupThemes} />
          </label>
        </div>
      </PopoverContent>
    </Popover>
  );
}
