// @vitest-environment happy-dom
// Abre cada preparo na ilha, confirma e confere a ficha e o resultado.
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TooltipProvider } from "../../src/components/ui/tooltip";
import PlayerArcana from "../../src/components/player/playerSheet/PlayerArcana";
import PlayerMagichant from "../../src/components/player/playerSheet/PlayerMagichant";
import PlayerInvoker from "../../src/components/player/playerSheet/PlayerInvoker";
import PlayerDance from "../../src/components/player/playerSheet/PlayerDance";
import PlayerRituals from "../../src/components/player/playerSheet/PlayerRituals";
import PlayerSkills from "../../src/components/player/playerSheet/PlayerSkills";
import PlayerGourmet from "../../src/components/player/playerSheet/PlayerGourmet";
import PotionShop from "../../src/components/player/playerSheet/PotionShop";
import PlayerSpells from "../../src/components/player/playerSheet/PlayerSpells";
import PlayerSymbol from "../../src/components/player/playerSheet/PlayerSymbol";
import PlayerGadgets from "../../src/components/player/playerSheet/PlayerGadgets";
import PlayerDeck from "../../src/components/player/playerSheet/PlayerDeck";
import StatusIsland, { fightNow } from "../../src/components/player/playerSheet/StatusIsland";
import { setFloor } from "../../src/lib/floor";
import CheckForm from "../../src/components/battle/CheckForm";
import { tinkererAlchemy, tinkererInfusion } from "../../src/libs/classes";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// O cancelamento das animações nativas do ambiente de teste vira erro solto: sem elas, o motion anima por conta própria.
delete Element.prototype.animate;
let root, sheet;
const base = (classes = []) => ({
  id: "p1", name: "Teste", lvl: 20, info: { fabulapoints: 3, bonds: [] },
  attributes: { dexterity: 8, insight: 8, might: 8, willpower: 8 }, statuses: {}, modifiers: {},
  stats: { hp: { current: 10, max: 60 }, mp: { current: 60, max: 80 }, ip: { current: 6, max: 6 } },
  weapons: [], armor: [], shields: [], accessories: [], customWeapons: [], classes,
});
function Host({ of: Of, start, ...rest }) {
  const [player, setPlayer] = React.useState(start);
  sheet = player;
  return <TooltipProvider><Of player={player} setPlayer={setPlayer} isEditMode {...rest} /></TooltipProvider>;
}
const mount = async (Of, start, rest) => {
  await act(async () => root.render(<Host of={Of} start={start} {...rest} />));
};
const buttons = () => [...document.querySelectorAll("button")];
const click = async (re, inside = document) => {
  const b = [...inside.querySelectorAll("button")].find((x) => re.test(x.getAttribute("aria-label") || "") || re.test(x.textContent));
  if (!b) throw new Error(`Sem botão ${re}: ${buttons().map((x) => x.textContent.trim()).join(" | ").slice(0, 600)}`);
  await act(async () => b.click());
};
const island = () => document.querySelector('[role="region"][aria-label^="Preparando"], [role="region"][aria-label^="Resultado"]');

beforeEach(() => {
  document.body.innerHTML = "";
  const el = document.createElement("div");
  document.body.append(el);
  root = createRoot(el);
});
afterEach(async () => act(async () => root.unmount()));

describe("preparos na ilha", () => {
  it("Arcano: invocar e dispensar", async () => {
    await mount(PlayerArcana, base([{ name: "Arcanist", skills: [], spells: [{ spellType: "arcanist", name: "Arcano da Geada", mergeDesc: "Resistência a gelo.", dismissDesc: "Causa 30 de dano de **gelo** a cada inimigo." }] }]));
    await click(/^\s*Preparar/);
    expect(island().textContent).toContain("Invocar Arcano da Geada");
    await click(/Invocar$/, island());
    expect(sheet.arcanum.name).toBe("Arcano da Geada");
    expect(sheet.stats.mp.current).toBe(20);
    await click(/Dispensar$/);
    await click(/Dispensar$/, island());
    expect(sheet.arcanum).toBeUndefined();
    expect(island().textContent).toContain("30 de dano");
  });
  it("Magicanto: volume muda o custo", async () => {
    await mount(PlayerMagichant, base([{ name: "Chanter", skills: [], spells: [{ spellType: "magichant", keys: [{ name: "magichant_flame", type: "fire", status: "Shaken", attribute: "MIG", recovery: "HP" }], tones: [{ name: "magichant_tone_calm" }] }] }]));
    await click(/Preparar verso/);
    await click(/20 PM/, island());
    await click(/Cantar$/, island());
    expect(sheet.stats.mp.current).toBe(40);
  });
  it("Invocação gasta 5 PM", async () => {
    await mount(PlayerInvoker, base([{ name: "Invoker", skills: [{ skillName: "Invocation", currentLvl: 3 }], spells: [{ spellType: "invocation", activeWellsprings: ["Fire", "Air"] }] }]));
    await click(/Pyro Explosão/);
    await click(/Invocar$/, island());
    expect(sheet.stats.mp.current).toBe(55);
  });
  it("Invocação: trocar os mananciais na roda e dois alvos com Invocações Conectadas", async () => {
    await mount(PlayerInvoker, base([{ name: "Invoker", skills: [{ skillName: "Invocation", currentLvl: 1 }, { skillName: "LinkedInvocation", currentLvl: 1 }], spells: [{ spellType: "invocation", activeWellsprings: ["Fire", "Air"] }] }]));
    expect(document.body.textContent).toContain("abre no NP 2");
    expect([...document.querySelectorAll("button")].find((b) => /Pyro Explosão/.test(b.textContent)).textContent).toMatch(/^Pyro/); // sem "0" solto antes do emblema
    await click(/Trocar mananciais/);
    await act(async () => new Promise((r) => setTimeout(r, 300)));
    await click(/^Terra$/);
    await click(/^Água$/);
    for (const ms of [700, 1200]) await act(async () => new Promise((r) => setTimeout(r, ms))); // o instante aceso, depois a fusão
    expect(sheet.classes[0].spells[0].activeWellsprings).toEqual(["Earth", "Water"]);
    await click(/Geo Explosão/);
    await click(/2 \(\+10 PM\)/, island());
    await click(/Invocar$/, island());
    expect(sheet.stats.mp.current).toBe(45);
  });
  it("Dança: custo, efeito escolhido e dança ativa", async () => {
    await mount(PlayerDance, base([{ name: "Dancer", skills: [], spells: [{ spellType: "dance", dances: [{ name: "dance_phoenix", duration: "dance_duration_next_turn" }] }] }]));
    await click(/^\s*Preparar/);
    await click(/Resistência a/, island());
    await click(/Dançar$/, island());
    expect(sheet.passiveChoice["rs:dance_phoenix"]).toBe("rs");
    expect(sheet.stats.mp.current).toBe(50);
    expect(sheet.classes[0].spells[0].lastDance.name).toBe("dance_phoenix");
  });
  it("Ritual: potência muda o custo e a rolagem aparece", async () => {
    await mount(PlayerRituals, base([{ name: "Elementalist", skills: [{ skillName: "Ritual Elementalism", specialSkill: "Ritual Elementalism", currentLvl: 1 }], spells: []}]));
    await click(/Preparar ritual/);
    await click(/Média/, island());
    await click(/Rolar$/, island());
    expect(sheet.stats.mp.current).toBe(30);
    expect(island().textContent).toMatch(/Sucesso|Falha/);
  });
  it("Habilidade com custo no texto", async () => {
    await mount(PlayerSkills, base([{ name: "Minha", isHomebrew: true, skills: [{ skillName: "Investida", currentLvl: 2, maxLvl: 5, description: "Você pode usar uma ação e gastar até 【NH × 5】 PM para ferir um inimigo." }], spells: [] }]));
    await click(/^Preparar/);
    expect(island().textContent).toContain("até 10");
    await click(/Gastar menos/, island());
    await click(/Usar$/, island());
    expect(sheet.stats.mp.current).toBe(55);
  });
  it("Iguaria: gasta os ingredientes", async () => {
    const spell = { spellType: "cooking", ingredientInventory: [{ id: 1, name: "Sal", taste: "salty", quantity: 1 }, { id: 2, name: "Mel", taste: "sweet", quantity: 2 }], cookbookEffects: { salty_sweet: { taste1: "salty", taste2: "sweet", effect: "Cada alvo recupera 40 PV.", customChoices: {} } } };
    await mount(PlayerGourmet, base([{ name: "Gourmet", skills: [], spells: [spell] }]));
    await click(/Preparar iguaria/);
    await click(/Sal/, island());
    await click(/Mel/, island());
    await click(/Servir$/, island());
    expect(sheet.classes[0].spells[0].ingredientInventory.map((x) => x.quantity)).toEqual([0, 1]);
    expect(island().textContent).toContain("40 PV");
  });
  it("Remédio em mim cura e gasta PI", async () => {
    await mount(PotionShop, base());
    await click(/Remédio/);
    await click(/Em mim/, island());
    await click(/Usar$/, island());
    expect(sheet.stats.hp.current).toBe(60);
    expect(sheet.stats.ip.current).toBe(3);
  });
  it("Feitiço: prepara, lança e mostra o resultado", async () => {
    await mount(PlayerSpells, base([{ name: "Elementalist", skills: [], spells: [{ spellType: "default", name: "Raio próprio", mp: 10, maxTargets: 1, isOffensive: true, attr1: "insight", attr2: "willpower", description: "O alvo sofre 【RA + 15】 dano de fogo." }] }]));
    await click(/^\s*Preparar/);
    expect(island().textContent).toContain("RA + 15");
    await click(/Lançar e rolar/, island());
    expect(sheet.stats.mp.current).toBe(50);
    expect(island().textContent).toContain("no teste");
  });
  it("Símbolo em mim aparece nos ativos", async () => {
    await mount(PlayerSymbol, base([{ name: "Symbolist", skills: [{ skillName: "Symbolism", currentLvl: 2 }], spells: [{ spellType: "symbol", symbols: [{ name: "symbol_despair" }], active: [] }] }]));
    await click(/^\s*Preparar/); // o encaixe vazio do altar
    await click(/Criar$/, island());
    expect(sheet.classes[0].spells[0].active).toHaveLength(1);
    expect(island().textContent).toContain("Ativos 1/3");
  });
  it("Alquimia e infusão", async () => {
    await mount(PlayerGadgets, base([{ name: "Tinkerer", skills: [], spells: [{ ...tinkererAlchemy, rank: 1 }, { ...tinkererInfusion, rank: 1 }] }]));
    await click(/^\s*Preparar/);
    await click(/Rolar 2d20/, island());
    expect(sheet.stats.ip.current).toBe(3);
    await click(/Cancelar/, island());
  });
  it("Carteador: jogar um par", async () => {
    const c = (suit, value) => ({ isJoker: false, suit, value });
    const hand = [c("Fire", 3), c("Ice", 3), c("Air", 1)];
    await mount(PlayerDeck, base([{ name: "Ace of Cards", skills: [{ skillName: "Magic Cards", currentLvl: 3 }], spells: [{ spellType: "deck", hand, discardPile: [], fullDeck: [c("Earth", 5), c("Earth", 6), c("Earth", 7)] }] }]));
    await click(/Par Mágico/);
    expect(island().textContent).toContain("Par Mágico");
    await click(/Jogar$/, island());
    expect(sheet.stats.mp.current).toBe(50);
    expect(sheet.classes[0].spells[0].hand).toHaveLength(3);
  });
  it("Estudar: rola e oferece enviar", async () => {
    const battle = { npcs: [{ key: "n1", name: "Lobo", state: "ok" }], clocks: [], actions: [], party: [] };
    await mount(CheckForm, base(), { kind: "study", battle, groupId: "g", onDone: () => {} });
    await click(/Rolar$/, island());
    expect(island().textContent).toContain("Enviar ao mestre");
  });
});

describe("ilha de situação", () => {
  const names = new Map([["p2", "Lia"]]);
  const battle = (extra) => ({ groupId: "g~e", battle: { title: "Emboscada", round: 2, npcs: [{ key: "n1", name: "Lobo" }], party: [], ...extra } });
  it("diz de quem é a vez", () => {
    expect(fightNow(battle({ turn: { pc: "p1" } }), "p1", names)).toMatchObject({ round: 2, text: "Sua vez!", mine: true });
    expect(fightNow(battle({ turn: { pc: "p2" } }), "p1", names).text).toBe("Vez de Lia");
    expect(fightNow(battle({ turn: { npc: "n1" } }), "p1", names).text).toBe("Vez de Lobo");
    expect(fightNow(battle({ init: { id: 1 }, turn: { pc: "p1" } }), "p1", names)).toMatchObject({ text: "Iniciativa", mine: false });
    expect(fightNow(null, "p1", names)).toBeNull();
  });
  it("avisa o combate, encolhe e vira a faixa do preparo", async () => {
    const Both = ({ player, setPlayer }) => (
      <>
        <StatusIsland player={player} battle={battle({ turn: { npc: "n1" } })} />
        <PotionShop player={player} setPlayer={setPlayer} />
      </>
    );
    await mount(Both, base());
    expect(document.body.textContent).toContain("Teste está em combate");
    await click(/Encolher o aviso/);
    expect(document.body.textContent).toContain("Rodada 2");
    await click(/Remédio/);
    expect(island().textContent).toContain("Em combate · Rodada 2 · Vez de Lobo");
    expect(island().textContent).toContain("Em crise");
  });
  it("os outros avisos sobem acima da ilha e voltam quando ela sai", () => {
    const css = (v) => document.documentElement.style.getPropertyValue(v);
    const [a, b] = [{}, {}];
    setFloor("status", a, 48);
    setFloor("status", b, 90);
    expect(css("--aniq-status-h")).toBe("90px");
    setFloor("status", b, 0);
    expect(css("--aniq-status-h")).toBe("48px");
    setFloor("status", a, 0);
    expect(css("--aniq-status-h")).toBe("");
  });
});
