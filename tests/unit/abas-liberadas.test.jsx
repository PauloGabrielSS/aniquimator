// @vitest-environment happy-dom
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { hasPlainSpells, unlockedTabs } from "../../src/libs/unlockedTabs";
import { SheetPlaces, PLACES } from "../../src/components/player/playerSheet/SheetTabs";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
const cls = (name, ...types) => ({ name, lvl: 3, skills: [], spells: types.map((spellType) => ({ name: spellType, spellType })) });
const labels = (p) => unlockedTabs(p).map((o) => o.label);

it("cada poder libera a sua aba, e Feitiços fica só com o que não tem aba própria", () => {
  expect(labels({ classes: [cls("Fury")] })).toEqual([]);
  const p = { classes: [cls("Floralist", "magiseed"), cls("Ace of Cards", "deck"), cls("Tinkerer", "tinkerer-alchemy")] };
  expect(labels(p)).toEqual(["Engenhocas", "Projetos", "Jardim", "Cartas"]);
  expect(hasPlainSpells(p)).toBe(false);
  expect(hasPlainSpells({ classes: [cls("Elementalist", "default")] })).toBe(true);
  // Escondido na ficha não libera aba.
  expect(labels({ classes: [{ ...cls("Dancer"), spells: [{ spellType: "dance", showInPlayerSheet: false }] }] })).toEqual([]);
});

it("a aba recém-liberada vem com o aviso de nova até ser aberta", async () => {
  localStorage.clear();
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  let give;
  const Tabs = () => {
    const [p, set] = useState({ classes: [cls("Floralist", "magiseed")] });
    const [place, setPlace] = useState("skills");
    give = () => set({ classes: [cls("Floralist", "magiseed"), cls("Ace of Cards", "deck")] });
    return <SheetPlaces sheetId="c" place={place} onPlace={setPlace} places={[...PLACES.slice(1), ...unlockedTabs(p)]} />;
  };
  await act(async () => root.render(<Tabs />));
  const tab = (t) => [...box.querySelectorAll('[role="tab"]')].find((b) => b.getAttribute("aria-label").startsWith(t));
  expect(tab("Jardim").getAttribute("aria-label")).toBe("Jardim");
  await act(async () => give());
  expect(tab("Cartas").getAttribute("aria-label")).toBe("Cartas (nova)");
  await act(async () => tab("Cartas").click());
  expect(tab("Cartas").getAttribute("aria-label")).toBe("Cartas");
  expect(tab("Cartas").getAttribute("aria-selected")).toBe("true");
  await act(async () => root.unmount());
});
