// Loja da mesa: de onde vêm os itens e como entram na ficha de quem compra.
import weapons from "./weapons";
import armor from "./armor";
import shields from "./shields";
import rareItems, { toSheetItem } from "./rareItems";

export const LIST_OF = { weapon: "weapons", custom: "customWeapons", armor: "armor", shield: "shields", accessory: "accessories", item: "items" };
const NO_MODS = { defModifier: 0, mDefModifier: 0, precModifier: 0, magicModifier: 0, initModifier: 0, damageMeleeModifier: 0, damageRangedModifier: 0 };

/** Equipamento básico no mesmo formato que o editor da ficha salva. */
function fromBase(kind, base, t) {
  const common = { name: t(base.name), quality: base.note || "", qualityCost: 0, selectedQuality: "", cost: base.cost, base, martial: !!base.martial, rework: false, isEquipped: false };
  if (kind === "weapon") {
    const { category, type, hands, att1, att2, damage, prec } = base;
    return { ...common, category, melee: !!base.melee, ranged: !!base.ranged, type, hands, att1, att2, damage, prec, damageBonus: false, damageReworkBonus: false, precBonus: false, totalBonus: Math.floor(base.cost / 1000) * 2, damageModifier: 0, precModifier: 0, defModifier: 0, mDefModifier: 0 };
  }
  return { ...common, ...NO_MODS, category: kind === "armor" ? "Armor" : "Shield", init: base.init ?? 0, def: base.def, mdef: base.mdef };
}

/** Tudo que dá para pôr à venda a partir dos livros: [{ key, kind, name, price, group, item() }]. */
export function shopCatalog(t) {
  const basic = [["weapon", weapons], ["armor", armor], ["shield", shields]].flatMap(([kind, list]) =>
    list.filter((b) => b.cost > 0).map((b) => ({ key: `b:${kind}:${b.name}`, kind, name: t(b.name), price: b.cost, group: "basic", item: () => fromBase(kind, b, t) }))
  );
  const rare = rareItems.filter((x) => LIST_OF[x.kind]).map((x) => ({ key: `r:${x.id}`, kind: x.kind, name: x.name, price: x.cost, group: "rare", book: x.book, item: () => toSheetItem(x) }));
  return [...basic, ...rare];
}

/** O que muda na ficha ao comprar: paga e guarda, tudo de uma vez. */
export function purchasePatch(player, { kind, item, qty, total }) {
  const list = LIST_OF[kind];
  const { order: _o, gallery: _g, ...clean } = item;
  const have = player[list] || [];
  const zenit = Math.max(0, (Number(player.info?.zenit) || 0) - total);
  if (kind !== "item") return { "info.zenit": zenit, [list]: [...have, ...Array.from({ length: qty }, () => ({ ...clean, isEquipped: false }))] };
  // Itens iguais se juntam numa pilha só.
  const i = have.findIndex((x) => x.name === clean.name && (x.description || "") === (clean.description || "") && !x.material);
  const add = qty * (Number(clean.quantity) || 1);
  const items = i >= 0 ? have.map((x, j) => (j === i ? { ...x, quantity: (Number(x.quantity) || 1) + add } : x)) : [...have, { ...clean, quantity: add }];
  return { "info.zenit": zenit, items };
}
