// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { useLook, useLuxo } from "../../src/lib/look";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
it("liga o visual beta só enquanto a ficha com ele está aberta", async () => {
  const Head = () => <b>{useLuxo() ? "luxo" : "normal"}</b>;
  const Sheet = ({ on }) => (useLook(on ? "luxo" : ""), <Head />);
  const box = document.createElement("div");
  const root = createRoot(box);
  await act(async () => root.render(<Sheet on={false} />));
  expect(box.textContent).toBe("normal");
  await act(async () => root.render(<Sheet on />));
  expect(box.textContent).toBe("luxo");
  expect(document.documentElement.dataset.look).toBe("luxo");
  await act(async () => root.unmount());
  expect(document.documentElement.dataset.look).toBeUndefined();
});
