// Temas visuais (Aparência → Tema). Não mudam as cores: elas vêm da paleta.
// "static": textura parada, em tailwind.css (html[data-style="…"]).
// "animated": cena desenhada atrás da página, em scenes.ts. `play` conta como mexer com ela.
export type StyleKind = "static" | "animated";

const list = <T extends { id: string; name: string; hint: string; kind: StyleKind; play?: string }>(...x: T[]) => x;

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
  { id: "aurora", name: "Aurora", hint: "Véus de luz no céu", kind: "animated", play: "Mova o ponteiro para avivar os véus; clique para mandar uma onda de luz." },
  { id: "vagalumes", name: "Vaga-lumes", hint: "Luzes sobre a relva", kind: "animated", play: "Eles seguem o ponteiro, e um clique solta mais alguns." },
  { id: "tempestade", name: "Tempestade", hint: "Chuva e clarões suaves", kind: "animated", play: "Clique para chamar um raio; role a página para inclinar a chuva." },
  { id: "cosmos", name: "Cosmos", hint: "Galáxia que gira", kind: "animated", play: "Role a página para girar a galáxia; clique para lançar uma estrela." },
  { id: "petalas", name: "Pétalas", hint: "Flores ao vento", kind: "animated", play: "O ponteiro sopra as pétalas, e um clique abre uma flor." },
  { id: "eter", name: "Éter", hint: "Correntes de energia", kind: "animated", play: "As correntes se abrem no ponteiro e vibram com o clique." },
  { id: "abissal", name: "Abissal", hint: "Águas-vivas e bolhas", kind: "animated", play: "As águas-vivas se afastam de leve do ponteiro, e um clique solta bolhas." },
  { id: "circulo", name: "Círculo mágico", hint: "Selos em rotação", kind: "animated", play: "Clique para conjurar um selo; role a página para girar os outros." },
  { id: "nevoa", name: "Névoa", hint: "Montanhas encobertas", kind: "animated", play: "O ponteiro leva uma lanterna e abre a névoa; role para separar as montanhas." },
  { id: "automato", name: "Autômato", hint: "Engrenagens em movimento", kind: "animated", play: "Role a página para mover a máquina; clique para soltar faíscas." },
  { id: "lanternas", name: "Lanternas", hint: "Festival no céu", kind: "animated", play: "Clique para acender e soltar uma lanterna." },
  { id: "dados", name: "Dados", hint: "Do d4 ao d20 flutuando", kind: "animated", play: "Clique perto dos dados para rolar; role a página para girar." },
  { id: "dragao", name: "Dragão", hint: "Serpente entre as nuvens", kind: "animated", play: "O dragão maior vem atrás do ponteiro; clique para acender uma pérola e as escamas dele." },
  { id: "forja", name: "Forja", hint: "Lava, rochas e brasas", kind: "animated", play: "O ponteiro abana as brasas; clique para espirrar lava e agitar o lago." },
  { id: "grimorios", name: "Grimórios", hint: "Livros que batem asas", kind: "animated", play: "Os livros se assustam com o ponteiro e as letras se acendem; clique para soltar páginas." }
);

/** Só o `blotch` fica fora da lista: está desativado, mas o CSS continua no projeto. */
export type ThemeStyle = string;
export const isStyle = (id: unknown): id is ThemeStyle => STYLES.some((s) => s.id === id);
export const styleOf = (id: string) => STYLES.find((s) => s.id === id) || STYLES[0];
