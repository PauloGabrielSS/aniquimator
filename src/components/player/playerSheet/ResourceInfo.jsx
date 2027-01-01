import React, { Suspense, lazy, useState } from "react";
import { ArrowRightLeft, ChevronsUp, Coins, Shield, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AmountField from "@/components/shell/AmountField";
import { cn } from "@/lib/utils";
import { MAX_LVL, MIN_LVL } from "../../../libs/levelGains";
import { withMaxStats } from "../../../libs/playerDerived";
import { useGroupAllies } from "./AllyPicker";
import { GiveZenitDialog } from "../equipment/Transfers";

// Cards que abrem ao clicar em Zênites, Nível/EXP e Defesas, como o de Pontos de Fabula.
// Os textos são resumos próprios das regras do Livro Básico.

const LevelUpDialog = lazy(() => import("../informations/LevelUpDialog"));

const trigger = "rounded-md text-left outline-none decoration-dotted underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring";

function List({ title, items }) {
  return (
    <section>
      <h3 className="m-0 mb-1.5 text-sm font-semibold">{title}</h3>
      <ul className="m-0 space-y-1.5 p-0">
        {items.filter(Boolean).map(([head, text]) => (
          <li key={head} className="list-none rounded-xl border p-2.5">
            <p className="m-0 text-sm font-semibold">{head}</p>
            {text && <p className="m-0 text-xs leading-snug text-muted-foreground">{text}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Número grande, com correção (conta aceita) para quem edita. */
function Amount({ label, value, can, onChange, suffix }) {
  const [draft, setDraft] = useState(null);
  return (
    <div className="rounded-xl border p-3 text-center">
      <p className="m-0 text-[0.6875rem] font-semibold text-muted-foreground">{label}</p>
      {can ? (
        <AmountField
          label={label}
          value={draft ?? String(value)}
          onChange={(v) => {
            setDraft(v);
            onChange(Math.max(0, parseInt(v, 10) || 0));
          }}
          className="mx-auto mt-1 h-11 w-44"
          inputClassName="text-2xl"
        />
      ) : (
        <b className="text-3xl tabular-nums">{value.toLocaleString("pt-BR")}</b>
      )}
      {suffix && <p className="m-0 mt-1 text-[0.6875rem] text-muted-foreground">{suffix}</p>}
    </div>
  );
}

export function ZenitCard({ player, setPlayer, can, className, children }) {
  const [open, setOpen] = useState(false);
  const [giving, setGiving] = useState(false);
  const allies = useGroupAllies(player.id, "giveZenit");
  const zenit = Number(player.info?.zenit) || 0;
  return (
    <>
      <button type="button" title="Como ganhar, gastar e transferir zênites" aria-haspopup="dialog" onClick={() => setOpen(true)} className={cn(trigger, className)}>
        {children}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw max-h-[90vh] gap-3 overflow-y-auto sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Coins className="size-5 text-amber-500" /> Zênites</DialogTitle>
            <DialogDescription>O dinheiro do mundo de Fabula Ultima.</DialogDescription>
          </DialogHeader>
          <Amount label="Você tem" value={zenit} can={can} onChange={(n) => setPlayer((p) => ({ ...p, info: { ...(p.info || {}), zenit: n } }))} suffix={can ? "Aceita conta: 1200-350 ou +500." : null} />
          {can && (
            <Button variant="outline" disabled={!allies.length} onClick={() => setGiving(true)}>
              <ArrowRightLeft /> Transferir para alguém da mesa
            </Button>
          )}
          {can && !allies.length && <p className="m-0 -mt-1 text-xs text-muted-foreground">Para transferir, o personagem precisa estar numa mesa com outros, e o mestre precisa deixar a troca de zênites ligada.</p>}
          <List
            title="Como ganhar"
            items={[
              ["Recompensas", "O mestre entrega zênites ao fim de combates, missões e aventuras. Se ele usar o resumo do combate, chegam direto na ficha."],
              ["Vender itens", "Lojas e comerciantes compram o que o grupo não usa, pelo valor que o mestre combinar."],
              ["De outro personagem", "Quem está na mesma mesa pode transferir zênites para você."],
            ]}
          />
          <List
            title="Como gastar"
            items={[
              ["Equipamento", "Armas, armaduras, escudos e acessórios. Nas lojas da mesa, o valor sai da ficha e o item entra sozinho."],
              ["Itens e serviços", "Poções, remédios, estadia, viagens e o que mais o mundo oferecer."],
              ["Projetos", "Inventar um item novo custa zênites, conforme a potência e a área (veja o Gerador)."],
            ]}
          />
        </DialogContent>
      </Dialog>
      {can && <GiveZenitDialog open={giving} onOpenChange={setGiving} player={player} setPlayer={setPlayer} allies={allies} />}
    </>
  );
}

export function ExpCard({ player, setPlayer, can, className, children }) {
  const [rising, setRising] = useState(false);
  const [open, setOpen] = useState(false);
  const level = Number(player.lvl) || 0;
  const exp = Math.max(0, Number(player.info?.exp) || 0);
  const maxed = level >= 50;
  return (
    <>
      <button type="button" title="Nível e experiência" aria-haspopup="dialog" onClick={() => setOpen(true)} className={cn(trigger, className)}>
        {children}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw max-h-[90vh] gap-3 overflow-y-auto sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Star className="size-5 text-amber-500" /> Nível {level} e experiência</DialogTitle>
            <DialogDescription>{maxed ? "Nível máximo alcançado." : exp >= 10 ? "Pronto para subir de nível." : `Faltam ${10 - exp} EXP para o nível ${level + 1}.`}</DialogDescription>
          </DialogHeader>
          {can && (
            <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
              <span className="text-sm font-semibold">Nível do personagem</span>
              <select value={level} onChange={(e) => setPlayer((p) => withMaxStats({ ...p, lvl: Number(e.target.value) }))} className="h-10 w-24 rounded-md border bg-background px-2 text-center text-lg font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {Array.from({ length: MAX_LVL - MIN_LVL + 1 }, (_, i) => MIN_LVL + i).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          )}
          <Amount label="EXP" value={exp} can={can} onChange={(n) => setPlayer((p) => ({ ...p, info: { ...(p.info || {}), exp: n } }))} suffix={`${Math.min(exp, 10)} de 10 para o próximo nível`} />
          {can && !maxed && exp >= 10 && (
            <Button type="button" onClick={() => (setOpen(false), setRising(true))}><ChevronsUp /> Subir para o nível {level + 1}</Button>
          )}
          <List
            title="Como ganhar EXP"
            items={[
              ["Fim da sessão", "Cada personagem recebe 5 EXP, mais os Pontos de Ultima que gastou e a soma dos Pontos de Fabula gastos pela mesa dividida pelo número de personagens (Livro Básico, p. 226). Em mesa, o mestre entrega ao encerrar a sessão."],
              ["Gastar Pontos de Fabula", "Cada ponto gasto na sessão vira EXP para todos no fim dela."],
            ]}
          />
          <List
            title="Subir de nível"
            items={[
              ["10 EXP", "Com 10 EXP você sobe um nível, e os 10 são gastos. O resto continua."],
              ["O que ganha", "Um nível numa classe, os PV, PM e benefícios dela e, em alguns níveis, um dado de atributo maior. O botão Subir para o nível abre o passo a passo."],
              ["Limite", "Nível 50 é o máximo. Cada classe vai até o nível 10."],
            ]}
          />
        </DialogContent>
      </Dialog>
      {rising && <Suspense fallback={null}><LevelUpDialog open onOpenChange={setRising} player={player} setPlayer={setPlayer} /></Suspense>}
    </>
  );
}

/** Defesa ou Defesa Mágica: de onde vem o valor e o que muda ele. `children` recebe as props do botão. */
export function DefenseCard({ kind, value, parts = [], children }) {
  const [open, setOpen] = useState(false);
  const def = kind === "def";
  const Icon = def ? Shield : Sparkles;
  const name = def ? "Defesa" : "Defesa Mágica";
  return (
    <>
      {children({ role: "button", "aria-haspopup": "dialog", className: "cursor-pointer", onClick: () => setOpen(true), onKeyDown: (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(true)) })}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw max-h-[90vh] gap-3 overflow-y-auto sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Icon className="size-5 text-primary" /> {name}: {value}</DialogTitle>
            <DialogDescription>{def ? "Ataques precisam igualar ou passar este valor para acertar." : "Feitiços ofensivos precisam igualar ou passar este valor para acertar."}</DialogDescription>
          </DialogHeader>
          <section>
            <h3 className="m-0 mb-1.5 text-sm font-semibold">Como chega a {value}</h3>
            <ul className="m-0 space-y-1 rounded-xl border p-2.5 text-sm">
              {parts.length ? parts.map((p) => <li key={p} className="ml-4">{p}</li>) : <li className="list-none text-muted-foreground">Sem detalhes.</li>}
            </ul>
          </section>
          <List
            title="O que muda este valor"
            items={
              def
                ? [
                    ["Destreza", "Sem armadura, ou com armadura que não é marcial, a base é o tamanho atual do dado de Destreza (d8 vale 8)."],
                    ["Armadura marcial", "Dá um valor fixo de Defesa: a Destreza deixa de contar."],
                    ["Escudo e acessórios", "Somam bônus por cima."],
                    ["Condições", "Lento diminui o dado de Destreza, e com ele a Defesa (enquanto ela usa o dado)."],
                  ]
                : [
                    ["Astúcia", "A base é o tamanho atual do dado de Astúcia, mais o bônus da armadura."],
                    ["Escudo e acessórios", "Somam bônus por cima."],
                    ["Condições", "Atordoado diminui o dado de Astúcia, e com ele a Defesa Mágica."],
                  ]
            }
          />
          <p className="m-0 text-xs text-muted-foreground">Ajustes manuais ficam em Estatísticas → Ajustes manuais.</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
