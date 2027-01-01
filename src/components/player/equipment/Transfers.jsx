import React, { useEffect, useRef, useState } from "react";
import { Check, Coins, Gift, Hourglass, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import AllyPicker from "../playerSheet/AllyPicker";
import { actOnOffer, createOffer, refreshOffers, useCharOffers } from "@local-db/offers";
import { playSfx } from "@/lib/sfx";

export const LIST_OF = { weapon: "weapons", custom: "customWeapons", armor: "armor", shield: "shields", accessory: "accessories", item: "items" };
const KIND_LABEL = { weapon: "arma", custom: "arma", armor: "armadura", shield: "escudo", accessory: "acessório", item: "item", zenit: "zênites" };

const itemName = (o) => (o.kind === "zenit" ? `${o.amount} z` : `${o.item?.name || KIND_LABEL[o.kind]}${o.item?.quantity > 1 ? ` ×${o.item.quantity}` : ""}`);

/** Põe um item (ou zênites) de volta / na ficha. */
function addToSheet(setPlayer, offer) {
  setPlayer((p) => {
    if (offer.kind === "zenit") return { ...p, info: { ...(p.info || {}), zenit: (Number(p.info?.zenit) || 0) + (offer.amount || 0) } };
    const list = LIST_OF[offer.kind];
    const { order: _o, gallery: _g, ...received } = offer.item || {}; // a posição era da outra ficha
    return { ...p, [list]: [...(p[list] || []), { ...received, isEquipped: false }] };
  });
}

/**
 * Cuida sozinho do que não precisa de clique: zênites recebidos entram na ficha,
 * e itens recusados voltam para quem ofereceu. Usar só na ficha do dono.
 */
export function useAutoOffers(player, setPlayer, enabled) {
  const offers = useCharOffers(player?.id, enabled);
  const done = useRef(new Set());
  useEffect(() => {
    if (!enabled || !player?.id) return;
    offers.forEach((o) => {
      // Curas entram pelos avisos do site (Alerts), com ou sem a ficha aberta.
      if (o.kind === "heal" || done.current.has(o.id)) return;
      if (o.kind === "zenit" && o.toChar === player.id && o.status === "pending") {
        done.current.add(o.id);
        actOnOffer(o.id, "accept", player.id)
          .then(() => {
            addToSheet(setPlayer, o);
            toast.success(`${o.fromName || "Um aliado"} te deu ${o.amount} zênites`);
          })
          .catch(() => {});
      } else if (o.toChar === player.id && o.status === "pending") {
        done.current.add(o.id);
        toast(`${o.fromName || "Um aliado"} quer te dar ${itemName(o)}. Aceite na aba Equipamento.`, "info", 8000);
      } else if (o.fromChar === player.id && o.status === "declined") {
        done.current.add(o.id);
        actOnOffer(o.id, "returned", player.id)
          .then(() => {
            addToSheet(setPlayer, o);
            toast(`${o.toName || "O aliado"} recusou: ${itemName(o)} voltou para você`);
          })
          .catch(() => {});
      }
    });
  }, [offers, enabled, player?.id, setPlayer]);
  return offers;
}

/** Ofertas recebidas (aceitar/recusar) e enviadas (esperando, com cancelar). */
export function OffersPanel({ player, setPlayer, isEditMode }) {
  const offers = useCharOffers(player?.id, isEditMode);
  const [busy, setBusy] = useState(null);
  if (!isEditMode) return null;
  const incoming = offers.filter((o) => o.toChar === player.id && o.status === "pending" && o.kind !== "zenit" && o.kind !== "heal");
  const outgoing = offers.filter((o) => o.fromChar === player.id && o.status === "pending" && o.kind !== "heal");
  if (!incoming.length && !outgoing.length) return null;

  const act = async (o, action) => {
    setBusy(o.id);
    try {
      await actOnOffer(o.id, action, player.id);
      if (action === "accept") {
        addToSheet(setPlayer, o);
        playSfx("pickup");
        toast.success(`${itemName(o)} agora é seu`);
      } else if (action === "cancel") {
        addToSheet(setPlayer, o);
        toast("Oferta cancelada; o item voltou para você");
      } else toast("Oferta recusada");
    } catch (e) {
      toast.error(e.message);
      refreshOffers(player.id).catch(() => {});
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="tw space-y-2 rounded-2xl border border-violet-500/40 bg-violet-500/5 p-3">
      {incoming.map((o) => (
        <div key={o.id} className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-violet-500/15 text-violet-700 dark:text-violet-300">
            <Gift className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              <b>{o.fromName || "Um aliado"}</b> quer te dar <b>{itemName(o)}</b>
            </p>
            {o.item?.description && <p className="truncate text-xs text-muted-foreground">{o.item.description}</p>}
          </div>
          <Button size="sm" variant="ghost" disabled={busy === o.id} onClick={() => act(o, "decline")}>
            <X /> Recusar
          </Button>
          <Button data-ripple size="sm" disabled={busy === o.id} onClick={() => act(o, "accept")}>
            <Check /> Aceitar
          </Button>
        </div>
      ))}
      {outgoing.map((o) => (
        <div key={o.id} className="flex flex-wrap items-center gap-2 px-1 text-xs text-muted-foreground">
          <Hourglass className="size-3.5" />
          <span className="flex-1">
            Esperando <b className="text-foreground">{o.toName || "o aliado"}</b> aceitar {itemName(o)}.
          </span>
          {o.kind !== "zenit" && (
            <button type="button" disabled={busy === o.id} onClick={() => act(o, "cancel")} className="font-medium text-foreground hover:underline">
              Cancelar
            </button>
          )}
        </div>
      ))}
    </section>
  );
}

/** Dar um item (ou parte da pilha) a um aliado do grupo. */
export function GiveItemDialog({ open, onOpenChange, entry, player, setPlayer, allies }) {
  const [ids, setIds] = useState([]);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setIds([]);
      setQty(1);
    }
  }, [open]);
  if (!entry) return null;
  const { kind, index, item } = entry;
  const stack = Number(item.quantity) > 1 ? Number(item.quantity) : 1;
  const ally = allies.find((a) => ids.includes(a.id));

  const give = async () => {
    if (!ally) return;
    setBusy(true);
    try {
      const sent = kind === "item" ? { ...item, quantity: qty } : { ...item };
      await createOffer(ally.groupId, { fromCharId: player.id, toCharId: ally.id, kind, item: sent });
      setPlayer((p) => {
        const list = [...(p[LIST_OF[kind]] || [])];
        if (kind === "item" && stack > qty) list[index] = { ...list[index], quantity: stack - qty };
        else list.splice(index, 1);
        return { ...p, [LIST_OF[kind]]: list };
      });
      refreshOffers(player.id).catch(() => {});
      toast.success(`Oferecido a ${ally.name}. Fica guardado até ${ally.name.split(" ")[0]} aceitar.`);
      onOpenChange(false);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gift className="size-5 text-primary" /> Dar {item.name || KIND_LABEL[kind]}
          </DialogTitle>
          <DialogDescription>O item sai da sua ficha agora e vai para a do aliado quando ele aceitar. Se ele recusar, volta para você.</DialogDescription>
        </DialogHeader>
        {allies.length ? (
          <AllyPicker allies={allies} selected={ids} onChange={setIds} max={1} label="Para quem" />
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum aliado: o personagem precisa estar em uma mesa com outros personagens.</p>
        )}
        {kind === "item" && stack > 1 && (
          <label className="flex items-center gap-2 text-sm">
            Quantidade
            <Input type="number" min={1} max={stack} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(stack, Number(e.target.value) || 1)))} className="w-24" />
            <span className="text-xs text-muted-foreground">de {stack}</span>
          </label>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button data-ripple disabled={!ally || busy} onClick={give}>
            <Send /> Oferecer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Transferir zênites a um aliado (chegam sem precisar aceitar). */
export function GiveZenitDialog({ open, onOpenChange, player, setPlayer, allies }) {
  const zenit = Number(player.info?.zenit) || 0;
  const [ids, setIds] = useState([]);
  const [amount, setAmount] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setIds([]);
      setAmount(0);
    }
  }, [open]);
  const ally = allies.find((a) => ids.includes(a.id));
  const ok = ally && amount > 0 && amount <= zenit;
  const give = async () => {
    if (!ok) return;
    setBusy(true);
    try {
      await createOffer(ally.groupId, { fromCharId: player.id, toCharId: ally.id, kind: "zenit", amount });
      setPlayer((p) => ({ ...p, info: { ...(p.info || {}), zenit: Math.max(0, (Number(p.info?.zenit) || 0) - amount) } }));
      refreshOffers(player.id).catch(() => {});
      toast.success(`${amount} zênites enviados para ${ally.name}`);
      onOpenChange(false);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Coins className="size-5 text-amber-500" /> Transferir zênites
          </DialogTitle>
          <DialogDescription>Você tem {zenit} z. O valor sai agora e entra na ficha do aliado na próxima vez que ela abrir.</DialogDescription>
        </DialogHeader>
        {allies.length ? (
          <AllyPicker allies={allies} selected={ids} onChange={setIds} max={1} label="Para quem" />
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum aliado na mesa.</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Input type="number" min={1} max={zenit} value={amount || ""} placeholder="Quantia" onChange={(e) => setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)))} className="w-32" />
          {[10, 50, 100, 500].filter((v) => v <= zenit).map((v) => (
            <button key={v} type="button" onClick={() => setAmount(v)} className={cn("rounded-md border px-2 py-1 text-xs", amount === v && "border-primary bg-primary/10")}>
              {v}
            </button>
          ))}
          {amount > zenit && <span className="text-xs text-destructive">Mais do que você tem.</span>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button data-ripple disabled={!ok || busy} onClick={give}>
            <Send /> Enviar {amount > 0 ? `${amount} z` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


