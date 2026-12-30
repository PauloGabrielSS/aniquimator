import { describe, expect, it } from "vitest";
import { sameBearer } from "../../src/components/player/spells/ActiveSymbols";

describe("quem carrega o símbolo", () => {
  it("a mesma criatura troca de símbolo; homônimos no combate não", () => {
    expect(sameBearer({ target: "Eu" }, { target: "Eu" })).toBe(true);
    expect(sameBearer({ target: "Goblin", targetId: "a" }, { target: "Goblin", targetId: "b" })).toBe(false);
    expect(sameBearer({ target: "Goblin", targetId: "a" }, { target: "goblin" })).toBe(true);
    expect(sameBearer({ target: "Lia" }, { target: "Nox" })).toBe(false);
  });
});
