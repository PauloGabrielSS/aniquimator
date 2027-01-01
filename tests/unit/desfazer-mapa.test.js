import { expect, test } from "vitest";
import { applyStep, diffList, emptyHistory, historyKey, pushStep, walk } from "../../src/libs/listHistory";

const a = { id: "a", x: 0.1, y: 0.1, label: "Farol" };
const b = { id: "b", x: 0.5, y: 0.5, label: "Covil" };

test("desfaz e refaz mover, pôr e tirar", () => {
  const moved = { ...a, x: 0.9 };
  const step = diffList([a, b], [moved, b]);
  expect(step).toEqual([{ id: "a", from: a, to: moved }]);
  expect(applyStep([moved, b], step, true)).toEqual([a, b]);
  expect(applyStep([a, b], step, false)).toEqual([moved, b]);
  const gone = diffList([a, b], [b]);
  expect(applyStep([b], gone, true)).toEqual([b, a]);
  expect(applyStep([a, b], gone, false)).toEqual([b]);
});

test("não mexe no item que outra pessoa moveu depois, e pula para o passo anterior", () => {
  const a2 = { ...a, x: 0.2 };
  const b2 = { ...b, x: 0.6 };
  let h = pushStep(emptyHistory, { changes: diffList([a, b], [a2, b]) });
  h = pushStep(h, { changes: diffList([a2, b], [a2, b2]) });
  const now = [a2, { ...b2, x: 0.99 }]; // o b foi movido por outro
  const r = walk(h, true, ({ changes }) => applyStep(now, changes, true));
  expect(r.result).toEqual([a, { ...b2, x: 0.99 }]);
  expect(r.history.past).toHaveLength(0);
  expect(r.history.future).toHaveLength(1);
});

test("aceita o arredondamento do servidor", () => {
  expect(diffList([{ id: "a", x: 0.123456, note: "", pageId: null }], [{ id: "a", x: 0.1235 }])).toEqual([]);
});

test("teclas: Ctrl+Z desfaz, Ctrl+Shift+Z e Ctrl+Y refazem", () => {
  expect(historyKey({ ctrlKey: true, key: "z" })).toBe("undo");
  expect(historyKey({ metaKey: true, shiftKey: true, key: "Z" })).toBe("redo");
  expect(historyKey({ ctrlKey: true, key: "y" })).toBe("redo");
  expect(historyKey({ key: "z" })).toBeNull();
});
