import React, { useState } from "react";
import { ArrowLeftRight, Check, ChevronDown, CircleHelp, ClipboardList, Clock, Dices, Download, EyeOff, Flag, Gauge, Gift, GripVertical, Hand, Heart, HeartPulse, Inbox, Layers, ListOrdered, MoreHorizontal, NotebookPen, Pencil, Radio, RotateCcw, Save, ScrollText, PawPrint, Search, Settings, SkipForward, Swords, Undo2, UserPlus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Cada função com o mesmo ícone e o mesmo nome que ela tem no painel.
const HELP = [
  ["Por onde começar", [
    [UserPlus, "1. Traga os personagens", "Na Ordem do combate, em Jogadores, use Adicionar da mesa. Só aparecem mesas em que você é o mestre."],
    [Search, "2. Coloque os NPCs", "Toque em um NPC da sua lista para ele entrar, ou arraste até a posição que quiser. Toque de novo para pôr mais um igual."],
    [Radio, "3. Abra para a mesa", "Opcional. Os jogadores acompanham a luta e mandam ações do aparelho deles."],
    [Zap, "4. Decida quem começa", "Peça o teste de Iniciativa ou escolha o lado direto."],
  ]],
  ["Topo do painel", [
    [Pencil, "Nome do encontro", "Toque no nome para trocar."],
    [ArrowLeftRight, "Setas da rodada", "Avançam ou voltam a rodada e desmarcam os jogadores que já agiram. Os turnos dos NPCs ficam como estão; para limpar tudo, use Nova rodada."],
    [Undo2, "Desfazer", "Volta as últimas mudanças do combate, uma por vez. No teclado: Ctrl+Z."],
    [Flag, "Resumo e recompensas", "No fim da luta: quem caiu, quanto cada personagem perdeu e causou de dano, tesouro para entregar e o fim da cena."],
    [Radio, "Abrir para a mesa", "Mostra o combate aos jogadores da mesa. Aqui você escolhe se eles veem os números de PV, as condições, cada NPC e cada relógio. Com a mesa aberta, o botão vira Na mesa."],
    [Save, "Salvar", "O combate se salva sozinho. O botão serve para quem desligou isso nas configurações."],
  ]],
  ["Ordem do combate", [
    [ListOrdered, "Os dois lados", "Jogadores e adversários na mesma lista, com os turnos feitos na rodada. O lado da vez fica destacado, e quem começa a rodada vem primeiro."],
    [GripVertical, "Posição", "Arraste pela alça para organizar cada lado. No Fabula os lados alternam, e a mesa decide quem age: a posição é só para ajudar."],
    [ArrowLeftRight, "Linha de turnos", "Em cima da lista, J é turno dos jogadores e A, dos adversários. Os feitos ganham um ✓ e o atual fica contornado."],
  ]],
  ["Jogadores", [
    [Heart, "PV, PM e PI", "Vêm da ficha de cada jogador, ao vivo. Quem muda os números é o jogador."],
    [Check, "Já agiu", "O quadradinho com 1, à direita. Toque quando o personagem agir."],
    [Hand, "É a vez", "O botão da mão destaca de quem é a vez e, com o combate aberto, avisa a mesa."],
    [PawPrint, "Companheiro", "O companheiro do Andarilho entra por Mais ações, ou pelo próprio jogador. Ele age com uma ação do dono, então não conta na fila de turnos. O dano nele pode vir da linha dele ou junto com o dos jogadores, e entra na hora, sem esperar o dono."],
    [Swords, "Dano", "Manda dano, cura, PM ou condição. O jogador aceita na tela dele, e a ficha já conta as afinidades. Aparece com o combate aberto."],
  ]],
  ["Iniciativa e vez", [
    [Dices, "Pedir teste", "Um personagem lidera e os outros ajudam, cada um rolando no próprio aparelho. A dificuldade já vem com a maior Iniciativa dos NPCs e pode ser mudada."],
    [Zap, "Jogadores ou Adversários", "Escolhe quem começa sem rolar."],
    [Zap, "Regras opcionais", "Rodada surpresa, Superioridade, Blitz e inimigos por Iniciativa aparecem aqui quando você liga em Sobre, Ajustes."],
    [Hand, "Vez dos…", "O painel alterna os lados e lista quem ainda não agiu. Toque em um nome para dar a vez a ele."],
    [ArrowLeftRight, "Voltar e Avançar", "Avançar encerra o turno de quem está na vez e chama o próximo; no fim, vira a rodada. Voltar devolve a vez a quem agiu por último, até na rodada anterior. Para chamar outra pessoa, toque no nome dela."],
    [SkipForward, "Pular", "Quem está na vez abre mão de agir. O jogador também tem esse botão na tela dele."],
    [RotateCcw, "Nova rodada", "Avança a rodada e limpa os turnos de todos, jogadores e NPCs."],
  ]],
  ["Pedidos dos jogadores", [
    [Inbox, "Ataques e feitiços", "O painel compara o resultado com a Defesa e calcula o dano. Você pode trocar Acertou por Errou, mudar o dano ou o tipo, e então Aplicar ou Recusar."],
    [Search, "Estudo", "O resultado sugere quanto revelar. Você decide o nível antes de Revelar à mesa."],
    [Clock, "Objetivo", "Escolha a dificuldade, e o painel calcula quantas seções do relógio preencher ou apagar."],
  ]],
  ["Adversários", [
    [Heart, "Barras de PV e PM", "Toque na barra para causar dano, curar, gastar ou recuperar. Afinidades e guarda entram na conta, e em Também em o mesmo golpe vale para outros NPCs."],
    [Check, "Turnos", "Os números à direita são os turnos do NPC na rodada. Toque quando ele agir."],
    [GripVertical, "Ordem", "Arraste pela alça para mudar a posição entre os adversários."],
    [MoreHorizontal, "Mais ações", "Subir, descer, dar a vez, esconder dos jogadores ou tirar do encontro."],
    [Layers, "Fases", "Vilão com fases montadas na ficha vira outra criatura ao chegar a 0 PV. O botão Passar à fase aparece na hora; em Mais ações dá para ir a qualquer uma. Desfazer volta."],
    [EyeOff, "Escondido", "Os jogadores não veem esse NPC. Com a mesa aberta, quem você adiciona já entra assim. Toque no aviso para mostrar, ou use Mais ações para esconder de novo."],
    [Gauge, "Dificuldade do encontro", "Compara os NPCs com o número e o nível dos personagens. Toque para ver a conta."],
    [NotebookPen, "Anotações", "Táticas, terreno e falas do encontro. Só você vê."],
    [Clock, "Relógios", "Para perigos, fugas e objetivos. Toque numa fatia para preencher até ela. Feitiços e ações de NPC que esperam um relógio têm um reloginho na própria linha."],
  ]],
  ["Ficha do NPC", [
    [ScrollText, "Ficha", "Toque em um NPC para abrir. Estudo mostra só o que os jogadores descobririam com aquele resultado; A mesa sabe define o que eles já veem."],
    [HeartPulse, "Estado", "PV, PM, condições e, para vilões, Pontos Ultima."],
    [Dices, "Rolagens", "Rola ataques e feitiços com precisão e dano prontos. Depois, com a mesa aberta, use Aplicar em jogadores."],
    [Dices, "Sortear alvo e sugerir ação", "Opcionais, no alto de Rolagens. Um escolhe ao acaso quem o NPC ataca, sem contar quem caiu; toque num nome para tirá-lo do sorteio. O outro sugere um ataque ou feitiço pelo peso que você der."],
    [NotebookPen, "Notas", "Apelido para separar NPCs iguais (a mesa vê) e anotações só suas."],
    [Dices, "Teste de atributo", "Na barra de baixo, toque em dois atributos, ou duas vezes no mesmo, e role."],
    [Download, "Baixar a ficha", "Salva a ficha como imagem. Com um nível de Estudo escolhido, sai só aquela parte."],
  ]],
  ["Fim da luta e ajustes", [
    [ClipboardList, "Registro", "Guarda rolagens, dano e turnos, do mais novo para o mais antigo."],
    [Gift, "Entregar recompensas", "Em Resumo e recompensas, sugira um tesouro, escolha quem leva cada item e divida os zênites."],
    [Settings, "Configurações", "Ficam em Preparar › Combates, na mesa (ou ao criar uma simulação): salvar sozinho, gastar PM, marcar o turno ao rolar, o que entra no registro e mais."],
  ]],
];
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Botão discreto que explica cada função do painel de combate. */
export default function CombatHelp() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [shown, setShown] = useState([0]);
  const words = plain(q).split(/\s+/).filter(Boolean);
  const list = HELP.map(([title, items], i) => ({
    title,
    i,
    items: items.filter(([, name, text]) => words.every((w) => plain(`${title} ${name} ${text}`).includes(w))),
  })).filter((s) => s.items.length);
  const toggle = (i) => setShown((v) => (v.includes(i) ? v.filter((x) => x !== i) : [...v, i]));
  return (
    <>
      <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label="Ajuda do combate" title="O que cada função faz" onClick={() => setOpen(true)}>
        <CircleHelp />
      </Button>
      <Dialog open={open} onOpenChange={(v) => (setOpen(v), v || setQ(""))}>
        <DialogContent className="tw flex max-h-[88vh] flex-col gap-3 sm:max-w-xl" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Ajuda do combate</DialogTitle>
            <DialogDescription>O que cada função do painel faz.</DialogDescription>
          </DialogHeader>
          <div className="relative shrink-0">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar na ajuda" placeholder="Buscar: dano, rodada, esconder…" className="pl-8" />
          </div>
          <div className="min-h-0 flex-1 divide-y overflow-y-auto rounded-xl border">
            {list.map((s) => {
              const on = words.length > 0 || shown.includes(s.i);
              return (
                <section key={s.title}>
                  <h3 className="m-0 text-sm font-semibold">
                    <button type="button" aria-expanded={on} disabled={words.length > 0} onClick={() => toggle(s.i)} className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                      {s.title}
                      {!words.length && <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", on && "rotate-180")} />}
                    </button>
                  </h3>
                  {on && (
                    <ul className="m-0 flex flex-col gap-3 p-0 px-3 pb-3.5">
                      {s.items.map(([Icon, name, text]) => (
                        <li key={name} className="flex list-none items-start gap-2.5 text-sm">
                          <span className="grid size-7 shrink-0 place-items-center rounded-md border text-muted-foreground"><Icon className="size-3.5" /></span>
                          <span className="min-w-0 flex-1"><b className="block font-semibold leading-snug">{name}</b><span className="block text-[0.8125rem] leading-snug text-muted-foreground">{text}</span></span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
            {!list.length && <p className="m-0 px-4 py-8 text-center text-sm text-muted-foreground">Nada encontrado para “{q.trim()}”.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
