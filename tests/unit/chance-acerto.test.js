import { describe, expect, it } from "vitest";
import { hitOdds } from "../../src/libs/hitOdds";

describe("chance de acerto", () => {
  it("conta acerto, crítico e falha crítica", () => {
    const o = hitOdds(6, 6, 0, 10); // 4+6, 5+5, 6+4, 5+6, 6+5, 6+6
    expect(o.hit).toBeCloseTo(6 / 36);
    expect(o.crit).toBeCloseTo(1 / 36);
    expect(o.fumble).toBeCloseTo(1 / 36);
    expect(o.high).toBeCloseTo((6 + 5 + 6 + 6 + 6 + 6) / 6);
  });
  it("dois 1 sempre falham e crítico sempre acerta", () => {
    expect(hitOdds(8, 8, 50, 2).hit).toBeCloseTo(63 / 64);
    expect(hitOdds(8, 8, 0, 99).hit).toBeCloseTo(3 / 64);
  });
});
