import { BODY_FONTS, CARD_LOOKS, DENSITIES, RADII, RESOURCE_COLORS, TITLE_FONTS, setLayoutPref, setLayoutPrefs, useLayoutPrefs, type LayoutKey } from "@/lib/layoutPrefs";
import { CLOUD } from "@local-db/config";
import { toast } from "./toast";
import { Input } from "@/components/ui/input";
import * as React from "react";
import { motion } from "motion/react";
import { Check, ChevronDown, Copy, Type, ImageIcon, Monitor, Moon, MoonStar, Palette, Pipette, RotateCcw, SlidersHorizontal, Sparkles, Sun, Volume2, VolumeX } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { PALETTES, getPalette, type PaletteId, type PersonalPaletteId } from "@/theme/palettes";
import { luminance, mix } from "@/theme/build";
import { useThemeContext, type ThemeMode } from "@/ThemeContext";
import { STYLES, styleOf, type StyleKind, type ThemeStyle } from "@/theme/styles";
import { Scene } from "./ThemeScene";
import ColorPicker from "./ColorPicker";
import ColorPopover, { cssColorHex } from "./ColorPopover";
import BackgroundPicker from "./BackgroundPicker";
import { useLiveColor } from "./useLiveColor";
import { revealTheme } from "./revealTheme";
import { playSfx, setSfxOn, setSfxVolume, setUiSfxOn, useSfxOn, useSfxVolume, useUiSfxOn, volumeLocked } from "@/lib/sfx";
import { setMotionPref, systemReduces, useMotionPref, useReducedMotion, type MotionLevel } from "@/lib/motionPref";

// Cores de PV, PM e PI pensadas para enxergar: paleta Okabe-Ito (daltonismo) e uma de alto contraste.
const RESOURCE_PRESETS = [
  { name: "Daltonismo", hint: "Laranja, azul e verde-azulado: dá para distinguir com os tipos mais comuns de daltonismo", colors: { hpColor: "#d55e00", mpColor: "#0072b2", ipColor: "#009e73" } },
  { name: "Alto contraste", hint: "Cores mais escuras e saturadas, que se destacam do fundo claro", colors: { hpColor: "#b91c1c", mpColor: "#1d4ed8", ipColor: "#047857" } },
];
const RESOURCE_SWATCHES = ["#e11d48", "#d55e00", "#b91c1c", "#f97316", "#0284c7", "#0072b2", "#1d4ed8", "#7c3aed", "#059669", "#009e73", "#047857", "#65a30d", "#d4a017", "#78716c"];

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
          layoutDependency={selected}
          className="absolute -inset-[3px] rounded-full border-2 border-foreground/70"
          transition={{ type: "spring", stiffness: 1000, damping: 50 }}
        />
      )}
      {selected && <Check className="size-4 text-white drop-shadow" strokeWidth={3} />}
    </button>
  );
}

function ModeSwitch() {
  const { mode, setMode } = useThemeContext();
  return (
    <div data-slot="mode-switch" className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
      {MODES.map(({ id, label, hint, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={(e) => mode !== id && revealTheme(e.currentTarget, () => setMode(id))}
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
              layoutDependency={mode}
              className="absolute inset-0 rounded-md bg-background shadow-sm"
              transition={{ type: "spring", stiffness: 1000, damping: 54 }}
            />
          )}
          <Icon className="relative size-3.5" />
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}

const KINDS: { id: StyleKind; label: string; icon: React.ElementType }[] = [
  { id: "static", label: "Estáticos", icon: ImageIcon },
  { id: "animated", label: "Animados", icon: Sparkles },
];

/** Lista de temas, em estáticos e animados. Usada aqui e na aparência da ficha (`value` null = nenhum escolhido). */
export function StyleList({ value, onPick, className }: { value: string | null; onPick: (id: string) => void; className?: string }) {
  const current = value ? styleOf(value) : null;
  const [kind, setKind] = React.useState<StyleKind>(current?.kind || "static");
  const calm = useReducedMotion();
  // A lista rola por dentro, para o menu não crescer. Abre com o tema em uso à vista.
  const grid = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const el = grid.current;
    const on = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el) el.scrollTop = on ? on.offsetTop - el.offsetTop - (el.clientHeight - on.offsetHeight) / 2 : 0;
  }, [kind]);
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
    celeste: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='90'%3E%3Cg fill='%23000'%3E%3Ccircle cx='10' cy='12' r='1'/%3E%3Ccircle cx='52' cy='8' r='0.7'/%3E%3Ccircle cx='34' cy='40' r='1.3'/%3E%3Ccircle cx='78' cy='56' r='0.8'/%3E%3Ccircle cx='18' cy='70' r='0.7'/%3E%3Ccircle cx='60' cy='82' r='1.1'/%3E%3Ccircle cx='84' cy='20' r='0.6'/%3E%3Cpath d='M66 26l1.6 4.4L72 32l-4.4 1.6L66 38l-1.6-4.4L60 32l4.4-1.6z'/%3E%3Cpath d='M18 40l1 2.6l2.6 1l-2.6 1l-1 2.6l-1-2.6l-2.6-1l2.6-1z'/%3E%3C/g%3E%3Cpath d='M10 12L34 40L18 70M66 32L78 56' fill='none' stroke='%23000' stroke-width='0.5' stroke-dasharray='2 3'/%3E%3C/svg%3E\")",
      size: "45px 45px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Cg fill='%23000'%3E%3Ccircle cx='5' cy='6' r='0.9'/%3E%3Ccircle cx='15' cy='3' r='0.6'/%3E%3Ccircle cx='9' cy='19' r='0.7'/%3E%3Cpath d='M18 12l0.9 2.4l2.4 0.9l-2.4 0.9l-0.9 2.4l-0.9-2.4l-2.4-0.9l2.4-0.9z'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "14px 14px",
    },
    draconico: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.2'%3E%3Cpath d='M0 20a20 20 0 0 1 40 0'/%3E%3Cpath d='M-20 40a20 20 0 0 1 40 0M20 40a20 20 0 0 1 40 0'/%3E%3Cpath d='M6 20a14 14 0 0 1 28 0M-14 40a14 14 0 0 1 28 0M26 40a14 14 0 0 1 28 0' stroke-width='0.6' stroke-dasharray='1.5 2.5'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "20px 20px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.2'%3E%3Cpath d='M0 20a20 20 0 0 1 40 0'/%3E%3Cpath d='M-20 40a20 20 0 0 1 40 0M20 40a20 20 0 0 1 40 0'/%3E%3Cpath d='M6 20a14 14 0 0 1 28 0M-14 40a14 14 0 0 1 28 0M26 40a14 14 0 0 1 28 0' stroke-width='0.6' stroke-dasharray='1.5 2.5'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "10px 10px",
    },
    tapecaria: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cpath d='M20 0L40 20L20 40L0 20Z' fill='%23000' fill-opacity='0.35'/%3E%3Cpath d='M0 0L40 40M40 0L0 40' fill='none' stroke='%23000' stroke-width='1' stroke-dasharray='2.5 3'/%3E%3C/svg%3E\")",
      size: "24px 24px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14'%3E%3Cg stroke='%23000' fill='none'%3E%3Cpath d='M0 7H14M7 0V14' stroke-width='2' stroke-opacity='0.55'/%3E%3Cpath d='M0 2.5H14M2.5 0V14' stroke-width='0.7'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "8px 8px",
    },
    cartas: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Cg fill='%23000'%3E%3Cpath transform='translate%286 6%29 rotate%280 5 5%29 scale%281%29' d='M5 9C2 6.5 0 4.8 0 2.8C0 1.2 1.2 0 2.7 0C3.7 0 4.5 0.6 5 1.4C5.5 0.6 6.3 0 7.3 0C8.8 0 10 1.2 10 2.8C10 4.8 8 6.5 5 9Z'/%3E%3Cpath transform='translate%2838 6%29 rotate%280 5 5%29 scale%281%29' d='M5 0C8 3 10 4.6 10 6.4C10 7.8 8.9 8.8 7.6 8.8C6.8 8.8 6 8.4 5.6 7.8L6.4 10H3.6L4.4 7.8C4 8.4 3.2 8.8 2.4 8.8C1.1 8.8 0 7.8 0 6.4C0 4.6 2 3 5 0Z'/%3E%3Cg transform='translate%2822 38%29 scale%281%29'%3E%3Ccircle cx='5' cy='2.5' r='2.3'/%3E%3Ccircle cx='2.5' cy='6' r='2.3'/%3E%3Ccircle cx='7.5' cy='6' r='2.3'/%3E%3Cpath d='M4.3 6.5L3.6 10H6.4L5.7 6.5Z'/%3E%3C/g%3E%3Cpath transform='translate%2848 38%29 rotate%280 5 5%29 scale%281%29' d='M5 0L9 5L5 10L1 5Z'/%3E%3C/g%3E%3Cg fill='none' stroke='%23000' stroke-width='0.7' stroke-dasharray='1.5 2.5'%3E%3Crect x='1.5' y='1.5' width='29' height='29' rx='4'/%3E%3Crect x='33.5' y='33.5' width='29' height='29' rx='4'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "32px 32px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='18'%3E%3Cg fill='%23000'%3E%3Cpath transform='translate%282 4%29 rotate%280 5 5%29 scale%280.9%29' d='M5 9C2 6.5 0 4.8 0 2.8C0 1.2 1.2 0 2.7 0C3.7 0 4.5 0.6 5 1.4C5.5 0.6 6.3 0 7.3 0C8.8 0 10 1.2 10 2.8C10 4.8 8 6.5 5 9Z'/%3E%3Cpath transform='translate%2820 4%29 rotate%280 5 5%29 scale%280.9%29' d='M5 0C8 3 10 4.6 10 6.4C10 7.8 8.9 8.8 7.6 8.8C6.8 8.8 6 8.4 5.6 7.8L6.4 10H3.6L4.4 7.8C4 8.4 3.2 8.8 2.4 8.8C1.1 8.8 0 7.8 0 6.4C0 4.6 2 3 5 0Z'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "18px 9px",
    },
    runico: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='64'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 4V22M6 8L13 4M6 13L13 9'/%3E%3Cpath d='M38 4V22M38 12L32 5M38 12L44 5'/%3E%3Cpath d='M64 4L58 13L64 22'/%3E%3Cpath d='M20 34L26 40L20 46L14 40Z M14 40L10 52M26 40L30 52'/%3E%3Cpath d='M50 34V56M44 40L50 34L56 40'/%3E%3Cpath d='M4 46L10 34L16 46M4 58L10 46L16 58' stroke-width='0'/%3E%3C/g%3E%3Cg fill='%23000'%3E%3Ccircle cx='26' cy='14' r='1'/%3E%3Ccircle cx='66' cy='44' r='1'/%3E%3Ccircle cx='36' cy='58' r='1'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "36px 32px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='16'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 2V14M4 5L8 2.5M4 8.5L8 6'/%3E%3Cpath d='M19 2V14M19 7L15.5 3M19 7L22.5 3'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "15px 8px",
    },
    mare: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='24'%3E%3Cg fill='none' stroke='%23000' stroke-linecap='round'%3E%3Cpath d='M0 6Q12 -2 24 6T48 6' stroke-width='1.4'/%3E%3Cpath d='M0 18Q12 10 24 18T48 18' stroke-width='0.8' stroke-dasharray='2 3'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "24px 12px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='10'%3E%3Cpath d='M0 5Q5 0 10 5T20 5' fill='none' stroke='%23000' stroke-width='1.1'/%3E%3C/svg%3E\")",
      headSize: "10px 5px",
    },
    floresta: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate%2818 30%29 rotate%28-25%29 scale%281%29'%3E%3Cpath d='M0 0C7 -5 8 -14 0 -22C-8 -14 -7 -5 0 0Z'/%3E%3Cpath d='M0 5V-16M0 -5L4 -9M0 -5L-4 -9M0 -10L3 -13.5M0 -10L-3 -13.5' stroke-width='.7'/%3E%3C/g%3E%3Cg transform='translate%2852 26%29 rotate%2835%29 scale%280.8%29'%3E%3Cpath d='M0 0C7 -5 8 -14 0 -22C-8 -14 -7 -5 0 0Z'/%3E%3Cpath d='M0 5V-16M0 -5L4 -9M0 -5L-4 -9M0 -10L3 -13.5M0 -10L-3 -13.5' stroke-width='.7'/%3E%3C/g%3E%3Cg transform='translate%2834 66%29 rotate%2810%29 scale%280.9%29'%3E%3Cpath d='M0 0C7 -5 8 -14 0 -22C-8 -14 -7 -5 0 0Z'/%3E%3Cpath d='M0 5V-16M0 -5L4 -9M0 -5L-4 -9M0 -10L3 -13.5M0 -10L-3 -13.5' stroke-width='.7'/%3E%3C/g%3E%3Cg transform='translate%2866 62%29 rotate%28-50%29 scale%280.65%29'%3E%3Cpath d='M0 0C7 -5 8 -14 0 -22C-8 -14 -7 -5 0 0Z'/%3E%3Cpath d='M0 5V-16M0 -5L4 -9M0 -5L-4 -9M0 -10L3 -13.5M0 -10L-3 -13.5' stroke-width='.7'/%3E%3C/g%3E%3Cpath d='M4 56q6 -4 12 0'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "36px 36px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='20'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate%288 16%29 rotate%28-20%29 scale%280.6%29'%3E%3Cpath d='M0 0C7 -5 8 -14 0 -22C-8 -14 -7 -5 0 0Z'/%3E%3Cpath d='M0 5V-16M0 -5L4 -9M0 -5L-4 -9M0 -10L3 -13.5M0 -10L-3 -13.5' stroke-width='.7'/%3E%3C/g%3E%3Cg transform='translate%2821 15%29 rotate%2830%29 scale%280.5%29'%3E%3Cpath d='M0 0C7 -5 8 -14 0 -22C-8 -14 -7 -5 0 0Z'/%3E%3Cpath d='M0 5V-16M0 -5L4 -9M0 -5L-4 -9M0 -10L3 -13.5M0 -10L-3 -13.5' stroke-width='.7'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "14px 10px",
    },
    nevasca: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath transform='translate%2818 18%29 rotate%280%29 scale%281%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%2860%29 scale%281%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%28120%29 scale%281%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%28180%29 scale%281%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%28240%29 scale%281%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%28300%29 scale%281%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2854 50%29 rotate%2815%29 scale%281.15%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2854 50%29 rotate%2875%29 scale%281.15%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2854 50%29 rotate%28135%29 scale%281.15%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2854 50%29 rotate%28195%29 scale%281.15%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2854 50%29 rotate%28255%29 scale%281.15%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2854 50%29 rotate%28315%29 scale%281.15%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2856 14%29 rotate%280%29 scale%280.55%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2856 14%29 rotate%2860%29 scale%280.55%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2856 14%29 rotate%28120%29 scale%280.55%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2856 14%29 rotate%28180%29 scale%280.55%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2856 14%29 rotate%28240%29 scale%280.55%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2856 14%29 rotate%28300%29 scale%280.55%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2816 56%29 rotate%2820%29 scale%280.6%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2816 56%29 rotate%2880%29 scale%280.6%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2816 56%29 rotate%28140%29 scale%280.6%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2816 56%29 rotate%28200%29 scale%280.6%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2816 56%29 rotate%28260%29 scale%280.6%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2816 56%29 rotate%28320%29 scale%280.6%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3C/g%3E%3Cg fill='%23000'%3E%3Ccircle cx='36' cy='34' r='1.2'/%3E%3Ccircle cx='36' cy='64' r='1'/%3E%3Ccircle cx='68' cy='30' r='1'/%3E%3Ccircle cx='4' cy='38' r='1'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "36px 36px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath transform='translate%287 8%29 rotate%280%29 scale%280.5%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%287 8%29 rotate%2860%29 scale%280.5%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%287 8%29 rotate%28120%29 scale%280.5%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%287 8%29 rotate%28180%29 scale%280.5%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%287 8%29 rotate%28240%29 scale%280.5%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%287 8%29 rotate%28300%29 scale%280.5%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%2815%29 scale%280.38%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%2875%29 scale%280.38%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%28135%29 scale%280.38%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%28195%29 scale%280.38%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%28255%29 scale%280.38%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3Cpath transform='translate%2818 18%29 rotate%28315%29 scale%280.38%29' d='M0 0V-12M0 -7L3 -10M0 -7L-3 -10M0 -4L2 -6M0 -4L-2 -6'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "12px 12px",
    },
    engrenagens: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='22' cy='22' r='13'/%3E%3Ccircle cx='22' cy='22' r='15' stroke-width='3.4' stroke-linecap='butt' stroke-dasharray='2.95 2.95'/%3E%3Ccircle cx='22' cy='22' r='4.5'/%3E%3Ccircle cx='54' cy='50' r='17'/%3E%3Ccircle cx='54' cy='50' r='19' stroke-width='3.4' stroke-linecap='butt' stroke-dasharray='2.98 2.98'/%3E%3Ccircle cx='54' cy='50' r='5.9'/%3E%3Ccircle cx='62' cy='12' r='6'/%3E%3Ccircle cx='62' cy='12' r='8' stroke-width='3.4' stroke-linecap='butt' stroke-dasharray='3.14 3.14'/%3E%3Ccircle cx='62' cy='12' r='2.1'/%3E%3Ccircle cx='14' cy='62' r='7'/%3E%3Ccircle cx='14' cy='62' r='9' stroke-width='3.4' stroke-linecap='butt' stroke-dasharray='3.14 3.14'/%3E%3Ccircle cx='14' cy='62' r='2.4'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "40px 40px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='20'%3E%3Cg fill='none' stroke='%23000' stroke-width='1' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='9' cy='10' r='4.5'/%3E%3Ccircle cx='9' cy='10' r='6.5' stroke-width='3.4' stroke-linecap='butt' stroke-dasharray='2.92 2.92'/%3E%3Ccircle cx='9' cy='10' r='1.6'/%3E%3Ccircle cx='23' cy='10' r='2.6'/%3E%3Ccircle cx='23' cy='10' r='4.6' stroke-width='3.4' stroke-linecap='butt' stroke-dasharray='2.89 2.89'/%3E%3Ccircle cx='23' cy='10' r='0.9'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "15px 10px",
    },
    circuito: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M0 16H22L32 26V48M80 16H58L50 24M32 60V80M32 0V8M0 56H12L20 64V72M80 56H62L50 44V36M50 80V68L60 58'/%3E%3Ccircle cx='32' cy='51' r='3'/%3E%3Ccircle cx='50' cy='27' r='3'/%3E%3Ccircle cx='32' cy='57' r='0'/%3E%3Ccircle cx='20' cy='75' r='3'/%3E%3Ccircle cx='50' cy='33' r='0'/%3E%3C/g%3E%3Cg fill='%23000'%3E%3Ccircle cx='32' cy='11' r='2'/%3E%3Ccircle cx='32' cy='60' r='2'/%3E%3Ccircle cx='50' cy='36' r='2'/%3E%3Ccircle cx='50' cy='80' r='2'/%3E%3Ccircle cx='50' cy='0' r='2'/%3E%3Ccircle cx='12' cy='36' r='1.4'/%3E%3Ccircle cx='70' cy='36' r='1.4'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "40px 40px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='16'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M0 4H8L14 10H22M32 4H27M0 13H5M32 13H30'/%3E%3Ccircle cx='24.5' cy='10' r='2'/%3E%3C/g%3E%3Cg fill='%23000'%3E%3Ccircle cx='26' cy='4' r='1.4'/%3E%3Ccircle cx='6' cy='13' r='1.2'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "16px 8px",
    },
    cristais: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M18 4L30 16L18 40L6 16ZM6 16H30M12 16L18 4L24 16L18 40L12 16M54 30L64 42L54 68L44 42ZM44 42H64M49 42L54 30L59 42L54 68L49 42'/%3E%3Cpath d='M52 4L58 10L52 20L46 10ZM46 10H58M16 50L22 56L16 66L10 56ZM10 56H22' stroke-width='.8'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "36px 36px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='18'%3E%3Cg fill='none' stroke='%23000' stroke-width='1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 2L13 7L8 16L3 7ZM3 7H13M6 7L8 16L10 7M21 5L24.5 9L21 15L17.5 9ZM17.5 9H24.5'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "14px 9px",
    },
    brasas: {
      bg: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath transform='translate%2818 34%29 rotate%280%29 scale%281.1%29' d='M0 0C-7 0 -10 -5 -8 -10C-7 -13 -4 -14 -4 -19C0 -17 2 -14 2 -11C3 -12 4 -13 4 -15C8 -11 10 -4 4 -1C3 0 1 0 0 0ZM0 -1C-3 -2 -3 -6 0 -8C3 -6 3 -2 0 -1'/%3E%3Cpath transform='translate%2854 66%29 rotate%280%29 scale%281.25%29' d='M0 0C-7 0 -10 -5 -8 -10C-7 -13 -4 -14 -4 -19C0 -17 2 -14 2 -11C3 -12 4 -13 4 -15C8 -11 10 -4 4 -1C3 0 1 0 0 0ZM0 -1C-3 -2 -3 -6 0 -8C3 -6 3 -2 0 -1'/%3E%3Cpath transform='translate%2856 24%29 rotate%288%29 scale%280.6%29' d='M0 0C-7 0 -10 -5 -8 -10C-7 -13 -4 -14 -4 -19C0 -17 2 -14 2 -11C3 -12 4 -13 4 -15C8 -11 10 -4 4 -1C3 0 1 0 0 0ZM0 -1C-3 -2 -3 -6 0 -8C3 -6 3 -2 0 -1'/%3E%3Cpath transform='translate%2816 66%29 rotate%28-8%29 scale%280.65%29' d='M0 0C-7 0 -10 -5 -8 -10C-7 -13 -4 -14 -4 -19C0 -17 2 -14 2 -11C3 -12 4 -13 4 -15C8 -11 10 -4 4 -1C3 0 1 0 0 0ZM0 -1C-3 -2 -3 -6 0 -8C3 -6 3 -2 0 -1'/%3E%3C/g%3E%3Cg fill='%23000'%3E%3Ccircle cx='36' cy='14' r='1.4'/%3E%3Ccircle cx='34' cy='48' r='1.2'/%3E%3Ccircle cx='6' cy='48' r='1'/%3E%3Ccircle cx='68' cy='38' r='1.2'/%3E%3Ccircle cx='40' cy='30' r='.9'/%3E%3C/g%3E%3C/svg%3E\")",
      size: "36px 36px",
      head: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='26' height='18'%3E%3Cg fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath transform='translate%288 16%29 rotate%280%29 scale%280.65%29' d='M0 0C-7 0 -10 -5 -8 -10C-7 -13 -4 -14 -4 -19C0 -17 2 -14 2 -11C3 -12 4 -13 4 -15C8 -11 10 -4 4 -1C3 0 1 0 0 0ZM0 -1C-3 -2 -3 -6 0 -8C3 -6 3 -2 0 -1'/%3E%3Cpath transform='translate%2820 15%29 rotate%280%29 scale%280.42%29' d='M0 0C-7 0 -10 -5 -8 -10C-7 -13 -4 -14 -4 -19C0 -17 2 -14 2 -11C3 -12 4 -13 4 -15C8 -11 10 -4 4 -1C3 0 1 0 0 0ZM0 -1C-3 -2 -3 -6 0 -8C3 -6 3 -2 0 -1'/%3E%3C/g%3E%3Cg fill='%23000'%3E%3Ccircle cx='15' cy='5' r='.9'/%3E%3C/g%3E%3C/svg%3E\")",
      headSize: "13px 9px",
    },
  };
  return (
      <div className={cn("space-y-3", className)}>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Tipo de tema">
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={kind === k.id}
            onClick={() => setKind(k.id)}
            className={cn("flex min-h-8 items-center justify-center gap-1.5 rounded-md px-1 text-xs font-medium transition-colors", kind === k.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
          >
            <k.icon className="size-3.5" /> {k.label}
          </button>
        ))}
      </div>
      {kind === "animated" && calm && <p className="mx-0 mt-0 mb-3 text-xs text-muted-foreground">As animações estão suaves ou desligadas, então estes temas ficam parados. Para ver o movimento, escolha Completas em Animações, no menu Aparência.</p>}
      {kind === "animated" && !calm && current && "play" in current && <p className="mx-0 mt-0 mb-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground"><strong className="text-foreground">{current.name}:</strong> {current.play} Vale no fundo, fora dos botões.</p>}
      <div ref={grid} role="group" aria-label="Temas" tabIndex={-1} className="-mr-1.5 grid max-h-[17rem] grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2 overflow-y-auto overscroll-contain p-0.5 pr-2 [scrollbar-gutter:stable] [scrollbar-width:thin]">
        {STYLES.filter((o) => o.kind === kind).map((o) => {
          const on = value === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(o.id)}
              className={cn(
                "flex flex-col overflow-hidden rounded-lg border text-left transition-colors",
                on ? "border-primary ring-2 ring-primary/30" : "hover:border-foreground/30"
              )}
            >
              <span className="relative block h-12 w-full shrink-0 overflow-hidden bg-muted">
                {o.kind === "animated" && <Scene id={o.id} zoom={0.3} fps={20} className="absolute inset-0 size-full" />}
                {preview[o.id] && (
                  <span
                    className="absolute inset-0 bg-foreground opacity-[0.16]"
                    style={{ WebkitMaskImage: preview[o.id].bg, maskImage: preview[o.id].bg, WebkitMaskSize: preview[o.id].size, maskSize: preview[o.id].size }}
                  />
                )}
                {o.kind === "static" && <span className="absolute inset-x-2 bottom-2 flex h-5 items-center overflow-hidden rounded-md border bg-card px-1.5">
                  {preview[o.id] && (
                    <span
                      className="absolute inset-0 bg-primary opacity-40"
                      style={{ WebkitMaskImage: preview[o.id].head, maskImage: preview[o.id].head, WebkitMaskSize: preview[o.id].headSize, maskSize: preview[o.id].headSize }}
                    />
                  )}
                  <span className="relative h-1.5 w-10 rounded-full bg-primary/60" />
                </span>}
              </span>
              <span className="block w-full px-1.5 py-1.5">
                <span className="flex items-center justify-between text-[11px] font-semibold">
                  {o.name}
                  {on && <Check className="size-3 shrink-0 text-primary" />}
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

/** Tema da pessoa, independente das cores. */
function StylePicker() {
  const { activeStyle, charStyle, setThemeStyle, followCharThemes, setFollowCharThemes } = useThemeContext();
  const [open, setOpen] = React.useState(false);
  const over = followCharThemes && !!charStyle;
  return (
    <div className="rounded-lg border">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
        <Palette className="size-4 text-muted-foreground" />
        <span className="flex-1 text-sm font-medium">Tema</span>
        <span className="text-xs text-muted-foreground">{styleOf(activeStyle).name}{over && ", desta ficha"}</span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <StyleList
          value={activeStyle}
          className="border-t p-3"
          // Como nas cores: escolher aqui sempre muda a tela, e o da ficha deixa de valer.
          onPick={(id) => {
            setThemeStyle(id);
            if (over) setFollowCharThemes(false);
          }}
        />
      )}
    </div>
  );
}

/** Bolinha da paleta personalizada: arco-íris quando não está em uso. */
export function CustomSwatch({ selected, color, onSelect, size = 36 }: { selected: boolean; color: string; onSelect: () => void; size?: number }) {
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
          layoutDependency={selected}
          className="absolute -inset-[3px] rounded-full border-2 border-foreground/70"
          transition={{ type: "spring", stiffness: 1000, damping: 50 }}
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

/** `preview`: pinta a página enquanto a pessoa arrasta; `onChange` só vem quando ela solta. */
export function CustomColorEditor({ value, onChange, preview, hint = "Todo o resto (fundos, bordas, modo escuro) é calculado a partir desta cor." }: { value: string; onChange: (hex: string) => void; preview?: (hex: string) => void; hint?: string }) {
  const [customColor, setCustomColor] = useLiveColor(value, onChange, preview);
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
      <p className="text-[11px] text-muted-foreground">{hint}</p>
      {warn && <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">{warn}</p>}
    </div>
  );
}

/** Sugestões de fundo para cada modo. */
const BG_PRESETS = {
  light: ["#ffffff", "#f5f1e8", "#eef2f7", "#f0f5ee", "#f7eef2", "#ece8f5", "#e9e4da", "#dfe6e9"],
  dark: ["#0b0b0c", "#14161c", "#101a17", "#1a1214", "#16131f", "#1b1712", "#0e1620", "#1f1f1f"],
};

/** Aparência avançada: cor de fundo própria, uma para o claro e outra para o escuro. */
function AdvancedAppearance() {
  const { customBg, setCustomBg, isDarkMode, previewColor } = useThemeContext();
  const [open, setOpen] = React.useState(() => !!(customBg.light || customBg.dark));
  const which: "light" | "dark" = isDarkMode ? "dark" : "light";
  const saved = customBg[which];
  const [live, setLive] = useLiveColor(saved || "", (hex) => setCustomBg(which, hex), (hex) => previewColor(hex, true));
  const value = live || null;
  const [draft, setDraft] = React.useState(value || "");
  React.useEffect(() => setDraft(value || ""), [value]);
  return (
    <div className="rounded-lg border">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
        <SlidersHorizontal className="size-4 text-muted-foreground" />
        <span className="flex-1 text-sm font-medium">Aparência avançada</span>
        {(customBg.light || customBg.dark) && <span className="size-3 rounded-full border" style={{ background: value || "transparent" }} />}
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-2 border-t p-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium">Cor do fundo</span>
            <span className="text-[11px] text-muted-foreground">modo {which === "dark" ? "escuro" : "claro"}</span>
          </div>
          <BackgroundPicker key={which} dark={isDarkMode} value={value || (which === "dark" ? "#14161c" : "#f5f1e8")} onChange={setLive} />
          <div className="flex items-center gap-2">
            <span className="size-9 shrink-0 rounded-lg border shadow-sm" style={{ background: value || "var(--background)" }} aria-hidden="true" />
            <input
              value={draft}
              placeholder="Padrão da paleta"
              onChange={(e) => {
                let v = e.target.value.trim();
                if (v && !v.startsWith("#")) v = "#" + v;
                setDraft(v.slice(0, 7));
                if (/^#[0-9a-f]{6}$/i.test(v)) setCustomBg(which, v);
              }}
              onBlur={() => setDraft(value || "")}
              spellCheck={false}
              aria-label="Código da cor do fundo (hex)"
              className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 font-mono text-xs uppercase outline-none focus:border-primary"
            />
            <Button size="sm" variant="outline" disabled={!value} onClick={() => setCustomBg(which, null)} title="Voltar ao fundo da paleta">
              <RotateCcw className="size-3.5" /> Padrão
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {BG_PRESETS[which].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCustomBg(which, c)}
                aria-label={`Usar fundo ${c}`}
                className={cn("size-6 rounded-md border transition-transform hover:scale-110", value === c && "ring-2 ring-primary ring-offset-1 ring-offset-background")}
                style={{ background: c }}
              />
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Só aparecem cores em que o texto continua legível; um código fora disso vira a cor mais próxima. O claro e o escuro guardam cores separadas: troque o modo acima para escolher a do outro.
          </p>
        </div>
      )}
    </div>
  );
}

const MOTIONS: { id: MotionLevel; label: string; hint: string }[] = [
  { id: "full", label: "Completas", hint: "Todos os efeitos e transições." },
  { id: "soft", label: "Suaves", hint: "Só cores e opacidade, sem movimento. Bom para aparelhos mais lentos." },
  { id: "off", label: "Desligadas", hint: "Tudo muda na hora." },
];

export function MotionPicker() {
  const pref = useMotionPref();
  const forced = systemReduces();
  return (
    <div className="space-y-2 rounded-lg border p-3">
      <p className="m-0 text-sm font-medium">Animações</p>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Animações">
        {MOTIONS.map((m) => (
          <button
            key={m.id}
            type="button"
            disabled={forced}
            aria-pressed={!forced && pref === m.id}
            onClick={() => setMotionPref(m.id)}
            className={cn(
              "min-h-8 rounded-md px-1 text-xs font-medium transition-colors disabled:opacity-50",
              !forced && pref === m.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="m-0 text-xs text-muted-foreground">
        {forced ? "Seu aparelho pede menos movimento, então elas ficam desligadas. Para mudar, use as configurações de acessibilidade dele." : MOTIONS.find((m) => m.id === pref)?.hint}
      </p>
    </div>
  );
}

export function SoundSwitch() {
  const on = useSfxOn();
  const uiOn = useUiSfxOn();
  const volume = useSfxVolume();
  const [locked] = React.useState(volumeLocked);
  return (
    <div className="rounded-lg border p-3">
      <label className="flex items-start justify-between gap-3">
        <span className="space-y-0.5">
          <span className="block text-sm font-medium">Efeitos sonoros</span>
          <span className="block text-xs text-muted-foreground">Moedas, itens, poções, cartas, nível, críticos, crise e outros momentos.</span>
        </span>
        <Switch
          checked={on}
          onCheckedChange={(v) => {
            setSfxOn(v);
            if (v) playSfx("remedy");
          }}
        />
      </label>
      {on &&
        (locked ? (
          <p className="m-0 mt-2 text-xs text-muted-foreground">Neste aparelho, o volume é o dos botões laterais.</p>
        ) : (
          <div className="mt-3 flex items-center gap-2.5">
            {volume ? <Volume2 className="size-4 shrink-0 text-muted-foreground" /> : <VolumeX className="size-4 shrink-0 text-muted-foreground" />}
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={volume}
              aria-label="Volume dos efeitos sonoros"
              aria-valuetext={`${volume}%`}
              onChange={(e) => setSfxVolume(Number(e.target.value))}
              // Ao soltar, toca um exemplo no volume escolhido.
              onPointerUp={() => playSfx("remedy")}
              onKeyUp={(e) => /^(Arrow|Home|End|Page)/.test(e.key) && playSfx("remedy")}
              className="h-6 min-w-0 flex-1 cursor-pointer accent-primary"
            />
            <span className="w-9 shrink-0 text-right text-xs font-semibold tabular-nums">{volume}%</span>
          </div>
        ))}
      {on && (
        <label className="mt-3 flex items-center justify-between gap-3 border-t pt-3">
          <span>
            <span className="block text-xs font-medium">Sons da interface</span>
            <span className="block text-[11px] text-muted-foreground">Ao trocar de seção, nos avisos e nos erros.</span>
          </span>
          <Switch
            checked={uiOn}
            onCheckedChange={(v) => {
              setUiSfxOn(v);
              playSfx("notice");
            }}
          />
        </label>
      )}
    </div>
  );
}


/* ---------- Estilo do site: temas prontos, fontes, cantos, espaçamento, cards e código para compartilhar ---------- */

type Preset = { id: string; name: string; hint: string; palette: PersonalPaletteId; style: ThemeStyle; layout: Partial<Record<LayoutKey, string>> };
const PRESETS: Preset[] = [
  { id: "padrao", name: "Padrão", hint: "O Aniquimator de sempre", palette: "esmeralda", style: "default", layout: { titleFont: "", bodyFont: "", radius: "", density: "", cards: "" } },
  { id: "grimorio", name: "Grimório", hint: "Runas, ouro e serifa", palette: "ambar", style: "runico", layout: { titleFont: "cinzel", bodyFont: "crimson", radius: "soft", density: "", cards: "" } },
  { id: "pergaminho", name: "Pergaminho", hint: "Tapeçaria e letra medieval", palette: "carmesim", style: "tapecaria", layout: { titleFont: "uncial", bodyFont: "lora", radius: "sharp", density: "", cards: "" } },
  { id: "cristal", name: "Cristal", hint: "Vidro e aurora", palette: "safira", style: "aurora", layout: { titleFont: "cormorant", bodyFont: "nunito", radius: "round", density: "", cards: "glass" } },
  { id: "floresta", name: "Floresta", hint: "Folhas e cantos suaves", palette: "musgo", style: "floresta", layout: { titleFont: "cinzel", bodyFont: "lora", radius: "round", density: "", cards: "soft" } },
  { id: "tecnomagia", name: "Tecnomagia", hint: "Circuitos e neon", palette: "neon", style: "circuito", layout: { titleFont: "orbitron", bodyFont: "rajdhani", radius: "sharp", density: "compact", cards: "soft" } },
  { id: "abismo", name: "Abismo", hint: "Trevas e vidro", palette: "obscura", style: "abissal", layout: { titleFont: "cormorant", bodyFont: "", radius: "soft", density: "", cards: "glass" } },
  { id: "arcade", name: "Arcade", hint: "Pixel e dados", palette: "grafite", style: "dados", layout: { titleFont: "pixel", bodyFont: "", radius: "sharp", density: "compact", cards: "" } },
];

const CODE_PREFIX = "AQT1.";
const STORE_KEYS = { titleFont: 1, bodyFont: 1, radius: 1, density: 1, cards: 1, hpColor: 1, mpColor: 1, ipColor: 1 };
const encodeTheme = (o: object) => CODE_PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, "");
function decodeTheme(code: string) {
  const c = code.trim();
  if (!c.startsWith(CODE_PREFIX)) return null;
  try {
    return JSON.parse(decodeURIComponent(escape(atob(c.slice(CODE_PREFIX.length)))));
  } catch {
    return null;
  }
}

function Chips<T extends { id: string; name: string }>({ items, value, onPick, font, label }: { items: readonly T[]; value: string; onPick: (id: string) => void; font?: (it: T) => string | undefined; label: string }) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {items.map((it) => (
          <button
            key={it.id || "default"}
            type="button"
            role="radio"
            aria-checked={value === it.id}
            onClick={() => onPick(it.id)}
            title={(it as { hint?: string }).hint}
            style={font?.(it) ? { fontFamily: font(it) } : undefined}
            className={cn("min-h-8 rounded-md border px-2.5 text-xs transition-colors", value === it.id ? "border-primary bg-primary/10 font-semibold text-primary" : "hover:bg-muted")}
          >
            {it.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function SiteStyle() {
  const { palette, setPalette, customColor, setCustomColor, themeStyle, setThemeStyle, setFollowCharThemes, setFollowGroupThemes } = useThemeContext();
  const lp = useLayoutPrefs();
  const cardBg = React.useMemo(() => cssColorHex("--card"), [lp.cards]); // fundo dos cards, para medir o contraste das barras
  const [open, setOpen] = React.useState(false);
  const [code, setCode] = React.useState("");
  const usePreset = (p: Preset) => {
    setPalette(p.palette);
    setThemeStyle(p.style);
    setLayoutPrefs(p.layout);
    setFollowCharThemes(false);
    setFollowGroupThemes(false);
  };
  const current = PRESETS.find((p) => p.palette === palette && p.style === themeStyle && (Object.keys(p.layout) as LayoutKey[]).every((k) => (p.layout[k] || "") === lp[k]));
  const share = async () => {
    const c = encodeTheme({ p: palette, c: customColor, s: themeStyle, l: lp });
    try {
      await navigator.clipboard.writeText(c);
      toast.success("Código do tema copiado. Quem colar em Aparência fica com o mesmo visual.");
    } catch {
      setCode(c);
    }
  };
  const load = () => {
    const t = decodeTheme(code);
    if (!t) return toast.error("Código de tema inválido.");
    if (typeof t.c === "string") setCustomColor(t.c);
    if (typeof t.p === "string") setPalette(t.p);
    if (typeof t.s === "string") setThemeStyle(t.s);
    if (t.l && typeof t.l === "object") setLayoutPrefs(Object.fromEntries(Object.entries(t.l).filter(([k, v]) => k in STORE_KEYS && typeof v === "string")) as Partial<Record<LayoutKey, string>>);
    setFollowCharThemes(false);
    setFollowGroupThemes(false);
    setCode("");
    toast.success("Tema aplicado.");
  };
  return (
    <div className="rounded-lg border">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
        <Type className="size-4 text-muted-foreground" />
        <span className="flex-1 text-sm font-medium">Estilo do site</span>
        <span className="text-xs text-muted-foreground">{current ? current.name : "Personalizado"}</span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-3 border-t p-3">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Temas prontos</span>
            <div className="grid grid-cols-2 gap-1.5">
              {PRESETS.map((p) => {
                const title = TITLE_FONTS.find((f) => f.id === p.layout.titleFont)?.family || undefined;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => usePreset(p)}
                    aria-pressed={current?.id === p.id}
                    className={cn("flex items-center gap-2 rounded-md border p-2 text-left transition-colors hover:bg-muted", current?.id === p.id && "border-primary bg-primary/10")}
                  >
                    <span className="size-6 shrink-0 rounded-full border-2 border-background shadow-sm" style={{ background: getPalette(p.palette).base }} />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold" style={title ? { fontFamily: title } : undefined}>
                        {p.name}
                      </span>
                      <span className="block truncate text-[10px] text-muted-foreground">{p.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <Chips label="Fonte dos títulos" items={TITLE_FONTS} value={lp.titleFont} onPick={(v) => setLayoutPref("titleFont", v)} font={(f) => f.family || undefined} />
          <Chips label="Fonte do texto" items={BODY_FONTS} value={lp.bodyFont} onPick={(v) => setLayoutPref("bodyFont", v)} font={(f) => f.family || undefined} />
          <Chips label="Cantos" items={RADII} value={lp.radius} onPick={(v) => setLayoutPref("radius", v)} />
          <Chips label="Espaçamento" items={DENSITIES} value={lp.density} onPick={(v) => setLayoutPref("density", v)} />
          <Chips label="Cards sobre o fundo" items={CARD_LOOKS} value={lp.cards} onPick={(v) => setLayoutPref("cards", v)} />
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Cores de PV, PM e PI</span>
            <div className="flex flex-wrap items-center gap-2">
              {RESOURCE_COLORS.map((r) => (
                <ColorPopover key={r.key} value={lp[r.key] || r.def} onChange={(c) => setLayoutPref(r.key, c)} label={`Cor de ${r.label}`} against={cardBg} swatches={RESOURCE_SWATCHES}>
                  <span className="size-5 rounded border border-black/10 shadow-inner" style={{ background: lp[r.key] || r.def }} />
                  {r.label}
                </ColorPopover>
              ))}
              {RESOURCE_PRESETS.map((p) => (
                <Button key={p.name} size="sm" variant="outline" className="h-7 px-2 text-xs" title={p.hint} onClick={() => setLayoutPrefs(p.colors)}>
                  {p.name}
                </Button>
              ))}
              {RESOURCE_COLORS.some((r) => lp[r.key]) && (
                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setLayoutPrefs({ hpColor: "", mpColor: "", ipColor: "" })}>
                  <RotateCcw /> As de sempre
                </Button>
              )}
            </div>
          </div>
          <div className="space-y-1.5 border-t pt-3">
            <span className="text-xs font-medium text-muted-foreground">Compartilhar</span>
            <p className="m-0 text-[11px] text-muted-foreground">O código leva cor, fundo, fontes, cantos, espaçamento e cards. O modo claro/escuro fica de cada um.</p>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" onClick={share}>
                <Copy /> Copiar o meu
              </Button>
            </div>
            <div className="flex gap-1.5">
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Cole um código AQT1." className="h-8 text-xs" aria-label="Código de tema" />
              <Button size="sm" disabled={!code.trim()} onClick={load}>
                Usar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AppearanceContent() {
  const { palette, setPalette, customColor, setCustomColor, groupPalette, followGroupThemes, setFollowGroupThemes, charPalette, followCharThemes, setFollowCharThemes, previewColor } =
    useThemeContext();
  const current = getPalette(palette);
  // Paleta que está passando na frente da pessoal agora, se houver.
  const over = followCharThemes && charPalette ? { id: charPalette, who: "desta ficha" } : followGroupThemes && groupPalette ? { id: groupPalette, who: "da mesa aberta" } : null;
  // Escolher uma cor sempre muda a tela: a da ficha e a do grupo aberto deixam de valer.
  const pick = (id: PersonalPaletteId) => {
    setPalette(id);
    if (charPalette) setFollowCharThemes(false);
    if (groupPalette) setFollowGroupThemes(false);
  };

  return (
    <div className="space-y-4">

          <ModeSwitch />

          <StylePicker />

          <SiteStyle />

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-muted-foreground">Paleta</span>
              <span className="text-xs text-muted-foreground">
                {over ? `${getPalette(over.id).name}, ${over.who}` : `${current.name} · ${current.hint}`}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-3 px-1 py-1">
              {PALETTES.map((p) => (
                <Swatch key={p.id} id={p.id} selected={!over && palette === p.id} onSelect={pick} />
              ))}
              <CustomSwatch selected={!over && palette === "custom"} color={customColor} onSelect={() => pick("custom")} />
            </div>
            {over && <p className="m-0 text-xs text-muted-foreground">Agora vale <strong className="text-foreground">{getPalette(over.id).name}</strong>, a cor {over.who}. Toque em uma cor para usar a sua.</p>}
          </div>

          {!over && palette === "custom" && <CustomColorEditor value={customColor} onChange={setCustomColor} preview={previewColor} />}

          <label className="flex items-start justify-between gap-3 rounded-lg border p-3">
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">Usar a aparência das fichas</span>
              <span className="block text-xs text-muted-foreground">Fichas com cor ou tema próprios, escolhidos em Informações, abrem com eles.</span>
            </span>
            <Switch checked={followCharThemes} onCheckedChange={setFollowCharThemes} />
          </label>

          <label className="flex items-start justify-between gap-3 rounded-lg border p-3">
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">Usar o tema da mesa</span>
              <span className="block text-xs text-muted-foreground">
                {groupPalette && followGroupThemes
                  ? `Agora: ${getPalette(groupPalette).name}, da mesa aberta.`
                  : "Dentro de uma mesa, usa a paleta que o mestre escolheu."}
              </span>
            </span>
            <Switch checked={followGroupThemes} onCheckedChange={setFollowGroupThemes} />
          </label>

          <MotionPicker />

          <SoundSwitch />

          <AdvancedAppearance />
        </div>
  );
}

export default function ThemePanel() {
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
      <PopoverContent align="end" className="max-h-[calc(100vh-5rem)] w-[320px] overflow-y-auto p-4">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold">Aparência</p>
            <p className="text-xs text-muted-foreground">{CLOUD ? "Fica salva na sua conta e vale em todos os seus aparelhos." : "Fica salva neste aparelho."}</p>
          </div>
          <AppearanceContent />
        </div>
      </PopoverContent>
    </Popover>
  );
}
