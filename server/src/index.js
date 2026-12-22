// Inicia a API do Aniquimator.
//
// Variáveis de ambiente:
//   DATABASE_URL      conexão do Postgres (a URL do Neon)
//   NEON_AUTH_URL     endereço do Neon Auth (…neonauth…/neondb/auth)
//   ALLOWED_EMAILS    e-mails liberados, separados por vírgula ("*" = qualquer um)
//   SESSION_SECRET    segredo das sessões (o Render gera sozinho)
//   ALLOWED_ORIGIN    endereço do site (opcional; padrão "*")
//   PORT              porta (o Render preenche sozinho)

import http from "node:http";
import pg from "pg";
import { createStore, SQL as DOCS_SQL } from "./store.js";
import { createGroupStore } from "./groups.js";
import { createAuth, parseAllowedEmails } from "./auth.js";
import { createApp } from "./app.js";
import { poolConfig } from "./db-config.js";
import { createChat } from "./chat.js";
import { createOffers } from "./offers.js";
import { createHistory } from "./history.js";
import { createClasses } from "./classes.js";
import { createJournal } from "./journal.js";
import { createTables } from "./table.js";
import { createSeen } from "./seen.js";
import { createShares } from "./shares.js";

const {
  DATABASE_URL,
  NEON_AUTH_URL,
  ALLOWED_EMAILS,
  SESSION_SECRET,
  ALLOWED_ORIGIN = "*",
  PORT = 10000,
} = process.env;

if (!DATABASE_URL) {
  console.error("DATABASE_URL não definida.");
  process.exit(1);
}

const allowedEmails = parseAllowedEmails(ALLOWED_EMAILS);
if (!allowedEmails.size) {
  console.warn("ALLOWED_EMAILS está vazia: ninguém conseguirá entrar até você preencher.");
}

const pool = new pg.Pool({ ...poolConfig(DATABASE_URL), max: 5 });
// O Neon encerra conexões paradas; sem isto, o erro derrubaria a API.
pool.on("error", (err) => console.warn("Conexão com o banco encerrada:", err.message));

const store = createStore(pool);
await store.migrate();
const offers = createOffers(pool);
await offers.ensureSchema();
const history = createHistory(pool);
await history.ensureSchema();
const journal = createJournal(pool);
await journal.ensureSchema();
const classes = createClasses(pool);
await classes.ensureSchema();
const tables = createTables(pool);
await tables.ensureSchema();
const shares = createShares(pool);
await shares.ensureSchema();
const seen = createSeen(pool);
// Cada consulta pega uma conexão do pool: é o sinal de que o banco está acordado.
pool.on("acquire", () => seen.dbInUse());
const groups = createGroupStore(pool, DOCS_SQL, seen);

const auth = createAuth({
  neonAuthUrl: NEON_AUTH_URL,
  sessionSecret: SESSION_SECRET,
  allowedEmails,
});

const server = http.createServer(createApp({ store, groups, chat: createChat(pool), offers, history, journal, classes, tables, shares, auth, allowedOrigin: ALLOWED_ORIGIN }));
server.listen(Number(PORT), () => {
  const who = allowedEmails.has("*") ? "qualquer e-mail confirmado" : `${allowedEmails.size} e-mail(s) liberado(s)`;
  console.log(`Aniquimator API ouvindo na porta ${PORT} (${who})`);
});

const shutdown = async () => {
  await seen.flush().catch((e) => console.warn("Visto por último:", e.message));
  server.close(() => pool.end().then(() => process.exit(0)));
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
