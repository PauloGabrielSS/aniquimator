import * as React from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Swatch } from "@/components/shell/ThemePanel";
import { PALETTES, getPalette, type PaletteId } from "@/theme/palettes";

export interface GroupFields {
  name: string;
  description: string;
  theme: PaletteId | null;
}

/** Campos do grupo (nome, descrição e paleta), usados ao criar e ao editar. */
export default function GroupForm({
  value,
  onChange,
  autoFocus,
}: {
  value: GroupFields;
  onChange: (v: GroupFields) => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="tw space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="group-name">Nome</Label>
        <Input
          id="group-name"
          value={value.name}
          maxLength={60}
          autoFocus={autoFocus}
          placeholder="Ex.: RPG X"
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="group-desc">Descrição</Label>
        <Textarea
          id="group-desc"
          value={value.description}
          maxLength={500}
          rows={3}
          placeholder="Quando jogam, o cenário, links úteis…"
          onChange={(e) => onChange({ ...value, description: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <Label>Tema do grupo</Label>
          <span className="text-xs text-muted-foreground">
            {value.theme ? `${getPalette(value.theme).name} · ${getPalette(value.theme).hint}` : "Nenhum (cada um usa o seu)"}
          </span>
        </div>
        <div className="flex flex-wrap gap-3 p-1">
          {PALETTES.map((p) => (
            <Swatch
              key={p.id}
              id={p.id}
              size={32}
              selected={value.theme === p.id}
              onSelect={(id) => onChange({ ...value, theme: value.theme === id ? null : id })}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Quem estiver no grupo vê esta paleta ao abri-lo (cada pessoa pode desligar isso em Aparência).
        </p>
      </div>
    </div>
  );
}
