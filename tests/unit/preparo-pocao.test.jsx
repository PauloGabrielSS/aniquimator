import { describe, expect, it } from "vitest";
import { potionAims } from "../../src/components/player/spells/SpellTinkererAlchemy";

describe("alvos da poção pelo texto da tabela", () => {
  it("separa aliado, inimigo e todos", () => {
    expect(potionAims("**Você ou um aliado** que você possa ver na cena")).toEqual({ foe: false, many: false });
    expect(potionAims("**Um inimigo** que você possa ver na cena")).toEqual({ foe: true, many: false });
    expect(potionAims("Você e **todos os aliados** na cena")).toEqual({ foe: false, many: true });
    expect(potionAims("**Todos os inimigos** na cena")).toEqual({ foe: true, many: true });
  });
});
