// Alquimia, infusões e iguarias gravam o texto na ficha. Aqui cada texto antigo do
// site aponta para a chave do texto atual; o que a pessoa escreveu por conta própria
// não está na lista e passa intacto.
const OLD_TEXT = {
  "Você ou um aliado que você pode ver está presente na cena.":
    "You or one ally you can see that is present on the scene",
  "Um inimigo que você pode ver que está presente na cena":
    "One enemy you can see that is present on the scene",
  "Você e todos os aliados presentes na cena":
    "You and every ally present on the scene",
  "Cada inimigo presente na cena":
    "Every enemy present on the scene",
  "sofre 20 de dano venenoso":
    "suffers 20 poison damage",
  "recupera 30 pontos de vida":
    "recovers 30 Hit Points",
  "sofre 20 danos de ar. Esta quantidade aumenta para 30 de dano se você estiver no nível 20 ou superior, ou para 40 de dano se você estiver no nível 40 ou superior.":
    "suffers 20 air damage. This amount increases to 30 damage if you are level 20 or higher, or to 40 damage if you are level 40 or higher",
  "sofre 20 danos elétricos. Esta quantidade aumenta para 30 de dano se você estiver no nível 20 ou superior, ou para 40 de dano se você estiver no nível 40 ou superior.":
    "suffers 20 bolt damage. This amount increases to 30 damage if you are level 20 or higher, or to 40 damage if you are level 40 or higher",
  "sofre 20 de dano de trevas. Esta quantidade aumenta para 30 de dano se você estiver no nível 20 ou superior, ou para 40 de dano se você estiver no nível 40 ou superior.":
    "suffers 20 dark damage. This amount increases to 30 damage if you are level 20 or higher, or to 40 damage if you are level 40 or higher",
  "sofre 20 danos de terra. Esta quantidade aumenta para 30 de dano se você estiver no nível 20 ou superior, ou para 40 de dano se você estiver no nível 40 ou superior.":
    "suffers 20 earth damage. This amount increases to 30 damage if you are level 20 or higher, or to 40 damage if you are level 40 or higher",
  "sofre 20 de dano de fogo. Esta quantidade aumenta para 30 de dano se você estiver no nível 20 ou superior, ou para 40 de dano se você estiver no nível 40 ou superior.":
    "suffers 20 fire damage. This amount increases to 30 damage if you are level 20 or higher, or to 40 damage if you are level 40 or higher",
  "sofre 20 danos de gelo. Esta quantidade aumenta para 30 de dano se você estiver no nível 20 ou superior, ou para 40 de dano se você estiver no nível 40 ou superior.":
    "suffers 20 ice damage. This amount increases to 30 damage if you are level 20 or higher, or to 40 damage if you are level 40 or higher",
  "ganha resistência a danos de ar e fogo até o final da cena":
    "gains Resistance to air and fire damage until the end of the scene",
  "ganha resistência a danos por raio e gelo até o final da cena":
    "gains Resistance to bolt and ice damage until the end of the scene",
  "ganha resistência a danos de trevas e de terra até o final da cena":
    "gains Resistance to dark and earth damage until the end of the scene",
  "sofre enfurecido":
    "suffers enraged",
  "sofre envenenado":
    "suffers poisoned",
  "sofre atordoado, abalado, lento e fraco":
    "suffers dazed, shaken, slow and weak",
  "recupera de todos os efeitos de condição":
    "recovers from all status effects",
  "recupera 50 pontos de vida e 50 pontos mentais":
    "recovers 50 Hit Points and 50 Mind Points",
  "recupera 100 pontos de vida":
    "recovers 100 Hit Points",
  "recupera 100 pontos mentais":
    "recovers 100 Mind Points",
  "recupera 100 pontos de vida e 100 pontos mentais":
    "recovers 100 Hit Points and 100 Mind Points",
  "Cada um dos alvos desta **iguaria** se recupera do efeito de status **(escolha um: atordoado; enfurecido; envenenado; abalado; lento; fraco)**.":
    "gourmet_delicacy_effect_1",
  "Cada um dos alvos desta **iguaria** sofre o efeito de status **(escolha um: atordoado; abalado; lento; fraco)**.":
    "gourmet_delicacy_effect_2",
  "Cada alvo desta **iguaria** recupera 40 Pontos Mentais. Essa quantidade aumenta para 50 se você for **nível 30 ou superior**.":
    "gourmet_delicacy_effect_4",
  "Esta **iguaria** causa 20 **(escolha uma opção: ar; raio; terra; fogo; gelo; veneno)** de dano a cada um de seus alvos. Essa quantidade aumenta para 30 de dano se você for **nível 30 ou superior**.":
    "gourmet_delicacy_effect_5",
  "Até o final do seu próximo turno, cada fonte que causa **(escolha uma: ar; raio; terra; fogo; gelo; veneno)** de dano causa 5 de dano extra a cada um dos alvos desta **iguaria**.":
    "gourmet_delicacy_effect_6",
  "Cada um dos alvos desta **iguaria** não pode executar a ação de **Habilidade** durante seu próximo turno.":
    "gourmet_delicacy_effect_9",
  "Cada um dos alvos desta **iguaria** ganha Resistência a **(escolha um: ar; raio; terra; fogo; gelo; veneno)** de dano até o final do seu próximo turno.":
    "gourmet_delicacy_effect_10",
  "Cada um dos alvos desta **iguaria** trata seu **(escolha uma: Destreza; Astúcia; Vigor; Vontade)** como se fosse um dado de tamanho maior (até um máximo de **d12**) até o final do seu próximo turno.":
    "gourmet_delicacy_effect_11",
  "Durante o próximo turno de cada um dos alvos desta **iguaria**, todo o dano que eles causam se torna **(escolha um: ar; raio; terra; fogo; gelo; veneno)** e seu tipo não pode mudar.":
    "gourmet_delicacy_effect_12",
  "Cada alvo desta **iguaria** sofre a condição **(escolha uma: atordoado; enfurecido; envenenado; abalado; lento; fraco)**.":
    "gourmet_delicacy_effect_2",
  "Esta **iguaria** causa 20 de dano de **(escolha um: fogo; gelo; raio; terra; veneno)** a cada um de seus alvos. Essa quantidade aumenta para 30 se você for **nível 30 ou superior**.":
    "gourmet_delicacy_effect_5",
  "Até o final do seu próximo turno, cada fonte de dano de **(escolha um: fogo; gelo; raio; terra; veneno)** causa 5 de dano extra a cada um dos alvos desta **iguaria**.":
    "gourmet_delicacy_effect_6",
  "Cada alvo desta **iguaria** ganha Resistência a dano de **(escolha um: fogo; gelo; raio; terra; veneno)** até o final do seu próximo turno.":
    "gourmet_delicacy_effect_10",
  "Durante o próximo turno de cada alvo desta **iguaria**, todo o dano que ele causar se torna de **(escolha um: fogo; gelo; raio; terra; veneno)**, e esse tipo não pode mudar.":
    "gourmet_delicacy_effect_12",
};

/** Versão atual de um texto do site que ficou gravado na ficha. */
export const currentText = (text, t) => t(OLD_TEXT[text] || text);

const OLD_INFUSION = { Cryo: "Crio", Pyro: "Piro", Veneno: "Peçonha" };
export const infusionName = (name, t) => OLD_INFUSION[name] || t(name);
