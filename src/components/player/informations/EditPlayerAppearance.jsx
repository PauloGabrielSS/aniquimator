import React from "react";
import { Palette } from "lucide-react";
import { SectionCard } from "./EditPlayerBasics";
import { CustomColorEditor, CustomSwatch, Swatch } from "../../shell/ThemePanel";
import { useThemeContext } from "../../../ThemeContext";
import { PALETTES, getPalette, isHexColor } from "../../../theme/palettes";

/**
 * Paleta de cores própria da ficha: fica salva no personagem e vale para
 * quem abrir essa ficha, por cima da paleta pessoal (e da do grupo, se
 * houver). "Nenhuma" deixa a ficha seguir a paleta geral de cada um.
 */
export default function EditPlayerAppearance({ player, setPlayer, isEditMode }) {
  const current = player.palette || null;
  const { setFollowCharThemes, activePalette } = useThemeContext();

  if (!isEditMode) return null;

  const custom = isHexColor(current);
  const pick = (id) => {
    setFollowCharThemes(true); // senão a escolha não apareceria na tela
    setPlayer((p) => ({ ...p, palette: p.palette === id ? null : id }));
  };

  return (
    <SectionCard icon={Palette} title="Aparência da ficha" subtitle="Uma paleta de cores só para este personagem">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium text-muted-foreground">Paleta do personagem</span>
          <span className="text-xs text-muted-foreground">
            {current ? `${getPalette(current).name} · ${getPalette(current).hint}` : "Nenhuma (usa a paleta geral)"}
          </span>
        </div>
        <div className="flex flex-wrap gap-3 p-1">
          {PALETTES.map((p) => (
            <Swatch key={p.id} id={p.id} size={32} selected={current === p.id} onSelect={pick} />
          ))}
          {/* Começa da cor que está na tela, para a pessoa só ajustar. */}
          <CustomSwatch size={32} selected={custom} color={custom ? current : "#2f6b5b"} onSelect={() => pick(custom ? current : getPalette(current || activePalette).base)} />
        </div>
        {custom && <div className="max-w-sm"><CustomColorEditor value={current} onChange={(hex) => setPlayer((p) => ({ ...p, palette: hex.toLowerCase() }))} /></div>}
        <p className="text-xs text-muted-foreground">
          Quem abrir esta ficha vê esta cor, no lugar da paleta geral de cada um. Clique de novo na cor escolhida para voltar ao padrão.
        </p>
      </div>
    </SectionCard>
  );
}
