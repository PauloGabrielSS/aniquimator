// Explicação completa de cada status, para o painel que abre ao clicar no ícone.
// Cada ícone leva `raw` = { type, data }; aqui vira título, linhas e texto.
import { BOOSTS, CONDITIONS, derivePlayer } from "./playerDerived";
import { SELF_KIND } from "./selfEffects";
import { damageType } from "./damageTypes";
import { boostSummary } from "./effectBoosts";

const ATTR_NAME = { DES: "Destreza", AST: "Astúcia", VIG: "Vigor", VON: "Vontade" };
const ATTR_USES = {
  DES: "Defesa sem armadura marcial e testes com Destreza",
  AST: "Defesa Mágica e testes com Astúcia",
  VIG: "testes com Vigor (os PV máximos não mudam)",
  VON: "testes com Vontade (os PM máximos não mudam)",
};
const AFFINITY = {
  vu: { name: "Vulnerável", text: "Você sofre o dobro do dano deste tipo.", ex: "sofre 20" },
  rs: { name: "Resistente", text: "Você sofre metade do dano deste tipo.", ex: "sofre 5" },
  im: { name: "Imune", text: "Você não sofre dano deste tipo.", ex: "sofre 0" },
  ab: { name: "Absorve", text: "Em vez de sofrer dano deste tipo, você recupera a mesma quantidade em PV.", ex: "recupera 10 PV" },
};

const when = (ms) => (ms ? new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");

/** Linhas "Destreza: d10 → d8" com tudo o que mexe no atributo agora. */
function attrRows(shorts, player) {
  if (!player?.attributes) return shorts.map((s) => [ATTR_NAME[s], `afeta ${ATTR_USES[s]}`]);
  const { attrs } = derivePlayer(player);
  return shorts.flatMap((s) => {
    const a = attrs[s];
    return [
      [ATTR_NAME[s], `d${a.base} → d${a.current} agora${a.parts.length > 1 ? ` (${a.parts.join("; ")})` : ""}`],
      ["Afeta", ATTR_USES[s]],
    ];
  });
}

/** { kind, rows: [[rótulo, valor]], text, end } */
export function statusInfo(raw, player) {
  const { type, data = {} } = raw || {};
  if (type === "arcanum") {
    const parts = [
      data.mergeDesc && `**Fundir:** ${data.mergeDesc}`,
      data.pulseDesc && `**Pulsar:** ${data.pulseDesc}`,
      data.dismissDesc && `**Dispensar:** ${data.dismissDesc}`,
    ].filter(Boolean);
    return {
      kind: "Arcano fundido",
      rows: [["Domínios", data.domain], ["Pontos de Arcano", data.points != null ? String(data.points) : ""]],
      text: parts.join("\n\n"),
      end: "Acaba quando você o dispensa (no card do Arcano) ou quando a cena termina.",
    };
  }
  if (type === "crisis") {
    const hp = player?.stats?.hp || {};
    const limit = Math.floor((hp.max || 0) / 2);
    return {
      kind: "Estado",
      rows: [["PV agora", `${hp.current ?? "?"} de ${hp.max ?? "?"}`], ["Valor de crise", `${limit} PV`]],
      text: "Você está com metade dos PV ou menos. Alguns poderes, feitiços e itens mudam ou só funcionam em crise.",
      end: `Acaba quando seus PV passam de ${limit}.`,
    };
  }
  if (type === "condition") {
    const c = CONDITIONS.find((x) => x.key === data.key) || data;
    return {
      kind: "Condição",
      rows: attrRows(c.attrs || [], player),
      text: `${c.effect} O dado nunca fica menor que d6, e condições diferentes no mesmo atributo se somam.`,
      end: "Acaba ao descansar, ou com feitiços, poções e poderes que curam condições.",
    };
  }
  if (type === "boost") {
    const b = BOOSTS.find((x) => x.key === data.key) || data;
    return {
      kind: data.up ? "Aumento de atributo" : "Diminuição de atributo",
      rows: attrRows([b.attr], player),
      text: data.up ? "O dado do atributo conta como maior, até no máximo d12." : "O dado do atributo conta como menor, até no mínimo d6.",
      end: "Foi marcado à mão na ficha: tire quando o efeito que o causou acabar.",
    };
  }
  if (type === "self") {
    const k = SELF_KIND[data.kind] || SELF_KIND.other;
    return { kind: `${k.label} em si mesmo`, rows: [["Aumenta", data.boost], ["Duração", data.duration], ["Aplicado em", when(data.at)]], text: data.text };
  }
  if (type === "group") {
    return {
      kind: "Efeito recebido da mesa",
      rows: [["Aumenta", boostSummary(data, player)], ["Aplicado por", data.fromName], ["Mesa", data.groupName], ["Duração", data.duration], ["Aplicado em", when(data.createdAt)]],
      text: data.text,
    };
  }
  if (type === "affinity") {
    const a = AFFINITY[data.aff] || {};
    const name = damageType(data.damage)?.label || data.damage;
    return {
      kind: "Afinidade de dano",
      rows: [["Tipo de dano", name], ["Exemplo", `10 de dano de ${String(name).toLowerCase()}: você ${a.ex}`]],
      text: a.text,
      end: "Vale enquanto estiver marcada na aba Estatísticas.",
    };
  }
  return { kind: "Status", rows: [], text: "" };
}
