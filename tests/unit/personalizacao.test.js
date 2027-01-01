// @vitest-environment happy-dom
import { expect, test, vi } from "vitest";
import { STYLES, isSiteStyle, isStyle, pickableStyles } from "../../src/theme/styles";

test("poucos temas para escolher, e a ficha que usa um antigo continua com ele", () => {
  expect(pickableStyles().map((s) => s.id).sort()).toEqual(["arcano", "aurora", "circulo", "cosmos", "default", "floresta", "mare", "runico", "tempestade"]);
  expect(pickableStyles("dragao").map((s) => s.id)).toContain("dragao");
  expect(isStyle("dragao")).toBe(true);
  expect(isSiteStyle("dragao")).toBe(false);
  expect(STYLES.length).toBe(30);
});

const view = async (saved) => {
  vi.resetModules();
  localStorage.setItem("aniq.combatView", JSON.stringify(saved));
  return import("../../src/lib/combatView");
};
test("combate: as chaves antigas viram Simples ou Completo", async () => {
  let m = await view({ v: 2, race: false });
  m.setCombatView({});
  expect(JSON.parse(localStorage.getItem("aniq.combatView"))).toMatchObject({ detail: "full", race: true });
  m = await view({ v: 2, race: false, level: false, tags: false, left: false, roundTime: false });
  m.setCombatView({});
  expect(JSON.parse(localStorage.getItem("aniq.combatView"))).toMatchObject({ detail: "simple", initiative: false, nickname: true, tableTv: true });
  m.setCombatView({ detail: "full" });
  expect(JSON.parse(localStorage.getItem("aniq.combatView"))).toMatchObject({ detail: "full", initiative: true });
});

test("fonte que saiu da lista volta ao padrão; as de leitura ficam", async () => {
  vi.resetModules();
  localStorage.setItem("aniq.fontBody", "nunito");
  expect((await import("../../src/lib/layoutPrefs")).layoutPref("bodyFont")).toBe("");
  vi.resetModules();
  localStorage.setItem("aniq.fontBody", "lexend");
  expect((await import("../../src/lib/layoutPrefs")).layoutPref("bodyFont")).toBe("lexend");
});
