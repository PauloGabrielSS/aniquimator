import React, { useMemo, useState } from "react";
import { Dices, Hash, Sparkles, Sword, X } from "lucide-react";
import { useCollectionData } from "@local-db/hooks-firestore";
import { collection, query, where } from "@local-db/firestore";
import { firestore } from "../../../firebase";
import { useGroups } from "@local-db/groups";
import { cn } from "@/lib/utils";
import { calcDamage, calcMagic, calcPrecision } from "../../../libs/npcs";
import { npcSpellDamage } from "../../../libs/combat";
import { hitOdds } from "../../../libs/hitOdds";
import { derivePlayer } from "../../../libs/playerDerived";
import { TypeIcon } from "../../types";
import { Field, Stepper } from "./NpcBasicsForm";
import { Segmented, dieOf, focus, safe, short, signed } from "./editRow";

const pct = (v) => `${Math.round(v * 100)}%`;
const tone = (v) => (v >= 0.65 ? "bg-emerald-500" : v >= 0.4 ? "bg-amber-500" : "bg-rose-500");
const ink = (v) => (v >= 0.65 ? "text-emerald-700 dark:text-emerald-400" : v >= 0.4 ? "text-amber-700 dark:text-amber-400" : "text-rose-700 dark:text-rose-400");
const num = (v) => Number(v) || 0;
const dieSize = (npc, k) => num(dieOf(npc, k).slice(1)) || 8;

/** Os ataques e magias ofensivas do NPC, com o que cada um rola e contra qual defesa vai. */
function testsOf(npc) {
  const attack = (id, a, w) => {
    const [k1, k2] = w ? [w.att1, w.att2] : [a.attr1, a.attr2];
    const type = a.type || w?.type;
    return { id, name: a.name || w?.name || "Ataque sem nome", k1, k2, bonus: num(safe(() => calcPrecision(a, npc))), type, damage: type === "nodmg" ? null : num(safe(() => calcDamage(a, npc))), vs: "def" };
  };
  return [
    ...(npc.attacks || []).map((a, i) => attack(`a${i}`, a)),
    ...(npc.weaponattacks || []).filter((a) => a.weapon).map((a, i) => attack(`w${i}`, a, a.weapon)),
    ...(npc.spells || []).filter((s) => s.type === "offensive").map((s, i) => ({ id: `s${i}`, name: s.name || "Magia sem nome", k1: s.attr1, k2: s.attr2, bonus: num(safe(() => calcMagic(npc))), type: s.damagetype || "physical", damage: s.damagetype === "nodmg" ? null : npcSpellDamage(s, npc, 0).damage, vs: "mdef", spell: true })),
  ];
}

/** Personagens das mesas em que a pessoa é mestre, com as defesas de agora. */
function useTargets() {
  const { groups } = useGroups();
  const mine = groups.filter((g) => g.isOwner);
  const [picked, setPicked] = useState(null);
  const group = mine.find((g) => g.id === picked) || mine[0] || null;
  const q = useMemo(() => (group ? query(collection(firestore, "player-personal"), where("groups", "array-contains", group.id)) : null), [group?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sheets] = useCollectionData(q);
  const targets = useMemo(
    () =>
      (sheets || [])
        .map((c) => {
          const d = safe(() => derivePlayer(c));
          return d === "?" ? null : { id: c.id, name: c.name || "Sem nome", img: c.info?.imgurl, def: d.def.value, mdef: d.mdef.value };
        })
        .filter(Boolean)
        .sort((x, y) => x.name.localeCompare(y.name, "pt-BR")),
    [sheets]
  );
  return { mine, group, setPicked, targets };
}

function Row({ tile, name, detail, target, odds, damage }) {
  return (
    <li className="flex list-none items-center gap-3 rounded-xl border bg-background/60 p-2.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted">{tile}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <b className="truncate text-sm font-semibold">{name}</b>
          <b className={cn("shrink-0 text-lg font-bold leading-none tabular-nums", ink(odds.hit))}>{pct(odds.hit)}</b>
        </div>
        <div className="my-1.5 h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`Acerta ${pct(odds.hit)}`}>
          <div className={cn("h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none", tone(odds.hit))} style={{ width: `${odds.hit * 100}%` }} />
        </div>
        <p className="m-0 flex flex-wrap gap-x-3 text-[0.6875rem] tabular-nums text-muted-foreground">
          <span>{detail} contra {target}</span>
          <span title="Dados iguais, 6 ou mais">crítico {pct(odds.crit)}</span>
          {damage != null && odds.hit > 0 && <span>dano médio <b className="text-foreground">{Math.round(odds.high + damage)}</b></span>}
        </p>
      </div>
    </li>
  );
}

/** Chance de acerto de todos os ataques e magias do NPC contra um personagem da mesa ou uma defesa qualquer. */
export default function NpcHitChance({ npc }) {
  const tests = useMemo(() => testsOf(npc), [npc]);
  const { mine, group, setPicked, targets } = useTargets();
  const [who, setWho] = useState(null); // id do personagem; null = número
  const [value, setValue] = useState(10);
  const [free, setFree] = useState(null); // dados livres: { a, b, bonus }
  const pc = targets.find((x) => x.id === who);
  const against = (vs) => (pc ? pc[vs] : value);
  const label = (vs) => `${vs === "mdef" ? "DEF M." : "DEF"} ${against(vs)}`;
  const chip = (on) => cn("flex min-h-10 items-center gap-2 rounded-full border py-1 pr-3 text-sm font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.97]", focus, on ? "border-primary bg-primary/12" : "bg-background hover:bg-accent");
  return (
    <div className="tw space-y-3">
      <Field label="Contra quem" aside={targets.length ? "defesas de agora" : null}>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" aria-pressed={!pc} onClick={() => setWho(null)} className={cn(chip(!pc), "pl-3")}>
            <Hash className="size-4 text-muted-foreground" /> Uma defesa
          </button>
          {targets.map((x) => (
            <button key={x.id} type="button" aria-pressed={who === x.id} title={`DEF ${x.def} · DEF M. ${x.mdef}`} onClick={() => setWho(x.id)} className={cn(chip(who === x.id), "max-w-52 pl-1")}>
              <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-xs font-bold">
                {x.name.slice(0, 1).toUpperCase()}
                {x.img && <span aria-hidden="true" className="absolute inset-0 bg-cover bg-top" style={{ backgroundImage: `url("${x.img}")` }} />}
              </span>
              <span className="truncate">{x.name}</span>
            </button>
          ))}
        </div>
        {mine.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            Mesa
            <Segmented label="Mesa" value={group?.id} onChange={(id) => (setPicked(id), setWho(null))} options={mine.map((g) => [g.id, g.name || "Sem nome"])} />
          </div>
        )}
        {!pc && <Stepper label="defesa do alvo" value={value} min={2} max={30} onChange={setValue} className="w-36" />}
      </Field>

      {tests.length ? (
        <ul className="m-0 flex flex-col gap-2 p-0">
          {tests.map((x) => (
            <Row
              key={x.id}
              tile={x.type && x.type !== "nodmg" ? <TypeIcon type={x.type} /> : x.spell ? <Sparkles className="size-4 text-muted-foreground" /> : <Sword className="size-4 text-muted-foreground" />}
              name={x.name}
              detail={`${short(x.k1)} ${dieOf(npc, x.k1)} + ${short(x.k2)} ${dieOf(npc, x.k2)}${signed(x.bonus)}`}
              target={label(x.vs)}
              odds={hitOdds(dieSize(npc, x.k1), dieSize(npc, x.k2), x.bonus, against(x.vs))}
              damage={x.damage}
            />
          ))}
        </ul>
      ) : (
        <p className="m-0 rounded-xl border border-dashed px-3 py-5 text-center text-xs text-muted-foreground">Crie um ataque ou uma magia ofensiva e a chance aparece aqui.</p>
      )}

      {free ? (
        <div className="space-y-2 rounded-xl border p-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {["a", "b"].map((k, i) => <Segmented key={k} label={`Dado ${i + 1}`} value={free[k]} onChange={(v) => setFree({ ...free, [k]: v })} options={[6, 8, 10, 12].map((d) => [d, `d${d}`])} />)}
            <Stepper label="bônus" value={free.bonus} min={-10} max={20} onChange={(bonus) => setFree({ ...free, bonus })} className="w-32" />
            <button type="button" aria-label="Fechar os dados livres" title="Fechar" onClick={() => setFree(null)} className={cn("ml-auto grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground", focus)}><X className="size-4" /></button>
          </div>
          <ul className="m-0 p-0"><Row tile={<Dices className="size-4 text-muted-foreground" />} name="Dados livres" detail={`d${free.a} + d${free.b}${signed(free.bonus)}`} target={label("def")} odds={hitOdds(free.a, free.b, free.bonus, against("def"))} /></ul>
        </div>
      ) : (
        <button type="button" onClick={() => setFree({ a: 8, b: 8, bonus: 0 })} className={cn("inline-flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground", focus)}>
          <Dices className="size-4" /> Testar outros dados
        </button>
      )}
    </div>
  );
}
