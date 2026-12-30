import React, { useEffect, useState } from "react";
import { appConfirm } from "@/components/shell/appDialog";
import { Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../stats/types";
import { damageType } from "../../../libs/damageTypes";
import { SUITS, SuitChip, PlayingCard } from "./SpellDeck";

const ELEMENTS = [
  { key: "air", dmg: "wind" },
  { key: "fire", dmg: "fire" },
  { key: "ice", dmg: "ice" },
  { key: "earth", dmg: "earth" },
];
const DEFAULT = { Air: "air", Earth: "earth", Fire: "fire", Ice: "ice" };

/** Configurar o baralho do Carteador: nome, exibição e o dano de cada naipe. */
export default function SpellDeckModal({ open, onClose, onSave, onDelete, deck }) {
  const [name, setName] = useState("");
  const [show, setShow] = useState(true);
  const [config, setConfig] = useState(DEFAULT);

  useEffect(() => {
    if (open) {
      setName(deck?.spellName && deck.spellName !== "Ace of Cards Deck" ? deck.spellName : "Baralho");
      setShow(deck ? deck.showInPlayerSheet !== false : true);
      setConfig({ ...DEFAULT, ...(deck?.suitConfiguration || {}) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Cada naipe deve ter um dano diferente: escolher um já usado troca os dois.
  const pick = (suit, el) =>
    setConfig((c) => {
      const other = Object.keys(c).find((k) => k !== suit && c[k] === el);
      return other ? { ...c, [suit]: el, [other]: c[suit] } : { ...c, [suit]: el };
    });

  const save = () =>
    onSave(deck?.index || 0, {
      spellType: "deck",
      ...deck,
      spellName: name || "Baralho",
      showInPlayerSheet: show,
      suitConfiguration: config,
      hand: deck?.hand || [],
      discardPile: deck?.discardPile || [],
      fullDeck: deck?.fullDeck || [],
      cardsInDeck: deck?.fullDeck?.length ?? 30,
    });

  const preview = { suitConfiguration: config };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Baralho do Carteador</DialogTitle>
          <DialogDescription>
            30 cartas: 2 curingas e 4 naipes de 1 a 7. Associe cada naipe a um dano diferente entre ar, fogo, gelo e terra (Codex Extra, Carteador).
          </DialogDescription>
        </DialogHeader>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Nome do baralho</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="h-9 rounded-md border bg-background px-2" />
        </label>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Dano de cada naipe</h3>
          <div className="flex flex-col gap-2">
            {Object.keys(SUITS).map((suit) => {
              const s = SUITS[suit];
              return (
                <div key={suit} className="flex flex-wrap items-center gap-3 rounded-xl border p-2.5">
                  <PlayingCard card={{ isJoker: false, suit, value: 1 }} deck={preview} size="sm" />
                  <span className="flex w-28 items-center gap-1.5 font-semibold">
                    <SuitChip suit={suit} type={ELEMENTS.find((e) => e.key === config[suit])?.dmg} className="size-9" /> {s.name}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ELEMENTS.map((e) => {
                      const d = damageType(e.dmg);
                      const on = config[suit] === e.key;
                      return (
                        <button
                          key={e.key}
                          type="button"
                          onClick={() => pick(suit, e.key)}
                          className={cn("flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors [&_svg]:size-3.5", !on && "opacity-60 hover:opacity-100")}
                          style={on ? { background: d.color, borderColor: d.color, color: "#fff" } : { borderColor: d.color + "80", color: d.color }}
                        >
                          <TypeIcon type={e.dmg} /> {d.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[0.6875rem] text-muted-foreground">Recomendado para baralho comum: ouros = ar, copas = fogo, espadas = gelo, paus = terra.</p>
        </section>

        <label className="flex items-center gap-2 text-sm"><Switch checked={show} onCheckedChange={setShow} /> Mostrar na ficha</label>

        <div className="flex items-center gap-2 border-t pt-3">
          {onDelete && (
            <Button variant="ghost" className="text-muted-foreground hover:text-red-500" onClick={async () => (await appConfirm({ title: "Remover o baralho desta classe?", ok: "Remover", danger: true })) && onDelete(deck?.index || 0)}>
              <Trash2 className="size-4" /> Remover
            </Button>
          )}
          <Button variant="ghost" className="ml-auto" onClick={onClose}>Cancelar</Button>
          <Button onClick={save}>Salvar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
