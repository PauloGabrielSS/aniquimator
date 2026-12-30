// @vitest-environment happy-dom
import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { KeyBadge } from "../../src/components/player/spells/chantParts";
import { DANCE_KEYS, DanceBadge, danceColor } from "../../src/components/player/spells/danceParts";
import { SeedBadge } from "../../src/components/player/spells/floralistParts";
import { magiseeds } from "../../src/libs/floralistMagiseedData";
import { potColor } from "../../src/libs/plantLook";
import DishBadge, { TASTE } from "../../src/components/player/spells/DishBadge";
import { INVOCATIONS, InvocationBadge } from "../../src/components/player/spells/invokerParts";
import { ModuleBadge, VehicleBadge } from "../../src/components/player/spells/VehicleBadge";
import { availableModules } from "../../src/libs/pilotVehicleData";
import { GIFTS, GiftBadge } from "../../src/components/player/spells/esperParts";
import { SETS, SuitChip } from "../../src/components/player/spells/SpellDeck";
import SetChip, { SET_LOOK } from "../../src/components/player/spells/SetChip";
import { CHANT_KEYS } from "../../src/libs/magichant";
import { SPELL_TILE } from "../../src/libs/spellIcons";

describe("formatos das classes com magia própria", () => {
  it("Virtuoso: escalas num disco na cor do tipo de dano", () => {
    for (const { type } of CHANT_KEYS) {
      const html = renderToStaticMarkup(<KeyBadge k={{ type }} />);
      expect(html).toContain('data-shape="disc"');
      expect(html).toContain(SPELL_TILE[type]);
    }
    expect(renderToStaticMarkup(<KeyBadge k={{ type: "" }} />)).toContain("var(--primary)");
  });
  it("Floralista: cada planta do livro num vaso de cor própria", () => {
    for (const { name } of magiseeds.filter((m) => m.name !== "magiseed_custom")) {
      expect(renderToStaticMarkup(<SeedBadge seed={{ name }} />)).toContain('data-shape="pot"');
      expect(potColor({ name }), name).toMatch(/^#/);
      expect(potColor({ name }), name).not.toBe("#a3522c");
    }
    expect(potColor({ name: "magiseed_custom" })).toBe("#a3522c");
    expect(potColor({ name: "magiseed_custom", customName: "Girassol" })).toContain("#eab308");
  });
  it("Gourmet: a iguaria no caldeirão, com a cor dos dois sabores", () => {
    const html = (name) => renderToStaticMarkup(<DishBadge name={name} />);
    expect(html("Doce + Amargo")).toContain(TASTE.sweet.color);
    expect(html("Doce + Amargo")).toContain(TASTE.bitter.color);
    expect((html("Doce + Doce").match(/lucide/g) || []).length).toBeLessThan((html("Doce + Amargo").match(/lucide/g) || []).length);
    expect(html("")).toContain('data-shape="cauldron"');
  });
  it("Invocador: cada invocação sai do manancial, com desenho próprio dentro dele", () => {
    const seen = new Set(INVOCATIONS.map((inv) => renderToStaticMarkup(<InvocationBadge inv={inv} />)));
    expect(seen.size).toBe(INVOCATIONS.length);
    for (const html of seen) expect(html).toContain('data-shape="spring"');
  });
  it("Piloto: veículos e módulos no emblema, com a cor do tipo de módulo", () => {
    const { armor, weapon, support } = availableModules;
    const all = [...armor, ...weapon, ...support];
    const html = all.map((module) => renderToStaticMarkup(<ModuleBadge module={module} />));
    html.forEach((h) => expect(h).toContain('data-shape="crest"'));
    expect(html[0]).toContain("#2f6f94");
    expect(html.at(-1)).toContain("#3f7a3a");
    expect(renderToStaticMarkup(<VehicleBadge vehicle={{}} />)).toContain('data-shape="crest"');
  });
  it("Esper: dons nas ondas mentais, com os dois tipos de dano quando houver", () => {
    for (const { name, types = [] } of GIFTS) {
      const html = renderToStaticMarkup(<GiftBadge name={name} />);
      expect(html).toContain('data-shape="waves"');
      types.forEach((k) => expect(html, name).toContain(SPELL_TILE[k]));
    }
  });
  it("Carteador: naipes e conjuntos na ficha de aposta", () => {
    expect(renderToStaticMarkup(<SuitChip suit="Fire" type="bolt" />)).toContain(SPELL_TILE.bolt);
    for (const { id } of SETS) expect(renderToStaticMarkup(<SetChip id={id} />), id).toContain(SET_LOOK[id][0]);
  });
  it("Dançarino: cada dança num leque na cor dela", () => {
    for (const [name] of DANCE_KEYS) {
      const html = renderToStaticMarkup(<DanceBadge name={name} />);
      expect(html).toContain('data-shape="fan"');
      expect(html).toContain(danceColor({ name }));
    }
  });
});
