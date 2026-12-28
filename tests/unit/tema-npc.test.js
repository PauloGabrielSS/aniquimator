import { describe, expect, it } from "vitest";
import { npcTheme, withTheme } from "../../src/libs/npcTheme";
import { addPhase, phaseNpc, writePhase } from "../../src/libs/npcPhases";

const video = "https://youtu.be/dQw4w9WgXcQ";
const album = "https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy";

describe("música tema do NPC", () => {
  it("guarda uma só, do YouTube ou do Spotify", () => {
    const a = withTheme({ name: "Rei" }, video);
    expect(npcTheme(a)).toEqual({ provider: "youtube", type: "video", id: "dQw4w9WgXcQ" });
    const b = withTheme(a, album);
    expect(b.youtube).toBeUndefined();
    expect(npcTheme(b)).toEqual({ type: "album", id: "4aawyAB9vmqN3uQ7FjRGTy" });
    expect(withTheme(b, "")).toEqual({ name: "Rei" });
    expect(() => withTheme({}, "https://exemplo.com/x")).toThrow(/YouTube ou do Spotify/);
    expect(npcTheme({ youtube: { type: "video", id: '"><script>' } })).toBeNull();
  });
  it("aceita música solta", () => {
    expect(npcTheme(withTheme({}, "https://open.spotify.com/intl-pt/track/4uLU6hMCjMI75M1A2tKUQC?si=x"))).toEqual({ type: "track", id: "4uLU6hMCjMI75M1A2tKUQC" });
    const list = "PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG";
    for (const u of [`https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=${list}&index=2`, `https://www.youtube.com/watch?list=${list}&v=dQw4w9WgXcQ`, `https://youtu.be/dQw4w9WgXcQ?list=${list}`, "https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=RDAMVMdQw4w9WgXcQ"]) expect(npcTheme(withTheme({}, u)).type, u).toBe("video");
    expect(npcTheme(withTheme({}, `https://www.youtube.com/playlist?list=${list}`)).type).toBe("playlist");
  });
  it("cada fase tem a sua", () => {
    const two = addPhase(withTheme({ name: "Rei" }, video));
    const changed = writePhase(two, 1, withTheme(phaseNpc(two, 1), album));
    expect(npcTheme(phaseNpc(changed, 0)).id).toBe("dQw4w9WgXcQ");
    expect(npcTheme(phaseNpc(changed, 1)).id).toBe("4aawyAB9vmqN3uQ7FjRGTy");
    const none = writePhase(changed, 1, withTheme(phaseNpc(changed, 1), ""));
    expect(npcTheme(phaseNpc(none, 1))).toBeNull();
    expect(npcTheme(phaseNpc(none, 0)).id).toBe("dQw4w9WgXcQ");
  });
});
