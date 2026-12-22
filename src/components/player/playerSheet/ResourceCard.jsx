import VitalIcon from "@/components/shell/VitalIcon";
import React, { useState } from "react";
import { BedDouble, Coins, Droplet, Heart, HeartCrack, Minus, Plus, Tent, Boxes } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { derivePlayer } from "../../../libs/playerDerived";
import { applyMoment } from "../../../libs/moments";
import { momentDetails } from "../../../libs/momentDetails";
import { askMoment } from "@/components/shell/MomentAsk";
import { useTranslate } from "../../../translation/translate";
import { Stepper } from "../../npc/forms/NpcBasicsForm";
import NumberField from "./NumberField";
import PotionShop from "./PotionShop";
import { playSfx } from "@/lib/sfx";

const ZENIT_PER_IP = 10;
const TENT = 4;

// Resumos próprios do Livro Básico; a página indicada leva à regra completa.
const INFO = {
  hp: {
    short: "PV", name: "Pontos de Vida", icon: Heart, color: "var(--aq-hp, #e11d48)", page: 84, potions: ["remedy"],
    what: "Fôlego, espírito de luta e resistência. Perder PV nem sempre é se ferir: eles são o que segura o golpe decisivo.",
    how: [
      ["Crise", "Com metade dos PV máximos ou menos, você está em crise. Alguns poderes só funcionam assim."],
      ["Gastar PV", "Um efeito pode cobrar PV, mas nunca deixar você com 0. Gastar não conta como perder."],
      ["0 PV", "Você escolhe: render-se (sai da cena, ganha 2 Pontos de Fabula e o mestre define uma consequência) ou, em casos especiais, o sacrifício, que é definitivo. Páginas 88 e 89."],
    ],
    gain: [
      ["Descansar", "Recupera todos os PV e cura as condições.", 90],
      ["Remédio", "3 PI: uma criatura recupera 50 PV.", 104],
      ["Feitiços e poderes", "Muitas classes curam. O que passar do máximo se perde."],
      ["Depois de se render", "Na próxima cena em que aparecer, você volta com PV no valor da crise.", 89],
    ],
  },
  mp: {
    short: "PM", name: "Pontos de Mana", icon: Droplet, color: "var(--aq-mp, #0284c7)", page: 85, potions: ["elixir"],
    what: "Concentração e força interior. É com PM que se lançam feitiços e se usam várias habilidades.",
    how: [
      ["Gastar PM", "Só dá para pagar o custo inteiro: com 9 PM, um feitiço de 10 não sai. Gastar não conta como perder."],
      ["Mais de um alvo", "Em feitiços com custo por alvo, cada alvo soma o custo de novo."],
      ["0 PM", "Você fica exausto e sem usar o que custa PM. Não há outra consequência."],
    ],
    gain: [
      ["Descansar", "Recupera todos os PM.", 90],
      ["Elixir", "3 PI: uma criatura recupera 50 PM.", 104],
      ["Feitiços e poderes", "Algumas classes devolvem PM. O que passar do máximo se perde."],
    ],
  },
  ip: {
    short: "PI", name: "Pontos de Inventário", icon: Boxes, color: "var(--aq-ip, #059669)", page: 104, potions: ["elixir", "remedy", "tonic"],
    what: "Uma reserva de itens úteis que você carrega sem precisar listar. Na hora em que precisa, o item sai da mochila.",
    how: [
      ["Usar um item", "Gaste os PI e o item é usado na hora; não dá para guardar. Em conflito, isso é a ação Inventário."],
      ["O que dá para criar", "Elixir (3), Remédio (3), Tônico (2), Fragmento elemental (2, causa 10 de dano de ar, fogo, gelo, raio ou terra) e Barraca mágica (4)."],
      ["Entre aliados", "Um personagem não passa PI para outro, e os PI de um item vêm todos da mesma pessoa."],
    ],
    gain: [
      ["Comprar", "10 zênites por PI, em vilas e lugares com loja.", 105],
      ["Recompensas", "O mestre pode dar PI em situações especiais, como uma mochila encontrada.", 105],
      ["Poderes", "Algumas habilidades recuperam PI, por exemplo em viagens."],
      ["Descansar não recupera PI", "Só PV, PM e condições voltam com o descanso.", 90],
    ],
  },
};

/** Repor PI com zênites. */
function BuyIp({ player, setPlayer }) {
  const ip = player.stats.ip;
  const zenit = Number(player.info?.zenit) || 0;
  const max = Math.min(Math.max(0, ip.max - ip.current), Math.floor(zenit / ZENIT_PER_IP));
  const [want, setWant] = useState(null);
  const n = Math.min(want ?? max, max);
  if (ip.current >= ip.max) return <p className="m-0 text-xs text-muted-foreground">Sua mochila está cheia.</p>;
  if (!max) return <p className="m-0 text-xs text-muted-foreground">Faltam zênites: cada PI custa {ZENIT_PER_IP} z e você tem {zenit} z.</p>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Stepper className="w-24" label="quantos PI comprar" value={n} min={1} max={max} onChange={setWant} />
      <Button
        size="sm"
        onClick={() => {
          setPlayer((p) => ({ ...p, stats: { ...p.stats, ip: { ...p.stats.ip, current: Math.min(p.stats.ip.max, p.stats.ip.current + n) } }, info: { ...p.info, zenit: Math.max(0, (Number(p.info?.zenit) || 0) - n * ZENIT_PER_IP) } }));
          setWant(null);
          playSfx("coin");
          toast.success(`+${n} PI por ${n * ZENIT_PER_IP} zênites`);
        }}
      >
        <Coins /> Comprar por {n * ZENIT_PER_IP} z
      </Button>
      <span className="text-xs tabular-nums text-muted-foreground">Você tem {zenit.toLocaleString("pt-BR")} z</span>
    </div>
  );
}

/**
 * PV, PM ou PI que abrem um card: o que é, como funciona e como recuperar.
 * `children` é o que aparece na ficha (barra ou rótulo) e vira o botão.
 */
export default function ResourceCard({ kind, player, setPlayer, can, className, side = "top", children }) {
  const [open, setOpen] = useState(false);
  const r = INFO[kind];
  const { current = 0, max = 0 } = player.stats?.[kind] || {};
  const d = derivePlayer(player);
  const pct = max > 0 ? Math.max(0, Math.min(100, (current / max) * 100)) : 0;
  const set = (v) => setPlayer((p) => ({ ...p, stats: { ...p.stats, [kind]: { ...p.stats[kind], current: Math.max(0, Math.min(p.stats[kind].max, v)) } } }));
  const { t } = useTranslate();
  const rest = async (tent) => {
    const after = applyMoment(player, "rest");
    if (tent) after.stats = { ...after.stats, ip: { ...after.stats.ip, current: after.stats.ip.current - TENT } };
    const ok = await askMoment({ icon: "rest", title: tent ? "Montar a barraca e descansar?" : "Descansar?", text: `${tent ? `Gasta ${TENT} PI. ` : ""}PV e PM ficam cheios, as condições acabam e a cena é encerrada.`, confirm: "Descansar", people: [{ id: player.id, sections: momentDetails(player, "rest", { t, after }) }] });
    if (!ok) return;
    setPlayer((p) => {
      if (tent && p.stats.ip.current < TENT) return p;
      const n = applyMoment(p, "rest");
      return tent ? { ...n, stats: { ...n.stats, ip: { ...n.stats.ip, current: n.stats.ip.current - TENT } } } : n;
    });
    toast.success(`${tent ? `Barraca montada (−${TENT} PI): ` : ""}PV e PM cheios, condições curadas e cena encerrada.${tent ? " Ela vale para o grupo todo: cada um descansa na própria ficha." : ""}`);
  };
  const state =
    kind === "hp" ? (current <= 0 ? "Sem PV: renda-se ou se sacrifique" : d.crisis ? "Em crise" : `Crise com ${d.crisisValue} PV ou menos`)
    : kind === "mp" ? (current <= 0 ? "Exausto: sem PM para gastar" : null)
    : current <= 0 ? "Mochila vazia" : null;
  const alert = current <= 0 || (kind === "hp" && d.crisis);
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" aria-haspopup="dialog" aria-label={`${r.name}: ${current} de ${max}. O que é e como recuperar`} onClick={() => setOpen(true)} className={cn("cursor-pointer rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}>
            {children}
          </button>
        </TooltipTrigger>
        <TooltipContent side={side} className="max-w-72 text-left">
          <p className="font-semibold">{r.short} máximos: {max}</p>
          {d.maxes[kind].map((l) => <p key={l} className="opacity-90">{l}</p>)}
          <p className="opacity-90">Clique para ver como funciona.</p>
        </TooltipContent>
      </Tooltip>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw max-h-[90vh] gap-3 overflow-y-auto sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><VitalIcon kind={kind} value={current} max={max} color={r.color} className="size-5" /> {r.name} ({r.short})</DialogTitle>
            <DialogDescription>{r.what}</DialogDescription>
          </DialogHeader>

          <section className="rounded-xl border p-3">
            <div className="flex items-center justify-center gap-2">
              {can && <Button size="icon-sm" variant="ghost" disabled={current <= 0} aria-label={`Tirar 1 ${r.short}`} onClick={() => set(current - 1)}><Minus /></Button>}
              {can ? <NumberField value={current} max={max} onCommit={set} ariaLabel={`${r.name} atuais`} className="h-10 w-20 text-2xl font-bold" /> : <b className="text-3xl tabular-nums">{current}</b>}
              <span className="text-lg tabular-nums text-muted-foreground">/ {max}</span>
              {can && <Button size="icon-sm" variant="ghost" disabled={current >= max} aria-label={`Somar 1 ${r.short}`} onClick={() => set(current + 1)}><Plus /></Button>}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: r.color }} /></div>
            {state && <p className={cn("m-0 mt-2 flex items-center justify-center gap-1 text-xs font-semibold", alert ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground")}>{alert && kind === "hp" && <HeartCrack className="size-3.5" />} {state}</p>}
            <details className="mt-2 text-xs text-muted-foreground">
              <summary className="cursor-pointer">De onde vem o máximo de {max}</summary>
              <ul className="m-0 mt-1 pl-4">{d.maxes[kind].map((l) => <li key={l}>{l}</li>)}</ul>
            </details>
          </section>

          <section>
            <h3 className="m-0 mb-1.5 text-sm font-semibold">Como funciona <span className="text-xs font-normal text-muted-foreground">Livro Básico, p. {r.page}</span></h3>
            <ul className="m-0 divide-y rounded-xl border p-0">
              {r.how.map(([title, text]) => <li key={title} className="list-none px-3 py-2 text-xs leading-snug text-muted-foreground"><b className="block text-sm text-foreground">{title}</b>{text}</li>)}
            </ul>
          </section>

          <section>
            <h3 className="m-0 mb-1.5 text-sm font-semibold">Como recuperar</h3>
            <ul className="m-0 divide-y rounded-xl border p-0">
              {r.gain.map(([title, text, page]) => <li key={title} className="list-none px-3 py-2 text-xs leading-snug text-muted-foreground"><b className="block text-sm text-foreground">{title}</b>{text}{page ? ` p. ${page}` : ""}</li>)}
            </ul>
          </section>

          {can && (
            <section className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-3">
              <h3 className="m-0 text-sm font-semibold">{kind === "ip" ? "Repor e usar agora" : "Recuperar agora"}</h3>
              {kind === "ip" && <BuyIp player={player} setPlayer={setPlayer} />}
              <div className="flex flex-wrap items-center gap-2">
                <PotionShop player={player} setPlayer={setPlayer} only={r.potions} />
                {kind !== "ip" && <Button size="sm" variant="outline" onClick={() => rest(false)}><BedDouble /> Descansar</Button>}
                <Button size="sm" variant="outline" disabled={(player.stats?.ip?.current || 0) < TENT} title={`Gasta ${TENT} PI para o grupo descansar nos ermos`} onClick={() => rest(true)}><Tent /> Barraca ({TENT} PI)</Button>
              </div>
              <p className="m-0 text-[11px] text-muted-foreground">Você tem {player.stats?.ip?.current || 0} PI. Descansar também encerra a cena.</p>
            </section>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
