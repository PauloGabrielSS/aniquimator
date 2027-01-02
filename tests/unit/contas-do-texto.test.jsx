// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { compute, joinMath, solve, spellNh, splitMath } from "../../src/libs/textMath";
import { Markdown } from "../../src/components/shell/MarkdownField";
import { TextNumbers } from "../../src/components/shell/TextMath";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const m = { nh: 5, level: 21, skills: { cloromancia: 3, "veiculo pessoal": 2 }, dice: { vontade: 8 }, bonds: 3, strongest: 2 };

it("faz a conta com parênteses, soma e multiplicação, e não inventa com palavra no meio", () => {
  expect(compute("10 + (5 × 5)")).toBe(35);
  expect(compute("4 + 5 × 2")).toBe(14);
  expect(compute("5 + RA")).toBeNull();
});

it("usa NH, nível, outra habilidade, dado e Laços da ficha", () => {
  const v = (x) => solve(x, m)?.value;
  expect(v("NH + 1")).toBe(6);
  expect(v("metade do seu nível + (NH × 10)")).toBe(60);
  expect(v("15 + seu Nível de Habilidade em Cloromancia")).toBe(18);
  expect(v("3 + o NP do piloto em Veículo Pessoal")).toBe(5);
  expect(v("10 + duas vezes o tamanho atual do seu dado de Vontade")).toBe(26);
  expect(v("NH, multiplicado pela maior força entre seus Laços")).toBe(10);
});

it("o que depende da cena fica escrito, e o que não é da ficha não vira botão", () => {
  expect(solve("(NH × 2) + o número de condições", m)).toEqual({ text: "10 + o número de condições", value: null });
  expect(solve("RA + 15", m)).toBeNull();
  expect(solve("nível do alvo multiplicado por 30", m)).toBeNull();
  expect(solve("NH + 1", { ...m, nh: null })).toBeNull();
});

it("acha a conta com colchetes, parênteses ou solta", () => {
  const raws = (s) => splitMath(joinMath(s), m).filter((x) => typeof x !== "string").map((x) => `${x.raw}=${x.value}`);
  expect(raws("até 【**NH** + 1】, +(NP × 10) de dano, gastar NH + 2 ou menos")).toEqual(["NH + 1=6", "NP × 10=50", "NH + 2=7"]);
});

it("o feitiço usa o NH da habilidade que ensina feitiços, se houver só uma", () => {
  const cls = { skills: [{ currentLvl: 4, description: "Você aprende um feitiço por NH." }, { currentLvl: 2, description: "Bônus." }] };
  expect(spellNh({}, cls, {})).toBe(4);
  expect(spellNh({}, { skills: [cls.skills[0], cls.skills[0]] }, {})).toBeNull();
  expect(spellNh({ isMagisphere: true }, cls, { engenhocas: 3 })).toBe(3);
});

it("clicar numa conta mostra o valor de todas do texto, e clicar de novo volta", async () => {
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  await act(async () => root.render(<TextNumbers numbers={m} nh={5}><Markdown terms>{"Até 【NH + 1】 símbolos; limite de 【NH × 2】."}</Markdown></TextNumbers>));
  const calc = () => [...box.querySelectorAll("[data-calc]")];
  expect(calc().map((x) => x.textContent)).toEqual(["NH + 1", "NH × 2"]);
  await act(async () => calc()[0].click());
  expect(calc().map((x) => x.textContent)).toEqual(["NH + 1 = 6", "NH × 2 = 10"]);
  await act(async () => calc()[1].click());
  expect(calc()[0].textContent).toBe("NH + 1");
  await act(async () => root.unmount());
});
