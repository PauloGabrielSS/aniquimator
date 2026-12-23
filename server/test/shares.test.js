import test from "node:test";
import assert from "node:assert/strict";
import { createShares, publicSheet } from "../src/shares.js";

test("ficha pública: tira dono, mesas e anotações", () => {
  const s = publicSheet({ name: "Kaito", uid: "ana", groups: ["g1"], notes: [{ name: "segredo" }], stats: { hp: { max: 40 } } });
  assert.deepEqual(s, { name: "Kaito", stats: { hp: { max: 40 } } });
});

test("link: só o dono cria; desligar some na hora", async () => {
  const rows = { shares: [], docs: [{ id: "c1", owner: "ana", data: { name: "Kaito", uid: "ana" } }] };
  const pool = {
    async query(sql, p) {
      if (sql.startsWith("SELECT 1 FROM docs")) return { rows: rows.docs.filter((d) => d.id === p[0] && d.owner === p[1]) };
      if (sql.startsWith("INSERT")) {
        if (!rows.shares.some((s) => s.char === p[1])) rows.shares.push({ token: p[0], char: p[1], owner: p[2] });
        return { rows: [] };
      }
      if (sql.startsWith("SELECT token")) return { rows: rows.shares.filter((s) => s.char === p[0] && s.owner === p[1]) };
      if (sql.startsWith("DELETE")) {
        const gone = rows.shares.filter((s) => s.char === p[0] && s.owner === p[1]);
        rows.shares = rows.shares.filter((s) => !gone.includes(s));
        return { rows: gone };
      }
      if (sql.startsWith("SELECT d.data")) {
        const s = rows.shares.find((x) => x.token === p[0]);
        const d = s && rows.docs.find((x) => x.id === s.char && x.owner === s.owner);
        return { rows: d ? [{ data: d.data }] : [] };
      }
      return { rows: [] };
    },
  };
  const shares = createShares(pool);
  assert.equal(await shares.create("c1", "bia"), null);
  const t = await shares.create("c1", "ana");
  assert.match(t, /^[A-Za-z0-9_-]{24}$/);
  assert.equal(await shares.create("c1", "ana"), t); // o mesmo link
  assert.deepEqual(await shares.read(t), { name: "Kaito" });
  assert.equal(await shares.read("curto"), null);
  await shares.revoke("c1", "ana");
  assert.equal(await shares.read(t), null);
});

test("link de espectador: mesa do link sai da memória; desligar some na hora", async () => {
  const rows = [];
  let reads = 0;
  const pool = {
    async query(sql, p) {
      if (sql.startsWith("INSERT INTO group_watch")) {
        if (!rows.some((r) => r.gid === p[1])) rows.push({ token: p[0], gid: p[1] });
        return { rows: [] };
      }
      if (sql.startsWith("SELECT token FROM group_watch")) return { rows: rows.filter((r) => r.gid === p[0]) };
      if (sql.startsWith("SELECT group_id")) return reads++, { rows: rows.filter((r) => r.token === p[0]).map((r) => ({ group_id: r.gid })) };
      if (sql.startsWith("DELETE FROM group_watch")) {
        const gone = rows.filter((r) => r.gid === p[0]);
        rows.splice(0, rows.length, ...rows.filter((r) => r.gid !== p[0]));
        return { rows: gone };
      }
      return { rows: [] };
    },
  };
  const shares = createShares(pool);
  const t = await shares.watchCreate("g1");
  assert.equal(await shares.watchCreate("g1"), t);
  assert.equal(await shares.watchGroup(t), "g1");
  assert.equal(await shares.watchGroup(t), "g1");
  assert.equal(reads, 1);
  await shares.watchRevoke("g1");
  assert.equal(await shares.watchGroup(t), null);
  assert.equal(reads, 1);
});
