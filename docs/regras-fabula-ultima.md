# Regras de Fabula Ultima (`src/libs`)

`src/libs` guarda os catálogos dos livros e as contas da ficha, em JavaScript puro, sem React. As exceções são `classIcons.jsx`, `skillIcons.jsx` e `spellIcons.jsx`, que desenham ícones.

## Princípios

- **Textos próprios.** Descrições de classes, habilidades, poderes heroicos, itens raros, peculiaridades e afins são **resumos escritos para o Aniquimator**, não cópia dos livros. Cada item indica `book` e `page`. Mantenha isso em textos novos.
- **Edição brasileira**, com uma exceção: quando as edições divergem, o site segue a regra do livro em inglês. As erratas ficam listadas (`spellErrata.js`, `rareErrata.js`).
- **Livros** (`book`): `core` (Livro Básico), `high` (Atlas: Alta Fantasia), `techno` (Atlas: Techno Fantasia), `natural` (Atlas: Fantasia Natural), `codex` (Codex Extra), além de `rework` e `homebrew`.
- **Cópia para a ficha.** Ao escolher uma classe, um feitiço ou um item, o catálogo é **copiado** para a ficha. Mudar o catálogo depois não altera fichas existentes. Por isso existem os módulos de errata, que reconhecem cópias antigas e oferecem a troca.

## Catálogos

| Arquivo | Conteúdo |
|---|---|
| [`classes.js`](../src/libs/classes.js) | 74 classes: benefícios (PV/PM/PI extras, proficiências marciais, ritualismo, `spellClasses`) e habilidades (`skillName`, `maxLvl`, `description` como chave de tradução, `specialSkill` para as que mexem em contas). Também traz os dados de alquimia, infusão e magitec do Inventor |
| [`heroicSkills.js`](../src/libs/heroicSkills.js) | Poderes heroicos com livro, página, classes exigidas e requisito |
| [`spellClasses.js`](../src/libs/spellClasses.js) | Tipos de magia de classe (`default`, `arcanist`, `tinkerer-*`, `gamble`, `magichant`, `symbol`, `dance`, `gift`, `therioform`, `pilot-vehicle`, `magiseed`, `cooking`, `invocation`, `deck`). Cada um tem componente e modal próprios em `components/player/spells/` |
| [`equip.js`](../src/libs/equip.js), [`weapons.js`](../src/libs/weapons.js), [`armor.js`](../src/libs/armor.js), [`shields.js`](../src/libs/shields.js), [`weaponCategories.js`](../src/libs/weaponCategories.js) | Armas, armaduras e escudos base, inclusive armas improvisadas |
| [`rareItems.js`](../src/libs/rareItems.js), [`qualityIdeas.js`](../src/libs/qualityIdeas.js) | Itens raros prontos e o sorteio de ideias de qualidade |
| [`effectBoosts.js`](../src/libs/effectBoosts.js) | Lê no texto de um efeito ativo (feitiço, poção, habilidade, símbolo, forma) quanto ele aumenta os atributos e as Defesas. Quem soma é `passives.js`, e `derivePlayer` mostra as parcelas. Nada é gravado: sai junto com o efeito. Atributo à escolha vai no título ("Despertar (Vigor)") ou em `player.passiveChoice["fx:<título>"]`. Bônus condicional ("contra ataques à distância") aparece no cartão da Defesa, mas não soma. O mesmo título vale uma vez; títulos diferentes se somam. Os efeitos vindos da mesa chegam por [`tableEffects.js`](../src/libs/tableEffects.js); nas telas, use `useDerived(player)` no lugar de `useMemo(() => derivePlayer(player))`, para a conta mudar com eles. Texto novo de catálogo: confira em `tests/unit/efeitos-aumentos.test.jsx` |
| [`arcana.js`](../src/libs/arcana.js), [`quirks.js`](../src/libs/quirks.js), [`zeroPowers.js`](../src/libs/zeroPowers.js), [`campActivities.js`](../src/libs/campActivities.js), [`technospheres.js`](../src/libs/technospheres.js), [`magicForms.js`](../src/libs/magicForms.js), [`projects.js`](../src/libs/projects.js), [`opportunities.js`](../src/libs/opportunities.js) | Regras dos Atlas e do Codex: arcanos, peculiaridades, poderes zero, acampamento, tecnosferas, formas mágicas, projetos e oportunidades |
| [`symbolSigils.js`](../src/libs/symbolSigils.js), [`floralistMagiseedData.js`](../src/libs/floralistMagiseedData.js), [`gourmetCookingData.js`](../src/libs/gourmetCookingData.js), [`pilotVehicleData.js`](../src/libs/pilotVehicleData.js) | Dados das magias de classe especiais |
| [`classResources.js`](../src/libs/classResources.js) | Contadores além de PV/PM/PI (ex.: Pontos de Comércio do mercador) e o nível de uma habilidade na ficha |
| [`npcs.js`](../src/libs/npcs.js), [`npcAttacks.js`](../src/libs/npcAttacks.js), [`npcSpells.js`](../src/libs/npcSpells.js) | Contas dos NPCs (PV, PM, Iniciativa, Defesa, Def. Mágica, dano, precisão, magia) e pontos de habilidade disponíveis e usados por espécie, nível, posto e vulnerabilidades |
| [`gmTables.js`](../src/libs/gmTables.js), [`materials.js`](../src/libs/materials.js) | Tabelas do mestre (jornadas, masmorras) e gerador de materiais |
| [`damageTypes.js`](../src/libs/damageTypes.js), [`types.js`](../src/libs/types.js), [`attributes.js`](../src/libs/attributes.js) | Tipos de dano (com cores e palavras-chave para reconhecer no texto) e atributos |

## Contas da ficha

| Arquivo | O que calcula |
|---|---|
| [`playerDerived.js`](../src/libs/playerDerived.js) | `derivePlayer(ficha)`: atributos atuais (cada condição tira um passo, ou seja 2 no dado; aumentos de -3 a +3 passos; limitado a d6–d12), Defesa, Def. Mágica, Iniciativa e PV/PM/PI máximos. Considera armadura, escudos, armas personalizadas, acessório, tecnosferas, peculiaridade, módulo de armadura do veículo, Esquiva e `modifiers`. O acessório equipado também soma aos máximos (`hpModifier`, `mpModifier`, `ipModifier`; `accessoryMax`), e `player-edit.jsx` recalcula `stats.*.max` quando isso muda. Devolve também a **decomposição** de cada valor, usada nas dicas ao passar o mouse |
| [`levelGains.js`](../src/libs/levelGains.js) | O que cada nível dá (janela do "i" no cartão de nível, `LevelInfo.jsx`): opções de cada classe e o que melhora nos níveis 20, 30 e 40. Lê os textos dos poderes e feitiços da ficha; os bônus que só existem em código ficam em `BUILT_IN`, então atualize-o ao mudar uma dessas contas |
| [`playerEquipment.js`](../src/libs/playerEquipment.js) | Equipamento em uso (inclusive Escudos Gêmeos e armas personalizadas), bônus de precisão e dano, `rollAttack` |
| [`customWeaponForm.js`](../src/libs/customWeaponForm.js) | Forma ativa e bônus de defesa das armas personalizadas |
| [`combat.js`](../src/libs/combat.js) | Combate contra NPCs: `damageAfterAffinity` (resistência, imunidade, absorção, guarda), `npcDefenses`, `beats` (acerto com crítico e falha crítica), dano de feitiço, número de turnos por posto, Pontos Ultima de vilão, rolagens de NPC |
| [`liveBattle.js`](../src/libs/liveBattle.js) | O que sai para os jogadores no combate da mesa (veja [Grupos](grupos.md#combate-da-mesa)) |
| [`rolls.js`](../src/libs/rolls.js) | Dados, rolagens das salas, nome da sala (`roomSlug`) |

**NPCs** (`npcs.js`, Livro Básico em inglês, p. 302 a 309): `affinityPoints` dá o custo de cada afinidade (resistência ½, imunidade 1, absorção 1 em cima de uma das duas; o que vem da espécie é grátis, e tirar a fraqueza dela custa ½). `levelDamage` é o +5 dos níveis 20, 40 e 60: nos ataques entra sempre; nas magias, só com `levelDmg`, porque as antigas podem já ter o número somado. `extraDamage` é o Dano melhorado. `npcSpellDamage` (`combat.js`) junta tudo e é a única conta de dano de magia. O acessório (`accessory`) soma os modificadores dele. Os poderes prontos (Voo, Ato final, Efeito de crise, Reação) ficam em `npcPowers.js`.

`ATTRS`, `CONDITIONS` e `BOOSTS` em `playerDerived.js` são a referência de nomes e siglas em português (DES, AST, VIG, VON).

## Usos, momentos e efeitos

| Arquivo | Papel |
|---|---|
| [`skillLimits.js`](../src/libs/skillLimits.js) | Com que frequência uma habilidade pode ser usada (turno, rodada, conflito, cena, descanso, sessão, alvo). Lê o texto ("uma vez por cena") e tem exceções em `SKILLS` e `HEROICS` |
| [`moments.js`](../src/libs/moments.js) | Novo turno, fim da cena, descanso e fim da sessão: liberam usos (`ficha.uses`), encerram danças, formas, jardins, baralhos e efeitos em si, e recarregam cargas. `followGroups` aplica os momentos marcados pelo mestre |
| [`magichant.js`](../src/libs/magichant.js) | Magicanto do Virtuoso: volumes, escalas, tons, texto do verso com os números da ficha, quanto o NH deixa aprender e poderes que entram depois do verso |
| [`attackOptions.js`](../src/libs/attackOptions.js) | O que se liga ao preparar um ataque (Barragem, Chuva de Lâminas, Conhecimento é Poder, Psicocinese, Golpe das Sombras, Quebra-ossos, Tiro de Aviso) e, nos feitiços, Lâmina Mágica e Poder Curativo |
| [`spellConds.js`](../src/libs/spellConds.js) | Condições que um feitiço ofensivo põe no alvo, lidas do texto. Vão no pedido ao mestre (`conds`, `mploss`) e entram no NPC quando ele aceita, menos nos imunes |
| [`triggers.js`](../src/libs/triggers.js) | Poderes que reagem (Absorver PM, Consumir, Agonia, Espírito Indomável, Coração da Escuridão) e quem fica com 1 PV (Piedade, Imbatível) |
| [`selfEffects.js`](../src/libs/selfEffects.js) | Efeitos em si mesmo (`ficha.selfEffects`) e lista de ícones de status |
| [`playtest.js`](../src/libs/playtest.js) | Material de teste oficial (out/2026): poderes heroicos e variantes ainda em teste, com `book: "playtest"`. Inclui a classe `Arcanist-Rework`, que conta como Arcanista nos requisitos (`baseClass`). **Desligado por padrão:** os seletores da ficha só oferecem esse material com `ficha.playtest`; o que a ficha já usa continua valendo (`playtestInUse`). No Mestre e no Gerador a escolha é do aparelho (`PlaytestSwitch`); na Biblioteca, é preciso escolher o livro |
| [`skillTargets.js`](../src/libs/skillTargets.js) | Em quem cada habilidade age (si, aliados, inimigos, outro NPC) |
| [`statusInfo.js`](../src/libs/statusInfo.js), [`groupStatusIcons.js`](../src/libs/groupStatusIcons.js) | Explicação de cada ícone de status e ícones a partir da ficha completa ou do resumo do grupo |
| [`ritualDisciplines.js`](../src/libs/ritualDisciplines.js) | Disciplinas de ritual disponíveis e de onde vem cada uma |

A regra de "quais efeitos acabam em cada momento" (`endsAt`) existe aqui e também em [`server/src/moments.js`](../server/src/moments.js). Mantenha as duas iguais.

## Glossário

[`libs/glossary.js`](../src/libs/glossary.js): termos de regra (condições, Crise, Precisão, Defesas, Iniciativa, crítico, Laços, Pontos de Fabula, afinidades…), cada um com resumo próprio, livro e, quando já conferida, a página. `splitTerms` acha as formas do termo num texto (palavra inteira, a mais longa primeiro, uma vez por bloco; siglas como PI e MD só em maiúsculas). Na ficha, `<Markdown terms>` ([`Term.tsx`](../src/components/shell/Term.tsx)) sublinha os termos nas descrições de habilidades, feitiços e qualidades; passar o mouse ou tocar abre a explicação. O botão **Glossário** da ficha lista todos, com busca. Para acrescentar um termo, ponha a entrada com `match` (formas em minúsculas); só ponha `page` depois de conferir no livro.

## Erratas e textos antigos

Como os catálogos são copiados para as fichas, as correções precisam reconhecer as cópias antigas:

- [`spellErrata.js`](../src/libs/spellErrata.js): feitiços prontos copiados com uma versão anterior. `oldHash` identifica o texto antigo; se a pessoa editou o texto, ele não é tocado.
- [`rareErrata.js`](../src/libs/rareErrata.js): itens raros com valores da edição brasileira depois corrigidos pelo livro em inglês. Só troca o que ainda estiver exatamente igual ao antigo.
- [`savedTexts.js`](../src/libs/savedTexts.js): textos de alquimia, infusões e iguarias gravados na ficha, apontando para a chave atual.
- [`sheetHistory.js`](../src/libs/sheetHistory.js): compara duas versões da ficha por seção e restaura a ficha inteira ou uma seção (usado com o histórico da API).

## Ícones

- Classes, habilidades, feitiços, arcanos e símbolos usam desenhos de game-icons.net (CC BY 3.0), com os autores citados no cabeçalho de cada arquivo de dados.
- Os arquivos grandes (`skillIconData.js` ≈ 250 KB, `spellIconData.js` ≈ 100 KB) são carregados sob demanda por `useSkillIcons` e `useSpellIcons`. O ícone de um feitiço é escolhido por palavras-chave em português no nome e no efeito. `SpellTile` desenha o fundo liso, com o formato da classe (`SPELL_SHAPE`; no Elementalista, a do elemento, em `ELEMENT_SHAPE`; sem formato próprio, um quadradinho): a cor é o tipo de dano (`SPELL_TILE`), vermelho se ofensivo sem tipo e a cor do tema nos demais; com mais de um alvo (`maxTargets`), os pontos embaixo dizem quantos.

## Como adicionar conteúdo

**Uma classe:**

1. Acrescente o objeto em `classList` de [`classes.js`](../src/libs/classes.js), antes da "Blank Class", com `book`, `benefits` e `skills`. Use chaves de tradução para nomes e descrições.
2. Acrescente as traduções (`pt-BR`, e `en` para a chave) em [`translation/data.json`](../src/translation/data.json).
3. Se uma habilidade mexe nas contas, dê a ela um `specialSkill` e trate o caso em `playerDerived.js` ou em `skills.js`.
4. Se a classe tem um tipo de magia novo, acrescente-o em `spellClasses.js` e crie o componente e o modal em `components/player/spells/`.
5. Ícone: `classIcons.jsx` / `classIconPaths.js`.

**Classes do Codex Extra:** são geradas por [`scripts/codex_classes.py`](../scripts/codex_classes.py). O script substitui o bloco entre `// >>> Codex Extra` e `// <<< Codex Extra` em `classes.js` e regrava as traduções correspondentes em `data.json`. Edite os dados no script e rode `python3 scripts/codex_classes.py`. Não edite esse bloco à mão.

**Um poder heroico, item raro ou peculiaridade:** acrescente ao catálogo com `book`, `page` e um resumo próprio.

**Uma correção num item que já foi copiado para fichas:** acrescente a entrada na errata correspondente, com o valor antigo exato.

**Evocar no teste de ritual:** [`RitualInvoke.jsx`](../src/components/player/playerSheet/RitualInvoke.jsx) deixa evocar um Traço (rola de novo os dados escolhidos, quantas vezes quiser) ou um Laço (soma a força, uma vez por teste). Cada evocação gasta 1 Ponto de Fabula por `spendFabula`; numa falha crítica não dá.

**Companheiro do Andarilho:** [`libs/companion.js`](../src/libs/companion.js) calcula PV, ataques e estado a partir da cópia em `classes[].companion`. Companheiro Heroico, Lado a Lado, Está Vivo! e Raízes Simbióticas entram na conta sozinhos quando estão em `classes[].heroic` (`companionPerks`), na versão em inglês: sem +5 de dano no Companheiro Heroico. `companionIssues` avisa quando o NPC foge das regras, sem impedir a escolha. A cópia acompanha o NPC original por [`hooks/useCompanionSync.js`](../src/hooks/useCompanionSync.js), só com a ficha aberta pelo dono.

**Germinação do Floralista:** [`libs/germination.js`](../src/libs/germination.js) guarda a regra do relógio. Ele para em 0–3; ao preencher a 4ª seção, a magissemente sai do jardim e o relógio zera. Telas que avançam o relógio usam `advanceGermination`.

**Efeitos do jardim na mesa:** [`libs/gardenShare.js`](../src/libs/gardenShare.js) lê o texto do efeito da seção atual e diz para quem vale, se é um alvo só, quanto dura e se há tipo de dano a escolher; troca a fórmula pelo número. [`GardenShare.jsx`](../src/components/player/spells/GardenShare.jsx) envia como efeito de grupo (título `Jardim: …`). Os que duram no jardim acompanham o relógio no aparelho do dono: trocam de texto ou saem quando a seção ou a planta muda. O fim da cena tira todos pela API.

## Bônus automáticos (`src/libs/passives.js`)

Habilidades, poderes heroicos e o Arcano fundido somam na ficha sem gravar nada: PV/PM/PI máximos, dano (e Precisão) das armas, dano e tipo dos feitiços, Defesa e Def. Mágica, resistências, imunidades, Astúcia, redução de dano recebido e custo de invocar. Quem consome: `playerDerived.js`, `playerEquipment.js`, `spellCost.js`, `BattleInbox` e os painéis do mestre.

- Os nomes são a chave (`skillName`, `heroic.name`, nome do Arcano): renomear no catálogo exige atualizar aqui. Habilidades inventadas não entram.
- Cada efeito pode ser desligado no cartão "Bônus automáticos" (`player.passivesOff`).
- Afinidades (`affinityBreakdown`): cada uma guarda a origem. Duas Resistências de fontes diferentes viram Imunidade (decisão da mesa, o livro não soma); Resistente anula Vulnerável; Imune e Absorve prevalecem (pág. 92) e Resistência nunca vira Absorção. A mesma fonte não conta duas vezes. Equipamentos não entram: marque na ficha.
- Feitiços, danças, Símbolo de Proteção e magissementes que dão Resistência estão em `src/libs/resistSources.js`; o tipo vai no título do efeito ("Mortalha Elemental (Fogo)") ou em `player.passiveChoice`.
- O que depende da jogada (Golpe Baixo, Cataclismo, Coração Ardente) é só lembrete.
- `live: true` = depende da situação e está valendo agora; vira status (`selfStatusList`), junto com forma mágica, magissemente e veículo.
- O resumo para os outros membros da mesa (`server/src/charstate.js`) leva Arcano, forma, magissemente e veículo, mas não os bônus automáticos.

## Arcano da Forja

Ao dispensar por vontade própria, a ficha abre `ForgeDialog`: cria arma, armadura ou escudo básico (`src/libs/forge.js`), equipa, guarda ou oferece a um aliado (mesmo fluxo de "Dar item"). Arma causa fogo no lugar de físico; o item forjado antes (`forged: true`) sai da própria ficha.
