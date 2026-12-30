import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ArcanaBadge } from "../../src/components/player/spells/ArcanaBadge";
import { ARCANA_ICONS } from "../../src/libs/arcanaIconData";

describe("altar do Arcano", () => {
  it("usa a cor e o desenho do livro, ou a cor do tema nos criados pela mesa", () => {
    for (const [name, { color, d }] of Object.entries(ARCANA_ICONS)) {
      const html = renderToStaticMarkup(<ArcanaBadge arcana={{ name }} />);
      expect(html).toContain(color);
      expect(html).toContain(d);
    }
    expect(renderToStaticMarkup(<ArcanaBadge arcana={{ name: "Arcano da Mesa" }} />)).toContain("var(--primary)");
  });
});
