# Gera as classes do Codex Extra (Jambô, 2025) para src/libs/classes.js e
# as traduções para src/translation/data.json.
#
# Os textos são RESUMOS das regras escritos para o Aniquimator (não são cópia
# do livro). Para o texto completo, consulte o Codex Extra na página indicada.
#
# Uso: python3 scripts/codex_classes.py

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOK = "codex"

# chave -> (nome pt-BR, nível máximo, resumo pt-BR)
CLASSES = [
    {
        "key": "Astrologer",
        "pt": "Astrólogo",
        "page": 40,
        "benefits": {"hp": 0, "mp": 5, "ip": 0, "armor": False, "shields": False, "melee": False, "ranged": False},
        "skills": [
            ("Boitata Constellation", "Constelação do Boitatá", 3,
             "Use uma ação e gaste **5 PM**: faça um teste de **【AST + VON】** contra a Def.M de um inimigo que você possa ver; se acertar, ele sofre **(NP × 10)** de dano de **fogo**. "
             "Se consumir uma **carga celeste**, uma criatura que você possa ver fica Resistente a fogo até o fim da cena. "
             "Gera **(NP) cargas solares** (duram até o fim da cena)."),
            ("Boto Constellation", "Constelação do Boto", 3,
             "Use uma ação e gaste **5 PM** em um aliado que você possa ver: até o fim da cena, ele pode trocar um Atributo de um teste por **AST** ou **VON**. "
             "Se consumir uma **carga solar**, ele também recebe **+1** nesse teste. "
             "Gera **(NP) cargas estelares**."),
            ("Golden Dog Constellation", "Constelação do Cão Dourado", 3,
             "Use uma ação e gaste **10 PM** para amaldiçoar um inimigo que você possa ver: até o início do seu próximo turno, toda fonte de dano de **luz** causa **+(NP)** de dano a ele. "
             "Se consumir uma **carga estelar**, o dano de luz contra ele também ignora Imunidades e Resistências. "
             "Gera **(NP) cargas meteóricas**."),
            ("Rasga-mortalha Constellation", "Constelação da Rasga-mortalha", 1,
             "Você pode fazer rituais de **ritualismo**. Também pode usar ritualismo para consultar as estrelas sobre eventos futuros, obter conhecimento de lendas e realizar pequenos desejos."),
            ("Saci Constellation", "Constelação do Saci", 3,
             "Use uma ação e gaste **10 PM** em um aliado que você possa ver: no próximo turno dele, ele pode fazer **Equipamento, Guarda, Estudo ou Objetivo** sem usar uma ação. "
             "Se consumir uma **carga meteórica**, ele também pode fazer um ataque livre (a RA do teste de Precisão conta como 0 para o dano). "
             "Gera **(NP) cargas celestes**."),
        ],
    },
    {
        "key": "Outlaw",
        "pt": "Bandoleiro",
        "page": 42,
        "benefits": {"hp": 0, "mp": 0, "ip": 2, "armor": False, "shields": False, "melee": True, "ranged": True},
        "skills": [
            ("Cabra da Peste", "Cabra da Peste", 5,
             "Uma vez por cena, **em crise**, use uma ação e gaste **1 Ponto de Fabula**: recupere-se de todas as condições e recupere **(NP × 10) PV**. "
             "Se gastar **1 Ponto de Ultima** no lugar, também recupera **(NP × 10) PM**."),
            ("Gang Leader", "Líder de Bando", 1,
             "Ao liderar um **teste em grupo**, se um ou mais apoiadores tiverem um Laço com você, some as **duas maiores forças** desses Laços (em vez de só a maior)."),
            ("Redistribute Wealth", "Redistribuir Riquezas", 3,
             "No fim de um conflito em que um **vilão** chegou a 0 PV, você recebe **(1d6 × NP) PI** para distribuir entre os PJs. "
             "Se o vilão terminar o conflito com mais de 1 Ponto de Ultima, você **rouba 1** dele (só pode guardar 1 por vez)."),
            ("Sertanejo", "Sertanejo", 1,
             "Você tem ligação com uma região árida e distante da chamada civilização: descreva-a e defina com o grupo o que é ser sertanejo no seu mundo. "
             "Essa região conta como uma **segunda Origem**. Ao evocá-la com um Ponto de Fabula, você pode gastar um **Ponto de Ultima** no lugar."),
            ("Valhacouto", "Valhacouto", 3,
             "No fim de um descanso, gaste **1 Ponto de Fabula**: seu bando traz **(NP + 1) Suprimentos**, que duram até você usar este poder de novo. "
             "Gaste 1 Suprimento para **rolar de novo** um teste de Viagem ou para criar uma **barraca mágica**. "
             "Se gastar 1 Ponto de Ultima ao usar o poder, traga **+2** Suprimentos."),
        ],
    },
    {
        "key": "Magic Knight",
        "pt": "Cavaleiro Mágico",
        "page": 48,
        "benefits": {"hp": 0, "mp": 5, "ip": 0, "armor": True, "shields": True, "melee": False, "ranged": False},
        "skills": [
            ("Wounded Soul", "Alma Ferida", 5,
             "Uma vez por cena, ao **entrar em crise**, crie um **Laço de desconfiança** com até **(NP)** inimigos que você possa ver; esses Laços duram até o fim da cena e não exigem apagar outros. "
             "Se excederem seu limite de Laços, escolha Laços atuais na mesma quantidade: eles ficam suspensos até o fim da cena."),
            ("Burning Heart", "Coração Ardente", 3,
             "Sob uma **forma mágica**, ao evocar um Laço de **desconfiança, inferioridade e/ou ódio** em um teste de Precisão ou de Magia que causa dano, cause **+(NP × 2)** de dano do mesmo tipo."),
            ("Heart's Impulse", "Impulso do Coração", 1,
             "O custo de **Magitransformação** diminui em PM igual ao número de Laços com **admiração, lealdade e/ou afeto** que você tem (mínimo de 20 PM)."),
            ("Magitransformation", "Magitransformação", 3,
             "Cada vez que adquirir este poder, crie uma nova **forma mágica**. Use uma ação e gaste **25 PM** para assumir uma forma que você tenha.\n\n"
             "**Forma mágica** = 1 motivação + 1 aura + 2 focos (Codex Extra, p. 50-51):\n"
             "- **Motivação:** *afeto* (afeta aliados presentes com quem você tem Laço) ou *raiva* (afeta inimigos presentes com quem você tem Laço).\n"
             "- **Aura:** *fraqueza*, *coragem*, *tolice* ou *zelo*. Com afeto, os alvos ficam **imunes** a fraco, abalado, atordoado ou lento (respectivamente); com raiva, os alvos **sofrem** essa condição.\n"
             "- **Focos** (cada um dá arma, armadura e tipo de dano dos seus ataques): ardente (arma de fogo ou arco; fogo), brilhante (espada; luz), celeste (arma arcana; ar), congelante (luta ou arremesso; gelo), eletrizante (lança; raio), rochoso (arma pesada ou malho; terra), sombrio (adaga; trevas).\n"
             "Os efeitos duram até o fim da cena ou até você sair da forma, morrer ou ficar inconsciente."),
            ("Enhanced Transformation", "Transformação Aprimorada", 3,
             "Cada vez que adquirir este poder, escolha a arma ou a armadura de uma de suas formas mágicas. No fim de cada descanso, aplique ou troque nela uma **característica** como se fosse um item raro, "
             "aprovada pelo mestre e com valor de até **(40 × seu nível) zênites**."),
        ],
    },
    {
        "key": "Soulforger",
        "pt": "Forjador de Almas",
        "page": 52,
        "benefits": {"hp": 0, "mp": 0, "ip": 2, "armor": False, "shields": False, "melee": False, "ranged": False},
        "skills": [
            ("Animate Weapon", "Animar Arma", 4,
             "No seu turno, use uma ação e gaste **1 Ponto de Alma** para animar uma arma equipada: ela flutua, libera a mão e perde (e não pode ganhar) a propriedade multi. "
             "No fim de cada rodada, ela faz um ataque com o teste de Precisão dela (a RA conta como 0 para o dano). Dura **(NP) rodadas** ou até você animar outra."),
            ("Collect Souls", "Coletar Almas", 5,
             "Quando um inimigo chega a 0 PV em um conflito, você pode aprisionar sua alma e ganhar **1 Ponto de Alma** (máximo **NP + 1**). "
             "Cada ponto guarda da criatura: a **espécie**, um **Traço**, um **tipo de dano** que ela absorve ou resiste (exceto físico) e, se houver, um **feitiço ofensivo**. O mestre informa esses dados."),
            ("Forge Quality", "Forjar Característica", 1,
             "Use a ação Inventário e gaste **10 PM ou 1 Ponto de Alma** para moldar numa arma ao seu alcance uma característica de arma de até **(500 + nível × 40) zênites**, até o fim da cena (uma por item). "
             "Com Ponto de Alma, a arma ganha um benefício pela espécie: *construto* −1 em todo dano sofrido; *demônio* Resistência ao tipo do ponto; *elemental* dano do tipo do ponto ignora Resistências e Imunidades; "
             "*fera* +2 de dano; *humanoide* pode usar mesmo se for marcial; *monstro* crítico também com duplo 5; *morto-vivo* o alvo não recupera PV até o fim do próximo turno dele; *planta* imunidade a abalado ou atordoado."),
            ("Forge Spell", "Forjar Feitiço", 5,
             "Cada vez que adquirir este poder, escolha um **feitiço ofensivo de elementalista**. Use a ação Inventário e gaste **10 PM ou 1 Ponto de Alma** para infundi-lo numa arma ao seu alcance: "
             "até o fim da cena, um PJ com ela equipada pode lançá-lo **uma vez** com a ação Feitiço, usando a fórmula de Precisão da arma como teste de Magia. "
             "Com Ponto de Alma, você pode infundir o feitiço guardado no ponto."),
            ("Manifest Weapon", "Manifestar Arma", 1,
             "No seu turno em um conflito, use a ação Equipamento e gaste **10 PM ou 1 Ponto de Alma** para manifestar uma **arma básica** (a anterior some). Se tiver mão livre, pode equipá-la; "
             "com ela, troque um Atributo do teste de Precisão por **VON**. Com Ponto de Alma, o dano dela vira o tipo do ponto (fixo) e, uma vez por cena, você pode evocar o Traço do ponto."),
        ],
    },
    {
        "key": "Crimson Blade",
        "pt": "Lâmina Carmesim",
        "page": 56,
        "benefits": {"hp": 5, "mp": 0, "ip": 0, "armor": False, "shields": True, "melee": True, "ranged": False},
        "skills": [
            ("Red Arsenal", "Arsenal Vermelho", 1,
             "Use uma ação e gaste **5 PV** para cobrir de sangue uma arma corpo a corpo equipada até o fim da cena: ela atinge alvos que só poderiam ser atingidos à distância, "
             "e um alvo voando que for atingido é forçado a pousar. **Em crise**, o poder não custa PV e você pode fazer um ataque livre na mesma ação."),
            ("Bloodbending", "Dobrar Sangue", 1,
             "Use uma ação e gaste **20 PM**: escolha um ataque básico ou feitiço conhecido de um inimigo que você possa ver e faça um teste oposto de **【VON + VIG】**. "
             "Se vencer, ele é obrigado a usar essa ação no próximo turno dele contra um alvo que você escolher."),
            ("Scarlet Shield", "Escudo Escarlate", 2,
             "Enquanto estiver **em crise**, sua Defesa e Defesa Mágica aumentam em **(NP)**."),
            ("Bloody Frenzy", "Frenesi Sanguinolento", 4,
             "Ao tirar um **sucesso crítico** em um ataque corpo a corpo, você pode gastar a oportunidade para recuperar **(NP × 10) PV**."),
            ("Hemophagy", "Hemofagia", 5,
             "Uma vez por rodada, quando outra criatura fizer você perder PV, gaste **10 PV** para fazer um ataque livre contra ela (depois que a ação dela terminar). "
             "Se acertar, em vez do dano da arma, cause **(NP + RA)** de dano físico."),
        ],
    },
    {
        "key": "Trickster",
        "pt": "Malandro",
        "page": 58,
        "benefits": {"hp": 0, "mp": 0, "ip": 2, "armor": False, "shields": False, "melee": False, "ranged": True},
        "skills": [
            ("Sweet-talk", "Engabelar", 3,
             "Uma vez por cena, quando um aliado ou inimigo que você possa ver fizer um teste, gaste **10 PM**: faça o mesmo teste com bônus ou penalidade (você escolhe) igual a **(NP)**. "
             "Você pode trocar o seu resultado com o dele. Até o fim da cena, pode usar o resultado que ficou com você como rolagem de um teste seu."),
            ("Exploit Weakness", "Explorar Fraqueza", 1,
             "No começo do seu turno, gaste **10 PM** para fazer a ação **Estudo** sem usar uma ação (antes ou depois da sua ação), com teste aberto de **【AST + DES】**."),
            ("Gambiarra", "Gambiarra", 4,
             "Uma vez por cena, use a ação Inventário e gaste até **(NP × 2) PI** para improvisar numa arma equipada. A cada 2 PI escolha: **+1** em Precisão; **+2** de dano; **+1** em testes de Objetivo; ou ataques causam dano de **veneno**. "
             "Tudo dura até o fim da cena, quando a gambiarra se desfaz."),
            ("Opportunist Strike", "Golpe Aproveitador", 3,
             "Ao atacar **uma única criatura** que esteja sofrendo uma ou mais condições, troque um dos Atributos do teste de Precisão por **DES** e receba **+(NP)** nesse teste."),
            ("Jeitinho", "Jeitinho", 2,
             "Quando um aliado passar num teste para preencher ou apagar seções de um relógio, gaste até **(NP × 20) PM**: a cada 20 PM, preencha ou apague **+1 seção**. "
             "Depois, você não pode fazer testes nesse relógio até o fim do seu próximo turno."),
        ],
    },
]

LANGS = ["en", "it", "de", "pl", "fr", "es", "pt-BR", "zh"]


def camel(s):
    return re.sub(r"[^A-Za-z0-9]", "", s.title().replace("'", ""))


def js_class(c):
    b = c["benefits"]
    skills = []
    for key, _pt, max_lvl, _desc in c["skills"]:
        skills.append(
            "      {\n"
            f'        skillName: {json.dumps(key)},\n'
            "        currentLvl: 0,\n"
            f"        maxLvl: {max_lvl},\n"
            f'        description: {json.dumps(camel(key) + "_codex_desc")},\n'
            '        specialSkill: "",\n'
            "      },"
        )
    return (
        "  {\n"
        f'    name: {json.dumps(c["key"])},\n'
        f'    book: "{BOOK}",\n'
        "    benefits: {\n"
        f'      hpplus: {b["hp"]},\n'
        f'      mpplus: {b["mp"]},\n'
        f'      ipplus: {b["ip"]},\n'
        "      isCustomBenefit: false,\n"
        "      martials: {\n"
        f'        armor: {str(b["armor"]).lower()},\n'
        f'        shields: {str(b["shields"]).lower()},\n'
        f'        melee: {str(b["melee"]).lower()},\n'
        f'        ranged: {str(b["ranged"]).lower()},\n'
        "      },\n"
        "      rituals: {\n"
        "        ritualism: false,\n"
        "      },\n"
        "      spellClasses: [],\n"
        "    },\n"
        "    skills: [\n" + "\n".join(skills) + "\n    ],\n"
        "  },\n"
    )


def entry(key, text):
    return {"key": key, **{lang: text for lang in LANGS}}


def main():
    # classes.js: insere antes da "Blank Class", substituindo um bloco anterior se houver
    cls_path = ROOT / "src/libs/classes.js"
    src = cls_path.read_text(encoding="utf8")
    start_tag = "  // >>> Codex Extra (gerado por scripts/codex_classes.py)\n"
    end_tag = "  // <<< Codex Extra\n"
    block = start_tag + "".join(js_class(c) for c in CLASSES) + end_tag
    if start_tag in src:
        a = src.index(start_tag)
        b = src.index(end_tag) + len(end_tag)
        src = src[:a] + block + src[b:]
    else:
        anchor = '  {\n    name: "Blank Class",'
        assert anchor in src, "âncora 'Blank Class' não encontrada"
        src = src.replace(anchor, block + anchor, 1)
    cls_path.write_text(src, encoding="utf8")

    # traduções
    data_path = ROOT / "src/translation/data.json"
    data = json.loads(data_path.read_text(encoding="utf8"))
    new = [entry("codex", "Codex Extra")]
    for c in CLASSES:
        new.append(entry(c["key"], c["pt"]))
        for key, pt, max_lvl, desc in c["skills"]:
            new.append(entry(key, pt))
            new.append(entry(camel(key) + "_codex_desc", f"{desc}\n\n*Resumo das regras. Codex Extra, p. {c['page']}.*"))
    keys = {e["key"] for e in new}
    data = [d for d in data if d["key"] not in keys] + new
    data_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(f"{len(CLASSES)} classes, {len(new)} traduções")


if __name__ == "__main__":
    main()
