// @vitest-environment happy-dom
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { describe, expect, it } from "vitest";
import { useTable } from "@local-db/table";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe("useTable", () => {
  it("não quebra para um personagem sem grupo", () => {
    let mesa;
    const Tela = () => {
      mesa = useTable(undefined);
      return null;
    };
    const root = createRoot(document.createElement("div"));
    act(() => root.render(<Tela />));
    expect(mesa.clocks).toEqual([]);
    act(() => root.unmount());
  });
});
