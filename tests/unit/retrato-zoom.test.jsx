// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { TiltPortrait } from "../../src/components/shell/CharacterCard";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
delete Element.prototype.animate;
it("tocar no retrato aproxima e tocar de novo volta", async () => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<TiltPortrait src="/x.png" alt="Lia" />));
  const b = box.querySelector("button");
  expect(b.getAttribute("aria-label")).toBe("Aproximar a imagem");
  await act(async () => b.click());
  expect(b.getAttribute("aria-label")).toBe("Afastar a imagem");
  await act(async () => b.click());
  expect(b.getAttribute("aria-pressed")).toBe("false");
  await act(async () => root.unmount());
});
