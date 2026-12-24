import React, { useMemo, useState } from "react";
import { Check, Coins, Hammer, Plus, ShoppingCart } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Markdown } from "../../shell/MarkdownField";
import { useTranslate } from "../../../translation/translate";
import { damageType } from "../../../libs/damageTypes";
import { attrShort } from "../../../libs/playerEquipment";
import { bookOptions, useBooks } from "../../../libs/tableBooks";
import rareItems, { RARE_BOOKS, RARE_KINDS, rareSource, toSheetItem, toVehicleModule } from "../../../libs/rareItems";
import { consumeMaterials, craftLimit, materialsValue } from "../../../libs/projects";
import { Switch } from "@/components/ui/switch";
import MaterialPicker from "./MaterialPicker";
import { Pills, SearchBox, norm } from "../informations/QuirkPicker";

const LIST = { weapon: "weapons", armor: "armor", shield: "shields", accessory: "accessories" };
const PRICES = [["0", "Qualquer preço"], ["500", "até 500 z"], ["1000", "até 1.000 z"], ["1500", "até 1.500 z"], ["2000", "até 2.000 z"]];
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

function Stats({ it, t }) {
  if (it.shield) return <>Módulo de Escudo</>;
  if (it.kind === "weapon" || it.kind === "module") {
    const ty = damageType(it.type);
    return (
      <>
        {t(it.category)} · {attrShort(it.att1)}+{attrShort(it.att2)}{it.prec ? ` +${it.prec}` : ""} · RA+{it.damage} <span style={{ color: ty?.color }} className="font-semibold">{ty?.label.toLowerCase()}</span>
        {it.kind === "weapon" && ` · ${it.hands === 2 ? "duas mãos" : "uma mão"}`} · {it.melee ? "corpo a corpo" : "à distância"}
      </>
    );
  }
  if (it.kind === "accessory") return <>Acessório</>;
  return (
    <>
      DEF {it.kind === "shield" ? `+${it.def}` : it.martial ? it.def : `DES${it.def ? `+${it.def}` : ""}`} · DEF M {it.kind === "shield" ? `+${it.mdef}` : `AST${it.mdef ? `+${it.mdef}` : ""}`}
      {it.init ? ` · Iniciativa ${signed(it.init)}` : ""}
    </>
  );
}

/** Índice do primeiro veículo do Piloto (o ativo, se houver). */
function findVehicle(player) {
  let first = null;
  for (const [c, cls] of (player.classes || []).entries())
    for (const [s, sp] of (cls.spells || []).entries())
      if (sp?.spellType === "pilot-vehicle")
        for (const [v, veh] of (sp.vehicles || []).entries()) {
          if (veh.enabled) return { c, s, v, name: veh.customName || veh.name };
          first = first || { c, s, v, name: veh.customName || veh.name };
        }
  return first;
}

/** Itens raros prontos dos livros: adicionar de graça ou comprar com zênites. */
export default function RareItemPicker({ open, onOpenChange, player, setPlayer }) {
  const { t } = useTranslate();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [book, setBook] = useState("all");
  const [price, setPrice] = useState("0");
  const [got, setGot] = useState({});
  const zenit = Number(player.info?.zenit) || 0;
  const vehicle = findVehicle(player);
  const [craft, setCraft] = useState(false);
  const [mats, setMats] = useState({});
  const [artisan, setArtisan] = useState(true);
  const limit = craftLimit(player.lvl);
  const matValue = materialsValue(player, mats);
  const feeOf = (it) => (artisan ? Math.ceil(it.cost / 10) : 0);

  const allowed = useBooks();
  const list = useMemo(
    () =>
      rareItems
        .filter((x) => allowed(x.book) && (kind === "all" || x.kind === kind) && (book === "all" || x.book === book) && (price === "0" || x.cost <= Number(price)))
        .filter((x) => !q || norm(`${x.name} ${x.category ? t(x.category) : ""} ${x.quality} ${damageType(x.type)?.label || ""}`).includes(norm(q)))
        .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "pt-BR")),
    [q, kind, book, price, t, allowed]
  );

  const give = (it, buy, made) => {
    const pay = made ? feeOf(it) : buy ? it.cost : 0;
    setPlayer((p) => {
      const have = Number(p.info?.zenit) || 0;
      if (have < pay) return p;
      const next = pay ? { ...p, info: { ...p.info, zenit: have - pay } } : { ...p };
      if (made) next.items = consumeMaterials(p.items, mats);
      if (it.kind === "module") {
        const at = findVehicle(p);
        if (!at) return p;
        next.classes = p.classes.map((c, i) => i !== at.c ? c : { ...c, spells: c.spells.map((s, j) => j !== at.s ? s : { ...s, vehicles: s.vehicles.map((v, k) => k !== at.v ? v : { ...v, modules: [...(v.modules || []), toVehicleModule(it)] }) }) });
        return next;
      }
      next[LIST[it.kind]] = [...(p[LIST[it.kind]] || []), toSheetItem(it)];
      return next;
    });
    if (made) setMats({});
    setGot((g) => ({ ...g, [it.id]: (g[it.id] || 0) + 1 }));
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setGot({}); }}>
      <DialogContent className="tw flex max-h-[90vh] flex-col gap-3 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Itens raros dos livros</DialogTitle>
          <DialogDescription>
            Você tem <b>{zenit} z</b>. “Comprar” desconta o preço; “Adicionar” não. Depois dá para editar tudo no inventário.
          </DialogDescription>
        </DialogHeader>
        <SearchBox value={q} onChange={setQ} placeholder="Buscar por nome, tipo ou efeito" />
        <div className="flex flex-col gap-1.5">
          <Pills label="Tipo de item" value={kind} onChange={setKind} options={[["all", "Tudo"], ...Object.entries(RARE_KINDS)]} />
          <Pills label="Livro" value={book} onChange={setBook} options={[["all", "Todos os livros"], ...bookOptions(RARE_BOOKS, allowed)]} />
          <Pills label="Preço" value={price} onChange={setPrice} options={PRICES} />
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">
          <Switch checked={craft} onCheckedChange={setCraft} /> Fabricar com materiais
        </label>
        {craft && (
          <div className="space-y-2 rounded-xl border p-3 text-sm">
            <p className="text-xs text-muted-foreground">Regra opcional (Atlas: Fantasia Natural, p. 76). Itens de até {limit} z (60 × nível), com materiais de valor igual ou maior; a sobra se perde. Leva um descanso.</p>
            <MaterialPicker player={player} value={mats} onChange={setMats} />
            <label className="flex items-center gap-2">
              <Switch checked={artisan} onCheckedChange={setArtisan} /> Feito por um artesão (cobra 10% do item)
            </label>
          </div>
        )}
        <p className="text-xs text-muted-foreground">{list.length} ite{list.length === 1 ? "m" : "ns"}</p>
        <ul className="-mx-1 min-h-0 flex-1 space-y-1.5 overflow-y-auto px-1">
          {list.map((it) => {
            const blocked = it.kind === "module" && !vehicle;
            return (
              <li key={it.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 rounded-xl border px-3 py-2.5">
                <div className="min-w-56 flex-1">
                  <p className="text-sm font-semibold">
                    {it.name}
                    {it.martial && <span className="ml-1.5 rounded bg-rose-500/12 px-1.5 py-0.5 text-[0.625rem] font-bold text-rose-700 dark:text-rose-300">Marcial</span>}
                  </p>
                  <p className="text-xs text-muted-foreground"><Stats it={it} t={t} /></p>
                  {it.quality && <Markdown className="mt-1 text-sm">{it.quality}</Markdown>}
                  <p className="mt-1 text-[0.6875rem] text-muted-foreground">{rareSource(it)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="flex items-center gap-1 text-sm font-bold tabular-nums text-amber-700 dark:text-amber-300"><Coins className="size-3.5" /> {it.cost} z</span>
                  {blocked ? (
                    <span className="text-xs text-muted-foreground">Precisa de um veículo de Piloto</span>
                  ) : (
                    <span className="flex gap-1.5">
                      {craft ? (
                        <Button size="sm" aria-label={`Fabricar ${it.name}`} title={it.cost > limit ? `Acima do limite de ${limit} z` : matValue < it.cost ? "Faltam materiais" : undefined} disabled={it.cost > limit || matValue < it.cost || zenit < feeOf(it)} onClick={() => give(it, false, true)}>
                          <Hammer /> Fabricar{feeOf(it) ? ` (${feeOf(it)} z)` : ""}
                        </Button>
                      ) : (
                        <>
                      <Button size="sm" variant="outline" aria-label={`Adicionar ${it.name}`} onClick={() => give(it, false)}><Plus /> Adicionar</Button>
                      <Button size="sm" aria-label={`Comprar ${it.name}`} disabled={zenit < it.cost} onClick={() => give(it, true)}><ShoppingCart /> Comprar</Button>
                        </>
                      )}
                    </span>
                  )}
                  {got[it.id] > 0 && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                      <Check className="size-3.5" /> {it.kind === "module" ? "No veículo" : "No inventário"}{got[it.id] > 1 ? ` (${got[it.id]})` : ""}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
          {!list.length && <p className="py-8 text-center text-sm text-muted-foreground">Nenhum item com esses filtros.</p>}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
