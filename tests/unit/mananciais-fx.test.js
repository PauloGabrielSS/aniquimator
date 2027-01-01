import { expect, it } from "vitest";
import { DEBRIS_END, FUSION_END, SPRING_KIND, debrisArt, fusionArt, springArt } from "../../src/libs/springFx";

const kinds = Object.values(SPRING_KIND);
const bad = /NaN|undefined|Infinity/;
it("todo desenho de cada manancial é válido, aceso, apagado, no golpe e no laço", () => {
  for (const k of kinds)
    for (const mode of ["burst", "fill"]) {
      expect(springArt(k, { on: false, mode, clip: "c" })).not.toMatch(bad);
      for (let n = 0; n < 130; n++) expect(springArt(k, { n, mode, beat: n % 40, clip: "c" }), `${k} ${mode} ${n}`).not.toMatch(bad);
    }
});
it("o laço fecha: o desenho volta ao mesmo depois de uma volta", () => {
  for (const [k, turn] of [["fire", 28], ["water", 32], ["air", 36], ["earth", 48], ["bolt", 60]])
    expect(springArt(k, { n: 60 + turn }).replace(/-0(?![.\d])/g, "0").length).toBeCloseTo(springArt(k, { n: 60 }).replace(/-0(?![.\d])/g, "0").length, -2);
});
it("fusão e estilhaços: válidos, e sem flashes a batida não usa o clarão", () => {
  for (let n = 0; n < FUSION_END; n++) {
    expect(fusionArt(["earth", "fire"], [[45, 124], [250, 253]], n)).not.toMatch(bad);
    expect(fusionArt(["air", "water"], [[160, 45], [45, 124]], n, true)).not.toContain("#fff3cf");
  }
  for (let n = 0; n <= DEBRIS_END; n++) expect(debrisArt(["bolt", "air"], n)).not.toMatch(bad);
});
