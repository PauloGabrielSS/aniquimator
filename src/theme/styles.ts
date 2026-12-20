// Temas visuais (Aparência → Tema). Não mudam as cores: elas vêm da paleta.
// "static": textura parada, em tailwind.css (html[data-style="…"]).
// "animated": cena desenhada atrás da página, em scenes.ts.
export type StyleKind = "static" | "animated";

const list = <T extends { id: string; name: string; hint: string; kind: StyleKind }>(...x: T[]) => x;

export const STYLES = list(
  { id: "default", name: "Padrão", hint: "Limpo, sem textura", kind: "static" },
  { id: "arcano", name: "Arcano", hint: "Colmeia e losangos", kind: "static" },
  { id: "masmorra", name: "Masmorra", hint: "Pedras e tijolos", kind: "static" },
  { id: "celeste", name: "Celeste", hint: "Estrelas e constelações", kind: "static" },
  { id: "draconico", name: "Dracônico", hint: "Escamas sobrepostas", kind: "static" },
  { id: "tapecaria", name: "Tapeçaria", hint: "Losangos costurados", kind: "static" },
  { id: "cartas", name: "Cartas", hint: "Naipes de baralho", kind: "static" },
  { id: "runico", name: "Rúnico", hint: "Runas entalhadas", kind: "static" },
  { id: "mare", name: "Maré", hint: "Ondas do mar", kind: "static" },
  { id: "floresta", name: "Floresta", hint: "Folhas e ramos", kind: "static" },
  { id: "nevasca", name: "Nevasca", hint: "Flocos de neve", kind: "static" },
  { id: "engrenagens", name: "Engrenagens", hint: "Máquinas e latão", kind: "static" },
  { id: "circuito", name: "Circuito", hint: "Trilhas de energia", kind: "static" },
  { id: "cristais", name: "Cristais", hint: "Gemas lapidadas", kind: "static" },
  { id: "brasas", name: "Brasas", hint: "Chamas e fagulhas", kind: "static" },
  { id: "aurora", name: "Aurora", hint: "Véus de luz no céu", kind: "animated" },
  { id: "vagalumes", name: "Vaga-lumes", hint: "Luzes sobre a relva", kind: "animated" },
  { id: "tempestade", name: "Tempestade", hint: "Chuva e clarões suaves", kind: "animated" },
  { id: "cosmos", name: "Cosmos", hint: "Galáxia que gira", kind: "animated" },
  { id: "petalas", name: "Pétalas", hint: "Flores ao vento", kind: "animated" },
  { id: "eter", name: "Éter", hint: "Correntes de energia", kind: "animated" },
  { id: "abissal", name: "Abissal", hint: "Águas-vivas e bolhas", kind: "animated" },
  { id: "circulo", name: "Círculo mágico", hint: "Selos em rotação", kind: "animated" },
  { id: "nevoa", name: "Névoa", hint: "Montanhas encobertas", kind: "animated" },
  { id: "automato", name: "Autômato", hint: "Engrenagens em movimento", kind: "animated" }
);

/** Só o `blotch` fica fora da lista: está desativado, mas o CSS continua no projeto. */
export type ThemeStyle = string;
export const isStyle = (id: unknown): id is ThemeStyle => STYLES.some((s) => s.id === id);
export const styleOf = (id: string) => STYLES.find((s) => s.id === id) || STYLES[0];
