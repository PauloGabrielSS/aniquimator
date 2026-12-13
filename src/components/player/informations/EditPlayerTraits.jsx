import React from "react";
import { Compass, Fingerprint, Flame, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { SectionCard } from "./EditPlayerBasics";

/** Os dez Temas sugeridos no livro básico. */
const THEMES = ["Ambição", "Raiva", "Pertencimento", "Dúvida", "Dever", "Culpa", "Esperança", "Justiça", "Misericórdia", "Vingança"];

function TraitField({ icon: Icon, label, hint, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="flex items-center gap-1.5 text-xs font-semibold">
        <Icon className="size-3.5 text-primary" />
        {label}
        <span className="font-normal text-muted-foreground">· {hint}</span>
      </span>
      {children}
    </div>
  );
}

export default function EditPlayerTraits({ player, setPlayer, isEditMode }) {
  const info = player.info || {};
  const setInfo = (key, value) => setPlayer((p) => ({ ...p, info: { ...p.info, [key]: value } }));
  const theme = info.theme || "";

  return (
    <SectionCard icon={Fingerprint} title="Traços" subtitle="Identidade, Tema e Origem: o que move seu personagem">
      <div className="space-y-4">
        <TraitField icon={Fingerprint} label="Identidade" hint="quem ele é, em uma frase">
          <Input
            value={info.identity || ""}
            readOnly={!isEditMode}
            maxLength={300}
            placeholder="ex.: Cavaleira exilada que busca redenção"
            onChange={(e) => setInfo("identity", e.target.value)}
            className="h-10"
          />
        </TraitField>

        <div className="grid gap-4 sm:grid-cols-2">
          <TraitField icon={Flame} label="Tema" hint="o sentimento que o impulsiona">
            <Input
              value={theme}
              readOnly={!isEditMode}
              maxLength={50}
              placeholder="Escolha abaixo ou escreva o seu"
              onChange={(e) => setInfo("theme", e.target.value)}
              className="h-10"
            />
            {isEditMode && (
              <div className="flex flex-wrap gap-1" role="listbox" aria-label="Temas sugeridos">
                {THEMES.map((t) => {
                  const active = theme.trim().toLowerCase() === t.toLowerCase();
                  return (
                    <button
                      key={t}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => setInfo("theme", active ? "" : t)}
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:border-primary/50 hover:text-foreground"
                      )}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            )}
          </TraitField>

          <TraitField icon={MapPin} label="Origem" hint="de onde ele vem">
            <Input
              value={info.origin || ""}
              readOnly={!isEditMode}
              maxLength={50}
              placeholder="ex.: Vila portuária de Ardis"
              onChange={(e) => setInfo("origin", e.target.value)}
              className="h-10"
            />
          </TraitField>
        </div>

        <p className="flex items-start gap-1.5 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          <Compass className="mt-px size-3.5 shrink-0" />
          Ao agir de acordo com um Traço, você pode gastar 1 ponto de Fabula para invocá-lo e rolar de novo.
        </p>
      </div>
    </SectionCard>
  );
}
