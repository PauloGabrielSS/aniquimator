// Plano B: fichas no formato do Fultimator (https://fultimator.com), o projeto de
// origem. Ele importa um JSON por ficha, confere os campos (validateJson.js de lá) e
// grava no Firestore, que não aceita lista dentro de lista nem documento de 1 MB.
// O que só existe aqui vira anotação ou fica de fora: o backup completo é o .sqlite.

import classList from "../libs/classes";
import { boostSteps } from "../libs/playerDerived";
import { formsOf, phaseCount, phaseNpc } from "../libs/npcPhases";
import { t } from "../translation/translate";

const PLAYER_FIELDS = ["name", "lvl", "info", "attributes", "stats", "statuses", "immunities", "classes", "weapons", "customWeapons", "armor", "shields", "accessories", "notes", "modifiers", "quirk", "affinities"];
const NPC_FIELDS = ["name", "species", "lvl", "rank", "attributes", "affinities", "immunities", "extra", "attacks", "weaponattacks", "spells", "actions", "special", "notes", "raregear", "traits", "description", "imgurl", "armor", "shield", "villain", "phases", "multipart", "sizes", "tags", "language", "companionlvl", "companionpclvl"];
const CONDITIONS = ["slow", "dazed", "enraged", "weak", "shaken", "poisoned"];
const BOOSTS = ["dexUp", "insUp", "migUp", "wlpUp"];
const MODIFIERS = ["hp", "mp", "ip", "def", "mdef", "init", "meleePrec", "rangedPrec", "magicPrec"];
const MAX_DOC = 900 * 1024;

// Classes que o Fultimator não tem: lá, só apareceria a chave em inglês.
const OURS = classList.filter((c) => c.book === "codex" && !["Ace of Cards", "Necromancer"].includes(c.name)).map((c) => c.name);
// O mesmo para as habilidades do playtest.
const PLAYTEST = ["Brave Brawler", "Meteor Slam", "Agile Defender", "Second Slicer", "Spell Buffet", "BraveBrawler_desc", "MeteorSlam_desc", "AgileDefender_desc", "SecondSlicer_desc", "SpellBuffet_desc", "GadgetsBranching_desc", "TheriomorphosisVariant_desc"];

const list = (v) => (Array.isArray(v) ? v : []);
const num = (v, or = 0) => (Number.isFinite(Number(v)) ? Number(v) : or);
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined && o[k] !== null).map((k) => [k, o[k]]));
const flags = (o, keys) => Object.fromEntries(keys.map((k) => [k, !!o?.[k]]));
const size = (v) => new TextEncoder().encode(JSON.stringify(v)).length;

/** O Firestore recusa lista dentro de lista: a de dentro vira objeto com os índices. */
function flat(v, inList = false) {
  if (Array.isArray(v)) {
    const items = v.map((x) => flat(x, true));
    return inList ? { ...items } : items;
  }
  return v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, flat(x)])) : v;
}

/** Sem a imagem embutida, se a ficha passar do limite. Link de imagem fica. */
function fit(data, holder) {
  if (size(data) <= MAX_DOC || !String(holder?.imgurl || "").startsWith("data:")) return false;
  holder.imgurl = "";
  return true;
}

function toClass(c) {
  const ours = OURS.includes(c.name);
  const text = (v) => (ours || PLAYTEST.includes(v) ? t(v || "", null, true) : v);
  return {
    ...c,
    name: ours ? t(c.name, null, true) : c.name,
    isHomebrew: ours || !!c.isHomebrew,
    skills: list(c.skills).map((s) => ({ ...s, skillName: text(s.skillName), description: text(s.description) })),
    spells: list(c.spells),
  };
}

/** O que a ficha de lá não tem, em uma anotação. "" se não houver nada. */
function extras(p) {
  const i = p.info || {};
  const out = [];
  const body = [i.age && `Idade: ${i.age}`, i.height && `Altura: ${i.height}`, i.weight && `Peso: ${i.weight}`].filter(Boolean);
  if (body.length) out.push(body.join(" · "));
  if (p.zeroPower?.name) out.push(`Poder Zero: ${p.zeroPower.name}`);
  const items = list(p.items).filter((x) => x?.name);
  if (items.length) out.push(["Itens:", ...items.map((x) => `- ${num(x.quantity, 1)}x ${x.name}${x.description ? `: ${x.description}` : ""}`)].join("\n"));
  return out.join("\n\n");
}

/** { data, trimmed }: `trimmed` quando a imagem precisou sair. */
export function toFultimatorPlayer(p) {
  const info = p.info || {};
  const note = extras(p);
  const stat = (k) => ({ ...p.stats?.[k], max: num(p.stats?.[k]?.max), current: num(p.stats?.[k]?.current) });
  const data = flat({
    ...pick(p, PLAYER_FIELDS),
    name: p.name || "-",
    lvl: num(p.lvl, 5),
    info: {
      ...pick(info, ["theme", "origin", "identity", "description", "imgurl"]),
      ...Object.fromEntries(["pronouns", "identity", "theme", "origin", "description", "imgurl"].map((k) => [k, info[k] || ""])),
      bonds: list(info.bonds),
      fabulapoints: num(info.fabulapoints),
      exp: num(info.exp),
      zenit: num(info.zenit),
    },
    attributes: Object.fromEntries(["dexterity", "insight", "might", "willpower"].map((k) => [k, num(p.attributes?.[k], 8)])),
    stats: { hp: stat("hp"), mp: stat("mp"), ip: stat("ip") },
    // Lá o aumento de atributo é só ligado ou desligado (um passo).
    statuses: { ...flags(p.statuses, CONDITIONS), ...Object.fromEntries(BOOSTS.map((k) => [k, boostSteps(p.statuses?.[k]) > 0])) },
    immunities: flags(p.immunities, CONDITIONS),
    modifiers: Object.fromEntries(MODIFIERS.map((k) => [k, num(p.modifiers?.[k])])),
    classes: list(p.classes).map(toClass),
    weapons: list(p.weapons),
    armor: list(p.armor),
    notes: [...list(p.notes), ...(note ? [{ name: "Do Aniquimator", description: note, clocks: [] }] : [])],
    dataType: "pc",
  });
  return { data, trimmed: fit(data, data.info) };
}

/** Uma ficha por fase, porque lá o NPC é uma criatura só. */
export function toFultimatorNpcs(npc) {
  const total = phaseCount(npc);
  return Array.from({ length: total }, (_, i) => {
    const n = phaseNpc(npc, i);
    const data = flat({
      ...pick(n, NPC_FIELDS),
      name: `${n.name || "-"}${formsOf(npc).length ? ` (fase ${i + 1})` : ""}`,
      lvl: num(n.lvl, 5),
      species: n.species || "Beast",
      attributes: Object.fromEntries(["dexterity", "insight", "might", "will"].map((k) => [k, num(n.attributes?.[k] ?? (k === "will" ? n.attributes?.willpower : undefined), 8)])),
      attacks: list(n.attacks),
      affinities: n.affinities && !Array.isArray(n.affinities) ? n.affinities : {},
      dataType: "npc",
    });
    return { data, trimmed: fit(data, data) };
  });
}

const README = `Suas fichas do Aniquimator no formato do Fultimator.

Use se o Aniquimator estiver fora do ar:
1. Extraia este .zip.
2. Entre em https://fultimator.com com a sua conta do Google.
   Se ele tambem estiver fora do ar: https://fultimator-backup.web.app
3. Personagens: abra a galeria de personagens e importe cada arquivo da pasta "personagens".
4. NPCs: abra a galeria de NPCs e importe cada arquivo da pasta "npcs".

O que muda la:
- Grupos, chat, lojas, combates e companheiros nao vao.
- Itens, idade, altura, peso e Poder Zero viram a anotacao "Do Aniquimator".
- Classes que so existem aqui vao como classe propria, com o texto em portugues.
- NPC com varias fases vira uma ficha para cada fase.

Este arquivo nao serve para restaurar o Aniquimator. Para isso, use o backup .sqlite.
`;

/** Monta o .zip a partir dos documentos da pessoa ([{ collection, id, data }]). */
export async function buildFultimatorZip(docs) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const used = {};
  const out = { players: 0, npcs: 0, trimmed: [], failed: [] };
  const add = (folder, { data, trimmed }) => {
    const base = `${folder}/${data.name.replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 80) || "sem nome"}`;
    used[base.toLowerCase()] = (used[base.toLowerCase()] || 0) + 1; // nomes iguais não se sobrescrevem
    const n = used[base.toLowerCase()];
    zip.file(`${base}${n > 1 ? ` ${n}` : ""}.json`, JSON.stringify(data, null, 2));
    if (trimmed) out.trimmed.push(data.name);
  };
  for (const d of docs) {
    // Uma ficha com defeito não impede as outras de sair.
    try {
      if (d.collection === "player-personal") {
        add("personagens", toFultimatorPlayer(d.data));
        out.players++;
      } else if (d.collection === "npc-personal") {
        toFultimatorNpcs(d.data).forEach((x) => add("npcs", x));
        out.npcs++;
      }
    } catch {
      out.failed.push(d.data?.name || "Sem nome");
    }
  }
  zip.file("LEIA-ME.txt", README);
  return { ...out, bytes: await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" }) };
}
