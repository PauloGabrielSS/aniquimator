import { expect, it } from "vitest";
import { fullOrder, moveTab } from "../../src/libs/tabOrder";

it("move a aba para antes ou depois da outra, sem perder as que não aparecem hoje", () => {
  const all = fullOrder(["gear", "spells", "skills"], ["skills", "gear", "deck"]);
  expect(all).toEqual(["gear", "spells", "skills", "deck"]); // a nova entra no fim
  expect(moveTab(all, "deck", "gear", false)).toEqual(["deck", "gear", "spells", "skills"]);
  expect(moveTab(all, "gear", "skills", true)).toEqual(["spells", "skills", "gear", "deck"]);
  expect(moveTab(all, "gear", "spells", false)).toBe(all); // já está ali
  expect(moveTab(all, "gear", "sumiu", true)).toBe(all);
});
