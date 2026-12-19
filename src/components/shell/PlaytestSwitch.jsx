import React, { useState } from "react";
import { FlaskConical } from "lucide-react";
import { Switch } from "@/components/ui/switch";

const KEY = "aniquimator.playtest";
const read = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/** Preferência deste aparelho para as telas sem ficha (Mestre e Gerador). Na ficha quem manda é `player.playtest`. */
export function usePlaytestTools() {
  const [on, setOn] = useState(read);
  return [
    on,
    (v) => {
      setOn(v);
      try {
        localStorage.setItem(KEY, v ? "1" : "0");
      } catch {
        /* sem armazenamento: vale só enquanto a tela estiver aberta */
      }
    },
  ];
}

export default function PlaytestSwitch({ on, onChange, className }) {
  return (
    <label className={`flex w-fit cursor-pointer items-center gap-2 text-sm text-muted-foreground ${className || ""}`}>
      <FlaskConical className="size-4" /> Mostrar conteúdo de playtest
      <Switch aria-label="Mostrar conteúdo de playtest" checked={on} onCheckedChange={onChange} />
    </label>
  );
}
