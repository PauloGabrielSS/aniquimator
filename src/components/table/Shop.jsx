import React, { useMemo, useState } from "react";
import { Coins, Gem, Minus, Package, Pencil, Plus, Search, ShieldHalf, Shirt, ShoppingBag, Store, Sword, Trash2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { auth, firestore } from "@/firebase";
import { collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { addGood, buyGood, removeGood, setGood, setShop } from "@local-db/table";
import { purchasePatch, shopCatalog } from "../../libs/shop";
import { useTranslate } from "../../translation/translate";
import { NativeSelect } from "../npc/forms/NpcBasicsForm";
import { Pills, norm } from "../player/informations/QuirkPicker";

const ICON = { weapon: Sword, custom: Wrench, armor: Shirt, shield: ShieldHalf, accessory: Gem, item: Package };
const run = (p) => p.catch((e) => toast.error(e.message));
const textOf = (x) => String(x.item.quality || x.item.description || "").replace(/\*\*/g, "");
const whole = (v) => Math.max(0, Math.trunc(Number(v)) || 0);

/** Campo de número que grava ao sair; vazio vale `empty`. */
function NumField({ value, onSave, label, empty = 0, className, ...rest }) {
  const [v, setV] = useState(value ?? "");
  React.useEffect(() => setV(value ?? ""), [value]);
  const save = () => {
    const next = String(v).trim() === "" ? empty : whole(v);
    if (next !== value) onSave(next);
    setV(next ?? "");
  };
  return <Input type="number" inputMode="numeric" min={0} aria-label={label} value={v} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className={cn("h-9 w-24 text-right tabular-nums", className)} {...rest} />;
}

/** Escolher o que entra na loja: livros, criações do mestre ou algo escrito na hora. */
function StockDialog({ groupId, open, onClose, have }) {
  const { t } = useTranslate();
  const [user] = useAuthState(auth);
  const [tab, setTab] = useState("basic");
  const [q, setQ] = useState("");
  const [f, setF] = useState({ name: "", description: "", price: "" });
  const [busy, setBusy] = useState(null);
  const catalog = useMemo(() => (open ? shopCatalog(t) : []), [open, t]);
  const [docs = []] = useCollectionData(useMemo(() => (open && user ? query(collection(firestore, "gm-tools"), where("uid", "==", user.uid)) : null), [open, user?.uid]), { idField: "id" }); // eslint-disable-line react-hooks/exhaustive-deps
  const own = (docs || []).filter((d) => d.kind === "creation" && d.item && ICON[d.what]).map((d) => ({ key: d.id, kind: d.what, name: t(d.item.name || "") || "Sem nome", price: whole(d.item.cost), item: () => ({ ...d.item, isEquipped: false }) }));
  const list = (tab === "own" ? own : catalog.filter((x) => x.group === tab)).filter((x) => !q || norm(x.name).includes(norm(q))).sort((a, b) => a.price - b.price || a.name.localeCompare(b.name, "pt-BR"));
  const add = async (x) => {
    setBusy(x.key);
    try {
      await addGood(groupId, { kind: x.kind, name: x.name, price: x.price, stock: tab === "rare" ? 1 : null, item: x.item() });
      toast.success(`${x.name} está na loja`);
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    } finally {
      setBusy(null);
    }
  };
  const addOwn = async (e) => {
    e.preventDefault();
    const name = f.name.trim();
    if (!name) return;
    if (await add({ key: "new", kind: "item", name, price: whole(f.price), item: () => ({ name, description: f.description.trim(), quantity: 1 }) })) setF({ name: "", description: "", price: "" });
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[90vh] flex-col gap-3 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Pôr à venda</DialogTitle>
          <DialogDescription>O preço sugerido vem do livro. Depois você muda o preço e quantos há.</DialogDescription>
        </DialogHeader>
        <Pills label="De onde" value={tab} onChange={setTab} options={[["basic", "Equipamento básico"], ["rare", "Itens raros"], ["own", "Minhas criações"], ["new", "Outro item"]]} />
        {tab === "new" ? (
          <form onSubmit={addOwn} className="flex flex-col gap-3">
            <div className="flex gap-2">
              <label className="block min-w-0 flex-1 space-y-1 text-sm font-medium">Nome<Input value={f.name} maxLength={80} placeholder="Corda de seda" onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
              <label className="block w-28 space-y-1 text-sm font-medium">Preço (z)<Input type="number" min={0} value={f.price} placeholder="0" onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
            </div>
            <label className="block space-y-1 text-sm font-medium">Descrição<Textarea rows={3} maxLength={1000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
            <Button type="submit" className="self-end" disabled={!f.name.trim() || busy === "new"}><Plus /> Pôr na loja</Button>
          </form>
        ) : (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} aria-label="Buscar item" placeholder="Buscar pelo nome" onChange={(e) => setQ(e.target.value)} className="pl-8" />
            </div>
            <ul className="m-0 flex min-h-40 flex-1 flex-col divide-y overflow-y-auto rounded-xl border p-0">
              {list.slice(0, 120).map((x) => {
                const Icon = ICON[x.kind];
                return (
                  <li key={x.key} className="flex min-h-12 list-none items-center gap-2.5 px-3 py-1.5 text-sm">
                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 break-words">{x.name}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{x.price} z</span>
                    <Button size="sm" variant="outline" disabled={busy === x.key} aria-label={`Pôr ${x.name} na loja`} onClick={() => add(x)}><Plus /> {have.has(x.name) ? "Mais um" : "Pôr"}</Button>
                  </li>
                );
              })}
              {!list.length && <li className="list-none px-3 py-6 text-center text-sm text-muted-foreground">{tab === "own" && !q ? "Crie itens no Gerador e guarde nas suas criações para vendê-los aqui." : "Nada com esse nome."}</li>}
            </ul>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function BuyDialog({ good, groupId, chars, onClose }) {
  const last = React.useRef(good);
  if (good) last.current = good;
  const x = good || last.current;
  const [who, setWho] = useState("");
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  React.useEffect(() => setQty(1), [good?.id]);
  if (!x) return null;
  const char = chars.find((c) => c.id === who) || chars[0];
  const zenit = Number(char?.info?.zenit) || 0;
  const max = Math.min(99, x.stock ?? 99);
  const total = qty * x.price;
  const buy = async () => {
    setBusy(true);
    try {
      const sold = await buyGood(groupId, { id: x.id, qty, price: x.price, charId: char.id, name: char.name });
      await updateDoc(doc(firestore, "player-personal", char.id), purchasePatch(char, sold));
      toast.success(`${x.name} foi para a ficha de ${char.name || "seu personagem"}`);
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={!!good} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="break-words pr-6">{x.name}</DialogTitle>
          <DialogDescription className="whitespace-pre-line">{textOf(x) || "Entra guardado na aba Equipamento."}</DialogDescription>
        </DialogHeader>
        {char ? (
          <>
            {chars.length > 1 && (
              <label className="block space-y-1 text-sm font-medium">Quem compra
                <NativeSelect value={char.id} onChange={setWho}>{chars.map((c) => <option key={c.id} value={c.id}>{c.name || "Sem nome"}</option>)}</NativeSelect>
              </label>
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Quantos</span>
              <span className="flex items-center gap-2">
                <Button size="icon-sm" variant="outline" aria-label="Menos um" disabled={qty <= 1} onClick={() => setQty(qty - 1)}><Minus /></Button>
                <b className="w-8 text-center tabular-nums">{qty}</b>
                <Button size="icon-sm" variant="outline" aria-label="Mais um" disabled={qty >= max} onClick={() => setQty(qty + 1)}><Plus /></Button>
              </span>
            </div>
            <p className={cn("m-0 rounded-xl bg-muted px-3 py-2.5 text-sm tabular-nums", total > zenit && "bg-rose-500/10 text-rose-700 dark:text-rose-300")}>
              {total > zenit ? `Custa ${total} z, e ${char.name || "o personagem"} tem ${zenit} z.` : `${zenit} z − ${total} z = sobram ${zenit - total} z`}
            </p>
            <DialogFooter>
              <Button disabled={busy || total > zenit || max < 1} onClick={buy}><ShoppingBag /> {busy ? "Comprando…" : `Comprar por ${total} z`}</Button>
            </DialogFooter>
          </>
        ) : (
          <p className="m-0 text-sm text-muted-foreground">Para comprar, coloque um personagem seu neste grupo.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Loja da mesa: o mestre monta e abre; os jogadores compram para os próprios personagens. */
export default function Shop({ groupId, shop, master }) {
  const [user] = useAuthState(auth);
  const [adding, setAdding] = useState(false);
  const [good, setGoodOpen] = useState(null);
  const [name, setName] = useState(null);
  const [sales, setSales] = useState(false);
  const [docs = []] = useCollectionData(useMemo(() => (user && !master ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null), [user?.uid, master]), { idField: "id" }); // eslint-disable-line react-hooks/exhaustive-deps
  const chars = (docs || []).filter((c) => (c.groups || []).includes(groupId));
  const items = shop?.items || [];
  const title = shop?.name || "Loja";
  return (
    <section aria-label="Loja" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {name === null ? (
          <h3 className="m-0 flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">
            <Store className="size-4 shrink-0 text-primary" /> <span className="min-w-0 break-words">{title}</span>
            {master && items.length > 0 && <Button size="icon-sm" variant="ghost" aria-label="Mudar o nome da loja" onClick={() => setName(shop?.name || "")}><Pencil /></Button>}
          </h3>
        ) : (
          <Input autoFocus value={name} maxLength={60} aria-label="Nome da loja" placeholder="Empório da Dona Íris" className="h-9 min-w-40 flex-1" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} onBlur={() => { if (name.trim() !== (shop?.name || "")) run(setShop(groupId, { name })); setName(null); }} />
        )}
        {master && items.length > 0 && <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm"><Switch checked={!!shop?.open} onCheckedChange={(open) => run(setShop(groupId, { open }).then(() => toast.success(open ? "Loja aberta: os jogadores já podem comprar" : "Loja fechada")))} /> {shop?.open ? "Aberta" : "Fechada"}</label>}
        {master && <Button size="sm" variant="outline" onClick={() => setAdding(true)}><Plus /> Item</Button>}
      </div>
      {items.length ? (
        <ul className="m-0 flex flex-col divide-y rounded-xl border p-0">
          {items.map((x) => {
            const Icon = ICON[x.kind] || Package;
            const out = x.stock === 0;
            return (
              <li key={x.id} className={cn("flex list-none flex-wrap items-center gap-x-2.5 gap-y-1.5 px-3 py-2", out && "opacity-60")}>
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-32 flex-1">
                  <span className="block break-words text-sm font-medium leading-snug">{x.name}</span>
                  {textOf(x) && <span className="line-clamp-2 text-xs text-muted-foreground">{textOf(x)}</span>}
                  {!master && x.stock !== null && <span className="block text-xs text-muted-foreground">{out ? "Esgotado" : x.stock === 1 ? "Resta 1" : `Restam ${x.stock}`}</span>}
                </span>
                {master ? (
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <NumField value={x.price} label={`Preço de ${x.name}`} onSave={(price) => run(setGood(groupId, x.id, { price }))} /> z
                    <NumField value={x.stock} empty={null} label={`Estoque de ${x.name}`} placeholder="∞" title="Quantos há. Vazio: sem limite" className="w-16" onSave={(stock) => run(setGood(groupId, x.id, { stock }))} /> un.
                    <Button size="icon-sm" variant="ghost" aria-label={`Tirar ${x.name} da loja`} title="Tirar da loja" className="hover:text-destructive" onClick={() => run(removeGood(groupId, x.id))}><Trash2 /></Button>
                  </span>
                ) : (
                  <Button size="sm" variant="outline" disabled={out} onClick={() => setGoodOpen(x)}><Coins /> {x.price} z</Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        master && (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center">
            <Store className="size-6 text-muted-foreground/60" />
            <p className="m-0 max-w-sm text-sm text-muted-foreground">Monte o estoque com itens dos livros, criações suas ou qualquer outra coisa. Ao abrir, os jogadores compram pela própria ficha.</p>
          </div>
        )
      )}
      {master && shop?.sales?.length > 0 && (
        <div className="text-sm">
          <button type="button" aria-expanded={sales} onClick={() => setSales(!sales)} className="min-h-8 rounded-md text-xs font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">{sales ? "Esconder as vendas" : `Ver as vendas (${shop.sales.length})`}</button>
          {sales && (
            <ul className="m-0 mt-1 flex flex-col gap-1 p-0 text-xs text-muted-foreground">
              {[...shop.sales].reverse().map((s, i) => <li key={i} className="list-none"><b className="text-foreground">{s.char}</b> comprou {s.item}{s.qty > 1 ? ` ×${s.qty}` : ""} por {s.total} z, {new Date(s.at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</li>)}
            </ul>
          )}
        </div>
      )}
      {master && <StockDialog groupId={groupId} open={adding} onClose={() => setAdding(false)} have={new Set(items.map((x) => x.name))} />}
      {!master && <BuyDialog good={good} groupId={groupId} chars={chars} onClose={() => setGoodOpen(null)} />}
    </section>
  );
}
