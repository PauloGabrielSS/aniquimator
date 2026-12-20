// Livros que o mestre permite na mesa. A escolha fica em `group.rules` (chaves em
// server/src/rules.js). Limita só o que aparece para escolher: nada sai da ficha.
import React, { createContext, useContext, useMemo } from "react";
import { useGroups } from "@local-db/groups";
import classList from "./classes";
import heroicSkills from "./heroicSkills";
import quirks from "./quirks";
import { playtestInUse } from "./playtest";
import { RARE_BOOKS } from "./rareItems";
import { BOOK_KEYS, bookOn } from "./tableRules";

/** O Livro Básico vale sempre. */
export const TABLE_BOOKS = [
  { id: "high", name: "Alta Fantasia", text: "Classes, poderes heroicos, Arcanos, itens raros, peculiaridades e Poder Zero do atlas." },
  { id: "natural", name: "Fantasia Natural", text: "Classes, poderes heroicos, itens raros, peculiaridades e acampamento do atlas." },
  { id: "techno", name: "Techno Fantasia", text: "Classes, poderes heroicos, itens raros, peculiaridades e tecnosferas do atlas." },
  { id: "codex", name: "Codex Extra", text: "Classes, poderes heroicos, Arcanos e peculiaridades do Codex." },
  { id: "playtest", name: "Material de teste", text: "Regras ainda em teste. Permitido, cada jogador ainda liga nas configurações da ficha." },
];

const bookId = (b) => (b === "rework" ? "playtest" : b);
const free = () => true;
const Books = createContext(free);

/** Em volta da ficha: os seletores perguntam aqui. Em mais de um grupo, basta um permitir. */
export function TableBooks({ groupIds, children }) {
  const { groups } = useGroups();
  const ok = useMemo(() => {
    const tables = (groups || []).filter((g) => (groupIds || []).includes(g.id));
    return tables.length ? (b) => !(bookId(b) in BOOK_KEYS) || tables.some((g) => bookOn(g, bookId(b))) : free;
  }, [groups, groupIds]);
  return <Books.Provider value={ok}>{children}</Books.Provider>;
}
/** (livro) => pode ser usado nesta ficha. Fora de uma ficha, tudo pode. */
export const useBooks = () => useContext(Books);

/** Opções de filtro por livro, sem os que a mesa não usa. */
export const bookOptions = (names, ok) => Object.entries(names).filter(([b]) => ok(b));

/** O que a ficha já usa de cada livro: { high: ["Dançarino"], … }. */
export function booksInUse(player, t = (x) => x) {
  const out = {};
  const add = (b, name) => b in BOOK_KEYS && name && (out[b] = [...new Set([...(out[b] || []), name])]);
  (player?.classes || []).forEach((c) => {
    add(classList.find((x) => x.name === c.name)?.book, t(c.name));
    const heroic = heroicSkills.find((h) => h.name === c.heroic?.name);
    add(heroic?.book === "playtest" ? null : heroic?.book, heroic?.name);
  });
  const at = Object.keys(quirks.find((q) => q.name && q.name === player?.quirk?.name)?.at || {});
  if (at.length === 1) add(at[0], player.quirk.name);
  ["weapons", "armor", "shields", "accessories"].forEach((k) =>
    (player?.[k] || []).forEach((x) => x?.rare && Object.entries(RARE_BOOKS).forEach(([b, name]) => x.rare.startsWith(`${name},`) && add(b, x.name)))
  );
  playtestInUse(player, t).forEach((x) => add("playtest", x));
  return out;
}
