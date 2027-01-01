// @vitest-environment happy-dom
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { LockButton } from "../../src/components/player/playerSheet/SheetTabs";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

it("segurar abre o cadeado, toque curto não abre e um clique fecha", async () => {
  vi.useFakeTimers();
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  const Box = () => {
    const [locked, set] = useState(true);
    return <LockButton locked={locked} onLock={() => set((v) => !v)} />;
  };
  await act(async () => root.render(<Box />));
  const btn = box.querySelector("button");
  const open = () => btn.getAttribute("aria-pressed") === "true";
  const fire = (type) => act(async () => btn.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0 })));
  const wait = (ms) => act(async () => vi.advanceTimersByTime(ms));
  await fire("pointerdown"); await wait(200); await fire("pointerup"); await act(async () => btn.click()); await wait(1000);
  expect(open()).toBe(false);
  await fire("pointerdown"); await wait(650);
  expect(open()).toBe(true);
  await fire("pointerup"); await act(async () => btn.click());
  expect(open()).toBe(true); // o clique de soltar não fecha
  await fire("pointerdown"); await fire("pointerup"); await act(async () => btn.click());
  expect(open()).toBe(false);
  await act(async () => root.unmount());
  vi.useRealTimers();
});
