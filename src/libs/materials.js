// Gerador de materiais, na linha do Atlas: Fantasia Natural (p. 78-81), com
// listas próprias. "~f" marca nomes femininos, para o adjetivo concordar.
const L = (s) => s.split(",").map((x) => x.trim());

export const MATERIAL_SOURCES = {
  arthropod: { name: "Artrópode", nouns: L("Ferrão,Pinça~f,Carapaça~f,Antena~f,Seda~f,Casulo,Asa~f,Mandíbula~f,Olho,Pata~f") },
  mammal: { name: "Mamífero", nouns: L("Pelagem~f,Presa~f,Garra~f,Galhada~f,Couro,Cauda~f,Osso,Casco,Juba~f,Tendão") },
  mollusk: { name: "Molusco", nouns: L("Concha~f,Tentáculo,Pérola~f,Tinta~f,Muco,Ventosa~f,Bico,Membrana~f") },
  bird: { name: "Pássaro", nouns: L("Pluma~f,Bico,Garra~f,Ovo,Crista~f,Asa~f,Osso oco,Ninho") },
  fish: { name: "Peixe", nouns: L("Escama~f,Barbatana~f,Espinha~f,Dente,Ova~f,Guelra~f,Óleo,Bigode") },
  reptile: { name: "Réptil", nouns: L("Escama~f,Presa~f,Pele~f,Garra~f,Cauda~f,Glândula~f,Chifre,Ovo") },
  fungus: { name: "Fungo", nouns: L("Esporo,Chapéu,Micélio,Trufa~f,Cogumelo,Bolor,Líquen,Lamela~f") },
  ghost: { name: "Incorpóreo", nouns: L("Névoa~f,Cinza~f,Eco,Sombra~f,Essência~f,Sussurro,Centelha~f,Bruma~f") },
  liquid: { name: "Líquido", nouns: L("Óleo,Seiva~f,Resina~f,Orvalho,Lodo,Extrato,Lágrima~f,Néctar") },
  machine: { name: "Artificial", nouns: L("Engrenagem~f,Mola~f,Lente~f,Núcleo,Válvula~f,Corrente~f,Placa~f,Fio,Parafuso,Pistão") },
  plant: { name: "Planta", nouns: L("Raiz~f,Pétala~f,Semente~f,Casca~f,Espinho,Musgo,Folha~f,Fruto,Cipó,Alga~f") },
  mineral: { name: "Mineral", nouns: L("Cristal,Gema~f,Minério,Pedra~f,Sal,Carvão,Areia~f,Geodo,Fragmento,Pepita~f") },
};
export const MATERIAL_TRAITS = {
  water: { name: "Água", adj: L("Abissal,Salgado,Úmido,das Marés,Coralino,Profundo") },
  wind: { name: "Ar", adj: L("Leve,Sibilante,do Vendaval,Oco,Planador,das Nuvens") },
  fire: { name: "Fogo", adj: L("Flamejante,Rubro,Incandescente,Fumegante,do Vulcão,Abrasador~a") },
  ice: { name: "Gelo", adj: L("Glacial,Cristalizado,do Inverno,Gélido,Pálido,Cortante") },
  light: { name: "Luz", adj: L("Radiante,Prateado,da Aurora,Translúcido,Sagrado,Estelar") },
  bolt: { name: "Raio", adj: L("Trovejante,Magnético,Faiscante,da Tempestade,Dourado,Condutor~a") },
  earth: { name: "Terra", adj: L("Fossilizado,Rochoso,Férreo,Ancestral,da Montanha,Arenoso") },
  dark: { name: "Trevas", adj: L("Sombrio,Amaldiçoado,da Meia-noite,Espectral,Retorcido,do Eclipse") },
  poison: { name: "Veneno", adj: L("Tóxico,Corrosivo,Virulento,Violáceo,Pestilento,Ácido") },
  agility: { name: "Agilidade", adj: L("Afiado,Flexível,Fino,Polido,Ligeiro,Escorregadio") },
  power: { name: "Poder", adj: L("Colossal,Serrilhado,Maciço,Brutal,Monstruoso,Furioso") },
  guard: { name: "Proteção", adj: L("Resistente,Blindado,Endurecido,Espesso,Antigo,Inquebrável") },
  heal: { name: "Recuperação", adj: L("Perfumado,Doce,Fresco,Vital,Purificador~a,Morno") },
  sabotage: { name: "Sabotagem", adj: L("Pegajoso,Repugnante,Enferrujado,Perturbador~a,Amargo,Ofuscante") },
  support: { name: "Suporte", adj: L("Encantado,Harmonioso,Luminoso,da Sorte,Nobre,Feérico") },
};
const pick = (l) => l[Math.floor(Math.random() * l.length)];
/** Faz o adjetivo concordar com o nome ("Garra Afiada", "Óleo Purificador"). */
export function agree(noun, adj) {
  const fem = noun.endsWith("~f");
  const n = noun.replace("~f", "");
  let a = adj;
  if (a.endsWith("~a")) a = a.slice(0, -2) + (fem ? "a" : "");
  else if (fem && !/^d[aeo]s? /.test(a) && a.endsWith("o")) a = a.slice(0, -1) + "a";
  return `${n} ${a}`;
}
export const randomMaterial = (source = "any", trait = "any") => {
  const s = MATERIAL_SOURCES[source] || pick(Object.values(MATERIAL_SOURCES));
  const t = MATERIAL_TRAITS[trait] || pick(Object.values(MATERIAL_TRAITS));
  return { name: agree(pick(s.nouns), pick(t.adj)), source: s.name, trait: t.name };
};
/** Valores sugeridos: de 500 a 3.000 z. */
export const MATERIAL_VALUES = [500, 750, 1000, 1500, 2000, 3000];
