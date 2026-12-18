// O que cada disciplina de ritual alcança e os exemplos do Livro Básico (p. 112–121
// e artefatos, p. 288–291). Textos próprios: resumo, não cópia do livro.

/** power/area: valores da calculadora. Sem area = o livro só diz a potência. */
export const RITUAL_DETAILS = {
  arcanism: {
    about: "Você puxa o poder dos Arcanos a que está vinculado. O efeito precisa combinar com os domínios de pelo menos um deles.",
    uses: ["Qualquer efeito mágico que caiba nos domínios dos seus Arcanos"],
    note: "Novos vínculos abrem novos rituais: cada Arcano traz os próprios domínios.",
    page: "p. 112 e 118",
    examples: [],
  },
  chimerism: {
    about: "Magia aprendida com feras e monstros: imita os dons deles ou mexe com a natureza das criaturas.",
    uses: ["Deixar os sentidos mais aguçados", "Enxergar pelos olhos de um animal", "Acalmar um monstro em fúria"],
    note: "Ao adquirir o poder, você escolhe se o teste usa 【AST + VON】 ou 【VIG + VON】.",
    page: "p. 113 e 118",
    examples: [
      { title: "Desfazer a forma animal", text: "Trazer de volta alguém preso em forma de bicho depois que o artefato que o transformou se perdeu.", power: "extreme", page: "p. 291" },
    ],
  },
  elementalism: {
    about: "Controla o fluxo de almas que liga ar, terra, fogo e água, e o que nasce da mistura deles, como magma, nevasca e nuvens.",
    uses: ["Caminhar sobre a água", "Dar forma à rocha", "Apagar incêndios", "Trazer chuva ou levantar ciclones"],
    page: "p. 113 e 118",
    examples: [
      { title: "Esfera de fogo contra o motor", text: "Conjurar uma grande bola de fogo para destruir o motor de uma aeronave.", fail: "pode nascer uma tempestade de fogo fora de controle.", power: "major", area: "small", page: "p. 120" },
      { title: "Mudar o clima da região", text: "Criar vento, neve ou nuvens ao redor, como faz um dos artefatos do livro. Mudar o clima por um tempo é potência maior.", power: "major", page: "p. 119 e 288" },
    ],
  },
  entropism: {
    about: "Busca o vazio entre as estrelas, fora do fluxo de almas. Distorce tempo e espaço e dissolve matéria, almas e magia.",
    uses: ["Fazer a matéria envelhecer e se desfazer", "Mexer no fluxo do tempo", "Teletransportar criaturas ou objetos"],
    note: "É uma das disciplinas mais arriscadas: quanto maior a ambição, pior a falha.",
    page: "p. 113 e 118",
    examples: [
      { title: "Voltar o tempo de uma máquina", text: "Fazer um mecanismo quebrado funcionar de novo por alguns instantes.", fail: "a máquina e o que estiver perto podem envelhecer e virar pó.", power: "medium", area: "individual", page: "p. 120" },
      { title: "Trocar o dia pela noite", text: "Mexer no ciclo do dia e da noite em volta, como faz um dos artefatos do livro. O livro não define a potência.", page: "p. 288" },
    ],
  },
  ritualism: {
    about: "Só existe em forma de ritual. Serve para manipular, perceber, prender ou liberar a energia mágica de um lugar, objeto, mecanismo ou relíquia.",
    uses: ["Tirar a magia de um objeto", "Ativar um circuito de almas", "Perceber se há magia por perto"],
    note: "Vem como benefício de várias classes de magia, menos a de Arcanista.",
    page: "p. 113 e 118",
    examples: [
      { title: "Barreira contra a avalanche", text: "Erguer um escudo de energia que protege um castelo inteiro.", fail: "a energia se solta de uma vez e pode causar um cataclismo.", power: "extreme", area: "huge", page: "p. 120" },
      { title: "Separar uma alma do rio das almas", text: "Isolar a consciência de alguém que morreu, com ajuda de um artefato. Fica mais fácil se a morte for recente ou se houver um laço forte.", fail: "a alma pode se perder ou ficar presa.", power: "extreme", page: "p. 290" },
    ],
  },
  spiritism: {
    about: "Trabalha com a energia das almas vivas: emoções, ânimo e força vital.",
    uses: ["Perceber quem está por perto e o que sente", "Fazer alguém dormir", "Dar coragem a alguém"],
    note: "Mexer muito com os sentimentos dos outros assusta as pessoas. Espere consequências na história.",
    page: "p. 113 e 118",
    examples: [
      { title: "Perceber hostilidade", text: "Descobrir se uma pessoa tem más intenções.", fail: "você pode despertar nela uma emoção ruim e intensa.", power: "minor", area: "individual", page: "p. 120" },
    ],
  },
};

/** Exemplos gerais do livro (p. 119), sem disciplina definida. */
export const POWER_EXAMPLES = {
  minor: ["um lampejo de luz", "bloquear uma passagem", "quebrar um vidro"],
  medium: ["criar uma ilusão", "tratar uma doença", "localizar alguém ou algo", "sentir emoções", "dar energia por pouco tempo"],
  major: ["sentir pensamentos", "influenciar emoções", "dissipar uma maldição", "mudar o clima por um tempo", "dar energia por muito tempo"],
  extreme: ["enfraquecer uma divindade", "impedir uma catástrofe", "mudar uma criatura ou um lugar por uma semana"],
};
export const AREA_EXAMPLES = {
  individual: ["uma pessoa", "uma porta", "uma árvore", "uma arma"],
  small: ["algumas pessoas", "uma criatura grande", "um cômodo ou cabana", "um vagão de trem"],
  large: ["uma multidão", "uma casa", "um galeão ou aeronave", "um salão de castelo", "uma criatura gigante"],
  huge: ["uma fortaleza", "um lago", "o topo de uma montanha", "uma aldeia", "um quarteirão"],
};

/** O que nenhum ritual faz (p. 118). */
export const RITUAL_LIMITS = [
  "Causar dano direto (dano colateral pode acontecer)",
  "Dar ou tirar condições",
  "Dar ou tirar PV, PM, PI, Pontos de Fabula ou Pontos Ultima",
  "Copiar o efeito mecânico de um feitiço ou poder (voar ou teletransportar, como narrativa, pode)",
  "Criar criaturas ou equipamentos, ou dar a eles habilidades permanentes",
];
