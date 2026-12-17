// Itens raros prontos dos livros de Fabula Ultima (edição brasileira).
// Os efeitos são RESUMOS escritos para o Aniquimator; veja o livro e a página
// de cada item para a regra completa.
//
// Cada linha: nome (* = marcial) | custo | atributos | dano | tipo | mãos e
// alcance | bônus automáticos | efeito. Atalhos de efeito: ver FX.
//   atributos: D, A, V, W (Vontade); "+" no fim = +1 de precisão
//   tipo: p físico, w ar, b raio, d trevas, e terra, f fogo, i gelo, l luz, v veneno
//   bônus: d DEF, m DEF M, p precisão, g magia, M dano corpo a corpo, R à distância

const ATT = { D: "dexterity", A: "insight", V: "might", W: "will" };
const TYPE = { p: "physical", w: "wind", b: "bolt", d: "dark", e: "earth", f: "fire", i: "ice", l: "light", v: "poison" };
const MOD = { d: "defModifier", m: "mDefModifier", p: "precModifier", g: "magicModifier", M: "damageMeleeModifier", R: "damageRangedModifier" };

export const RARE_BOOKS = { core: "Livro Básico", high: "Alta Fantasia", natural: "Fantasia Natural", techno: "Techno Fantasia" };
export const RARE_KINDS = { weapon: "Armas", armor: "Armaduras", shield: "Escudos", accessory: "Acessórios", module: "Módulos do Piloto" };

const FX = {
  im: (x) => `Você é imune à condição **${x}**.`,
  rs: (x) => `Você é **Resistente** a dano de ${x}.`,
  xi: (x) => `Você é **Imune** a dano de ${x}.`,
  on: (x) => `Cada alvo atingido por ataques com esta arma fica **${x}**.`,
  vs: (x) => `**+5 de dano** contra ${x}.`,
  ig: () => "O dano desta arma ignora **Resistências**.",
  mg: () => "Esta arma ataca a **Defesa Mágica**.",
  mt: (x) => `Ataques com esta arma têm **multi (${x})**.`,
  df: () => "Sua **Defesa** aumenta em +1.",
  dm: () => "Sua **Defesa e Defesa Mágica** aumentam em +1.",
  all: () => "Você é **imune a todas as condições**.",
  solo: (x) => `${x} Um veículo com este módulo ativo não pode ter outro módulo de arma ativo.`,
};
const fx = (s) => {
  const m = /^@(\w+)(?::(.*))?$/.exec(s || "");
  return m && FX[m[1]] ? FX[m[1]](m[2]) : s || "";
};
const mods = (s) => Object.fromEntries((s || "").split(" ").filter(Boolean).map((x) => [MOD[x[0]], Number(x.slice(1))]));

const W = (book, page, category, rows) => rows.trim().split("\n").map((r) => {
  const [n, cost, at, dmg, ty, hr, md, ef] = r.split("|").map((x) => x.trim());
  const cat = /^\[(\w+)\]/.exec(n);
  return { kind: "weapon", book, page: Number(hr.slice(2)) || page, category: cat ? cat[1] : category, name: n.replace(/^\[\w+\]/, "").replace("*", ""), martial: n.endsWith("*"), cost: +cost, att1: ATT[at[0]], att2: ATT[at[1]], prec: at.endsWith("+") ? 1 : 0, damage: +dmg, type: TYPE[ty], hands: +hr[0], melee: hr[1] === "m", mods: mods(md), quality: fx(ef) };
});
/** nome | custo | def | def m | inic. | bônus | efeito */
const D = (kind, book, page, rows) => rows.trim().split("\n").map((r) => {
  const [n, cost, def, mdef, init, md, ef] = r.split("|").map((x) => x.trim());
  return { kind, book, page, name: n.replace("*", ""), martial: n.endsWith("*"), cost: +cost, def: +def, mdef: +mdef, init: +init, mods: mods(md), quality: fx(ef) };
});
/** nome | custo | bônus | efeito */
const X = (book, page, rows, extra = {}) => rows.trim().split("\n").map((r) => {
  const [name, cost, md, ef] = r.split("|").map((x) => x.trim());
  return { kind: "accessory", book, page, name, cost: +cost, mods: mods(md), init: extra.init?.[name] || 0, quality: fx(ef) };
});

const rareItems = [
  // ==================== Livro Básico ====================
  ...W("core", 270, "Arcane", `
Maça Abençoada|200|WW|2|l|1m||
Enciclopédia|600|AA|6|p|2m||@im:atordoado
Ars Goetia|800|AA|6|l|2m||+2 em testes de Magia contra demônios e em testes opostos a eles.
Férula|1050|AW|2|p|1m||**+1** em testes de Magia.
Cetro da Tirania|1200|WW|6|d|2m||Cada alvo atingido por ataques com esta arma perde **10 PM**.
Cultes des Ghoules|1400|AA|6|w|1m||Ao atingir uma ou mais criaturas com esta arma, recupere **5 PV**.
Caduceu|1600|WW|6|p|2m||Seus feitiços que recuperam PV recuperam **+5 PV**.
Necronomicon|1800|AW+|6|d|2m||Cada alvo atingido por seus feitiços ofensivos fica **abalado**.
Livro Amarelo|2100|AA|6|p|2m||Seus feitiços causam **+5 de dano**.
Cajado-raflésia|2200|WW|10|v|2m||Cada alvo atingido por seus feitiços ofensivos fica **envenenado**.`),
  ...W("core", 271, "Bow", `
Besta de Mão|150|DA|4|p|1r||
Arco Composto|250|DV+|8|p|2r||
Quebra-cerco*|750|DA|12|p|2r||@ig
Yoichi|900|DD+|8|w|2r||@im:abalado
Arco Trovejante|1000|DD|8|b|2r||@rs:raio
Arco Saqueador|1250|DA|8|f|2r||Quando reduzir uma criatura a 0 PV com esta arma, recupere **2 PI**.
Besta Repetidora*|1350|DA|12|p|2r||@mt:2
Arco Dracoardil*|1500|DD|12|e|2r||Ao atingir um alvo voador com esta arma, você pode forçá-lo a pousar.
Inveja Fria*|1500|DD|12|i|2r||Ao atingir uma ou mais criaturas com esta arma, se tiver um Laço de inferioridade, recupere **5 PM**.
Olho de Górgona*|2000|DD|12|v|2r||@on:lento
Ártemis*|2100|DD+|12|l|2r||@xi:trevas`),
  ...W("core", 272, "Brawling", `
Nekode|250|DV+|6|p|1m||
Punho Infernal|350|DV|6|d|1m||@mg
Mão Gélida|750|DV|6|i|1m||@im:enfurecido
Pata de Urso*|850|DV|10|p|1m||@im:fraco
Punho-combustível|950|DV|6|f|1m||@rs:fogo
Garra de Prata|1100|DD|6|l|1m|m1|Sua **Defesa Mágica** aumenta em +1.
Bandagens Velhas|1250|DV+|6|p|1m||@rs:trevas e veneno
Punho da Tormenta|1300|VV|6|b|1m||@mt:2
Garra de Lagosta*|1950|DV+|10|p|1m||@on:lento
Luva Escavadeira*|2000|VV|10|e|1m||@on:atordoado
Garra Peçonhenta|2250|DV+|6|p|1m||@on:envenenado
Mão de Deus*|2550|DV+|10|l|1m||O dano desta arma ignora **Imunidades**.`),
  ...W("core", 273, "Dagger", `
Latrodectus|250|DA+|4|v|1m||
Faca do Coração|550|DW|4|l|1m||@vs:demônios
Corta-átomo|600|DD+|4|p|1m||@ig
Fio Silencioso|700|DD|4|w|1m||@im:lento
Quebra-feitiço|850|DA+|4|d|1m||Ao atingir um ataque de alvo único com esta arma, você pode encerrar um feitiço de duração "Cena" que afete o alvo.
Lâmina do Assassino|1000|DA+|4|p|1m||@vs:alvos em crise
Cortador Gourmet|1350|DA+|8|p|1m||Ao atingir uma ou mais criaturas com esta arma, recupere **5 PV**.
Faca Farpada|1650|DA+|4|p|1m||@on:abalado
Dedo Frio|1950|DA+|8|i|1m||@on:fraco
Vespa|2200|DD+|4|p|1m||@mt:3
Cravo Frenético|2450|AA+|8|f|1m||@on:enfurecido`),
  ...W("core", 274, "Firearm", `
Revólver*|300|DD|8|p|1r||
Istinggar*|350|DA+|12|p|2r||
Tiro Mágico*|400|AA|8|p|1r||@mg
Pistola-diamante*|650|DA+|8|p|1r||@vs:construtos
Matadora*|800|DA|8|p|1r||@vs:alvos com quem você tem um Laço de ódio
Arma-cometa*|950|DA+|8|d|1r||@im:atordoado
Canhão Casamata*|1050|DA|12|p|2r|d1|@df
Quimiomosquete*|1300|DA|8|v|2r||Poções que você cria com seus PI causam **+5 de dano** e recuperam **+5 PV**.
Calamidade*|1550|DA|16|f|2r||@mt:2
Tiro Congelante*|1850|DA|8|i|1r||@on:lento
Quatermain*|2600|DA+|12|w|2r||Causa dano extra igual aos PI que faltam para o seu máximo.`),
  ...W("core", 275, "Flail", `
Chicote Velho|650|DD|8|p|2m||@vs:feras e monstros
Estrela Crepuscular|750|DD|4|d|1m||@im:abalado
Ruína das Bruxas|800|DD+|8|p|2m||O dano desta arma tira **PM** em vez de PV. Se os PM do alvo acabarem, o que sobrar tira PV.
Salamandra|1000|DV|8|p|1m||@rs:fogo
Nunchaku|1100|DV|8|p|1m|d1|@df
Dominatrix|1200|DW|8|f|1m||+2 em testes de Precisão e de Magia contra alvos **enfurecidos**.
Lâmina-chicote*|1400|DV+|12|p|2m||@mt:2
Fio de Seda*|1450|DD|12|p|2m||Você é **Resistente** a dano físico.
Kusarigama|1650|DD|8|p|2m||@on:lento
Jormungand*|2400|DV|12|d|2m||@mt:3
Barbilhão de Carpa*|2800|DW|12|p|2m||@xi:luz e de trevas`),
  ...W("core", 276, "Heavy", `
Berdiche*|350|VV+|14|p|2m||
Marreta do Artesão|450|AV|6|p|1m||@vs:construtos
Beowulf*|550|VV|10|p|1m||@vs:monstros
Barriga da Besta*|650|VV|14|v|2m||@vs:humanoides
Machado Florestal*|750|VV|10|p|1m||@vs:feras e plantas
Adamantelo*|1050|VV|14|p|2m|d1|@df
Martelo de Aura*|1350|VV|14|l|2m||@mt:2
Maça Gravitacional*|1850|VV|14|e|2m||@on:lento
Mjolnir*|1850|VV|10|b|1m||@on:atordoado
Asa Dracônica*|2050|VV|18|f|2m||@xi:fogo
Alma Saqueadora*|2550|VV|18|d|2m||@on:enfurecido
Kolosso do Inverno*|2550|VV|18|i|2m|d1 m1|@dm`),
  ...W("core", 277, "SPEAR", `
Língua Dracônica*|500|DV+|12|f|2m||@mg
Rocinante*|500|DV|8|p|1m||**+1 de dano** para cada condição que estiver afetando você.
Lança Serpentina*|800|DV|16|p|2m||@ig
Alabarda*|1000|DV|12|p|2m|d1|@df
Chifre de Narval*|1200|DV|12|i|1m||@rs:gelo
Glaive da Coragem*|1300|VW|12|e|2m||Com três ou mais Laços de lealdade ou afeto, sua **Defesa e Defesa Mágica** aumentam em +1.
Morrigan*|1400|DV+|12|d|2m||Ao atingir uma ou mais criaturas com esta arma, recupere **10 PM**.
Gae Bolg*|1800|DV+|12|p|2m||Num sucesso crítico na Precisão, você pode gastar a oportunidade para causar **+10 de dano**.
Longinus*|2000|DV+|16|p|2m||@on:fraco
Garfo Nove-dentes*|2500|DV|16|v|2m||Você **Absorve** dano de veneno.
Gungnir*|3000|DV|16|l|2m||@xi:fogo e de gelo`),
  ...W("core", 278, "Sword", `
Zweihänder*|400|DV+|14|p|2m||
Chuva*|450|DD+|10|i|2m||@mg
Flambérgia*|500|DV+|10|f|1m||
Fio Elegante*|700|DA+|6|p|1m||@im:enfurecido
Joiosa*|900|VW+|10|p|1m||@im:abalado
Lâmina Mortal*|1000|DV+|6|d|1m||Em crise, você causa **+5 de dano** com esta arma.
Espada Atiradora*|1000|DV+|10|p|2m||Esta arma pode atacar criaturas voadoras.
Main Gauche*|1000|DV+|6|p|1m|d1|@df
Rikizo*|1200|DA+|10|p|2m||**+2 de dano** para cada classe que você dominou.
Devora-carne*|1300|VV|10|v|1m||@vs:alvos fracos
Kusanagi*|1500|DV+|14|w|2m||@mt:2
Excalibur*|2300|VW+|10|l|2m||@all`),
  ...W("core", 279, "Thrown", `
Fio Crescente|350|DA|4|l|1r||@mg
Estrela Meteórica|350|DA+|4|f|1r||
Machado de Arremesso|350|DV|8|p|1r||
Bumerangue|750|DV+|4|p|1r||@vs:feras e monstros
Dançarina do Vento|850|DW|8|w|1r||@ig
Acupunturista|950|DA+|8|p|1r||@im:envenenado
Cata-vento Azul|950|DA|4|i|1r||@rs:gelo
Agulha da Velha|1050|DA+|4|e|1r||@rs:trevas
Chakram|1250|DV+|4|p|1r||@mt:2
Vajra|2050|DW+|8|b|1r||@on:abalado
Orbe Sombrio|2250|DA|4|d|1r|d1 m1|@dm
Dardo de Colmeia|2300|DD|4|v|1r||@on:envenenado`),
  ...D("armor", "core", 281, `
Jaqueta Viscosa|600|1|1|-1||@im:envenenado
Traje de Raposa|650|1|1|0||@im:lento
Túnica Sombria|650|1|1|4||**+4** na Iniciativa (já contado).
Casaco Desperado|750|1|1|-1||O poder **Barragem** custa metade dos PM.
Traje de Mordomo|800|1|2|-2||Suas poções e magisferas que recuperam PV recuperam **+5 PV**.
Traje de Camareira|800|1|2|-2||Suas poções e magisferas que recuperam PM recuperam **+5 PM**.
Jaqueta de Bandido|900|1|1|-1||**+1** de Precisão com adagas.
Placa de Cristal*|900|11|0|-3||@rs:trevas
Asas da Valquíria*|900|11|1|-3||O feitiço **Golpe de Sobrevoo** custa metade dos PM.
Armadura Heroica*|1000|12|0|-4||Sucessos críticos de Precisão e Magia que tenham você como alvo não geram oportunidade.`),
  ...D("armor", "core", 282, `
Faixa Preta|1000|0|0|0||Seus ataques com armas de **luta** causam **+5 de dano**.
Traje de Meditação|1000|1|2|-2||Sempre que recuperar PM, recupere **+5 PM**.
Traje de Arquimago|1200|1|2|-2|g1|**+1** em testes de Magia.
Traje Autômato*|1250|11|1|-3||Você é **Imune** a dano de terra e veneno, mas **Vulnerável** a raio.
Adamantronco*|1300|12|0|-4||Você é **Resistente** a dano físico.
Yoroi Ardente*|1300|12|0|-4|p1|**+1** em testes de Precisão.
Riso Demoníaco*|1500|12|0|-4||Quem atingir você corpo a corpo sofre **5 de dano de fogo** depois do ataque.
Bioplaca*|1700|11|0|-3||@xi:veneno
Túnica Branca|1700|1|2|-2||Seus feitiços que recuperam PV recuperam **+5 PV**.
Roupa de Vovó|2000|0|2|-1||Seu dado atual de **Vontade** conta como um passo maior (máximo d12).
Túnica Preta|2200|1|2|-2||Seus feitiços causam **+5 de dano**.
Túnica Vermelha|2500|0|2|-1||Conta como arma arcana equipada para os poderes que exigem uma.`),
  ...D("shield", "core", 283, `
Égide, Fulgur|800|2|0|0||@rs:raio
Égide, Gelum|800|2|0|0||@rs:gelo
Égide, Górgonis|800|2|0|0||@rs:veneno
Égide, Ignis|800|2|0|0||@rs:fogo
Égide, Lux|800|2|0|0||@rs:luz
Égide, Terra|800|2|0|0||@rs:terra
Égide, Umbra|800|2|0|0||@rs:trevas
Égide, Ventus|800|2|0|0||@rs:ar
Escudo Demoníaco*|950|2|2|0||Em crise, quando uma criatura causar dano a você, pode deixá-la **abalada**.
Escudo da Primavera*|1150|2|2|0||Sempre que recuperar PV, recupere **+5 PV**.
Escudo Seráfico*|2050|2|2|0||Em crise, você é **imune a todas as condições**.
Adamantorre*|2500|3|3|0||Defesa e Defesa Mágica +1 (já contado).`),
  ...X("core", 285, `
Cinto de Explorador|500||**+4** na Iniciativa.
Luvas Elegantes|500||@im:atordoado
Luvas Gastas|500||@im:fraco
Luvas Sedosas|500||@im:lento
Luvas Quentes|500||@im:abalado
Botas de Novato|600||Com menos de 10 EXP, ganhe **1 EXP** quando tiver uma falha crítica.`, { init: { "Cinto de Explorador": 4 } }),
  ...X("core", 286, `
Máscara Han'nya|700||Seu dano contra criaturas **abaladas** ignora Resistências.
Pingente Âmbar|700||@rs:terra
Pingente Ametista|700||@rs:trevas
Pingente Diamante|700||@rs:luz
Pingente Esmeralda|700||@rs:veneno
Pingente Opala|700||@rs:ar
Pingente Rubi|700||@rs:fogo
Pingente Safira|700||@rs:gelo
Pingente Topázio|700||@rs:raio
Anel de Feitiçaria|800|m1|Sua **Defesa Mágica** aumenta em +1.
Botas de Vagante|900||Quando o grupo fizer uma descoberta em Viagem, receba **1 Ponto de Fabula**.
Elmo de Crista|1000|p1|**+1** em testes de Precisão.`),
  ...X("core", 287, `
Luvas Carmesins|1000||**+2** de Precisão em ataques com multi.
Chapéu Pontudo Amarelo|1000|g1|**+1** em testes de Magia.
Anel do Leão|1500||**+2** em testes opostos que usem Vontade.
Anel da Coruja|1500||**+2** em testes opostos que usem Astúcia.
Anel do Pupilo|1500||Com dois ou mais Laços de admiração, sua **Defesa e Defesa Mágica** aumentam em +1.
Anel de Contos|1500||Num sucesso crítico, você pode gastar a oportunidade para ganhar **1 Ponto de Fabula**.
Luvas de Pele Multicamada|2000||@all
Anel de Cebolas|2000||PV e PM máximos **+2 para cada classe** que você tiver.
Anel de Gelo|2500||Você **Absorve** dano de gelo, mas é **Vulnerável** a fogo.
Anel de Magma|2500||Você **Absorve** dano de fogo, mas é **Vulnerável** a gelo.
Anel do Ovo|3000||Ao cair a 0 PV, você pode ficar com **1 PV**. Se fizer isso, o anel quebra (conserto: 2.000 z).`),
  // ==================== Alta Fantasia ====================
  ...W("high", 78, "Brawling", `
Emissária da Justiça|600|DV+|6|p|1m||Ao usar **Provocar** contra quem tem mais PV que você, o sucesso é automático.
[Thrown]Arcanos Maiores|900|DA|4|p|1r||Fundido a um **Arcano**, seus testes de Precisão com esta arma são sucesso crítico com dados iguais (exceto falha crítica).
[Dagger]Midas|900|DA+|4|d|1m||**Roubo de Alma** em elites e campeões rende **+100 z** de tesouro.
[Flail]Rabo de Quimera*|900|DD|12|p|2m||**+1 de dano** para cada espécie diferente de que você tem feitiços de quimerista (os esquecidos não contam).
[SPEAR]Aquiles*|1000|DV|12|p|1m||Com os PV no máximo, você é **imune a todas as condições**.
[Arcane]Bestiário|1200|AA|6|l|2m||**+2** em testes opostos e de Magia (contra DEF M) diante de criaturas de que você conhece dois ou mais Traços.
[Arcane]Chiaroscuro*|1200|AW|10|p|2m||Ao aplicar um **símbolo**, cada alvo recupera 5 PV ou perde 5 PV (você escolhe).
[Sword]Fio Flutuante*|1200|DA+|10|w|2m79||Seus feitiços de custo total até **20 PM** ignoram Imunidades e Resistências.
[Heavy]Heavy Metal*|1200|VV|14|b|2m79||Ao atacar com **Vibratto**, o dano assume o tipo da escala do último verso cantado.
[SPEAR]Valsa Sombria*|1200|DV|12|p|2m79||Ao reduzir uma criatura a 0 PV com esta arma, você pode apresentar uma **dança instantânea** que conhece (custo mínimo de 10 PM).
[Bow]Tametomo*|1500|DD|12|i|2r79||@vs:criaturas lentas ou abaladas
[Bow]Noite Eterna*|1800|DD|8|d|2r79||Em crise, quem lançar um feitiço ofensivo em você paga o custo em **PV**.
[Firearm]Ultimato*|1800|DA+|12|e|1r79||Para ter você como alvo de um ataque ou feitiço ofensivo, a criatura precisa antes gastar **5 PM**; se não gastar, não pode escolher você.
[Heavy]Vingador*|2000|VV|14|f|1m79||Quem causar uma condição a você sofre a mesma condição (não vale se você for imune ou já a tiver).`),
  ...D("armor", "high", 80, `
Vestido de Dança|1000|0|2|-1||Ao fazer uma dança que dura até o seu próximo turno, cure-se de **uma condição**.
Traje Elemental|1800|1|2|-2||Em crise, seus feitiços de ar, fogo, raio, gelo ou terra causam **+5 de dano**.
Oricalco*|2500|12|0|-4||**+10 PV máximos**. Não pode ser destruída.`),
  ...D("shield", "high", 80, `
Escudo-mochila|1000|2|0|0||Quando um poder fizer você recuperar PI, recupere **+1 PI**.
Escudo Percussivo|1700|2|0|0||Seu NP em **Harmonia** conta como 2 maior (máximo 5).
Argus*|2000|2|2|0||**Roque do Rei** e **Decreto do Bispo**: escolha uma criatura para não ser afetada.
Escudo Laminado*|2000|2|2|0||Ataques com **multi** usando espada, lança ou arma pesada causam **+5 de dano**.
Escudo do Aparo*|2500|2|2|0||**Contra-ataque** também vale quando o total da Precisão do inimigo é **ímpar**.`),
  ...X("high", 81, `
Anel da Negação|600||**Dissipar** passa a custar 10 × A e a ter até três criaturas como alvo.
Anel do Ocultista|600||Seus feitiços de até três criaturas alcançam **até quatro** (pague os PM do quarto alvo).
Anel de Marfim|700||Quando seu **Companheiro Fiel** perder PV, você pode perdê-los no lugar dele.
Paleta Mágica|700||O dano dos seus **símbolos** ignora Resistências.
Diadema do Estrategista|800||Um aliado que jogar logo depois de você na mesma rodada recupera **5 PM** no início do turno.
Bolsa de Alquimia|1000||Role **1d20 a mais** ao fazer uma poção com Alquimia.
Pingente de Feitiçaria|1200||O dano extra de **Golpe Baixo** vale para feitiços ofensivos de alvo único contra quem tem alguma condição.
Fita de Dança|2000||Seu dado de **Destreza** aumenta um passo (máximo d12).`),
  // ==================== Fantasia Natural ====================
  ...W("natural", 84, "Thrown", `
Concha|500|DA|8|p|1r||Seu NP em **Feito com Amor** conta como 1 maior (máximo 4).
[Arcane]Câmera Obscura|600|AA|6|d|2m||Com **Imitação Mágica**, ao tirar 13 ou mais examinando inimigos, você pode aprender um feitiço de um deles.
[SPEAR]Memorialis*|700|DV+|12|p|2m||Ao usar **Cascata**, recupere 5 PM.
[Brawling]Leque das Chamas|800|DV+|6|f|1m||Suas invocações com dois ou mais alvos causam dano extra igual ao seu NP em **Invocações Conectadas**.
[Firearm]Garrucha|800|DA+|8|p|1r||Seu primeiro ataque com ela em cada cena causa **+5 de dano**. Não é marcial.
[Arcane]Balança de Bronze|900|AA|6|e|2m||Depois de um teste de Magia em que um dado seja múltiplo do outro, recupere PI iguais à metade do seu NP em **Ventos do Comércio**.
[SPEAR]Garfo Gigante*|1000|DV|16|p|2m||Com **Garfo e Faca**, some a RA ao dano.
[Dagger]Osso de Víbora|1200|DA+|8|v|1m85||Fora do seu turno, ataques com esta arma causam **+5 de dano**.
[Heavy]Espremedor Estival*|1300|VV|18|i|2m85||Se atingir só uma **planta**: +10 de dano; se ela estiver em crise, você e os aliados que veem você recuperam PM iguais à sua RA.
[Sword]Norimitsu*|1400|DA+|14|p|2m85||**+6 de dano** contra elites e campeões.
[Heavy]Barril*|1500|VV|18|p|2m85||Ao acertar, gaste 1 **Ponto de Comércio** para causar dano extra de 5 × seu NP em Estoque Pessoal.
[Arcane]Cajado Cata-vento|1600|WW|6|w|2m85||Seus feitiços e invocações de ar causam **+10 de dano**.
[Firearm]Caçador Voltaico*|1600|DA+|16|b|2r85||Se causar dano a alguém **Vulnerável a raio**, você pode causar 10 de dano de raio a cada inimigo que puder ver.
[Bow]Hirundo*|1800|DD|12|l|2r85||Depois de usar **Encorajar**, faça um ataque livre com esta arma, com RA 0 no dano.`),
  ...D("armor", "natural", 86, `
Couraça de Lã*|800|11|0|-3||Fora de crise, você é **Resistente a gelo** e imune a **fraco**.
Jaqueta de Técnico|1000|1|1|-1||Seus fragmentos elementais causam **+5 de dano** e podem atingir até três criaturas.
Traje Nobre|1600|1|1|0||Em crise, quando um aliado que vê você recuperar seus PV, ele recupera **5 PM**.
Trajes de Boticário|1800|1|2|-2||**Chuva de Poções** não corta a recuperação pela metade.
Túnica Feérica|2000|1|2|-2||Sob um feitiço de duração "Cena", sua **Defesa Mágica** aumenta em +2.`),
  ...D("shield", "natural", 86, `
Manica de Placas|800|2|0|0||Sem armadura marcial nem outro escudo, você ainda usa **Esquiva**.
Escudo-tampa*|1500|2|2|0||Suas **iguarias** causam **+5 de dano**.
Braçadeira-lírio*|2000|2|2|0||**Jardinagem Marcial** também planta uma magissemente com Enxerto.`),
  ...X("natural", 87, `
Regador|500||Ao fazer uma invocação de **água**, preencha 1 seção do relógio de germinação de um PJ.
Pimenta em Pó|600||Você pode mudar para **fogo** o dano das suas iguarias, poções e de Data de Validade.
Obi de Dente-de-leão|700||Ao fazer uma invocação de **ar**, cure-se de uma condição.
Coração Mecânico|800||Você é **Resistente a raio e fogo**. Ao entrar em crise, perde o efeito até descansar.
Manto de Sapo Venenoso|900||Quem perder PV com seu dano de veneno em conflito não recupera PV até o seu próximo turno.
Cachecol Artesanal|1000||Ao ganhar Pontos de Comércio com **Verdadeiro Tesouro**, receba 1 Ponto de Fabula.
Amuleto da Folha Caída|1500||Ao usar **Árvore da Vida** em crise, um aliado também em crise recupera os PV junto com você.
Livro de Receitas dos Excêntricos|1600||Uma vez por descanso, role de novo o efeito de uma combinação de dois sabores já descoberta.`),
  // ==================== Techno Fantasia ====================
  ...W("techno", 82, "Flail", `
Conector|600|DD|8|p|2m||**+2** nos testes de **Sobreposição Tecnomágica**.
[Brawling]Rasgador Therion*|700|DV+|10|p|1m||Dano extra igual ao seu NP em **Acromorfose**; tem a categoria do seu ataque desarmado e os benefícios de Acromorfose Maior.
[Bow]Arco de Carbono|800|DD+|8|p|2r||A Defesa de cada alvo conta como o **dado de Destreza** atual dele.
[Arcane]Anel de Interface|1000|WW|6|p|1m||Rituais da rede de almas (Fantasma Cognitivo ou Navegador) custam **metade dos PM**.
[SPEAR]Lança de Ignição*|1000|DV|16|f|2m||**Compressão Tecnológica** pode custar 10 PM em vez de PI para chamar seu veículo.
[Firearm]Lança-granadas*|1000|DA|16|p|2r||Ataques com **infusão** causam dano extra igual ao seu NP em Engenhocas.
[Heavy]Esmagador*|1100|VV|14|p|2m||Com **Trespassar**, escolha duas opções; se escolher só uma, o alvo perde PV iguais à sua RA.
[Brawling]Pulso Firme*|1200|DV|10|p|1m83||Com um atributo acima do dado básico, causa dano extra igual ao seu NP em **Resistir**.
[Thrown]RNGerador|1200|DA|8|d|1r83||Você pode usar **Sete da Sorte** para trocar um dado do feitiço **Apostar** (conta como o uso da cena).
[Sword]Sonho da Borboleta*|1300|DA+|10|w|1m83||Ao atingir com três ou mais seções no **Relógio Mental**, você pode apagar uma.
[Dagger]Azotóforo|1400|DA+|8|i|1m83||Seus feitiços de gelo causam **+5 de dano**.
[Heavy]Pilar Sísmico*|1600|VA|18|e|2m83||Contra quem tem dado de **Vigor** menor que o seu, o dano ignora Imunidades e Resistências.
[Firearm]Rifle de Precisão*|1800|DA+|16|p|2r83||Seu NP em **Olhos de Águia** conta como 3 maior (máximo 8).
[Firearm]Vulcão de Trovão*|3000|DA+|16|b|2r83||Na primeira ação Ataque do turno, faça **até três ataques**, pelas regras de duas armas.`),
  ...D("armor", "techno", 84, `
Desdirecionador|1000|1|1|-1||Sem escudo equipado, você é **Resistente** a dano físico.
Jaleco de Cientista|1500|1|2|-2||Seu NP em **Fórmula Secreta** conta como 2 maior (máximo 7).
Biomanto|1800|1|1|0||Poderes que gastam PV (como Ecdise e Vismagus) custam **metade**.
Psiesqueleto*|2000|11|1|-3||Depois da ação Guarda, você pode apagar o **Relógio Mental** se ele estiver cheio.`),
  ...D("shield", "techno", 84, `
Quebra-gelo*|700|2|2|0||Seu dano físico e de fogo ignora **Resistências**.
Escudo Balístico|800|2|0|0||**+1** de Precisão com armas à distância.
Para-brisa*|1000|2|2|0||Dirigindo seu veículo pessoal, você é **Resistente a ar e gelo**.
Escudo Hecat*|2000|2|2|0||Você é **Resistente** ao dano de feitiços e recupera **5 PM** quando um causa dano a você.`),
  ...X("techno", 85, `
Pente Reserva|600||Uma vez por cena, role de novo um dado da Precisão com **arma de fogo**.
Granadas de Atordoamento|800||Quem sofre dano dos seus fragmentos elementais fica **atordoado**.
Máscara de Gás|900||Você é **Resistente a veneno** e imune a **envenenado**.
Capacete de Piloto|1000||Em crise e dirigindo seu veículo, cure-se de uma condição no início do seu turno.
Kit de Primeiros-socorros|1500||Quando suas poções ou feitiços recuperarem PV e um alvo estiver em crise, cada alvo recupera **+5 PV**.
Máscara de Ego|1500||Depois de invocar um Arcano em conflito, faça um **ataque livre** com RA 0 no dano; você não pode dispensá-lo neste turno.
Montador Portátil|1500||Uma vez por cena, pague **metade** de um custo em PI.
Omnidex|2000||Ao examinar um NPC, qualquer resultado até 12 conta como **13** (exceto falha crítica).`),
  // Módulos de arma do Piloto
  ...W("techno", 86, "Brawling", `
Alicate Richter|800|DA|12|e|1m||Conta como uma **mão livre** para interagir com a cena.
[Heavy]Desmontador|900|DA+|12|p|1m||@vs:construtos
[Firearm]Bateria Fimbulvetr|1000|DA|10|i|1r||@ig
[Firearm]Canhão de PEM|1100|DA|14|b|2r||@solo:Todo construto atingido fica **atordoado**.
[SPEAR]Pique de Vanguarda|1100|DA+|14|p|2m||@solo:**+5 de dano** na primeira rodada de cada conflito.
[Sword]Crescens|1200|DA+|12|p|1m||Dano extra igual ao seu NP em **Veículo Pessoal**.
[Flail]Garragancho|1200|DA|10|p|1m||Ataques com ele alcançam criaturas voadoras.
[Bow]Arbalesta Mk II|1300|DA+|16|p|2r||@solo:**+5 de dano** contra quem voa ou está no ar.
[Arcane]Mercurialis|1600|DW|12|f|2m87||@solo:Seus feitiços que causam dano a uma só criatura causam **+5 de dano**.
[Firearm]Rifle de Plasma|1800|DA+|14|l|1r87||Dados iguais na Precisão são **sucesso crítico** (exceto falha crítica).
[Firearm]Aerowitzer|2000|DA|18|w|2r87|d2|@solo:**+2 de Defesa** ao pilotar seu veículo.
[Firearm]Canhão de Dobra|2800|DA+|18|d|2r87||@solo:Ataques com **multi (2)**; o dano ignora Resistência, Imunidade e Absorção.`).map((m) => ({ ...m, kind: "module" })),
  ...[
    ["Defletor Reativo", 1500, "Pilotando com um módulo de **Contragolpe** ativo, aplique os efeitos dele também quando alguém a bordo for atingido corpo a corpo. Tem os efeitos de um módulo de Escudo."],
    ["Morfescudo", 1800, "No início do seu turno em conflito, troque-o por um módulo de arma inativo até o fim do turno. Tem os efeitos de um módulo de Escudo."],
  ].map(([name, cost, quality]) => ({ kind: "module", book: "techno", page: 87, name, cost, quality, shield: true, category: "Shield", mods: {} })),
].map((it, i) => ({ ...it, category: it.category === "SPEAR" ? "spear_category" : it.category, id: `${it.kind}-${i}` }));

export const rareSource = (it) => `${RARE_BOOKS[it.book]}, p. ${it.page}`;

/** Item pronto para entrar na ficha (mesmo formato do editor de equipamento). */
export function toSheetItem(it) {
  const m = { defModifier: 0, mDefModifier: 0, precModifier: 0, magicModifier: 0, initModifier: 0, damageMeleeModifier: 0, damageRangedModifier: 0, ...it.mods };
  const quality = it.quality;
  if (it.kind === "weapon") {
    const { name, category, cost, att1, att2, prec, damage, type, hands, melee, martial } = it;
    // A base guarda os valores finais; o editor soma +100 z quando o tipo não é físico.
    const base = { name, category, cost: cost - (type === "physical" ? 0 : 100), att1, att2, prec, damage, type, hands, martial, [melee ? "melee" : "ranged"]: true };
    return { name, quality, qualityCost: 0, selectedQuality: "", cost, base, category, melee, ranged: !melee, type, hands, att1, att2, martial, damageBonus: false, damageReworkBonus: false, precBonus: false, rework: false, totalBonus: 0, damage, prec, damageModifier: 0, precModifier: 0, defModifier: m.defModifier, mDefModifier: m.mDefModifier, isEquipped: false, rare: rareSource(it) };
  }
  if (it.kind === "accessory") return { name: it.name, quality, qualityCost: it.cost, selectedQuality: "", cost: it.cost, ...m, initModifier: it.init || 0, isEquipped: false, rare: rareSource(it) };
  const category = it.kind === "armor" ? "Armor" : "Shield";
  const base = { name: it.name, category, cost: it.cost, def: it.def, mdef: it.mdef, init: it.init, martial: it.martial, ...(it.kind === "armor" ? { armor: true } : {}) };
  return { name: it.name, quality, qualityCost: 0, selectedQuality: "", cost: it.cost, ...m, base, martial: it.martial, init: it.init, rework: false, category, def: it.def, mdef: it.mdef, isEquipped: false, rare: rareSource(it) };
}

const cap = (s) => s[0].toUpperCase() + s.slice(1);
/** Módulo do Piloto (entra como módulo personalizado do veículo). */
export function toVehicleModule(it) {
  return {
    name: "pilot_custom_weapon", type: "pilot_module_weapon", customName: it.name, quality: it.quality.replace(/\*\*/g, ""), category: it.shield ? "Brawling" : it.category === "spear_category" ? "Spear" : it.category, cost: it.cost,
    prec: it.prec || 0, damage: it.damage || 0, range: it.melee === false ? "Ranged" : "Melee", damageType: cap(it.type === "wind" ? "air" : it.type || "physical"), qualityCost: 0,
    equipped: false, enabled: false, equippedSlot: it.shield ? "off" : "main", att1: it.att1 || "dexterity", att2: it.att2 || "insight", cumbersome: it.hands === 2,
    ...(it.shield ? { isShield: true } : {}),
  };
}

export default rareItems;
