// Dados de pior caso para testar a interface (break-ui).
//
// Grava duas fichas no banco LOCAL de desenvolvimento, direto na tabela `docs`
// (a mesma entrada que a API usa), para ver o que quebra com dados reais e extremos:
//   pior-caso-a: nome de 47 letras com acento e hífen, identidade e origem no limite
//                de 50 (uma sem espaços), 9999 anos, PV/PM 999, 9.999.999 zênites,
//                99 Fabula, as 6 condições, emoção comprida, laço de 52 letras e "Jo",
//                contadores com nome comprido e com máximo 1.
//   pior-caso-b: "Jo", sem imagem, sem classes, nível 1, PV 0 (caído).
//
// Uso (dentro de server/, com o Postgres local de pé):
//   DATABASE_URL=postgres://... node scripts/pior-caso.js --dono <uid> [--grupo <id do grupo>]
//   DATABASE_URL=postgres://... node scripts/pior-caso.js --apagar
//
// Com --grupo, as fichas entram na mesa (campo `groups`) e aparecem no roster e no combate.
// Recusa endereços do Neon: nunca rode contra o banco de produção.
import pg from "pg";
import { newPlayer } from "../../src/libs/newPlayer.js";

const args = process.argv.slice(2);
const opt = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Defina DATABASE_URL (Postgres local).");
  process.exit(1);
}
if (/neon\.tech|render\.com/i.test(url) && !args.includes("--sei-que-e-producao")) {
  console.error("Este endereço parece de produção (Neon/Render). Use só no banco local.");
  process.exit(1);
}

const IDS = ["pior-caso-a", "pior-caso-b"];
const pool = new pg.Pool({ connectionString: url });

async function apagar() {
  const r = await pool.query("UPDATE docs SET deleted = true, updated_at = $2, seq = nextval('docs_seq') WHERE collection = 'player-personal' AND id = ANY($1)", [IDS, Date.now()]);
  console.log(`${r.rowCount} ficha(s) de pior caso apagada(s).`);
}

function fichas(uid, grupo) {
  const groups = grupo ? [grupo] : [];
  const a = newPlayer({ uid, name: "Aleksandra Wiśniewska-Kowalczyk de Montebranco" });
  Object.assign(a, {
    id: IDS[0],
    groups,
    lvl: 50,
    mood: { emoji: "😵‍💫", label: "Completamente sobrecarregada" },
    statuses: { ...a.statuses, slow: true, dazed: true, weak: true, shaken: true, enraged: true, poisoned: true },
    customCounters: [
      { id: "pc1", name: "Pontos de Ressonância Arcana do Crepúsculo", max: 20 },
      { id: "pc2", name: "Fé", max: 1 },
    ],
    counters: { pc1: 1, pc2: 1 },
  });
  Object.assign(a.info, {
    identity: "Ex-cavaleira da Ordem do Crepúsculo Eterno de Tir",
    theme: "Redenção",
    origin: "Vale-das-Brumas-Sobre-Altária-do-Norte-Antigo",
    age: "9999",
    height: "2,10m",
    weight: "1.200kg",
    zenit: 9999999,
    fabulapoints: 99,
    exp: 999,
    bonds: [
      { name: "Lorde Bartholomew Fitzgerald-Montgomery III, o Sábio", admiration: true, loyality: true, affection: true, inferiority: true, mistrust: true, hatred: true },
      { name: "Jo", affection: true },
    ],
  });
  for (const k of ["hp", "mp"]) a.stats[k] = { ...a.stats[k], max: 999, current: 999 };
  a.stats.ip = { ...a.stats.ip, max: 99, current: 99 };

  const b = newPlayer({ uid, name: "Jo" });
  Object.assign(b, { id: IDS[1], groups, lvl: 1, classes: [] });
  b.stats.hp = { ...b.stats.hp, max: 45, current: 0 };
  b.stats.mp = { ...b.stats.mp, max: 45, current: 0 };
  b.stats.ip = { ...b.stats.ip, max: 6, current: 0 };
  return [a, b];
}

async function gravar(uid, grupo) {
  const now = Date.now();
  for (const f of fichas(uid, grupo)) {
    await pool.query(
      `INSERT INTO docs (collection, id, owner_uid, data, deleted, created_at, updated_at)
       VALUES ('player-personal', $1, $2, $3, false, $4, $4)
       ON CONFLICT (collection, id) DO UPDATE SET owner_uid = $2, data = $3, deleted = false, updated_at = $4, seq = nextval('docs_seq')`,
      [f.id, uid, f, now]
    );
    console.log(`Gravada: player-personal/${f.id} (${f.name})`);
  }
  console.log("Abra /#/pc-gallery/pior-caso-a e /#/pc-gallery/pior-caso-b. Confira em 320, 360 e 390 px, no PC e com Texto: Bem maior.");
}

try {
  if (args.includes("--apagar")) await apagar();
  else {
    const uid = opt("--dono");
    if (!uid) throw new Error("Informe --dono <uid> (o dono das fichas).");
    await gravar(uid, opt("--grupo"));
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
