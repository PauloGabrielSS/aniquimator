import * as React from "react";
import { motion } from "motion/react";
import { Check, Monitor, Moon, MoonStar, Palette, Pipette, Sun } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { PALETTES, getPalette, type PaletteId } from "@/theme/palettes";
import { luminance, mix } from "@/theme/build";
import { useThemeContext, type ThemeMode, type ThemeStyle } from "@/ThemeContext";
import ColorPicker from "./ColorPicker";

const MODES: { id: ThemeMode; label: string; hint: string; icon: React.ElementType }[] = [
  { id: "light", label: "Claro", hint: "Fundo claro", icon: Sun },
  { id: "dark", label: "Escuro", hint: "Fundo cinza-escuro", icon: Moon },
  { id: "black", label: "Dark", hint: "Fundo preto total (ótimo em telas OLED)", icon: MoonStar },
  { id: "system", label: "Sistema", hint: "Segue o claro/escuro do aparelho", icon: Monitor },
];

/** Sugestões rápidas para a cor personalizada. */
const QUICK_COLORS = ["#0f766e", "#1d4ed8", "#7c3aed", "#be185d", "#b91c1c", "#c2410c", "#a16207", "#15803d", "#334155", "#0e7490"];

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
    <div data-slot="mode-switch" className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
      {MODES.map(({ id, label, hint, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => setMode(id)}
          aria-pressed={mode === id}
          title={hint}
          className={cn(
            "relative flex flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1.5 text-[11px] font-medium transition-colors",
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

/** Escolha do tema visual (detalhes), independente das cores. */
function StylePicker() {
  const { themeStyle, setThemeStyle } = useThemeContext();
  const options: { id: ThemeStyle; name: string; hint: string }[] = [
    { id: "default", name: "Padrão", hint: "Limpo, sem textura" },
    { id: "arcano", name: "Arcano", hint: "Colmeia e losangos" },
    { id: "masmorra", name: "Masmorra", hint: "Pedras e tijolos" },
  ];
  // Mesmos desenhos do CSS (máscaras), para a prévia seguir o tema.
  const preview: Record<string, { bg: string; size: string; head: string; headSize: string }> = {
    arcano: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='100'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.6'%3E%3Cpath d='M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100'/%3E%3Cpath d='M28 0L28 34L0 50L0 84L28 100L56 84L56 50L28 34'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "28px 50px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpath d='M11 0L22 11L11 22L0 11Z' fill='none' stroke='%23000' stroke-width='1.4'/%3E%3C/svg%3E\")",
      headSize: "11px 11px",
    },
    masmorra: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='48'%3E%3Cg fill='none' stroke='%23000' stroke-width='2.4'%3E%3Cpath d='M0 1H96M0 24H96M0 47H96M30 1V24M78 1V24M6 24V47M54 24V47'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "40px 20px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='16'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.6'%3E%3Cpath d='M0 0.8H32M0 8H32M0 15.2H32M10 0.8V8M26 0.8V8M2 8V15.2M18 8V15.2'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "16px 8px",
    },
  };
  return (
    <div className="space-y-2">
      <span className="text-xs font-medium text-muted-foreground">Tema</span>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => {
          const on = themeStyle === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => setThemeStyle(o.id)}
              className={cn(
                "overflow-hidden rounded-lg border text-left transition-colors",
                on ? "border-primary ring-2 ring-primary/30" : "hover:border-foreground/30"
              )}
            >
              <span className="relative block h-12 overflow-hidden bg-muted">
                {preview[o.id] && (
                  <span
                    className="absolute inset-0 bg-foreground opacity-[0.16]"
                    style={{ WebkitMaskImage: preview[o.id].bg, maskImage: preview[o.id].bg, WebkitMaskSize: preview[o.id].size, maskSize: preview[o.id].size }}
                  />
                )}
                <span className="absolute inset-x-2 bottom-2 flex h-5 items-center overflow-hidden rounded-md border bg-card px-1.5">
                  {preview[o.id] && (
                    <span
                      className="absolute inset-0 bg-primary opacity-40"
                      style={{ WebkitMaskImage: preview[o.id].head, maskImage: preview[o.id].head, WebkitMaskSize: preview[o.id].headSize, maskSize: preview[o.id].headSize }}
                    />
                  )}
                  <span className="relative h-1.5 w-10 rounded-full bg-primary/60" />
                </span>
              </span>
              <span className="block px-2 py-1.5">
                <span className="flex items-center justify-between text-xs font-semibold">
                  {o.name}
                  {on && <Check className="size-3.5 text-primary" />}
                </span>
                <span className="block text-[10px] text-muted-foreground">{o.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Bolinha da paleta personalizada: arco-íris quando não está em uso. */
function CustomSwatch({ selected, color, onSelect, size = 36 }: { selected: boolean; color: string; onSelect: () => void; size?: number }) {
  return (
    <button
      type="button"
      data-slot="swatch"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label="Cor personalizada"
      title="Personalizada · escolha qualquer cor"
      className="relative grid place-items-center rounded-full outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      style={{
        width: size,
        height: size,
        background: selected
          ? `linear-gradient(135deg, ${mix(color, "#ffffff", 0.35)} 0%, ${color} 60%)`
          : "conic-gradient(from 0deg, #ef4444, #f59e0b, #84cc16, #10b981, #06b6d4, #6366f1, #d946ef, #ef4444)",
      }}
    >
      {selected && (
        <motion.span
          layoutId={`swatch-ring-${size}`}
          className="absolute -inset-[3px] rounded-full border-2 border-foreground/70"
          transition={{ type: "spring", stiffness: 500, damping: 35 }}
        />
      )}
      {selected ? (
        <Check className="size-4 drop-shadow" strokeWidth={3} style={{ color: luminance(color) > 0.36 ? "#111" : "#fff" }} />
      ) : (
        <Pipette className="size-4 text-white drop-shadow" />
      )}
    </button>
  );
}

function CustomColorEditor() {
  const { customColor, setCustomColor } = useThemeContext();
  const [draft, setDraft] = React.useState(customColor);
  React.useEffect(() => setDraft(customColor), [customColor]);
  const lum = luminance(customColor);
  const warn = lum > 0.6 ? "Cor muito clara: no modo claro alguns detalhes podem ficar fracos." : lum < 0.012 ? "Cor muito escura: no modo escuro os destaques ficam discretos." : "";
  return (
    <div className="space-y-2 rounded-lg border p-3">
      <ColorPicker value={customColor} onChange={setCustomColor} />
      <div className="flex items-center gap-2">
        <span className="size-9 shrink-0 rounded-lg border shadow-sm" style={{ background: customColor }} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium">Cor principal</p>
          <input
            value={draft}
            onChange={(e) => {
              let v = e.target.value.trim();
              if (v && !v.startsWith("#")) v = "#" + v;
              setDraft(v.slice(0, 7));
              if (/^#[0-9a-f]{6}$/i.test(v)) setCustomColor(v);
            }}
            onBlur={() => setDraft(customColor)}
            spellCheck={false}
            aria-label="Código da cor (hex)"
            className="mt-0.5 h-7 w-full rounded-md border bg-background px-2 font-mono text-xs uppercase outline-none focus:border-primary"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {QUICK_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCustomColor(c)}
            aria-label={`Usar ${c}`}
            className={cn("size-5 rounded-full border transition-transform hover:scale-110", customColor === c && "ring-2 ring-foreground/60 ring-offset-1 ring-offset-background")}
            style={{ background: c }}
          />
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">Todo o resto (fundos, bordas, modo escuro) é calculado a partir desta cor.</p>
      {warn && <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">{warn}</p>}
    </div>
  );
}

export default function ThemePanel() {
  const { palette, setPalette, customColor, groupPalette, followGroupThemes, setFollowGroupThemes } =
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
      <PopoverContent align="end" className="w-[320px] p-4">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold">Aparência</p>
            <p className="text-xs text-muted-foreground">Fica salva neste aparelho.</p>
          </div>

          <ModeSwitch />

          <StylePicker />

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-muted-foreground">Paleta</span>
              <span className="text-xs text-muted-foreground">
                {current.name} · {current.hint}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-3 px-1 py-1">
              {PALETTES.map((p) => (
                <Swatch key={p.id} id={p.id} selected={palette === p.id} onSelect={setPalette} />
              ))}
              <CustomSwatch selected={palette === "custom"} color={customColor} onSelect={() => setPalette("custom")} />
            </div>
          </div>

          {palette === "custom" && <CustomColorEditor />}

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
