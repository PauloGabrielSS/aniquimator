import { test } from "node:test";
import assert from "node:assert/strict";
import { poolConfig } from "../src/db-config.js";

test("URL do Neon: tira parâmetros de SSL e liga SSL verificado", () => {
  const c = poolConfig(
    "postgresql://u:p%40ss@ep-cool-1-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
    {}
  );
  assert.equal(c.connectionString, "postgresql://u:p%40ss@ep-cool-1-pooler.sa-east-1.aws.neon.tech/neondb");
  assert.deepEqual(c.ssl, { rejectUnauthorized: true });
});

test("Postgres local sem SSL", () => {
  const c = poolConfig("postgres://u:p@localhost:5432/db", {});
  assert.equal(c.ssl, undefined);
  assert.equal(c.connectionString, "postgres://u:p@localhost:5432/db");
});

test("sslmode=require em outro host liga SSL; PGSSL_INSECURE desliga a verificação", () => {
  assert.deepEqual(poolConfig("postgres://h.example/db?sslmode=require", {}).ssl, { rejectUnauthorized: true });
  assert.deepEqual(poolConfig("postgres://h.example/db?sslmode=require", { PGSSL_INSECURE: "true" }).ssl, { rejectUnauthorized: false });
});
