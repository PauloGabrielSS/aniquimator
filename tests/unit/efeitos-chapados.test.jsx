import React from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CelEdge, CelPortrait } from "../../src/components/shell/CelFx";
import { FX_TONES, celFx } from "../../src/libs/celFx";
import { DAMAGE_TYPES } from "../../src/libs/damageTypes";

// Sem navegador: a tela vale como "animação completa".
vi.mock("@/lib/motionPref", () => ({ useReducedMotion: () => false }));
vi.mock("@/lib/a11y", () => ({ useA11y: () => false }));

describe("efeitos 2D chapados", () => {
  it("cada efeito tem um desenho por tempo, um tom por camada e nenhum número quebrado", () => {
    for (const name of Object.keys(FX_TONES)) {
      const fx = celFx(name);
      expect(fx.layers.length, name).toBe(FX_TONES[name].length);
      for (const l of fx.layers) expect(l.length, name).toBe(fx.exp.length);
      expect(JSON.stringify(fx), name).not.toMatch(/NaN|null|e-/);
      expect(Math.min(...fx.exp)).toBeGreaterThan(0);
    }
  });
  it("todo tipo de dano tem o próprio desenho; cura e sem tipo usam as lascas", () => {
    const of = (kind) => renderToStaticMarkup(<CelEdge kind={kind} color="#ff0000" width={524} />).match(/data-fx="(\w+)"/)[1];
    expect(new Set(DAMAGE_TYPES.map((d) => of(d.key))).size).toBe(DAMAGE_TYPES.length);
    expect(DAMAGE_TYPES.map((d) => of(d.key))).not.toContain("arcane");
    expect([of("heal"), of("arcane")]).toEqual(["arcane", "arcane"]);
  });
  it("parado, o desenho não fica vazio", () => {
    for (const d of DAMAGE_TYPES.filter((x) => !celFx(x.key === "wind" ? "air" : x.key).hold)) expect(renderToStaticMarkup(<CelEdge kind={d.key} width={524} />), d.key).toMatch(/d="M/);
    expect(renderToStaticMarkup(<CelPortrait />)).toMatch(/d="M/);
  });
});
