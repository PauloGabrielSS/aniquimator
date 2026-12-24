import React, { useState } from "react";
import { Ban, CircleDashed, CircleHelp, Clock, Droplet, Flag, Flower2, Layers, Repeat2, Shovel, Sparkles, Sprout, Swords, TrendingUp, UserRound, Boxes } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { SkillIcon } from "../../../libs/skillIcons";
import { useTranslate } from "../../../translation/translate";

// Resumos próprios (Atlas: Alta Fantasia e Atlas: Fantasia Natural). `steps`: [ícone, título, texto].
// `skills`: [chave do poder, texto(NP)]; com NP 0 o texto mostra a regra geral.
const HELP = {
  symbolist: {
    title: "Como funciona o Simbolista",
    intro: "Você marca criaturas com símbolos. Cada um dá um efeito a quem o carrega, até ser destruído.",
    steps: [
      [Boxes, "Criar custa 2 PI", "Use a ação Inventário e gaste 2 Pontos de Inventário. Com “Gastar PI” ligado, a ficha desconta sozinha."],
      [UserRound, "Em você ou num aliado", "O símbolo entra direto, sem teste. O aliado precisa estar à sua vista."],
      [Swords, "Em inimigos", "Faça um ataque livre com uma arma equipada. Ele não causa dano, mas cada inimigo atingido recebe uma cópia do símbolo. O custo continua sendo 2 PI."],
      [Layers, "Limite de ativos", "Você mantém até NP de Simbolismo + 1. Cada cópia conta. No limite, destrua algum antes de criar outro."],
      [Repeat2, "Um por criatura", "Se ela receber outro símbolo, o anterior some. A ficha já faz essa troca."],
      [Sparkles, "Escolhas", "Alguns símbolos pedem uma opção ao criar, como o tipo de dano. Ela vale para todas as cópias daquela ação."],
      [Ban, "Quando acaba", "Não há duração. Você pode destruir os seus quando quiser, sem gastar ação. Eles também somem se você ou quem o carrega morrer."],
    ],
    skills: [
      ["Symbolism", (n) => (n ? `Você conhece ${n * 2} símbolos por este poder e mantém até ${n + 1} ativos.` : "Cada nível ensina 2 símbolos e aumenta o limite de ativos.")],
      ["Magic Symbols", (n) => `Um aliado marcado pode usar a ação Feitiço e destruir o símbolo para lançar um feitiço seu de até ${n ? `${n * 10} PM` : "NP × 10 PM"}. Ele paga os PM.`],
      ["Personal Touch", (n) => `Quando alguém marcado sofre dano ou recupera PV ou PM, você pode somar ${n ? `+${n}` : "+NP"} ao valor.`],
      ["Symbolic Connection", () => "Você sabe a direção exata de quem está marcado, a até 2 dias de viagem."],
      ["Mirage", () => "Libera rituais de Ritualismo, inclusive para criar ilusões visuais."],
    ],
  },
  floralist: {
    title: "Como funciona o Floralista",
    intro: "Você planta uma magissemente no jardim e ela cresce a cada turno seu. O efeito muda conforme o relógio enche.",
    steps: [
      [Droplet, "Plantar custa 20 PM", "Em conflito e com o jardim vazio, use uma ação e gaste 20 PM. Com “Gastar PM” ligado, a ficha desconta sozinha."],
      [Flower2, "Uma por vez", "O jardim só comporta uma magissemente."],
      [Clock, "Fim do seu turno", "Primeiro o relógio de germinação enche 1 seção. Depois vale o efeito de fim de turno, se houver. O botão “Fim do turno” avança o relógio e diz qual efeito vale."],
      [Sparkles, "O que é o T", "T é o número de seções cheias do relógio. Só vale o efeito do T atual: os de antes e os de depois não contam."],
      [CircleDashed, "T0: relógio vazio", "Vale assim que você planta, sem esperar o fim do turno. Quando a 1ª seção enche, o T0 acaba e começa o T1. Por isso ele costuma durar só o turno em que você plantou. Nem toda magissemente tem T0."],
      [Sprout, "T1, T2 e T3", "Cada um começa no fim de um turno seu, quando o relógio avança, e vale até o relógio avançar de novo. Se o texto disser “no fim do seu turno”, o efeito acontece nesse momento."],
      [Sparkles, "Enviar para a mesa", "Se o efeito vale para aliados ou inimigos, escolha quem recebe e toque em “Enviar efeito”. O que dura enquanto a planta está no jardim muda junto com o relógio e acaba quando ela sai."],
      [Flag, "Na 4ª seção", "A magissemente sai do jardim e o relógio volta a zero. Aí você pode plantar de novo."],
      [Shovel, "Fim da cena", "O jardim é esvaziado, e o relógio começa zerado na cena seguinte."],
      [TrendingUp, "Nível 30 ou mais", "Efeitos de dano ganham +5. Os que fazem perder ou recuperar PV e PM ganham +10."],
    ],
    skills: [
      ["Chloromancy", (n) => (n ? `Você conhece ${n} ${n > 1 ? "magissementes" : "magissemente"} por este poder.` : "Cada nível ensina uma magissemente.")],
      ["Graft", () => "Com 1 ou mais seções cheias, use uma ação para trocar a magissemente por outra. O relógio fica onde está e não há custo em PM."],
      ["BattleGardening", (n) => `Ao plantar (não ao enxertar), faça um ataque livre ou lance um feitiço de até ${n ? `${5 + n * 5} PM` : "5 + NP × 5 PM"} sem usar ação. A RA conta como 0 no dano, e o feitiço ainda custa os PM dele.`],
      ["TreeOfLife", (n) => `Quando uma magissemente sai do jardim, uma criatura em crise que você veja recupera ${n ? `${5 + n * 5} PV` : "5 + NP × 5 PV"}.`],
      ["VerdantSway", () => "Libera rituais de Ritualismo, inclusive para criar e controlar plantas, pólen, esporos e toxinas."],
    ],
  },
};

/** Botão discreto "?" que explica a classe, com os números do personagem. */
export default function ClassHelp({ kind, player }) {
  const { t } = useTranslate();
  const [open, setOpen] = useState(false);
  const help = HELP[kind];
  const level = (name) =>
    Math.max(0, ...(player?.classes || []).flatMap((c) => c.skills || []).filter((s) => s.skillName === name).map((s) => Number(s.currentLvl) || 0));
  return (
    <>
      <Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={help.title} title={help.title} onClick={() => setOpen(true)}>
        <CircleHelp />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw flex max-h-[88vh] flex-col gap-3 sm:max-w-xl" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{help.title}</DialogTitle>
            <DialogDescription>{help.intro}</DialogDescription>
          </DialogHeader>
          <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1">
            <ul className="m-0 flex flex-col gap-3 p-0">
              {help.steps.map(([Icon, name, text]) => (
                <li key={name} className="flex list-none items-start gap-2.5 text-sm">
                  <span className="grid size-7 shrink-0 place-items-center rounded-md border text-muted-foreground"><Icon className="size-3.5" /></span>
                  <span className="min-w-0 flex-1"><b className="block font-semibold leading-snug">{name}</b><span className="block text-[0.8125rem] leading-snug text-muted-foreground">{text}</span></span>
                </li>
              ))}
            </ul>
            <section className="flex flex-col gap-3 border-t pt-3">
              <h3 className="m-0 text-sm font-semibold">Poderes da classe</h3>
              <ul className="m-0 flex flex-col gap-3 p-0">
                {help.skills.map(([key, text]) => {
                  const n = level(key);
                  return (
                    <li key={key} className="flex list-none items-start gap-2.5 text-sm">
                      <span className={cn("grid size-7 shrink-0 place-items-center rounded-md border", n ? "border-primary/40 bg-primary/10 text-primary" : "text-muted-foreground")}><SkillIcon skillName={key} className="size-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline gap-x-2">
                          <b className="font-semibold leading-snug">{t(key)}</b>
                          <span className={cn("text-[0.6875rem]", n ? "font-semibold text-primary" : "text-muted-foreground")}>{n ? `NP ${n}` : "não aprendido"}</span>
                        </span>
                        <span className="block text-[0.8125rem] leading-snug text-muted-foreground">{text(n)}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
