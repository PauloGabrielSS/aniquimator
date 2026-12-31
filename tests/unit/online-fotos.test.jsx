// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import OnlineAvatars from "../../src/routes/groups/OnlineAvatars";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
it("mostra quem está online com o nome, e junta o resto no +N", async () => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  const of = (n) => Array.from({ length: n }, (_, i) => ({ uid: `u${i}`, name: `Pessoa ${i}`, away: i === n - 1 }));
  const labels = () => [...box.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"));
  await act(async () => root.render(<OnlineAvatars people={of(2)} />));
  expect(labels()).toEqual(["Pessoa 0", "Pessoa 1 (ausente)"]);
  await act(async () => root.render(<OnlineAvatars people={of(6)} />));
  expect(labels()).toHaveLength(5);
  expect(box.textContent).toContain("+2");
  await act(async () => root.unmount());
});
