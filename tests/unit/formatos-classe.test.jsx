// @vitest-environment happy-dom
import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { KeyBadge } from "../../src/components/player/spells/chantParts";
import { DANCE_KEYS, DanceBadge, danceColor } from "../../src/components/player/spells/danceParts";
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
  it("Dançarino: cada dança num leque na cor dela", () => {
    for (const [name] of DANCE_KEYS) {
      const html = renderToStaticMarkup(<DanceBadge name={name} />);
      expect(html).toContain('data-shape="fan"');
      expect(html).toContain(danceColor({ name }));
    }
  });
});
