import React, { useEffect, useMemo, useState } from "react";
import { Archive, ArrowDownToLine, ArrowUpFromLine, Coins, Gem, History, Minus, Package, Plus, ShieldHalf, Shirt, Sword, Trash2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { auth, firestore } from "@/firebase";
import { collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { chestDeposit, chestDiscard, chestTake, chestZenit, reloadTable, useTable } from "@local-db/table";
import { globalConfirm } from "@/utility/globalConfirm";
import { LIST_OF, purchasePatch } from "../../libs/shop";
import { NativeSelect } from "../../components/npc/forms/NpcBasicsForm";
import { playSfx } from "@/lib/sfx";

// Baú do grupo: itens e zênites comuns. Função que o mestre liga em Ajustes.
// Quem guarda tira da própria ficha; quem pega põe na própria ficha. Fica anotado quem fez o quê.

const ICON = { weapon: Sword, custom: Wrench, armor: Shirt, shield: ShieldHalf, accessory: Gem, item: Package };
const KIND_OF_LIST = Object.fromEntries(Object.entries(LIST_OF).map(([k, v]) => [v, k]));
const textOf = (x) => String(x.item?.quality || x.item?.description || "").replace(/\*\*/g, "");
const when = (at) => new Date(at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Itens da ficha que podem ir para o baú (o que está equipado fica). */
function inventoryOf(char) {
  return Object.values(LIST_OF).flatMap((list) =>
    (char?.[list] || []).flatMap((x, i) => (x && !x.isEquipped && x.name ? [{ key: `${list}:${i}`, list, index: i, kind: KIND_OF_LIST[list], name: x.name, max: list === "items" ? Math.max(1, Number(x.quantity) || 1) : 1, x }] : []))
  );
}

/** Tira da ficha o que foi para o baú. */
function removePatch(char, it, qty) {
  const list = char[it.list] || [];
  if (it.list === "items" && qty < it.max) return { [it.list]: list.map((x, j) => (j === it.index ? { ...x, quantity: (Number(x.quantity) || 1) - qty } : x)) };
  return { [it.list]: list.filter((_, j) => j !== it.index) };
}

function Qty({ value, max, onChange }) {
  return (
    <span className="flex items-center gap-2">
      <Button size="icon-sm" variant="outline" aria-label="Menos um" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus /></Button>
      <b className="w-8 text-center tabular-nums">{value}</b>
      <Button size="icon-sm" variant="outline" aria-label="Mais um" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus /></Button>
    </span>
  );
}

function WhoPicker({ chars, value, onChange, label = "Personagem" }) {
  if (chars.length < 2) return null;
  return (
    <label className="block space-y-1 text-sm font-medium">{label}
      <NativeSelect value={value} onChange={onChange}>{chars.map((c) => <option key={c.id} value={c.id}>{c.name || "Sem nome"}</option>)}</NativeSelect>
    </label>
  );
}

export default function PartyChest({ group }) {
  const gid = group.id;
  const master = !!group.isOwner;
  const [user] = useAuthState(auth);
  const t = useTable(gid);
  const chest = t.chest;
  const [docs] = useCollectionData(useMemo(() => (user ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null), [user?.uid]), { idField: "id" }); // eslint-disable-line react-hooks/exhaustive-deps
  const chars = (docs || []).filter((c) => (c.groups || []).includes(gid));
  const [who, setWho] = useState("");
  const char = chars.find((c) => c.id === who) || chars[0];
  const [dialog, setDialog] = useState(null); // { kind: "take"|"deposit"|"zenit"|"loot", ... }
  const [qty, setQty] = useState(1);
  const [amount, setAmount] = useState("");
  const [pick, setPick] = useState("");
  const [loot, setLoot] = useState({ name: "", description: "" });
  const [busy, setBusy] = useState(false);
  const [showLog, setShowLog] = useState(false);

  // Ligou agora: a versão da mesa não muda com isso, então busca de novo.
  useEffect(() => {
    if (!chest) reloadTable(gid);
  }, [gid, !!chest]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!chest) return <p className="m-0 py-6 text-center text-sm text-muted-foreground">Abrindo o baú…</p>;
  const sig = char ? { charId: char.id, who: char.name || "Personagem" } : {};
  const close = () => !busy && setDialog(null);
  const run = async (fn, ok) => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast.success(ok);
      setDialog(null);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const zenitOf = (c) => Number(c?.info?.zenit) || 0;
  const inv = inventoryOf(char);
  const chosen = inv.find((x) => x.key === pick);

  const take = (x) =>
    run(async () => {
      const taken = await chestTake(gid, { ...sig, id: x.id, qty });
      await updateDoc(doc(firestore, "player-personal", char.id), purchasePatch(char, { ...taken, total: 0 }));
      playSfx("coin");
    }, `${x.name} foi para a ficha de ${char?.name || "seu personagem"}`);
  const deposit = () =>
    run(async () => {
      const { isEquipped: _e, ...item } = chosen.x;
      const one = chosen.list === "items" ? { ...item, quantity: 1 } : item;
      await chestDeposit(gid, { ...sig, kind: chosen.kind, item: one, qty: chosen.list === "items" ? qty : 1 });
      await updateDoc(doc(firestore, "player-personal", char.id), removePatch(char, chosen, qty));
    }, `${chosen?.name} foi para o baú`);
  const moveZenit = (dir) =>
    run(async () => {
      const n = Math.trunc(Number(amount));
      if (!(n > 0)) throw new Error("Diga quantos zênites.");
      if (char) {
        if (dir > 0 && n > zenitOf(char)) throw new Error(`${char.name || "O personagem"} tem ${zenitOf(char)} z.`);
        await chestZenit(gid, { ...sig, delta: dir * n });
        await updateDoc(doc(firestore, "player-personal", char.id), { "info.zenit": zenitOf(char) - dir * n });
      } else await chestZenit(gid, { delta: dir * n });
      playSfx("coin");
    }, dir > 0 ? "Zênites guardados no baú" : "Zênites foram para a ficha");
  const addLoot = () =>
    run(async () => {
      if (!loot.name.trim()) throw new Error("Dê um nome ao item.");
      await chestDeposit(gid, { kind: "item", item: { name: loot.name.trim(), description: loot.description.trim(), quantity: 1 }, qty });
      setLoot({ name: "", description: "" });
    }, "Saque guardado no baú");

  const canUse = master || !!char;
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300"><Coins className="size-6" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Zênites do grupo</span>
          <span className="block text-2xl font-bold tabular-nums">{chest.zenit} z</span>
        </span>
        {canUse && (
          <span className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => (setAmount(""), setDialog({ kind: "zenit", dir: 1 }))}><ArrowDownToLine /> Guardar</Button>
            {(char || master) && <Button variant="outline" size="sm" disabled={!chest.zenit || (!char && !master)} onClick={() => (setAmount(""), setDialog({ kind: "zenit", dir: -1 }))}><ArrowUpFromLine /> Pegar</Button>}
          </span>
        )}
      </section>

      <section className="rounded-2xl border bg-card">
        <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <Archive className="size-5 text-primary" />
          <h3 className="m-0 flex-1 text-base font-semibold">Itens no baú</h3>
          {char && <Button size="sm" variant="outline" onClick={() => (setPick(""), setQty(1), setDialog({ kind: "deposit" }))}><ArrowDownToLine /> Guardar da ficha</Button>}
          {master && <Button size="sm" variant="outline" onClick={() => (setQty(1), setDialog({ kind: "loot" }))}><Plus /> Pôr saque</Button>}
        </header>
        {chest.items.length ? (
          <ul className="m-0 divide-y p-0">
            {chest.items.map((x) => {
              const Icon = ICON[x.kind] || Package;
              return (
                <li key={x.id} className="flex min-h-12 list-none items-center gap-2.5 px-4 py-2 text-sm">
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-medium">{x.name}{x.qty > 1 && <span className="ml-1.5 text-muted-foreground tabular-nums">×{x.qty}</span>}</span>
                    {textOf(x) && <span className="block truncate text-xs text-muted-foreground">{textOf(x)}</span>}
                  </span>
                  {char && <Button size="sm" variant="outline" onClick={() => (setQty(1), setDialog({ kind: "take", x }))}>Pegar</Button>}
                  {master && (
                    <Button size="icon-sm" variant="ghost" aria-label={`Tirar ${x.name} do baú`} onClick={() => globalConfirm(`Tirar ${x.name} do baú? Ninguém recebe o item; fica anotado no registro.`).then((ok) => ok && chestDiscard(gid, x.id).catch((e) => toast.error(e.message)))}>
                      <Trash2 />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="m-0 px-4 py-8 text-center text-sm text-muted-foreground">O baú está vazio. {char ? "Guarde algo da ficha para dividir com o grupo." : master ? "Ponha o saque da aventura aqui." : ""}</p>
        )}
        {!char && !master && <p className="m-0 border-t px-4 py-2.5 text-xs text-muted-foreground">Para guardar e pegar, coloque um personagem seu nesta mesa.</p>}
      </section>

      <section className="rounded-2xl border bg-card">
        <button type="button" onClick={() => setShowLog(!showLog)} aria-expanded={showLog} className="flex w-full items-center gap-2 px-4 py-3 text-left">
          <History className="size-4 text-muted-foreground" />
          <span className="flex-1 text-sm font-semibold">Registro</span>
          <span className="text-xs text-muted-foreground">{chest.log.length ? `${chest.log.length} anotações` : "nada ainda"}</span>
        </button>
        {showLog && (
          <ol className="m-0 max-h-80 divide-y overflow-y-auto border-t p-0">
            {[...chest.log].reverse().map((l, i) => (
              <li key={`${l.at}-${i}`} className="flex list-none gap-3 px-4 py-2 text-sm">
                <span className="w-24 shrink-0 text-xs tabular-nums text-muted-foreground">{when(l.at)}</span>
                <span className="min-w-0 break-words"><b className="font-semibold">{l.who}</b> {l.text}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Dialog open={!!dialog} onOpenChange={(v) => !v && close()}>
        <DialogContent className="tw sm:max-w-sm">
          {dialog?.kind === "take" && (
            <>
              <DialogHeader>
                <DialogTitle className="break-words pr-6">Pegar {dialog.x.name}</DialogTitle>
                <DialogDescription>{textOf(dialog.x) || "Entra guardado na aba Equipamento."}</DialogDescription>
              </DialogHeader>
              <WhoPicker chars={chars} value={char?.id} onChange={setWho} label="Quem pega" />
              {dialog.x.qty > 1 && <div className="flex items-center justify-between"><span className="text-sm font-medium">Quantos</span><Qty value={qty} max={dialog.x.qty} onChange={setQty} /></div>}
              <DialogFooter><Button disabled={busy} onClick={() => take(dialog.x)}><ArrowUpFromLine /> {busy ? "Pegando…" : "Pegar"}</Button></DialogFooter>
            </>
          )}
          {dialog?.kind === "deposit" && (
            <>
              <DialogHeader>
                <DialogTitle>Guardar no baú</DialogTitle>
                <DialogDescription>Sai da ficha e fica para o grupo. Itens equipados não aparecem aqui.</DialogDescription>
              </DialogHeader>
              <WhoPicker chars={chars} value={char?.id} onChange={(v) => (setWho(v), setPick(""))} label="De quem" />
              {inv.length ? (
                <ul className="m-0 max-h-64 divide-y overflow-y-auto rounded-xl border p-0">
                  {inv.map((it) => {
                    const Icon = ICON[it.kind] || Package;
                    return (
                      <li key={it.key} className="list-none">
                        <button type="button" onClick={() => (setPick(it.key), setQty(1))} aria-pressed={pick === it.key} className={cn("flex w-full items-center gap-2 px-3 py-2 text-left text-sm", pick === it.key ? "bg-primary/10 text-primary" : "hover:bg-muted")}>
                          <Icon className="size-4 shrink-0" /> <span className="min-w-0 flex-1 break-words">{it.name}</span>
                          {it.max > 1 && <span className="text-xs tabular-nums text-muted-foreground">×{it.max}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="m-0 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Nada guardado na ficha de {char?.name || "seu personagem"} para pôr no baú.</p>
              )}
              {chosen?.max > 1 && <div className="flex items-center justify-between"><span className="text-sm font-medium">Quantos</span><Qty value={qty} max={chosen.max} onChange={setQty} /></div>}
              <DialogFooter><Button disabled={busy || !chosen} onClick={deposit}><ArrowDownToLine /> {busy ? "Guardando…" : "Guardar"}</Button></DialogFooter>
            </>
          )}
          {dialog?.kind === "zenit" && (
            <>
              <DialogHeader>
                <DialogTitle>{dialog.dir > 0 ? "Guardar zênites" : "Pegar zênites"}</DialogTitle>
                <DialogDescription>{char ? (dialog.dir > 0 ? `Saem da ficha de ${char.name || "seu personagem"} (tem ${zenitOf(char)} z).` : `Vão para a ficha de ${char.name || "seu personagem"}. No baú: ${chest.zenit} z.`) : dialog.dir > 0 ? "Recompensa da aventura direto para o grupo." : `Saem do baú sem ir para ninguém. No baú: ${chest.zenit} z.`}</DialogDescription>
              </DialogHeader>
              <WhoPicker chars={chars} value={char?.id} onChange={setWho} />
              <label className="block space-y-1 text-sm font-medium">Quantos zênites
                <Input autoFocus type="number" min={1} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} onKeyDown={(e) => e.key === "Enter" && moveZenit(dialog.dir)} />
              </label>
              <DialogFooter><Button disabled={busy || !(Number(amount) > 0)} onClick={() => moveZenit(dialog.dir)}><Coins /> {dialog.dir > 0 ? "Guardar" : "Pegar"}</Button></DialogFooter>
            </>
          )}
          {dialog?.kind === "loot" && (
            <>
              <DialogHeader>
                <DialogTitle>Pôr saque no baú</DialogTitle>
                <DialogDescription>Um item comum, com nome e descrição. Quem pegar leva para a ficha.</DialogDescription>
              </DialogHeader>
              <label className="block space-y-1 text-sm font-medium">Nome<Input autoFocus maxLength={80} value={loot.name} placeholder="Cristal de mana" onChange={(e) => setLoot({ ...loot, name: e.target.value })} /></label>
              <label className="block space-y-1 text-sm font-medium">Descrição (opcional)<Textarea rows={3} maxLength={600} value={loot.description} onChange={(e) => setLoot({ ...loot, description: e.target.value })} /></label>
              <div className="flex items-center justify-between"><span className="text-sm font-medium">Quantos</span><Qty value={qty} max={99} onChange={setQty} /></div>
              <DialogFooter><Button disabled={busy || !loot.name.trim()} onClick={addLoot}><Plus /> Pôr no baú</Button></DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
