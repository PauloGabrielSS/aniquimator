// Monta a configuração do "pg" a partir da URL do banco.
//
// O Neon exige SSL e entrega URLs como:
//   postgresql://user:senha@ep-xxx-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
// Os parâmetros de SSL saem da URL e viram configuração explícita, com o
// certificado do servidor verificado.

export function poolConfig(databaseUrl, env = process.env) {
  const url = new URL(databaseUrl);
  const sslmode = url.searchParams.get("sslmode");
  ["sslmode", "channel_binding", "ssl", "sslrootcert"].forEach((k) => url.searchParams.delete(k));

  const isNeon = /\.neon\.tech$/i.test(url.hostname);
  const wantsSsl =
    isNeon || env.PGSSL === "true" || (sslmode && sslmode !== "disable" && sslmode !== "allow" && sslmode !== "prefer");

  return {
    connectionString: url.toString(),
    ssl: wantsSsl ? { rejectUnauthorized: env.PGSSL_INSECURE !== "true" } : undefined,
    // O Neon desliga o banco ocioso; a primeira conexão pode demorar uns segundos.
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 30000,
  };
}
