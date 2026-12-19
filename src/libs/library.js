// Índice da Biblioteca do Compêndio: junta os catálogos do site num formato só.
// Cada entrada: { id, kind, name, sub, at: [{ book, page }], text, facts, search, ...dados do ícone }
import classList, { spellList } from "./classes";
import heroicSkills, { heroicRequirementText } from "./heroicSkills";
import rareItems, { RARE_KINDS } from "./rareItems";
import arcana from "./arcana";
import quirks from "./quirks";
import { OPPORTUNITIES } from "./opportunities";
import { CONDITIONS } from "./playerDerived";
import { attrShort } from "./playerEquipment";
import { damageType } from "./damageTypes";

export const KINDS = [
  ["class", "Classes"],
  ["skill", "Poderes de classe"],
  ["heroic", "Poderes heroicos"],
  ["spell", "Feitiços"],
  ["item", "Itens raros"],
  ["arcana", "Arcanos"],
  ["quirk", "Peculiaridades"],
  ["rule", "Condições e oportunidades"],
];
export const KIND_LABEL = { class: "Classe", skill: "Poder de classe", heroic: "Poder heroico", spell: "Feitiço", item: "Item raro", arcana: "Arcano", quirk: "Peculiaridade", rule: "Regra" };
export const BOOKS = { core: "Livro Básico", high: "Alta Fantasia", natural: "Fantasia Natural", techno: "Techno Fantasia", codex: "Codex Extra", playtest: "Material de teste" };

export const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Texto corrido, sem marcação, para o resumo do cartão. */
export const plain = (x) => String(x || "").replace(/\*+|[【】]|^\s*[-#>]\s*/gm, "").replace(/\s+/g, " ").trim();

const bookOf = (b) => (b === "rework" ? "playtest" : b);
const slug = (x) => norm(x).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

function classFacts(b = {}) {
  const m = b.martials || {};
  const gear = [m.melee && "armas corpo a corpo", m.ranged && "armas à distância", m.armor && "armaduras", m.shields && "escudos"].filter(Boolean);
  const r = b.rituals || {};
  const rituals = [r.ritualism && "Ritualismo", r.arcanism && "Arcanismo", r.elementalism && "Elementalismo"].filter(Boolean);
  return [
    b.hpplus && ["PV máximos", `+${b.hpplus}`],
    b.mpplus && ["PM máximos", `+${b.mpplus}`],
    b.ipplus && ["PI máximos", `+${b.ipplus}`],
    gear.length && ["Equipamento marcial", gear.join(", ")],
    rituals.length && ["Rituais", rituals.join(", ")],
  ].filter(Boolean);
}

function itemFacts(it, t) {
  const cost = ["Custo", `${it.cost} z`];
  if (it.kind === "weapon" || (it.kind === "module" && !it.shield)) {
    return [
      ["Precisão", `${attrShort(it.att1)} + ${attrShort(it.att2)}${it.prec ? ` ${signed(it.prec)}` : ""}`],
      ["Dano", `RA + ${it.damage}, ${damageType(it.type)?.label.toLowerCase() || "físico"}`],
      ["Categoria", t(it.category)],
      it.kind === "weapon" && ["Uso", `${it.hands === 2 ? "duas mãos" : "uma mão"}, ${it.melee ? "corpo a corpo" : "à distância"}`],
      cost,
    ].filter(Boolean);
  }
  if (it.kind === "armor" || it.kind === "shield") {
    const shield = it.kind === "shield";
    return [
      ["DEF", shield ? `+${it.def}` : it.martial ? `${it.def}` : `DES${it.def ? ` ${signed(it.def)}` : ""}`],
      ["DEF M", shield ? `+${it.mdef}` : `AST${it.mdef ? ` ${signed(it.mdef)}` : ""}`],
      it.init && ["Iniciativa", signed(it.init)],
      cost,
    ].filter(Boolean);
  }
  return [cost];
}

/** Monta o índice inteiro, em ordem alfabética. `t` traduz as chaves dos catálogos. */
export function buildLibrary(t) {
  const out = [];
  const add = (kind, name, e) => out.push({ kind, name, id: `${kind}-${slug(`${name} ${e.key || ""}`)}`, facts: [], at: [], ...e });

  classList
    .filter((c) => c.name !== "Blank Class" && c.book !== "homebrew")
    .forEach((c) => {
      const name = t(c.name);
      const at = [{ book: bookOf(c.book) }];
      add("class", name, {
        cls: c.name,
        sub: `${c.skills.length} poderes`,
        at,
        facts: classFacts(c.benefits),
        text: `Poderes: ${c.skills.map((s) => t(s.skillName)).join(", ")}.`,
        skills: c.skills.map((s) => ({ name: t(s.skillName), icon: s.skillName, max: s.maxLvl, text: t(s.description) })),
      });
      c.skills.forEach((s) =>
        add("skill", t(s.skillName), { key: c.name, icon: s.skillName, cls: c.name, sub: name, at, facts: s.maxLvl > 1 ? [["Níveis", `até ${s.maxLvl}`]] : [], text: t(s.description) })
      );
    });
  heroicSkills.forEach((h) =>
    add("heroic", h.name, { key: h.book, sub: h.classes.length ? h.classes.map((c) => t(c)).join(", ") : "Qualquer classe", at: [{ book: bookOf(h.book), page: h.page }], facts: [["Requisitos", heroicRequirementText(h, t)]], text: h.description })
  );
  spellList.forEach((s) =>
    add("spell", t(s.name), {
      key: s.class,
      spell: { ...s, name: t(s.name), description: t(s.description) },
      cls: s.class,
      sub: `${t(s.class)} · ${s.mp}${s.maxTargets > 1 ? " × alvo" : ""} PM`,
      at: [{ book: "core" }],
      facts: [
        ["Custo", `${s.mp}${s.maxTargets > 1 ? ` por alvo, até ${s.maxTargets}` : ""} PM`],
        ["Alvo", t(s.targetDesc)],
        ["Duração", t(s.duration)],
        s.isOffensive && ["Teste de magia", `${attrShort(s.attr1)} + ${attrShort(s.attr2)}`],
      ].filter(Boolean),
      text: t(s.description),
    })
  );
  rareItems.forEach((it) =>
    add("item", it.name, { key: it.id, item: it, sub: `${RARE_KINDS[it.kind]} · ${it.cost} z`, at: [{ book: it.book, page: it.page }], facts: itemFacts(it, t), text: it.quality || "Sem qualidade especial." })
  );
  arcana.forEach((a) => {
    const part = (title, name, text) => (text ? `**${title}${name ? `: ${name}` : ""}.** ${text}` : "");
    add("arcana", a.name, {
      key: a.book,
      sub: a.domain,
      at: [{ book: bookOf(a.book), page: a.page }],
      facts: [["Domínios", a.domain]],
      text: [a.description, part("Fundir", a.merge, a.mergeDesc), part("Dispensar", a.dismiss, a.dismissDesc)].filter(Boolean).join("\n\n"),
    });
  });
  quirks.forEach((q) => add("quirk", q.name, { sub: plain(q.about), at: Object.entries(q.at).map(([book, page]) => ({ book, page })), text: `${q.about}\n\n${q.effect}`, brief: q.effect }));
  CONDITIONS.forEach((c) => add("rule", c.name, { rule: "condition", condition: c.key, sub: "Condição", at: [{ book: "core" }], text: c.effect }));
  OPPORTUNITIES.forEach(([name, text]) => add("rule", name, { rule: "opportunity", sub: "Oportunidade", at: [{ book: "core", page: 41 }], text }));

  const seen = new Map();
  out.forEach((e) => {
    const n = seen.get(e.id) || 0;
    seen.set(e.id, n + 1);
    if (n) e.id += `-${n + 1}`;
    e.nameKey = norm(e.name);
    e.search = norm(`${e.name} ${e.sub} ${e.text} ${e.facts.map((f) => f[1]).join(" ")}`);
  });
  return out.sort((a, b) => a.nameKey.replace(/^\W+/, "").localeCompare(b.nameKey.replace(/^\W+/, ""), "pt-BR"));
}

/** Só existe no material de teste: aparece apenas com esse livro escolhido. */
const onlyPlaytest = (e) => e.at.every((a) => a.book === "playtest");

/** Busca por todas as palavras; nome que começa com o termo vem primeiro. */
export function searchLibrary(list, { q = "", kind = "all", book = "all" }) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  const whole = words.join(" ");
  const hits = list.filter((e) => (kind === "all" || e.kind === kind) && (book === "all" ? !onlyPlaytest(e) : e.at.some((a) => a.book === book)) && words.every((w) => e.search.includes(w)));
  if (!words.length) return hits;
  const rank = (e) => (e.nameKey === whole ? 0 : e.nameKey.startsWith(whole) ? 1 : e.nameKey.includes(whole) ? 2 : words.every((w) => e.nameKey.includes(w)) ? 3 : 4);
  return hits.map((e) => [rank(e), e]).sort((a, b) => a[0] - b[0]).map(([, e]) => e);
}

export const sourceText = (e) => e.at.map((a) => `${BOOKS[a.book] || a.book}${a.page ? `, p. ${a.page}` : ""}`).join(" · ");
