// Inicia a API do Aniquimator.
//
// Variáveis de ambiente:
//   DATABASE_URL      conexão do Postgres (o Render preenche sozinho)
//   GOOGLE_CLIENT_ID  ID do cliente OAuth criado no Google Cloud
//   ALLOWED_EMAILS    e-mails do grupo, separados por vírgula
//   SESSION_SECRET    segredo das sessões (o Render gera sozinho)
//   ALLOWED_ORIGIN    endereço do site (opcional; padrão "*")
//   PORT              porta (o Render preenche sozinho)

import http from "node:http";
import pg from "pg";
import { createStore } from "./store.js";
import { createAuth, parseAllowedEmails } from "./auth.js";
import { createApp } from "./app.js";

const {
  DATABASE_URL,
  GOOGLE_CLIENT_ID,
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

// Bancos externos (Neon, Supabase…) exigem SSL; o interno do Render não.
const needsSsl = /sslmode=require/.test(DATABASE_URL) || process.env.PGSSL === "true";
const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  max: 5,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
});

const store = createStore(pool);
await store.migrate();

const auth = createAuth({
  googleClientId: GOOGLE_CLIENT_ID,
  sessionSecret: SESSION_SECRET,
  allowedEmails,
});

const server = http.createServer(createApp({ store, auth, allowedOrigin: ALLOWED_ORIGIN }));
server.listen(Number(PORT), () => {
  console.log(`Aniquimator API ouvindo na porta ${PORT} (${allowedEmails.size} e-mail(s) liberado(s))`);
});

const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
