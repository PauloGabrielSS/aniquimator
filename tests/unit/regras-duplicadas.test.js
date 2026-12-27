// Regras que existem no site e na API (CLAUDE.md, "Regras duplicadas: mude junto").
// Se um lado mudar sem o outro, estes testes falham.
import { describe, expect, it } from "vitest";
import { endsAt as endsSite } from "@/libs/moments";
import { endsAt as endsApi } from "../../server/src/moments.js";
import { spotifyItem as spotifySite } from "@/libs/spotify";
import { spotifyItem as spotifyApi } from "../../server/src/spotify.js";
import { BOOK_KEYS, SHEET_SYSTEMS, TABLE_RULES } from "@/libs/tableRules";
import { RULE_DEFAULTS } from "../../server/src/rules.js";
import { PALETTES as palSite } from "@/theme/palettes";
import { PALETTES as palApi } from "../../server/src/groups.js";

describe("duração dos efeitos", () => {
  const durations = ["", "Cena", "até o fim da cena", "um descanso", "Até a próxima sessão", "3 sessões", "1 rodada", "Instantâneo", "conflito", "turn", "permanente"];
  for (const kind of ["scene", "rest", "session"]) {
    it(`site e API concordam no momento ${kind}`, () => {
      for (const d of durations) expect(endsSite(d, kind), `"${d}"`).toBe(endsApi(d, kind));
    });
  }
});

describe("link do Spotify", () => {
  it("site e API leem os mesmos links", () => {
    const links = [
      "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
      "https://open.spotify.com/intl-pt/album/1A2GTWGtFfWp7KSQTwWOyo?si=abc",
      "spotify:playlist:37i9dQZF1DXcBWIGoYBM5M",
      "https://open.spotify.com/artist/0OdUWJ0sBjDrqHygGUXeCF",
      "https://exemplo.com/track/123",
      "",
    ];
    for (const l of links) expect(spotifySite(l), l).toEqual(spotifyApi(l));
  });
});

describe("regras opcionais da mesa", () => {
  it("toda regra do site existe na API", () => {
    const keys = TABLE_RULES.flatMap((g) => (g.rules || g.items || []).map((r) => r.key));
    expect(keys.length).toBeGreaterThan(5);
    for (const k of keys) expect(RULE_DEFAULTS, k).toHaveProperty(k);
    for (const k of Object.values(BOOK_KEYS)) expect(RULE_DEFAULTS[k]).toBe(true);
  });
  it("sistemas da ficha ligados por padrão nos dois lados", () => {
    for (const k of SHEET_SYSTEMS) expect(RULE_DEFAULTS[k]).toBe(true);
  });
});

it("paletas: as mesmas ids no site e na API", () => {
  const site = palSite.map((p) => p.id).filter((id) => id !== "custom");
  expect(palApi.filter((id) => id !== "custom")).toEqual(site);
});
