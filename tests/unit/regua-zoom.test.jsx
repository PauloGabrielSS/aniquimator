// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import ZoomRuler from "../../src/components/combatSim/ZoomRuler";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

it("a régua mostra a % do zoom, e as setas mudam", async () => {
  const onZoom = vi.fn();
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<ZoomRuler k={1.2} min={0.7} max={4} show onZoom={onZoom} />));
  const s = box.querySelector('[role="slider"]');
  expect(s.getAttribute("aria-valuetext")).toBe("120%");
  expect(s.textContent).toContain("200%");
  await act(async () => s.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })));
  expect(onZoom.mock.calls[0][0]).toBeCloseTo(1.32);
  await act(async () => root.unmount());
});
