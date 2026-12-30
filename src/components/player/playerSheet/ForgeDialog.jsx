import React, { useState } from "react";
import { Backpack, Hammer, Send, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { createOffer, refreshOffers } from "@local-db/offers";
import { useTranslate } from "../../../translation/translate";
import { damageType } from "../../../libs/damageTypes";
import { FORGE_KINDS, forgedItem, withoutForged } from "../../../libs/forge";
import { applyEquip } from "../equipment/EquipmentInventory";
import AllyPicker, { useGroupAllies } from "./AllyPicker";

const chip = "min-h-9 rounded-full border px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";
const chipOn = "border-amber-500 bg-amber-500/15 font-semibold";

/** Cria a arma, armadura ou escudo da Forja e equipa, guarda ou oferece a um aliado. */
export default function ForgeDialog({ open, onOpenChange, player, setPlayer }) {
  const { t } = useTranslate();
  const allies = useGroupAllies(player.id, "giveItems");
  const [kind, setKind] = useState("weapon");
  const [name, setName] = useState("");
  const [ids, setIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const bases = FORGE_KINDS[kind].bases;
  const base = bases.find((b) => b.name === name);
  const ally = allies.find((a) => ids.includes(a.id));
  const item = () => forgedItem(kind, base, t(base.name));
  const stats = (b) =>
    kind === "weapon"
      ? `dano ${b.damage} de ${damageType(b.type === "physical" ? "fire" : b.type)?.label.toLowerCase()} · ${b.hands} ${b.hands === 1 ? "mão" : "mãos"}`
      : `Def ${b.def} · Def. M ${b.mdef}`;
  const done = (message) => {
    toast.success(message);
    setName("");
    setIds([]);
    onOpenChange(false);
  };

  const keep = (equip) => {
    const made = item();
    setPlayer((p) => {
      const clean = withoutForged(p);
      const list = FORGE_KINDS[kind].list;
      const next = { ...clean, [list]: [...(clean[list] || []), made] };
      return equip ? applyEquip(next, { kind, index: next[list].length - 1, item: made }, true).next : next;
    });
    done(`${made.name} ${equip ? "equipado" : "guardado na mochila"}`);
  };
  const offer = async () => {
    const made = item();
    setBusy(true);
    try {
      await createOffer(ally.groupId, { fromCharId: player.id, toCharId: ally.id, kind, item: made });
      setPlayer(withoutForged);
      refreshOffers(player.id).catch(() => {});
      done(`${made.name} oferecido a ${ally.name}`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw flex max-h-[85vh] flex-col gap-3 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Hammer className="size-5 text-amber-500" /> Forja</DialogTitle>
          <DialogDescription>Crie um item básico. O criado antes pela Forja desaparece; arma causa dano de fogo em vez de físico.</DialogDescription>
        </DialogHeader>
        <div role="group" aria-label="O que forjar" className="flex gap-1.5">
          {Object.entries(FORGE_KINDS).map(([k, v]) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => (setKind(k), setName(""))} className={cn(chip, "flex-1", kind === k ? chipOn : "hover:bg-muted")}>{v.label}</button>
          ))}
        </div>
        <ul className="m-0 flex min-h-32 flex-1 list-none flex-col gap-1 overflow-y-auto p-0">
          {bases.map((b) => (
            <li key={b.name}>
              <button type="button" aria-pressed={name === b.name} onClick={() => setName(b.name)} className={cn("flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", name === b.name ? chipOn : "hover:bg-muted")}>
                <span className="min-w-0 [overflow-wrap:anywhere]">{t(b.name)}{b.martial && <span className="ml-1.5 text-[0.6875rem] text-muted-foreground">marcial</span>}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{stats(b)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Button className="flex-1" disabled={!base} onClick={() => keep(true)}><Swords /> Criar e equipar</Button>
          <Button variant="outline" disabled={!base} onClick={() => keep(false)}><Backpack /> Só guardar</Button>
        </div>
        {allies.length > 0 && (
          <div className="flex flex-col gap-2 border-t pt-3">
            <AllyPicker allies={allies} selected={ids} onChange={setIds} max={1} label="Ou oferecer a" />
            {ally && <Button variant="outline" disabled={!base || busy} onClick={offer}><Send /> Criar e oferecer a {ally.name}</Button>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
