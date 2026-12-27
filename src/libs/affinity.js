// Afinidades a tipos de dano (VU, RS, IM, AB): rótulo, nome, efeito e cor.
export const AFFINITY = {
  vu: { label: "VU", name: "Vulnerável", effect: "sofre o dobro do dano", tone: "text-rose-700 dark:text-rose-400 bg-rose-500/10" },
  rs: { label: "RS", name: "Resistente", effect: "sofre metade do dano", tone: "text-sky-700 dark:text-sky-300 bg-sky-500/10" },
  im: { label: "IM", name: "Imune", effect: "não sofre dano", tone: "text-violet-700 dark:text-violet-300 bg-violet-500/10" },
  ab: { label: "AB", name: "Absorve", effect: "recupera PV em vez de sofrer dano", tone: "text-emerald-800 dark:text-emerald-300 bg-emerald-500/10" },
};
