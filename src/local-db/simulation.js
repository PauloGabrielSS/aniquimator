// Modo simulação da ficha: enquanto está ligado, nada sai dela para a mesa.
// Vive só na memória: recarregar a página ou sair da ficha desliga.
let on = false;

export const simulating = () => on;
export const setSimulating = (v) => {
  on = !!v;
};
/** Chamado antes de mandar algo da ficha para a mesa. */
export function blockInSimulation() {
  if (on) throw new Error("Modo simulação: nada é enviado para a mesa.");
}
