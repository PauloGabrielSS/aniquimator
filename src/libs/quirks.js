// Peculiaridades dos livros de Fabula Ultima (edição brasileira).
// Textos são RESUMOS escritos para o Aniquimator; o livro e a página indicam
// onde ler a regra completa. Peculiaridades repetidas em mais de um Atlas
// aparecem uma vez, com todas as páginas.
//
// max: aumento permanente de PV/PM/PI que a peculiaridade sempre dá.
// aff / imm: afinidades e imunidades fixas (aplicadas por botão, na ficha).

export const QUIRK_BOOKS = { high: "Alta Fantasia", natural: "Fantasia Natural", techno: "Techno Fantasia", codex: "Codex Extra" };

const HEROIC = "um poder heroico à sua escolha, mesmo sem cumprir os requisitos (exceto poderes que você não tem)";
const END = "No fim de cada sessão, antes do EXP, role **2d20**: com resultado menor ou igual ao seu nível,";

const quirks = [
  // ---------- Alta Fantasia e reedições ----------
  { name: "Almas Entrelaçadas", at: { high: 115 }, about: "Sua alma habita o corpo de outro personagem, e você se manifesta quando é preciso.",
    effect: `Escolha outro PJ como **hospedeiro**; vocês criam um Laço um com o outro (admiração, afeto ou lealdade) e falam por telepatia.

- Fora de conflito, entre ou saia do corpo dele quando quiser. Em conflito, só no início do seu turno (sem gastar ação). A mais de 1 dia de Viagem, você reaparece ao lado dele.
- Dentro dele você não percebe o mundo nem pode ser percebido (salvo por quem sente almas). Só descansa se ele descansar.
- Se um dos dois se rende, você vai para dentro dele e fica lá até ele acordar.
- Se ele se sacrificar, escolha: **sobreviver** (perde a peculiaridade, cai a 0 PV, se rende e ganha +10 PV e PM máximos) ou **se sacrificar no lugar dele** (ele volta com PV de crise).` },
  { name: "Amaldiçoado", at: { high: 116, natural: 121 }, about: "Você carrega uma maldição ligada a uma das ameaças do mundo.",
    effect: `Descreva a maldição e ligue-a a uma ameaça; resolver a ameaça permite quebrá-la.

- Antes de um teste, você pode descrever como a maldição atrapalha e ter uma **falha crítica automática**: ganha **2 Pontos de Fabula** (em vez de 1) e gera a oportunidade normal.
- Ao quebrar a maldição, receba ${HEROIC}, inclusive de classe que você não tem.` },
  { name: "Arbóreo", at: { high: 116, natural: 122 }, about: "Você é uma planta consciente, com inteligência humanoide.",
    effect: `Escolha atordoado, enfurecido ou abalado: você é **imune** a essa condição. Escolha ar, raio, terra, fogo ou gelo: você é **Vulnerável** a esse tipo.

Aprenda um **feitiço de NPC** (Livro Básico, p. 310; exceto Devastação), com teste de AST + VON e detalhes ajustados. Sob a luz do sol, ele custa 5 PM a menos.` },
  { name: "Cerne Elemental", at: { high: 117, natural: 122 }, about: "O poder de um elemento corre em você.",
    effect: `Escolha ar, raio, terra, fogo ou gelo: você é **Resistente** a ele e pode mudar para ele o tipo de todo dano que causar. Escolha outro dos cinco: você é **Vulnerável** a ele.

Você faz rituais de **elementalismo**, mas só para manipular o seu elemento.` },
  { name: "De um Mundo Distante", at: { high: 117, techno: 121 }, about: "Você veio de outro planeta ou de outra linha do tempo.",
    effect: `Receba **1 Ponto de Fabula** ao entrar em um conflito. Você também pode evocar um Traço para rolar de novo uma **falha crítica** (nesse caso, não ganha o ponto da falha).` },
  { name: "Glorioso Destino", at: { high: 118 }, about: "Uma profecia fala de você.",
    effect: `Com o grupo, descreva a profecia, o sinal que marca você e a ameaça a que ela se liga. No fim de cada sessão, escolha com honestidade:

- **Cumprida:** perca a peculiaridade, recupere todos os PV e PM, cure as condições e ganhe um poder heroico das suas classes.
- **Agiu a favor:** recupere todos os PV e PM e cure as condições.
- **Nem a favor nem contra:** nada acontece.
- **Agiu contra:** receba 1 Ponto de Fabula.
- **Nunca se cumprirá:** perca a peculiaridade, receba **6 Pontos de Fabula** e um poder heroico das suas classes.

Nos dois finais, o poder pode ignorar requisitos, exceto poderes que você não tem.` },
  { name: "Grilhões do Coração", at: { high: 119 }, req: "Tema Dúvida (não pode mudar)", about: "Você começa a duvidar de quem ditou as regras da sua vida.",
    effect: `Crie um Laço de **três emoções** com a pessoa ou instituição que moldou você (não pode ser perdido) e **três mandamentos**, coisas que você sempre ou nunca deve fazer.

- Na primeira quebra de mandamento em cada cena: fique **fraco e abalado**, perca metade dos PV e PM atuais e receba **2 Pontos de Fabula**. Em descanso, sofra depois da recuperação.
- Depois da 6ª quebra, só conta diante de um vilão que segue ou encarna os mandamentos.
- Na **7ª**: perca a peculiaridade, mude o Tema (Pertencimento, Culpa, Justiça ou Vingança), receba um poder heroico das suas classes, recupere tudo e, daí em diante, seus Laços contam como **1 ponto mais fortes**.` },
  { name: "Herança", at: { high: 120 }, about: "Você tem equipamento especial, de família ou dado por alguém querido.",
    effect: `Receba **um item raro de até 1.200 z** ou **dois de até 800 z cada**. Eles não podem ser destruídos, danificados, perdidos ou roubados sem sua permissão.

Uma vez por sessão, o mestre pode dar 1 Ponto de Fabula para criar uma complicação por causa deles.` },
  { name: "Mãos Vazias", at: { high: 120 }, about: "Você recusa armas e luta só com o corpo.",
    effect: `Seu **ataque desarmado** causa **+6 de dano** (**+10** no nível 30 ou mais). Sem arma nem escudo equipados, sua **Defesa e Defesa Mágica aumentam em +1**.` },
  { name: "Portador da Ruína", at: { high: 120 }, about: "Você tem um poder enorme e está destinado a destruir o mundo.",
    effect: `Descreva a ruína; ela vira uma ameaça do mundo. Até ela se concretizar, você não pode se sacrificar.

- Quando precisar gastar PV, PM ou Pontos de Fabula, pode **fazer a ruína avançar** para ignorar o custo: o mestre ganha uma oportunidade para depois da cena.
- ${END} a ruína avança (sempre, a partir do nível 40).
- No **9º avanço**, perca a peculiaridade: surge um **vilão supremo** (15 Pontos de Ultima) e você ganha um poder heroico das suas classes.` },
  { name: "Prodígios Rivais", at: { high: 121 }, about: "Você é excelente no que faz, mas seu rival está sempre à frente.",
    effect: `Escolha uma especialização: **rituais, poderes ou magias**. Seu rival é um **vilão menor** (5 Pontos de Ultima); crie um Laço de admiração ou inferioridade com ele.

- Você pode gastar 1 Ponto de Fabula para ignorar um custo de PV ou PM da especialização.
- Com o rival na cena e ainda com Pontos de Ultima, toda falha sua é **falha crítica**. Isso só acaba de vez se ele morrer ou deixar de ser vilão.` },
  { name: "Regressado", at: { high: 122 }, about: "Você voltou da morte.", aff: { dark: "im", poison: "im", light: "vu" }, imm: ["poisoned"],
    effect: `Você não é um ser vivo: é **imune a envenenado**, **Imune a trevas e veneno** e **Vulnerável a luz**. Não precisa respirar, comer nem beber, mas descansa e se cura normalmente.

Você pode mudar para **trevas** o tipo de qualquer dano que causar, e seu dano de trevas ignora Imunidades e Resistências.` },
  { name: "Robô", at: { high: 122, natural: 128, techno: 128 }, about: "Você é um corpo artificial, movido por ciência ou magia.", aff: { poison: "im", earth: "rs" }, imm: ["poisoned"],
    effect: `Você não é um ser vivo: é **imune a envenenado**, **Imune a veneno** e **Resistente a terra**. Não precisa respirar, comer nem beber, mas descansa e se cura normalmente.

**+2** em testes para examinar ou interagir com máquinas, tecnologia e construtos (exceto Precisão e Magia).` },
  { name: "Veículo Velho", at: { high: 123 }, about: "Você tem um veículo surrado e muito querido.",
    effect: `Escolha um transporte médio ou grande (terrestre, navio, aeronave ou nave espacial), que leva o grupo e cerca de doze passageiros, mas **não serve para combate**. Só pode ser destruído com sua permissão.

Uma vez por sessão, o mestre pode dar **2 Pontos de Fabula** para criar uma complicação ligada a ele.` },
  { name: "Voo", at: { high: 123, natural: 129 }, about: "Você voa ou levita por natureza.",
    effect: `Você **voa**: seus ataques corpo a corpo alcançam quem voa, e só pode atingir você corpo a corpo quem também voa ou alcança alvos voando.

Você perde tudo isso **em crise** ou sem espaço para voar; e, ao sofrer dano de **ar, raio ou gelo** em conflito, até o início do próximo turno.` },
  // ---------- Fantasia Natural ----------
  { name: "Arma Antiga", at: { natural: 121 }, about: "Você achou uma arma estranha em ruínas antigas.",
    effect: `Com o grupo, crie uma **arma personalizada rara de até 1.200 z**, de aparência tecnológica. Ela não pode ser destruída, danificada, perdida ou roubada sem sua permissão.

Uma vez por sessão, o mestre pode dar 1 Ponto de Fabula para criar uma complicação por causa dela.` },
  { name: "Desperto", at: { natural: 123 }, about: "Você acordou nas profundezas, ligado a uma tecnologia esquecida.",
    effect: `- Em conflito, você pode **ignorar um custo de até 100** PV, PM ou PI. Só de novo depois do próximo descanso.
- Diante de um dispositivo ou criatura de tecnologia antiga, pergunte ao mestre o **objetivo**, como **ativar** ou como **desativar**; ele responde com a verdade e você narra a lembrança.
- Na **6ª resposta**, você lembra por que estava adormecido e recebe uma pista essencial sobre uma ameaça (nova ou não). Os benefícios continuam.` },
  { name: "Fera Falante", at: { natural: 124, techno: 124 }, about: "Você é o último de uma espécie de animais inteligentes.",
    effect: `Você só usa **acessórios** e módulos de arma e armadura. Sem armadura, tem **+2 de Defesa e Defesa Mágica**.

Escolha **dois**: equipar **armas personalizadas**; aprender um **feitiço de NPC** (exceto Devastação; teste de VIG + VON); ou causar **+6 de dano desarmado** (+10 no nível 30 ou mais).` },
  { name: "Grimório Misterioso", at: { natural: 124 }, about: "Um tomo mágico escreve conselhos para você.",
    effect: `O grimório é um artefato indestrutível, perdido só em uma rendição. Quando o grupo achar um perigo ou descoberta em **Viagem**, faça uma pergunta ao mestre sobre isso; a resposta verdadeira surge nas páginas.

Na **10ª pergunta**, escolha (e receba uma pista sobre uma ameaça):

- **Consciência Desperta:** o grimório vira um NPC sem ficha, com dois feitiços de elementalista, entropista ou espiritualista; uma vez por conflito, lança um no fim da rodada, sem gastar PM (2d10 no teste).
- **Magia Oculta:** receba Cometa, Esperança, Feitiços Extras ou Vulcão, sem precisar dos requisitos.` },
  { name: "Herdeiro Relutante", at: { natural: 125 }, about: "Você vem da família mais rica da região.",
    effect: `Na criação, comece com **+1.000 z**. Dois **guarda-costas** (sem ficha) acompanham você:

- **Cuidado!** Reduza à metade um dano que sofrer.
- **Informação:** em um descanso, faça uma pergunta ao mestre, respondida com a verdade.
- **Eu cuido disso!** Um fragmento elemental seu causa dano extra de 5 + metade do seu nível.

Cada uso dá a eles **1d6 Pontos de Exaustão**; com 10 ou mais, não ajudam. Recuperam até 1d6 por sessão.` },
  { name: "Irmãozão", at: { natural: 126 }, about: "É você quem cuida do grupo no acampamento.",
    effect: `Você tem **três atividades de acampamento** (uma a mais que o normal), mesmo que o grupo não use essa regra.

Em cada descanso, faça **duas atividades diferentes** em criaturas diferentes, ou a **mesma atividade em duas criaturas**.` },
  { name: "Oficina Itinerante", at: { natural: 126 }, req: "Gourmet ou Inventor", about: "Seu transporte também é loja e laboratório.",
    effect: `Você tem um **veículo terrestre** que leva o grupo e mais dois ou três convidados, sem uso em combate.

Se um projeto precisar de um material especial, gaste 1 Ponto de Fabula para achar algo parecido na oficina; a invenção terá um **defeito terrível**.` },
  { name: "Pária Feérico", at: { natural: 127 }, about: "Você já viveu no Reino das Fadas.",
    effect: `Você conversa com **elementais, feras e plantas**, aprende **um feitiço** de elementalista, entropista ou espiritualista e faz rituais de **ritualismo**, inclusive para levar criaturas ao Reino das Fadas ou tirá-las de lá.

Defina com o grupo uma **fraqueza de fada**. Uma vez por sessão, o mestre pode dar 1 Ponto de Fabula para criar uma complicação ou fazer você falhar em um teste antes de rolar.` },
  { name: "Sobrevivente", at: { natural: 128, techno: 128 }, about: "Você escapou de uma catástrofe ou de um ataque.", max: { hp: 5, mp: 5 },
    effect: `**+5 PV e +5 PM máximos.** Escolha um: equipar **armas, armaduras e escudos marciais**; aprender **um feitiço** de elementalista ou espiritualista; ou **+2 PI máximos**.` },
  { name: "Um Sonho Longo", at: { natural: 128 }, about: "Seu espírito era parte da natureza e vai voltar a ser.",
    effect: `- Você pode ignorar um custo de PV, PM ou Pontos de Fabula; se fizer isso, seu **último adeus** se aproxima.
- ${END} o último adeus se aproxima.
- No fim de uma cena em que ignorou um custo, com **10 ou mais** aproximações, você volta à forma natural para sempre (o mesmo vale se você se sacrificar). Daí em diante, todos os PJs ganham **+1 Ponto de Fabula** no início de cada sessão.` },
  // ---------- Techno Fantasia ----------
  { name: "Agitador", at: { techno: 121 }, about: "Você convence as pessoas a enfrentar os opressores.",
    effect: `Ao descansar em um assentamento ou perto dele, escolha: descobrir **o que os moradores temem ou odeiam**; ou criar um **contato** local, com nome e especialização (o mestre define o que ele pede em troca).` },
  { name: "Áugure do Planeta", at: { techno: 121 }, about: "O rio das almas ferido fala por você.",
    effect: `Quando você recuperar PV e/ou PM de aliados, cada um recupera **+5** (**+10** no nível 30 ou mais) e se cura de **uma condição** à sua escolha (a mesma para todos).

Você faz rituais de **espiritualismo**.` },
  { name: "Diabolista", at: { techno: 122 }, req: "Incompatível com Companheiro Fiel", about: "Você molda um familiar demoníaco.",
    effect: `Crie um **NPC demônio de nível 5**: sem iniciativa, não sobe de nível, no máximo dois ataques básicos, +3 em Precisão e Magia, PV máximos de **5 × VIG base + metade do seu nível**. Ganha um poder extra no seu nível 20 e outro no 40.

- Uma vez por turno, gaste uma ação para ele agir. Ele descansa com você; a 0 PV, some e volta na próxima cena com PV de crise.
- Quando um demônio na cena cair a 0 PV, gaste **20 PM** para ver a ficha dele e trocar um poder do familiar por um dele (com aval do mestre).` },
  { name: "Experimento Fugitivo", at: { techno: 123 }, about: "Você escapou do laboratório que o criou.",
    effect: `Receba **1d8 Pontos de Instabilidade** para ignorar um custo de até **100** PV, PM ou PI. Você perde 1d6 no fim de cada sessão.

Com **10 ou mais**, você cai a 0 PV, perde todos os pontos e precisa se render; a consequência envolve perder o controle.` },
  { name: "Fantasma Cognitivo", at: { techno: 123 }, about: "Você nasceu na rede de almas, entre demônio e humano.",
    effect: `Escolha dois tipos entre ar, fogo, gelo, luz, raio, terra e trevas: você é **Resistente** a eles. Escolha um terceiro: você é **Vulnerável** a ele.

Você faz rituais de **ritualismo**, inclusive para entrar e sair da rede de almas, buscar informações e rastrear entidades nela.` },
  { name: "Inventor Prodígio", at: { techno: 125 }, about: "Sua paixão é tecnologia, e alguém quer roubar sua pesquisa.",
    effect: `Uma vez por cena de conflito, **ignore um custo de PI**. Você pode começar **projetos**.

Se um projeto precisar de um material especial, gaste 1 Ponto de Fabula para dizer que já o tem; a invenção terá um **defeito terrível**.` },
  { name: "Mil Faces", at: { techno: 125 }, about: "Você se disfarça de qualquer pessoa.",
    effect: `Longe de olhares, use a ação Poder e **1 Ponto de Fabula** para se disfarçar de outro humanoide, com voz e trejeitos se você o conhece, observou ou pesquisou.

Engana **soldados** com facilidade. **Elites e campeões** percebem se você falhar em um teste ou com uma oportunidade. Um **vilão** pode gastar 1 Ponto de Ultima para revelar você.` },
  { name: "Neo-Humano", at: { techno: 125 }, about: "Você é a próxima etapa da evolução humana.",
    effect: `Escolha um **atributo**. Ao entrar em conflito, até o fim da cena: aumente o dado atual dele em **um passo** (máximo d12); ou, se o dado básico for d12, use **d20** nos testes (sem contar condições).

Em troca, o mestre ganha uma oportunidade para mostrar os efeitos colaterais.` },
  { name: "Oficial Arrependido", at: { techno: 126 }, req: "Tema Dúvida ou Culpa (não pode mudar)", about: "Você desertou de uma força que feriu inocentes.",
    effect: `Descreva a organização, o **vilão** que a lidera e suas **três estratégias**; ela vira uma ameaça. Você roubou **um item raro de até 1.000 z**.

- No fim da sessão, se atrapalhou uma estratégia ou reparou um mal, receba **1 Ponto de Subversão**. Um ponto paga qualquer gasto de Pontos de Fabula.
- Quando o líder for derrotado: perca a peculiaridade, ganhe **+10 PV e PM máximos** e mude o Tema (Pertencimento, Dever ou Justiça).` },
  { name: "Relíquia Enigmática", at: { techno: 127 }, about: "Você tem uma arma capaz de moldar a realidade.",
    effect: `Crie uma **arma personalizada rara de até 1.200 z**. É um artefato: só o sacrifício de um PJ a destrói e só uma rendição a tira de você. Com ela equipada, a ação Poder permite:

- **(só PJs)** Uma pergunta ao mestre, respondida com a verdade.
- Escolher elementalismo, entropismo, espiritualismo, quimerismo ou ritualismo: até o fim da cena, quem a empunha faz esses rituais por **metade dos PM** (cumulativo).
- Até o fim da cena, **+5 de dano** que ignora Absorção, Imunidades e Resistências, e um ataque livre com ela.

Cada uso por um PJ gera **1d6 Pontos de Paradoxo**. Com 10 ou mais, zere-os e role 1d6: **1–4** a relíquia fica inerte até uma condição; **5–6** ela libera uma força terrível.` },
  { name: "Transporte Roubado", at: { techno: 128 }, about: "Seu transporte é... emprestado.",
    effect: `Escolha um transporte médio ou grande (terrestre, navio, aeronave ou nave espacial), que leva o grupo e cerca de doze passageiros e é **armado para combate de veículos**. Só pode ser destruído com sua permissão.

Uma vez por sessão, o mestre pode dar **2 Pontos de Fabula** para criar uma complicação ligada a ele ou ao antigo dono.` },
  { name: "Xifossimbiose", at: { techno: 129 }, about: "Seu corpo depende de uma arma empunhada por outra pessoa.",
    effect: `Escolha outro PJ como **portador**; vocês criam um Laço entre si. Crie seu **núcleo**, uma arma rara personalizada de até **1.200 z**, nunca marcial, que só o portador usa. Com a ação Poder, ele troca os atributos da Precisão por outros dois diferentes.

- Seus PV nunca ficam abaixo de 1: o dano que sobrar vai para o portador, a qualquer distância.
- Se ele se render, você fica dormente no núcleo até ele acordar.
- Se ele se sacrificar, escolha: **Despertar** (Laços somando força 8 ou mais: perca a peculiaridade e equipe o núcleo), **Legado** (novo portador na cena) ou **Estilhaçar** (você se sacrifica no lugar dele, que volta com PV de crise).
- Ao subir de nível com força somada 10 ou mais, você pode despertar sem sacrifício.` },
  // ---------- Codex Extra ----------
  { name: "A Promessa que te Detém", at: { codex: 28 }, req: "Tema Culpa ou Dever (não pode mudar)", about: "Você jurou nunca mais usar sua força verdadeira.", max: { hp: 5, mp: 5 },
    effect: `**+5 PV e +5 PM máximos**, e um feitiço de NPC entre **Roubo de Mana, Roubo de Vida e Sopro Amaldiçoado** (teste de AST + VON ou VIG + VON).

Ao causar dano, você pode **quebrar a promessa**: cada alvo sofre exatamente **999 de dano**, sem Resistência, Imunidade ou Absorção; vilões atingidos perdem os Pontos de Ultima e deixam de ser vilões. Depois, seu PJ vira um **vilão supremo** e você cria outro personagem.` },
  { name: "Anjo Caído", at: { codex: 28 }, about: "Você já viveu entre as esferas celestiais.", aff: { light: "rs", dark: "rs" },
    effect: `Você é **Resistente a luz e trevas**. Escolha um: um **item raro de até 1.000 z**; um **feitiço de espiritualista**; ou **+10 PM máximos**.

Uma vez por sessão, o mestre pode dar 1 Ponto de Fabula para criar uma complicação por causa da sua natureza.` },
  { name: "Delinquente Infernal", at: { codex: 29 }, about: "Na Academia Infernal, seu defeito é ser gentil.",
    effect: `Depois de descansar, conte como melhorou o lugar (**+1d6 Pontos de Delinquência**) ou um momento egoísta (**1 Ponto de Fabula** e perde todos).

- O dano que você causa a vilões ou sofre deles aumenta no valor dos pontos; as curas de PV e PM que você faz em aliados também.
- No fim da sessão, com 10 ou mais, zere-os e receba um **Demérito**. Com **3 Deméritos**, você é expulso: perde a peculiaridade, ganha 3 Pontos de Fabula e ${HEROIC}, inclusive de outra classe.` },
  { name: "Herdeiro da Bruxaria", at: { codex: 30 }, about: "Você vem de uma linhagem antiga de bruxas.",
    effect: `Escolha ar, fogo, gelo, raio, terra, trevas ou veneno: você tem **Absorção** a ele, e todo dano não físico que causar vira desse tipo, sem exceção. Você é **Vulnerável** ao oposto: ar → raio, fogo → gelo, gelo → fogo, raio → terra, terra → ar, trevas → luz, veneno → fogo.

Você faz rituais de **ritualismo** e pode usá-los para manipular o seu elemento, se ele estiver na cena.` },
  { name: "Gangue Monstruosa", at: { codex: 30 }, about: "Você não é um monstro, são vários.",
    effect: `Você é um grupo com um líder, mas conta como uma criatura só.

- **Todos por Um:** +5 de dano contra quem não for enxame.
- **Um por Todos:** Resistência a dano que atinge só você; Vulnerabilidade a dano que atinge também outras criaturas.
- PV perdidos são membros derrotados. Na rendição, o líder pode morrer e ser substituído.` },
  { name: "Monarca Destronado", at: { codex: 31 }, about: "O trono demoníaco era seu, mas há herdeiros demais.",
    effect: `**+5 de dano** contra soldados. Em testes opostos contra elites e campeões, dados iguais são **sucesso crítico** (se não for falha crítica).

Você tem uma **fraqueza secreta**. Se falhar em um teste com ela na cena, revele-a e trate como **falha crítica**. Ao superar o evento que a causou, perca essa penalidade, e seus Laços passam a contar como **1 ponto mais fortes**.` },
  { name: "Servo (In?)Fiel", at: { codex: 32 }, about: "Você é o braço direito de outro personagem.",
    effect: `Escolha outro PJ como **suserano**; vocês criam Laços um com o outro. Quando ele fizer um teste com você na cena, ofereça ajuda: seu Apoio tem **sucesso automático** e, em conflito, não gasta seu turno. A cada ajuda aceita, **1 Ponto de Confiança**.

- ${END} receba 1 Ponto de Confiança.
- Com **20**, escolha: **Desafio** (ele prova que não precisa de você; você perde a peculiaridade e ganha um poder heroico) ou **Traição** (você vira vilão e cria outro personagem).` },
  { name: "(Supostamente um) Superchefe", at: { codex: 33 }, about: "Você diz que vira um colosso. Será?",
    effect: `Na primeira vez que entrar em **crise** em um conflito, pode assumir a **Segunda Forma** até o fim da cena: ataques com **multi (2)** e, no seu turno, custos de PV e PM **−5**.

Se cair a 0 PV nela e tiver um Laço de força 3 ou mais, apague 2 emoções dele: recupere **999 PV e PM** e entre na **Forma Final**, com tudo acima, **+4 em testes opostos de força** e **+5 de dano** contra humanoides e demônios. Se cair de novo e puder se sacrificar, é obrigatório.` },
  { name: "Teimoso Cético", at: { codex: 33 }, about: "Monstros e magia? Você não acredita em nada disso.",
    effect: `Ao sofrer qualquer efeito de outra criatura, **bom ou ruim**, role **1d6**: **1–4** funciona e você recebe 1 Ponto de Desconfiança; **5–6** você não é afetado.

${END} receba 1 Ponto de Desconfiança. Com **20**, você lembra de uma pista essencial sobre uma ameaça, perde a peculiaridade e ganha ${HEROIC}, inclusive de outra classe.` },
];

export const quirkSource = (q) => Object.entries(q.at).map(([b, p]) => `${QUIRK_BOOKS[b]}, p. ${p}`).join(" · ");

/** Bônus permanentes de PV/PM/PI vindos de regras opcionais. */
export function optionalMax(player) {
  const b = player?.quirk?.max || {};
  const tech = player?.tech?.on && player.tech.mode !== "hoplo" ? 5 : 0;
  const n = (v) => Number(v) || 0;
  return { quirk: { hp: n(b.hp), mp: n(b.mp), ip: n(b.ip) }, tech: { hp: tech, mp: tech, ip: 0 } };
}

export default quirks;
