import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, HeartCrack, Palette, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fadeTheme } from "@/lib/fadeTheme";
import { SectionCard } from "./EditPlayerBasics";
import { CustomColorEditor, CustomSwatch, StyleList, Swatch } from "../../shell/ThemePanel";
import { inCrisis, useThemeContext } from "../../../ThemeContext";
import { CRISIS_COLORS, PALETTES, getPalette, isCharPalette, isHexColor } from "../../../theme/palettes";
import { isStyle, styleOf } from "../../../theme/styles";

const TEST_MS = 3200;

/**
 * Cores próprias da ficha: ficam salvas no personagem e valem para quem abrir
 * essa ficha, por cima da paleta pessoal (e da do grupo, se houver). `palette`
 * vale sempre; `crisisPalette`, só com o personagem em crise.
 */
/** `bare`: sem o card em volta (dentro de Configurações da ficha). */
export default function EditPlayerAppearance({ player, setPlayer, isEditMode, bare = false }) {
  const current = player.palette || null;
  const { setFollowCharThemes, activePalette, previewColor } = useThemeContext();

  const [open, setOpen] = useState(false); // abre ao escolher uma cor própria; depois fica como a pessoa deixar

  if (!isEditMode) return null;

  const custom = isHexColor(current);
  const crisis = inCrisis(player);
  const pick = (id) => {
    setFollowCharThemes(true); // senão a escolha não apareceria na tela
    setPlayer((p) => ({ ...p, palette: p.palette === id ? null : id }));
  };

  const body = (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">Paleta do personagem</span>
            <span className="text-right text-xs text-muted-foreground">
              {current ? `${getPalette(current).name} · ${getPalette(current).hint}` : "Nenhuma (usa a paleta geral)"}
            </span>
          </div>
          <div className="flex flex-wrap gap-3 p-1">
            {PALETTES.map((p) => (
              <Swatch key={p.id} id={p.id} size={32} selected={current === p.id} onSelect={pick} />
            ))}
            {/* Começa da cor que está na tela, para a pessoa só ajustar. */}
            <CustomSwatch size={32} selected={custom} color={custom ? current : "#2f6b5b"} onSelect={() => (setOpen(!custom), pick(custom ? current : getPalette(current || activePalette).base))} />
          </div>
          {custom && (
            <FoldedEditor label="Ajustar a cor da ficha" value={current} open={open} onToggle={() => setOpen(!open)}>
              {/* Em crise, a tela está com a outra cor: a prévia confundiria. */}
              <CustomColorEditor value={current} onChange={(hex) => setPlayer((p) => ({ ...p, palette: hex.toLowerCase() }))} preview={crisis && player.crisisPalette ? undefined : previewColor} />
            </FoldedEditor>
          )}
          <p className="m-0 text-xs text-muted-foreground">
            Quem abrir esta ficha vê esta cor, no lugar da paleta geral de cada um. Clique de novo na cor escolhida para voltar ao padrão.
          </p>
        </div>
        <CrisisColor player={player} setPlayer={setPlayer} crisis={crisis} />
        <SheetStyle player={player} setPlayer={setPlayer} />
      </div>
  );
  if (bare) return body;
  return (
    <SectionCard icon={Palette} title="Aparência da ficha" subtitle="Cores e tema só para este personagem">
      {body}
    </SectionCard>
  );
}

/** Tema da ficha: some da tela quando ela fecha, como a cor. */
function SheetStyle({ player, setPlayer }) {
  const { setFollowCharThemes } = useThemeContext();
  const [open, setOpen] = useState(false);
  const value = isStyle(player.themeStyle) ? player.themeStyle : null;
  const pick = (id) => {
    setFollowCharThemes(true);
    setPlayer((p) => {
      const { themeStyle: old, ...rest } = p;
      return id === old ? rest : { ...rest, themeStyle: id };
    });
  };
  return (
    <div className="flex flex-col gap-2 border-t pt-4">
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Sparkles className="size-3.5" /> Tema da ficha</span>
      <div className="max-w-xl rounded-lg border">
        <button type="button" aria-expanded={open} aria-label="Escolher o tema da ficha" onClick={() => setOpen(!open)} className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
          <span className="flex-1 font-medium">{value ? styleOf(value).name : "Nenhum"}</span>
          <span className="text-xs text-muted-foreground">{value ? styleOf(value).hint : "usa o tema de quem abre"}</span>
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
        {open && <StyleList value={value} onPick={pick} className="border-t p-3" />}
      </div>
      <p className="m-0 text-xs text-muted-foreground">Quem abrir esta ficha vê este tema. Clique de novo no tema escolhido para voltar ao de cada um.</p>
    </div>
  );
}

/** O seletor de cor é alto: fica recolhido numa linha com a cor atual. */
function FoldedEditor({ label, value, open, onToggle, children }) {
  return (
    <div className="max-w-sm">
      <button type="button" aria-expanded={open} aria-label={label} onClick={onToggle} className="flex min-h-10 w-full items-center gap-2.5 rounded-lg border px-3 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
        <span className="size-5 shrink-0 rounded-full border" style={{ background: value }} aria-hidden="true" />
        <span className="flex-1 font-medium">{open ? "Recolher" : "Ajustar cor"}</span>
        <span className="font-mono text-xs uppercase text-muted-foreground">{value}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="mt-2">{children}</div>}
    </div>
  );
}

function CrisisColor({ player, setPlayer, crisis }) {
  const { setFollowCharThemes, setCharPalette, previewColor } = useThemeContext();
  const value = isCharPalette(player.crisisPalette) ? player.crisisPalette : null;
  const preset = CRISIS_COLORS.find((c) => c.base === value);
  const custom = !!value && !preset;
  const [testing, setTesting] = useState(false);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const set = (hex) => {
    if (hex) setFollowCharThemes(true);
    setPlayer((p) => {
      const { crisisPalette: _old, ...rest } = p;
      return hex ? { ...rest, crisisPalette: hex.toLowerCase() } : rest;
    });
  };
  // Mostra a virada e volta, sem mexer nos PV.
  const usual = isCharPalette(player.palette) ? player.palette : null;
  const back = useRef(usual);
  back.current = usual;
  const test = () => {
    setFollowCharThemes(true);
    setTesting(true);
    fadeTheme(() => setCharPalette(value));
    timer.current = setTimeout(() => {
      timer.current = null;
      setTesting(false);
      fadeTheme(() => setCharPalette(back.current));
    }, TEST_MS);
  };
  // Saiu no meio do teste: volta na hora.
  useEffect(
    () => () => {
      if (!timer.current) return;
      clearTimeout(timer.current);
      setCharPalette(back.current);
    },
    [setCharPalette]
  );

  return (
    <div className="flex flex-col gap-2 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><HeartCrack className="size-3.5" /> Cor em crise</span>
        {value && !crisis && (
          <Button type="button" size="xs" variant="outline" disabled={testing} onClick={test}><Play /> {testing ? "Mostrando…" : "Ver a mudança"}</Button>
        )}
      </div>
      <div role="radiogroup" aria-label="Cor em crise" className="flex flex-wrap gap-1.5">
        {[{ name: "Não muda", base: null }, ...CRISIS_COLORS].map((c) => {
          const on = value === c.base;
          return (
            <button
              key={c.name}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => set(c.base)}
              className={cn("inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", c.base && "pl-1.5", on ? "border-primary bg-primary/10" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
            >
              {c.base && <span className="grid size-6 place-items-center rounded-full text-white" style={{ background: c.base }}>{on && <Check className="size-3.5" strokeWidth={3} />}</span>}
              {c.name}
            </button>
          );
        })}
        <button
          type="button"
          role="radio"
          aria-checked={custom}
          // Um tom a partir da escolha atual: igual a um pronto, ele é que apareceria marcado.
          onClick={() => {
            if (!custom) set(value ? nudge(value) : "#b91c1c");
            setOpen(!custom || !open);
          }}
          className={cn("inline-flex min-h-9 items-center gap-2 rounded-full border pl-1.5 pr-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", custom ? "border-primary bg-primary/10" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
        >
          <span className="grid size-6 place-items-center rounded-full text-white" style={{ background: custom ? value : "conic-gradient(#ef4444, #f59e0b, #84cc16, #10b981, #06b6d4, #6366f1, #d946ef, #ef4444)" }}>{custom && <Check className="size-3.5" strokeWidth={3} />}</span>
          Outra cor
        </button>
      </div>
      {custom && (
        <FoldedEditor label="Ajustar a cor em crise" value={value} open={open} onToggle={() => setOpen(!open)}>
          <CustomColorEditor value={value} onChange={set} preview={crisis ? previewColor : undefined} hint="Só aparece enquanto o personagem estiver em crise." />
        </FoldedEditor>
      )}
      <p className="m-0 text-xs text-muted-foreground">
        {crisis ? "O personagem está em crise: a cor já vale agora." : "Com os PV na metade ou menos, a ficha muda aos poucos para esta cor, e volta quando ele se recupera."}
      </p>
    </div>
  );
}

const nudge = (hex) => `#${hex.slice(1, 5)}${Math.max(0, Math.min(254, parseInt(hex.slice(5), 16) + 1)).toString(16).padStart(2, "0")}`;
