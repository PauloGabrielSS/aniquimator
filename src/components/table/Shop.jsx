import React, { useMemo, useState } from "react";
import { flyTo } from "@/lib/buttonFx";
import { Backpack, ChevronDown, Coins, Gem, Minus, Package, Pencil, Plus, Search, ShieldHalf, Shirt, ShoppingBag, Store, Sword, Trash2, Wrench } from "lucide-react";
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
import { useGroups } from "@local-db/groups";
import { useAuthState } from "@local-db/hooks-auth";
import { addGood, addShop, buyGood, openShops, removeGood, removeShop, setGood, setShop, useTable } from "@local-db/table";
import { globalConfirm } from "@/utility/globalConfirm";
import { bookOn } from "../../libs/tableRules";
import { purchasePatch, shopCatalog } from "../../libs/shop";
import { useTranslate } from "../../translation/translate";
import { NativeSelect } from "../npc/forms/NpcBasicsForm";
import { Pills, norm } from "../player/informations/QuirkPicker";
import { playSfx } from "@/lib/sfx";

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
function StockDialog({ groupId, shopId, title, open, onClose, have }) {
  const { t } = useTranslate();
  const [user] = useAuthState(auth);
  const [tab, setTab] = useState("basic");
  const [q, setQ] = useState("");
  const [f, setF] = useState({ name: "", description: "", price: "" });
  const [busy, setBusy] = useState(null);
  const group = useGroups().groups.find((g) => g.id === groupId);
  // Só os livros que a mesa usa.
  const catalog = useMemo(() => (open ? shopCatalog(t).filter((x) => !x.book || x.book === "core" || bookOn(group, x.book)) : []), [open, t, group]);
  const [docs = []] = useCollectionData(useMemo(() => (open && user ? query(collection(firestore, "gm-tools"), where("uid", "==", user.uid)) : null), [open, user?.uid]), { idField: "id" }); // eslint-disable-line react-hooks/exhaustive-deps
  const own = (docs || []).filter((d) => d.kind === "creation" && d.item && ICON[d.what]).map((d) => ({ key: d.id, kind: d.what, name: t(d.item.name || "") || "Sem nome", price: whole(d.item.cost), item: () => ({ ...d.item, isEquipped: false }) }));
  const list = (tab === "own" ? own : catalog.filter((x) => x.group === tab)).filter((x) => !q || norm(x.name).includes(norm(q))).sort((a, b) => a.price - b.price || a.name.localeCompare(b.name, "pt-BR"));
  const add = async (x) => {
    setBusy(x.key);
    try {
      await addGood(groupId, { shopId, kind: x.kind, name: x.name, price: x.price, stock: tab === "rare" ? 1 : null, item: x.item() });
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
          <DialogTitle className="break-words pr-6">Pôr à venda{title ? ` em ${title}` : ""}</DialogTitle>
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

function BuyDialog({ good, groupId, chars, onClose, onBought }) {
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
      playSfx("coin");
      onBought?.();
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
          <p className="m-0 text-sm text-muted-foreground">Para comprar, coloque um personagem seu nesta mesa.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

const CLOSED_KEY = "aniq.shops.closed";
const readClosed = () => {
  try {
    return JSON.parse(localStorage.getItem(CLOSED_KEY)) || [];
  } catch {
    return [];
  }
};

/** Uma loja: o mestre monta e abre; os jogadores compram para os próprios personagens. */
function Shop({ groupId, shop, master, onBuy, onAdd }) {
  const [name, setName] = useState(null);
  const [sales, setSales] = useState(false);
  const [shut, setShut] = useState(() => readClosed().includes(shop.id));
  const items = shop.items;
  const title = shop.name || "Loja";
  const toggle = () => {
    setShut(!shut);
    const rest = readClosed().filter((x) => x !== shop.id);
    localStorage.setItem(CLOSED_KEY, JSON.stringify(shut ? rest : [...rest, shop.id].slice(-100)));
  };
  const remove = async () => {
    if (items.length && !(await globalConfirm(`Excluir “${title}”? O estoque e o registro de vendas somem. O que já foi comprado continua nas fichas.`))) return;
    run(removeShop(groupId, shop.id).then(() => toast.success("Loja excluída")));
  };
  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        {name === null ? (
          <>
            <h3 className="m-0 min-w-32 flex-1 text-sm font-semibold">
              <button type="button" aria-expanded={!shut} onClick={toggle} className="flex min-h-9 w-full items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Store className="size-4 shrink-0 text-primary" /> <span className="min-w-0 break-words">{title}</span>
                <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] tabular-nums text-muted-foreground">{items.length}</span>
                <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !shut && "rotate-180")} />
              </button>
            </h3>
            {master && <Button size="icon-sm" variant="ghost" aria-label={`Mudar o nome de ${title}`} title="Mudar o nome" onClick={() => setName(shop.name)}><Pencil /></Button>}
          </>
        ) : (
          <Input autoFocus value={name} maxLength={60} aria-label="Nome da loja" className="h-9 min-w-40 flex-1" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} onBlur={() => { if (name.trim() && name.trim() !== shop.name) run(setShop(groupId, shop.id, { name })); setName(null); }} />
        )}
        {master && (
          <>
            <Button size="icon-sm" variant="ghost" aria-label={`Excluir ${title}`} title="Excluir a loja" className="hover:text-destructive" onClick={remove}><Trash2 /></Button>
            <label className={cn("flex min-h-9 items-center gap-2 text-sm", items.length ? "cursor-pointer" : "opacity-50")} title={items.length ? undefined : "Ponha algo à venda antes de abrir"}><Switch checked={shop.open} disabled={!items.length && !shop.open} aria-label={`Abrir ${title}`} onCheckedChange={(open) => run(setShop(groupId, shop.id, { open }).then(() => toast.success(open ? `${title} abriu: os jogadores já podem comprar` : `${title} fechou`)))} /> {shop.open ? "Aberta" : "Fechada"}</label>
            <Button size="sm" variant="outline" onClick={onAdd}><Plus /> Item</Button>
          </>
        )}
      </div>
      {!shut && (items.length ? (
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
                  <Button size="sm" variant="outline" disabled={out} onClick={(e) => onBuy(x, e.currentTarget)}><Coins /> {x.price} z</Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 rounded-xl border border-dashed px-4 py-5 text-center text-sm text-muted-foreground">Nada à venda ainda. Use “Item” para montar o estoque.</p>
      ))}
      {!shut && master && shop.sales?.length > 0 && (
        <div className="text-sm">
          <button type="button" aria-expanded={sales} onClick={() => setSales(!sales)} className="min-h-8 rounded-md text-xs font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">{sales ? "Esconder as vendas" : `Ver as vendas (${shop.sales.length})`}</button>
          {sales && (
            <ul className="m-0 mt-1 flex flex-col gap-1 p-0 text-xs text-muted-foreground">
              {[...shop.sales].reverse().map((s, i) => <li key={i} className="list-none"><b className="text-foreground">{s.char}</b> comprou {s.item}{s.qty > 1 ? ` ×${s.qty}` : ""} por {s.total} z, {new Date(s.at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</li>)}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/** Lojas de um grupo. O mestre vê todas; os jogadores, só as abertas. `onlyOpen` é a versão da janela Mesa. */
export default function Shops({ groupId, master, onlyOpen }) {
  const [user] = useAuthState(auth);
  const t = useTable(groupId);
  const [name, setName] = useState(null);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(null); // id da loja que recebe itens
  const [good, setGoodOpen] = useState(null);
  const buyFrom = React.useRef(null);
  const [docs = []] = useCollectionData(useMemo(() => (user && !master ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null), [user?.uid, master]), { idField: "id" }); // eslint-disable-line react-hooks/exhaustive-deps
  const chars = (docs || []).filter((c) => (c.groups || []).includes(groupId));
  const list = master && !onlyOpen ? t.shops : openShops(t);
  const stocking = t.shops.find((s) => s.id === adding);
  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await addShop(groupId, { name });
      setName(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-4">
      {master && !onlyOpen && (name === null ? (
        list.length > 0 && <Button variant="outline" size="sm" className="self-start" onClick={() => setName("")}><Plus /> Nova loja</Button>
      ) : (
        <form onSubmit={create} className="flex flex-wrap items-end gap-2 rounded-2xl border bg-card p-3">
          <label className="block min-w-48 flex-1 space-y-1 text-sm font-medium">Nome da loja<Input autoFocus value={name} maxLength={60} placeholder="Empório da Dona Íris" onChange={(e) => setName(e.target.value)} /></label>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => setName(null)}>Cancelar</Button>
          <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Criando…" : "Criar loja"}</Button>
        </form>
      ))}
      {!master && list.length > 0 && (
        <p className="m-0 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Backpack data-fly-target="bag" className="size-4 shrink-0 text-primary" /> O que você compra vai para a ficha do personagem, no Equipamento.
        </p>
      )}
      {list.length > 0 && (
        <div className={cn("grid items-start gap-4", !onlyOpen && list.length > 1 && "lg:grid-cols-2")}>
          {list.map((s) => <Shop key={s.id} groupId={groupId} shop={s} master={master} onBuy={(x, el) => ((buyFrom.current = el), setGoodOpen(x))} onAdd={() => setAdding(s.id)} />)}
        </div>
      )}
      {!list.length && name === null && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-8 text-center">
          <Store className="size-6 text-muted-foreground/60" />
          <p className="m-0 max-w-md text-sm text-muted-foreground">{master ? "Monte uma loja para cada lugar: o ferreiro, o boticário, o mercado da vila. Cada uma abre e fecha sozinha, e os jogadores compram para os próprios personagens." : "Nenhuma loja aberta agora."}</p>
          {master && <Button size="sm" onClick={() => setName("")}><Plus /> Criar a primeira loja</Button>}
        </div>
      )}
      {master && <StockDialog groupId={groupId} shopId={stocking?.id} title={stocking?.name} open={!!stocking} onClose={() => setAdding(null)} have={new Set((stocking?.items || []).map((x) => x.name))} />}
      {!master && <BuyDialog good={good} groupId={groupId} chars={chars} onClose={() => setGoodOpen(null)} onBought={() => setTimeout(() => flyTo(buyFrom.current, '[data-fly-target="bag"]'), 60)} />}
    </div>
  );
}
