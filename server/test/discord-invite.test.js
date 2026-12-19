import test from "node:test";
import assert from "node:assert/strict";
import { inviteCode, readInvite } from "../src/discord-invite.js";

const reply = (status, body) => async () => ({ ok: status === 200, status, json: async () => body });

test("só aceita convite do Discord", () => {
  for (const v of ["https://discord.gg/abc123", "discord.gg/abc123", "https://discord.com/invite/abc123?event=1", " https://www.discordapp.com/invite/abc123/ "]) assert.equal(inviteCode(v), "abc123", v);
  for (const v of ["", "abc123", "https://discord.gg.golpe.com/abc", "https://golpe.com/discord.gg/abc", "javascript:alert(1)//discord.gg/abc", "https://discord.com/api/webhooks/1/x"]) assert.equal(inviteCode(v), null, v);
});

test("guarda nome, ícone e validade, e recusa convite vencido ou de conversa", async () => {
  const guild = { id: "123456789", icon: "a_0123456789abcdef", name: "Mesa" };
  assert.deepEqual(await readInvite("discord.gg/oi", reply(200, { guild, expires_at: "2026-12-25T00:00:00Z" })), {
    code: "oi", name: "Mesa", icon: "https://cdn.discordapp.com/icons/123456789/a_0123456789abcdef.png?size=128", expiresAt: Date.parse("2026-12-25T00:00:00Z"),
  });
  assert.equal((await readInvite("discord.gg/oi", reply(200, { guild: { ...guild, icon: "../x" } }))).icon, undefined);
  await assert.rejects(readInvite("discord.gg/oi", reply(404, {})), /venceu/);
  await assert.rejects(readInvite("discord.gg/oi", reply(200, { channel: {} })), /servidor/);
});

test("sem resposta do Discord, guarda só o código", async () => {
  assert.deepEqual(await readInvite("discord.gg/oi", async () => { throw new Error("rede"); }), { code: "oi" });
  assert.deepEqual(await readInvite("discord.gg/oi", reply(429, {})), { code: "oi" });
});
