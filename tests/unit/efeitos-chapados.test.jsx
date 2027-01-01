import React from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CelCorner, CelEdge, CelPortrait } from "../../src/components/shell/CelFx";
import { FX_TONES, celFx, weaponFx } from "../../src/libs/celFx";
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
  it("todo tipo de dano tem o próprio desenho; cura e sem tipo também", () => {
    const of = (kind) => renderToStaticMarkup(<CelEdge kind={kind} color="#ff0000" width={524} />).match(/data-fx="(\w+)"/)[1];
    expect(new Set(DAMAGE_TYPES.map((d) => of(d.key))).size).toBe(DAMAGE_TYPES.length);
    expect(DAMAGE_TYPES.map((d) => of(d.key))).not.toContain("arcane");
    expect([of("heal"), of("arcane")]).toEqual(["heal", "arcane"]);
  });
  it("arma física: corpo a corpo, distância e mãos livres têm cada um o seu; elemento vale mais", () => {
    expect(weaponFx({ type: "physical", melee: true, name: "Bronze Sword" })).toBe("physical");
    expect(weaponFx({ type: "physical", melee: false, name: "Shortbow" })).toBe("ranged");
    expect(weaponFx({ type: "physical", melee: true, name: "Unarmed Strike" })).toBe("fist");
    expect(weaponFx({ type: "fire", melee: false })).toBe("fire");
    expect(weaponFx({ type: "physical", melee: false, category: "Firearm", name: "Pistol" })).toBe("gun");
    expect(weaponFx({ type: "physical", melee: false, category: "weapon_category_bow", name: "Trovão", icon: "cannon" })).toBe("gun");
    const melee = (category, name, icon) => weaponFx({ type: "physical", melee: true, category, name, icon });
    expect([melee("Heavy", "Iron Hammer"), melee("Brawling", "Iron Knuckle"), melee("weapon_category_heavy", "Trovão"), melee("weapon_category_sword", "Maça", "mace")]).toEqual(Array(4).fill("blunt"));
    expect([melee("Flail", "Chain Whip"), melee("weapon_category_flail", "Rabo"), melee("Heavy", "Trovão", "flail")]).toEqual(Array(3).fill("chain"));
    expect([melee("Heavy", "Waraxe"), melee("Heavy", "Broadaxe"), melee("weapon_category_heavy", "Trovão", "axe"), melee("Sword", "Katana")]).toEqual(Array(4).fill("physical"));
  });
  it("fogo corre sem salto: um desenho fica perto do seguinte, inclusive na volta do laço", () => {
    const top = (d) => Math.min(...d.match(/-?\d+(\.\d+)? -?\d+(\.\d+)?/g).map((m) => +m.split(" ")[1]));
    const tops = celFx("fire").layers[2].map(top); // miolo: sem pedaços soltos
    tops.forEach((y, i) => expect(Math.abs(y - tops[(i + 1) % tops.length]), `desenho ${i}`).toBeLessThan(7));
  });
  it("as bolhas do veneno ficam inteiras dentro do pé", () => {
    for (const d of celFx("poison").layers[0]) for (const m of d.split("M").slice(1)) expect(parseFloat(m)).toBeGreaterThanOrEqual(0);
  });
  it("as metades do fogo não são gêmeas, e o raio é um só na borda toda", () => {
    const ds = (kind, l) => [...renderToStaticMarkup(<CelEdge kind={kind} width={528} />).matchAll(new RegExp(`data-l="${l}"[^>]* d="([^"]+)"`, "g"))].map((m) => m[1]);
    expect(new Set(ds("fire", 0)).size).toBe(2);
    expect(ds("bolt", 0)).toHaveLength(1);
  });
  it("as peças inteiras (pedras e cristais) têm um lugar para cada tempo", () => {
    for (const k of ["earth", "ice"]) for (const p of celFx(k).parts) expect(p.still || p.at.length === celFx(k).exp.length, k).toBeTruthy();
  });
  it("parado, o desenho não fica vazio", () => {
    for (const d of DAMAGE_TYPES) expect(renderToStaticMarkup(<CelEdge kind={d.key} width={524} />), d.key).toMatch(/d="M/);
    expect(renderToStaticMarkup(<CelPortrait />)).toMatch(/d="M/);
    expect(renderToStaticMarkup(<CelCorner kind="wind" />)).toMatch(/data-fx="air".*d="M/);
  });
});
