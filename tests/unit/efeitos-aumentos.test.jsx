// @vitest-environment happy-dom
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";
import data from "../../src/translation/data.json";
import { newPlayer } from "../../src/libs/newPlayer";
import { boostSummary, effectBoosts } from "../../src/libs/effectBoosts";
import { derivePlayer } from "../../src/libs/playerDerived";
import { setTableEffects } from "../../src/libs/tableEffects";

vi.mock("@local-db/groups", async (real) => ({ ...(await real()), useGroups: () => ({ groups: [], loaded: true }), shareRoll: () => {} }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {} });
const P = "../../src/components/player/playerSheet/";
const { CastPanel } = await import(P + "PlayerSpells");
const { DefenseTiles } = await import(P + "CharacterOverview");

const pt = (key) => data.find((x) => x.key === key)["pt-BR"];
const base = newPlayer({ uid: "u", name: "Blaze" });
const hero = { ...base, id: "c", attributes: { dexterity: 8, insight: 8, might: 8, willpower: 8 }, weapons: [], armor: [], stats: { hp: { current: 50, max: 50 }, mp: { current: 50, max: 50 }, ip: { current: 6, max: 6 } } };
const withFx = (...list) => ({ ...hero, selfEffects: list.map((e, i) => ({ id: `e${i}`, kind: "spell", ...e })) });

describe("leitura do texto", () => {
  it.each([
    ["Despertar", pt("Awaken_desc"), "Escolha o atributo"],
    ["Despertar (Vigor)", pt("Awaken_desc"), "Vigor +1 passo"],
    ["Barreira", pt("Barrier_desc"), "Defesa no mínimo 12"],
    ["Aura", pt("Aura_desc"), "Def. Mágica no mínimo 12"],
    ["Vórtice", pt("Vortex_desc"), "Defesa +2 contra ataques à distância"],
    ["Poção", `Você ${data.find((x) => x.key.startsWith("treats their Dexterity and Might"))["pt-BR"]}`, "Destreza e Vigor +1 passo"],
    ["Firmeza", pt("Withstand_desc"), "Escolha o atributo"],
    ["Encorajar (NH 2) (Destreza)", pt("Encourage_desc"), "Destreza +1 passo"],
    ["Meu feitiço", "Aumenta a Vontade em dois passos e dá +2 na Defesa e na Defesa Mágica.", "Vontade +2 passos · Defesa +2 · Def. Mágica +2"],
    ["Guarda (NH 3)", "Você tem 【NH + 1】 de bônus em Defesa e Defesa Mágica.", "Defesa +4 · Def. Mágica +4"],
  ])("%s", (title, text, want) => expect(boostSummary({ title, text }, {})).toBe(want));

  it("não inventa aumento em texto de dano, cura ou teste contra a defesa", () => {
    for (const text of ["Causa RA + 15 de dano.", "Recupera 40 PV. A cura aumenta em 10 no nível 20.", "Faça um teste de DES + VON contra a Defesa Mágica do alvo.", "Cada alvo recupera PV igual a 10 + duas vezes o tamanho atual do seu dado de Vontade."])
      expect(effectBoosts({ title: "x", text }), text).toBe(null);
  });
  it("só os textos certos do catálogo são lidos como aumento", () => {
    const hits = data.filter((x) => /_desc$/.test(x.key) && effectBoosts({ title: "x", text: x["pt-BR"] })).map((x) => x.key);
    expect(hits).toMatchSnapshot();
  });
});

describe("contas da ficha", () => {
  it("atributo escolhido no título aumenta o dado, sem passar do d12", () => {
    const d = derivePlayer(withFx({ title: "Despertar (Destreza)", text: pt("Awaken_desc") }));
    expect([d.attrs.DES.current, d.attrs.VIG.current, d.def.value]).toEqual([10, 8, 10]);
    expect(derivePlayer({ ...withFx({ title: "Despertar (Destreza)", text: pt("Awaken_desc") }), attributes: { ...hero.attributes, dexterity: 12 } }).attrs.DES.current).toBe(12);
  });
  it("sem escolha não soma; a escolha na ficha vale", () => {
    const p = withFx({ title: "Despertar", text: pt("Awaken_desc") });
    expect(derivePlayer(p).attrs.VIG.current).toBe(8);
    expect(derivePlayer({ ...p, passiveChoice: { "fx:Despertar": "VIG" } }).attrs.VIG.current).toBe(10);
  });
  it("defesa: soma, mínimo e o que só vale às vezes", () => {
    const d = derivePlayer(withFx({ title: "Barreira", text: pt("Barrier_desc") }, { title: "Vórtice", text: pt("Vortex_desc") }));
    expect(d.def.value).toBe(12);
    expect(d.def.effects.map((e) => e.name)).toEqual(["Barreira", "Vórtice"]);
    expect(derivePlayer(withFx({ title: "Muro", text: "+2 na Defesa." })).def.value).toBe(10);
  });
  it("efeito que veio da mesa também conta, e o desligado não", () => {
    const e = { id: "t", targetId: "c", title: "Despertar (Vigor)", text: pt("Awaken_desc") };
    setTableEffects([{ effects: [e] }]);
    expect(derivePlayer(hero).attrs.VIG.current).toBe(10);
    expect(derivePlayer({ ...hero, passivesOff: { "fx:Despertar (Vigor)": true } }).attrs.VIG.current).toBe(8);
    setTableEffects([]);
    expect(derivePlayer(hero).attrs.VIG.current).toBe(8);
  });
});

let root, now;
const put = async (draw) => {
  const box = document.body.appendChild(document.createElement("div"));
  root = createRoot(box);
  function Sheet() {
    const [p, set] = useState(hero);
    now = p;
    return draw(p, set);
  }
  await act(async () => root.render(<MemoryRouter><TooltipProvider><Sheet /></TooltipProvider></MemoryRouter>));
};
const click = (re) => act(async () => [...document.querySelectorAll("button")].find((b) => re.test(b.textContent)).click());
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

it("lançar Despertar em si: escolhe o atributo e a ficha já sobe", async () => {
  const spell = { name: "Despertar", spellType: "default", mp: 10, maxTargets: 1, targetDesc: "Uma criatura", duration: "Cena", description: pt("Awaken_desc") };
  await put((p, set) => <CastPanel spell={spell} player={p} setPlayer={set} onClose={() => {}} useMp useIp={false} />);
  await click(/^Vigor$/);
  await click(/Em mim/);
  await click(/^\s*Lançar$/);
  expect(now.selfEffects[0].title).toBe("Despertar (Vigor)");
  expect(derivePlayer(now).attrs.VIG.current).toBe(10);
});

it("o cartão da Defesa mostra o indicador do feitiço", async () => {
  const p = withFx({ title: "Barreira", text: pt("Barrier_desc") });
  await put(() => <DefenseTiles d={derivePlayer(p)} player={p} band />);
  expect(document.querySelector('[aria-label="Efeito: Barreira, no mínimo 12"]')).toBeTruthy();
});

it("botão direito num atributo escolhido tira a seleção; sem seleção, não faz nada", async () => {
  const { AttrTiles } = await import(P + "CharacterOverview");
  const calls = [];
  await put(() => <AttrTiles d={derivePlayer(hero)} selection={["DES", "DES"]} onToggle={(...a) => calls.push(a)} />);
  const right = (re) => act(async () => [...document.querySelectorAll('[role="button"]')].find((b) => re.test(b.getAttribute("aria-label"))).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })));
  await right(/^Destreza/);
  await right(/^Vigor/);
  expect(calls).toEqual([["DES", true]]);
});
