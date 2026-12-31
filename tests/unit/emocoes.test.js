import { expect, it } from "vitest";
import { moodOf } from "../../src/libs/moods";

it("emoção pronta sai com (a), inclusive a que já estava salva; a escrita à mão fica igual", () => {
  expect(moodOf({ emoji: "😰", label: "Ansioso" }).label).toBe("Ansioso(a)");
  expect(moodOf({ e: "😰", l: "Ansioso(a)" }).label).toBe("Ansioso(a)");
  expect(moodOf({ emoji: "😄", label: "Feliz" }).label).toBe("Feliz");
  expect(moodOf({ emoji: "💭", label: "Com saudade" }).label).toBe("Com saudade");
});
