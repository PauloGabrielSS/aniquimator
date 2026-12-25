import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { DoorOpen, Hand, Send, Backpack, BookOpen, Footprints, Search, Shield, Sparkles, Sword, Target, Wand2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/**
 * Tipos de ação de um turno no conflito (Livro Básico de Fabula Ultima, capítulo de conflitos).
 * Resumos próprios, nunca o texto do livro.
 */
const ACTIONS = [
  [Sword, "Ataque", "Ataca com uma arma equipada (ou sem arma): teste de Precisão contra a Defesa do alvo. Acertando, o dano é o maior dado do teste mais o dano da arma."],
  [Wand2, "Feitiço", "Gasta os PM de um feitiço que conhece. Os ofensivos fazem um teste de Magia contra a Defesa Mágica do alvo."],
  [Sparkles, "Habilidade", "Usa uma habilidade de classe ou heroica que pede uma ação, como diz a habilidade."],
  [Shield, "Guarda", "Uma vez por turno, até o começo do seu próximo turno: Resistência a todos os tipos de dano, +2 nos testes opostos a você, e pode proteger uma criatura, impedindo ataques corpo a corpo contra ela."],
  [Footprints, "Atrapalhar", "Tenta pôr uma condição num inimigo (como lento, atordoado, fraco ou abalado) com um teste que o mestre define."],
  [Search, "Estudar", "Teste de [AST + AST] para saber de um inimigo: 10+, 13+ e 16+ revelam cada vez mais da ficha dele."],
  [Target, "Objetivo", "Trabalha num relógio da cena: no teste, o sucesso enche 1 seção, mais 1 passando da dificuldade por 3 e mais 2 passando por 6 (p. 53)."],
  [Backpack, "Inventário", "Gasta Pontos de Inventário para usar um item, como uma poção ou um elixir, em si ou em alguém por perto."],
  [Wrench, "Equipamento", "Troca o que está equipado: arma, escudo, armadura ou acessório."],
  [BookOpen, "Outra coisa", "Qualquer outra ação que faça sentido na cena, com o mestre dizendo se pede teste e qual."],
];

/** Ações menores (Livro Básico, p. 66): coisas rápidas que acompanham a ação principal do turno. Resumo próprio. */
const MINOR = [
  [Hand, "Pegar ou soltar um item", "Pegue algo do chão ou largue o que segura. Uma arma, escudo ou acessório pego pode ser equipado na hora, se houver espaço livre (p. 122); o que for largado deixa de estar equipado. Reorganizar o equipamento continua pedindo a ação Equipamento."],
  [Send, "Passar um item", "Jogue rapidamente para outro personagem algo que esteja segurando."],
  [DoorOpen, "Mexer no ambiente", "Uma interação pequena: abrir uma porta destrancada, puxar uma alavanca, chutar uma tábua por cima de um buraco."],
];
const MINOR_NOTES = [
  "Podem vir antes, depois e às vezes durante a ação principal; o mestre decide o que cabe num turno e o que conta como ação menor.",
  "Se precisa de teste, não é ação menor: vira a ação principal do turno.",
  "Dar estilo à ação (a coreografia da espada, o cântico do feitiço, a mistura da poção) não gasta tempo.",
];

/** Botão "Tipos de ações": o que um personagem pode fazer no turno e como cada coisa funciona. */
export default function ActionTypes({ isMobile }) {
  const [tab, setTab] = useState("main");
  const list = tab === "main" ? ACTIONS : MINOR;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="ghost" title="Tipos de ações">
          <BookOpen /> {!isMobile && "Tipos de ações"}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="tw flex max-h-[70vh] w-[26rem] max-w-[calc(100vw-1rem)] flex-col gap-2 overflow-y-auto p-3">
        <p className="m-0 text-sm font-semibold">Tipos de ações</p>
        <div role="tablist" aria-label="Tipos de ações" className="grid grid-cols-2 rounded-lg bg-muted p-0.5">
          {[["main", "Ação"], ["minor", "Ação menor"]].map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-8 rounded-md text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", tab === k ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {label}
            </button>
          ))}
        </div>
        <p className="m-0 text-xs text-muted-foreground">
          {tab === "main" ? "No seu turno, cada personagem faz uma ação principal. Os NPCs elite e campeões têm mais de um turno por rodada." : "Coisas rápidas que acompanham a ação principal do turno (p. 66)."}
        </p>
        <ul role="tabpanel" className="m-0 flex list-none flex-col gap-2 p-0">
          {list.map(([Icon, name, text]) => (
            <li key={name} className="flex gap-2.5">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-primary"><Icon className="size-4" /></span>
              <span className="min-w-0 text-xs">
                <b className="block text-sm">{name}</b>
                <span className="text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        {tab === "minor" && (
          <ul className="m-0 flex list-disc flex-col gap-1 rounded-lg bg-muted/50 py-2 pl-6 pr-2 text-xs text-muted-foreground">
            {MINOR_NOTES.map((n) => <li key={n}>{n}</li>)}
          </ul>
        )}
        <p className="m-0 text-[0.625rem] text-muted-foreground">Resumo do Livro Básico de Fabula Ultima.</p>
      </PopoverContent>
    </Popover>
  );
}
