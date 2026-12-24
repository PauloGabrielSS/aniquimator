import * as React from "react";
import { Pipette } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import ColorPicker from "./ColorPicker";

// Cor num botão: ao clicar, abre o seletor (quadro de saturação e brilho e faixa
// de matiz do ColorPicker), com código hex, conta-gotas, amostras, as últimas
// cores usadas e, quando faz sentido, o contraste com o fundo.

const RECENT_KEY = "aniq.recentColors";
const HEX = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;

export function normHex(v: string) {
  const m = String(v || "").trim().match(HEX);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return `#${h.toLowerCase()}`;
}

/** Contraste (WCAG) entre duas cores hex. */
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const n = parseInt((normHex(hex) || "#000000").slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => {
      const s = x / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Cor de uma variável CSS (ex.: "--card") como hex, para medir o contraste. */
export function cssColorHex(name: string) {
  try {
    const el = document.createElement("span");
    el.style.color = `var(${name})`;
    el.style.display = "none";
    document.body.appendChild(el);
    const c = getComputedStyle(el).color;
    el.remove();
    if (!/^(rgb|color\(srgb)/.test(c)) return undefined; // oklab e afins: sem medida
    const m = c.match(/[\d.]+/g);
    if (!m || m.length < 3) return undefined;
    const [r, g, b] = m.slice(0, 3).map((x) => (Number(x) <= 1 && m[0].includes(".") ? Math.round(Number(x) * 255) : Math.round(Number(x))));
    return `#${[r, g, b].map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, "0")).join("")}`;
  } catch {
    return undefined;
  }
}

const readRecent = (): string[] => {
  try {
    return (JSON.parse(localStorage.getItem(RECENT_KEY) || "[]") as string[]).filter((c) => normHex(c)).slice(0, 8);
  } catch {
    return [];
  }
};
const pushRecent = (c: string) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([c, ...readRecent().filter((x) => x !== c)].slice(0, 8)));
  } catch {
    /* sem armazenamento */
  }
};

export const DEFAULT_SWATCHES = ["#e11d48", "#f97316", "#d4a017", "#65a30d", "#059669", "#0891b2", "#0284c7", "#4f46e5", "#7c3aed", "#c026d3", "#db2777", "#78716c", "#1c1917", "#f5f5f4"];

export interface ColorPopoverProps {
  value: string;
  onChange: (hex: string) => void;
  label: string;
  swatches?: string[];
  /** Mostra o contraste com esta cor (ex.: o fundo do card), para cores que precisam aparecer. */
  against?: string;
  className?: string;
  children?: React.ReactNode;
}

/** Botão com a cor atual; ao clicar, abre o seletor. `children` troca o conteúdo do botão. */
export default function ColorPopover({ value, onChange, label, swatches = DEFAULT_SWATCHES, against, className, children }: ColorPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const hex = normHex(value) || "#000000";
  const [text, setText] = React.useState(hex);
  const [recent, setRecent] = React.useState<string[]>([]);
  React.useEffect(() => setText(hex), [hex]);
  // Ao fechar, a cor escolhida entra nas "usadas por último".
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    if (open) {
      setRecent(readRecent());
      wasOpen.current = true;
    } else if (wasOpen.current) {
      pushRecent(hex);
      wasOpen.current = false;
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (c: string) => {
    const h = normHex(c);
    if (h) onChange(h);
  };
  const eyedrop = "EyeDropper" in window;
  const ratio = against ? contrast(hex, against) : 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`${label}: ${hex}. Clique para escolher outra cor`} title={label} className={cn("inline-flex items-center gap-1.5 rounded-md border px-1.5 py-1 text-xs font-semibold hover:bg-muted", className)}>
          {children ?? <span className="size-5 rounded border border-black/10 shadow-inner" style={{ background: hex }} />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} className="tw flex w-64 flex-col gap-3 p-3">
        <p className="m-0 text-xs font-semibold">{label}</p>
        <ColorPicker value={hex} onChange={pick} />
        <div className="flex items-center gap-2">
          <span className="size-8 shrink-0 rounded-md border shadow-inner" style={{ background: hex }} />
          <input
            value={text}
            maxLength={7}
            spellCheck={false}
            aria-label="Código da cor (hex)"
            onChange={(e) => {
              setText(e.target.value);
              const h = normHex(e.target.value);
              if (h && h.length === 7 && e.target.value.replace("#", "").length === 6) pick(h);
            }}
            onBlur={() => setText(hex)}
            className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 font-mono text-sm uppercase"
          />
          {eyedrop && (
            <button
              type="button"
              aria-label="Pegar uma cor da tela"
              title="Pegar uma cor da tela"
              onClick={async () => {
                try {
                  const r = await new (window as any).EyeDropper().open();
                  pick(r.sRGBHex);
                } catch {
                  /* cancelou */
                }
              }}
              className="grid size-8 shrink-0 place-items-center rounded-md border hover:bg-muted"
            >
              <Pipette className="size-4" />
            </button>
          )}
        </div>
        {against && (
          <p className={cn("m-0 text-[0.6875rem]", ratio < 3 ? "text-rose-700 dark:text-rose-400" : "text-muted-foreground")}>
            Contraste com o fundo: {ratio.toFixed(1)}:1 {ratio < 3 ? "(baixo: pode ficar difícil de ver)" : ratio < 4.5 ? "(bom para barras e ícones)" : "(ótimo)"}
          </p>
        )}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Amostras">
          {swatches.map((c) => (
            <button key={c} type="button" aria-label={c} title={c} aria-pressed={c === hex} onClick={() => pick(c)} className={cn("size-6 rounded-md border border-black/10", c === hex && "ring-2 ring-primary ring-offset-1 ring-offset-popover")} style={{ background: c }} />
          ))}
        </div>
        {recent.length > 0 && (
          <div className="space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Usadas por último</span>
            <div className="flex flex-wrap gap-1.5">
              {recent.map((c) => (
                <button key={c} type="button" aria-label={c} title={c} onClick={() => pick(c)} className="size-6 rounded-md border border-black/10" style={{ background: c }} />
              ))}
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
