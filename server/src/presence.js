// Presença em memória: online (com a página aberta e em uso), ausente (aba
// em segundo plano ou parada há alguns minutos) e offline (sem sinal).
// Nada disso vai para o banco, então consultar a presença é barato.

// Sem batida por esse tempo = offline. Abas ocultas batem mais devagar (2 min).
const TTL = { online: 100 * 1000, away: 5 * 60 * 1000 };

export function createPresence() {
  const map = new Map(); // uid -> { state, at }
  return {
    beat(uid, state) {
      // Ao sair, guarda a hora: serve para "visto por último".
      map.set(uid, { state: state === "offline" ? "offline" : state === "away" ? "away" : "online", at: Date.now() });
    },
    status(uid) {
      const p = map.get(uid);
      if (!p || p.state === "offline" || Date.now() - p.at > TTL[p.state]) return "offline";
      return p.state;
    },
    /** Última vez que o aparelho deu sinal (desde que a API subiu), ou null. */
    lastAt(uid) {
      return map.get(uid)?.at ?? null;
    },
  };
}
