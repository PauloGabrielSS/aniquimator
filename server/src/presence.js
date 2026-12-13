// Presença em memória: online (com a página aberta e em uso), ausente (aba
// em segundo plano ou parada há alguns minutos) e offline (sem sinal).
// Nada disso vai para o banco, então consultar a presença é barato.

const TTL = 100 * 1000; // sem batida por esse tempo = offline

export function createPresence() {
  const map = new Map(); // uid -> { state, at }
  return {
    beat(uid, state) {
      if (state === "offline") map.delete(uid);
      else map.set(uid, { state: state === "away" ? "away" : "online", at: Date.now() });
    },
    status(uid) {
      const p = map.get(uid);
      if (!p || Date.now() - p.at > TTL) return "offline";
      return p.state;
    },
  };
}
