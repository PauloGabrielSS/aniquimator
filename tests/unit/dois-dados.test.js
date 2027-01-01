import { expect, it } from "vitest";
import { cycleAttr } from "../../src/components/player/playerSheet/AttributeRoller";

it("um teste nunca passa de dois dados", () => {
  const clicks = (...list) => list.reduce(cycleAttr, []);
  expect(clicks("DES")).toEqual(["DES"]);
  expect(clicks("DES", "DES")).toEqual(["DES", "DES"]);
  expect(clicks("DES", "DES", "DES")).toEqual([]);
  expect(clicks("DES", "AST")).toEqual(["DES", "AST"]);
  expect(clicks("DES", "DES", "AST")).toEqual(["DES", "AST"]);
  expect(clicks("DES", "AST", "VIG")).toEqual(["DES", "VIG"]);
  expect(clicks("DES", "AST", "AST")).toEqual(["DES"]);
});
