import { MoodPicker, ThoughtBubble } from "@/components/shell/ThoughtBubble";
import { moveClock, moveKey } from "../../libs/npcClocks";
import MoveClock from "../combatSim/MoveClock";
import { powerOf } from "../../libs/npcPowers";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import VitalIcon from "@/components/shell/VitalIcon";
import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { phaseCount } from "../../libs/npcPhases";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Crosshair, Dices, Gem, HandHeart, ListChecks, NotebookPen, Shield, ShieldCheck, Skull, Sparkles, Sword, Swords, Wand2, Zap } from "lucide-react";
import VillainAura from "./VillainAura";
import VillainFire from "./VillainFire";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../types";
import { useTranslate } from "../../translation/translate";
import { calcDamage, calcHP, calcInit, calcMagic, calcMP, calcPrecision } from "../../libs/npcs";
import { npcDefenses, npcDie, npcDieOver, npcSpellDamage, overText, villainUltima } from "../../libs/combat";
import DieBoosts from "./DieBoosts";
import { CONDITIONS } from "../../libs/playerDerived";
import CondIcon from "../player/playerSheet/CondIcon";
import { CONDITION_ICON } from "../player/playerSheet/CharacterOverview";
import { RANK_LABEL } from "./NpcCard";
import useNpcTest from "./useNpcTest";
import { speciesView } from "@/libs/npcSpecies";
import { levelColor, rankLook } from "@/libs/npcLook";
import { ThemeChip } from "./NpcTheme";
import { villainTone } from "./pickers/VillainPicker";
import { typeLabel } from "@/libs/damageTypes";

const ATTRS = [
  ["dexterity", "DES"],
  ["insight", "AST"],
  ["might", "VIG"],
  ["will", "VON"],
];
const SHORT = Object.fromEntries(ATTRS);
const DAMAGE = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];
const AFF = {
  vu: ["VU", "bg-rose-600 text-white", "Vulnerável"],
  rs: ["RS", "bg-sky-700 text-white", "Resistente"],
  im: ["IM", "bg-violet-600 text-white", "Imune"],
  ab: ["AB", "bg-emerald-700 text-white", "Absorve"],
};
const STATUS = [
  ["slow", "Lento"],
  ["dazed", "Atordoado"],
  ["weak", "Fraco"],
  ["shaken", "Abalado"],
  ["enraged", "Furioso"],
  ["poisoned", "Envenenado"],
];

const safe = (fn) => {
  try {
    const v = fn();
    return Number.isFinite(v) ? v : "—";
  } catch {
    return "—";
  }
};

function Md({ children }) {
  if (!children) return null;
  return (
    <span className="whitespace-pre-line [&_li]:my-0 [&_ol]:my-0 [&_ol]:pl-5 [&_p]:inline [&_ul]:my-0 [&_ul]:pl-5 [&_strong]:font-semibold [&_strong]:text-foreground">
      <ReactMarkdown allowedElements={["p", "strong", "em", "br", "ul", "ol", "li"]} unwrapDisallowed>
        {String(children)}
      </ReactMarkdown>
    </span>
  );
}

/** Dado de um atributo: toque para pôr num teste. */
const AttrDie = ({ short, size, base, count, over = 0, onClick }) => (
  <button
    type="button"
    aria-pressed={count > 0}
    aria-label={`${short} d${size}${over ? `, ${overText(over)} ${Math.abs(over) === 1 ? "passo" : "passos"} além do limite` : ""}${size !== base ? `, normalmente d${base}` : ""}${count ? ", no teste" : ""}`}
    title={count ? "No teste. Toque de novo para mudar." : "Toque para montar um teste"}
    onClick={onClick}
    className={cn(
      "relative col-span-5 cursor-pointer select-none bg-card px-1 py-1.5 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring @xl:col-span-1",
      count > 0 && "bg-accent ring-2 ring-inset ring-primary"
    )}
  >
    <span className="block text-[0.5625rem] font-bold tracking-wider text-muted-foreground">{short}</span>
    <span className={cn("block text-sm font-bold tabular-nums", size > base && "text-emerald-700 dark:text-emerald-400", size < base && "text-rose-700 dark:text-rose-400")}>
      {size !== base && <s aria-hidden="true" className="mr-1 text-[0.6875rem] font-semibold text-muted-foreground">d{base}</s>}
      d{size}
      {over !== 0 && <sup className={cn("ml-px text-[0.5625rem] font-bold", over > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")} title={over > 0 ? "Passos acima do d12 (o dado não sobe mais)" : "Passos abaixo do d6 (o dado não desce mais)"}>{overText(over)}</sup>}
    </span>
    {count > 1 && <span className="absolute right-1 top-1 rounded bg-primary px-1 text-[0.5625rem] font-bold text-primary-foreground">×{count}</span>}
  </button>
);

/** Efeitos de um ataque. Fichas antigas guardavam um texto solto. */
const effectsOf = (a) => (Array.isArray(a.special) ? a.special : a.special ? [String(a.special)] : []).filter(Boolean);
const hands = (w) => (w?.hands === 2 ? "2 mãos" : w?.hands === 1 ? "1 mão" : "");

/** O que a espécie dá e não aparece nos números da ficha. */
export const SPECIES_RULE = {
  Construct: ["Construto", "Imune a dano de **veneno** e a ficar envenenado; resistente a dano de **terra**."],
  Elemental: ["Elemental", "Imune a dano de **veneno**, a ficar envenenado e a mais um tipo de dano à escolha de quem criou."],
  Plant: ["Planta", "Não fica atordoada, abalada nem furiosa."],
  Undead: ["Morto-vivo", "Não fica envenenado. Se um efeito fosse curar seus PV, quem controla o efeito pode fazê-lo **perder metade** desse valor."],
};
const SIZE = { small: "pequeno", medium: "médio", large: "grande" };

/** Armadura ou escudo: como entra na Defesa, na Def. Mágica e na Iniciativa. */
function Gear({ kind, item }) {
  const signed = (v) => (v > 0 ? `+${v}` : v);
  const die = kind === "Armadura" && !item.def;
  return (
    <li className="text-sm">
      <b>{item.name}</b>
      <span className="text-muted-foreground"> ({kind.toLowerCase()}{item.martial ? ", marcial" : ""})
        {" "}◆ DEF {die ? `DES${item.defbonus ? ` ${signed(item.defbonus)}` : ""}` : kind === "Armadura" ? item.def : signed((item.def || 0) + (item.defbonus || 0)) || 0}
        {" "}◆ DEF M {kind === "Armadura" ? `AST${item.mdefbonus ? ` ${signed(item.mdefbonus)}` : ""}` : signed(item.mdefbonus || 0)}
        {item.init ? ` ◆ INIC ${signed(item.init)}` : ""}
      </span>
    </li>
  );
}

/** Um ataque ou uma magia: ícone, nome e teste, dano à direita e o botão de rolar. */
/** Uma linha de ataque ou magia. Também na ficha do jogador vista no combate. */
export function ActionLine({ icon, name, badge, line, damage, type, text, roll, extra }) {
  return (
    <li className="list-none">
      <div className="flex items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">{icon}</span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="flex min-w-0 items-center gap-1.5"><b className="min-w-0 break-words text-sm font-semibold">{name}</b>{badge}</span>
          <span className="text-xs tabular-nums text-muted-foreground">{line}</span>
        </span>
        {(damage || type) && (
          <span className="flex shrink-0 flex-col items-end leading-tight">
            {damage && <b className="whitespace-nowrap text-sm font-bold tabular-nums">{damage}</b>}
            <span className="text-[0.6875rem] text-muted-foreground">{type}</span>
          </span>
        )}
        {roll}
      </div>
      {extra && <div className="mt-1 pl-[2.875rem]">{extra}</div>}
      {text && <div className="mt-1 pl-[2.875rem] text-sm text-muted-foreground"><Md>{text}</Md></div>}
    </li>
  );
}

function Section({ icon: Icon, title, count, children }) {
  return (
    <section className="border-t px-4 py-3">
      <h4 className="mb-2 flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-wider text-primary">
        <Icon className="size-3.5" /> {title}
        {count > 1 && <span className="rounded bg-primary/10 px-1 tabular-nums">{count}</span>}
      </h4>
      <ul className="m-0 space-y-2.5 p-0">{children}</ul>
    </section>
  );
}

/**
 * Ficha do NPC no estilo novo. `compact` mostra só o essencial para a mesa
 * (atributos, PV/PM, defesas, afinidades e um resumo); um clique expande.
 * `study` limita ao que a ação Estudo revela: 1 = PV/PM, 2 = atributos, traços,
 * defesas e afinidades, 3 = ataques e magias. 0 mostra tudo.
 * `maxHp`: PV máximos já calculados (o companheiro tem bônus da ficha do dono).
 * Tocar nos dados dos atributos monta um teste. No combate, quem cuida dele é o
 * painel: `pick` traz os atributos escolhidos e `onPick` recebe o toque.
 */
/** Ícone de afinidade que, no editor, abre a escolha (nenhuma, VU, RS, IM, AB). */
function AffinityPicker({ d, a, value, cls, inner, onPick, t }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" title={`${typeLabel(t, d)}${a ? `: ${a[2]}` : ""} (mudar)`} aria-label={`Afinidade a ${t(d)}: ${a ? a[2] : "nenhuma"}. Mudar`} className={cn(cls, "outline-none transition-opacity hover:opacity-100 hover:ring-1 hover:ring-primary focus-visible:ring-2 focus-visible:ring-ring")}>
          {inner}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw w-auto p-2">
        <p className="mb-1.5 flex items-center gap-1 px-0.5 text-[0.6875rem] font-semibold text-muted-foreground"><TypeIcon type={d} /> Afinidade a {t(d)}</p>
        <div className="flex gap-1">
          {[["", "—", "", "Nenhuma"], ...Object.entries(AFF).map(([k, [s, c, l]]) => [k, s, c, l])].map(([k, s, c, l]) => (
            <button
              key={k || "none"}
              type="button"
              onClick={() => {
                onPick(k);
                setOpen(false);
              }}
              aria-pressed={value === k}
              title={l}
              className={cn("flex min-w-11 flex-col items-center gap-0.5 rounded-lg border px-1.5 py-1 text-[0.625rem] font-semibold", value === k ? "border-primary bg-primary/10" : "hover:bg-muted")}
            >
              <span className={cn("rounded px-1 text-[0.6875rem] font-bold", c || "text-muted-foreground")}>{s}</span>
              {l}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Como cada número da ficha foi calculado (resumo das regras de criação de NPC do Livro Básico). */
function statBreakdown(n, key, value) {
  const a = n.attributes || {};
  const ex = n.extra || {};
  const lvl = Number(n.lvl) || 0;
  const rows = [];
  let note = "";
  const worn = (k) => Number(n.accessory?.[k]) && rows.push([`Acessório (${n.accessory.name || "sem nome"})`, Number(n.accessory[k])]);
  const times = (base) => (base > 0 && value && value !== base ? Math.round((value / base) * 10) / 10 : 1);
  if (key === "PV" && n.rank === "companion") {
    const sl = n.companionlvl || 1;
    rows.push([`${sl} (nível da habilidade) × dado de VIG (d${a.might})`, sl * (a.might || 0)], ["Metade do nível do dono", Math.floor((n.companionpclvl || 5) / 2)]);
    if (Number(ex.hp)) rows.push(["PV extras", Number(ex.hp)]);
    const sum = rows.reduce((s, r) => s + r[1], 0);
    if (value !== sum) rows.push(["Bônus do dono", value - sum]);
    note = `Em Crise com ${Math.floor(value / 2)} PV ou menos.`;
  } else if (key === "PV") {
    rows.push(["2 × nível", 2 * lvl], ["5 × dado de VIG (d" + a.might + ")", 5 * (a.might || 0)]);
    if (Number(ex.hp)) rows.push(["PV extras", Number(ex.hp)]);
    const base = rows.reduce((s, r) => s + r[1], 0);
    const m = times(base);
    if (m !== 1) rows.push([`Patente: × ${m}`, value - base]);
    note = `Em Crise com ${Math.floor(value / 2)} PV ou menos. Elites têm o dobro de PV; campeões multiplicam pelo número de personagens que enfrentam.`;
  } else if (key === "PM") {
    rows.push(["Nível", lvl], ["5 × dado de VON (d" + a.will + ")", 5 * (a.will || 0)]);
    if (Number(ex.mp)) rows.push(["PM extras", Number(ex.mp)]);
    const base = rows.reduce((s, r) => s + r[1], 0);
    if (value !== base) rows.push(["Patente: campeão × 2", value - base]);
    note = "Gastos com magias e algumas ações. Campeões têm o dobro de PM.";
  } else if (key === "INIC") {
    rows.push([`(d${a.dexterity} DES + d${a.insight} AST) ÷ 2`, ((a.dexterity || 0) + (a.insight || 0)) / 2]);
    if (Number(ex.extrainit)) rows.push(["Iniciativa extra", Number(ex.extrainit)]);
    if (ex.init) rows.push(["Bônus de habilidade", 4]);
    if (Number(n.armor?.init)) rows.push([`Armadura (${n.armor.name})`, Number(n.armor.init)]);
    worn("initModifier");
    const sum = rows.reduce((s, r) => s + r[1], 0);
    if (value !== sum) rows.push(["Patente", value - sum]);
    note = "Na rodada, a ordem dos lados vem do teste de Iniciativa dos personagens contra a soma dos NPCs.";
  } else if (key === "DEF") {
    if (ex.defOverride) rows.push(["Valor fixado no editor", value]);
    else {
      if (n.armor?.def > 0) rows.push([`Armadura (${n.armor.name}), no lugar do dado de DES`, n.armor.def]);
      else rows.push([`Dado de DES (d${npcDie(n, "dexterity")})`, npcDie(n, "dexterity")]);
      if (n.armor?.defbonus) rows.push([`Armadura (${n.armor.name})`, n.armor.defbonus]);
      if ((n.shield?.def || 0) + (n.shield?.defbonus || 0)) rows.push([`Escudo (${n.shield.name})`, (n.shield.def || 0) + (n.shield.defbonus || 0)]);
      worn("defModifier");
      if (Number(ex.def)) rows.push(["Bônus de defesa", Number(ex.def)]);
    }
    note = "Ataques comuns acertam com resultado igual ou maior que a Defesa.";
  } else if (key === "DEF M") {
    if (ex.mDefOverride) rows.push(["Valor fixado no editor", value]);
    else {
      rows.push([`Dado de AST (d${npcDie(n, "insight")})`, npcDie(n, "insight")]);
      if (n.armor?.mdefbonus) rows.push([`Armadura (${n.armor.name})`, n.armor.mdefbonus]);
      if (n.shield?.mdefbonus) rows.push([`Escudo (${n.shield.name})`, n.shield.mdefbonus]);
      worn("mDefModifier");
      if (Number(ex.mDef)) rows.push(["Bônus de defesa", Number(ex.mDef)]);
    }
    note = "Magias ofensivas acertam com resultado igual ou maior que a Defesa Mágica.";
  }
  return { rows, note };
}

const STAT_TITLE = { PV: "Pontos de Vida", PM: "Pontos de Mente", INIC: "Iniciativa", DEF: "Defesa", "DEF M": "Defesa Mágica" };

export default function NpcSheet({ npc, compact = false, onToggle, ref, className, study = 0, pick, onPick, maxHp, onAffinity, onMood, theme = true, moves }) {
  const { t } = useTranslate();
  const [descOpen, setDescOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [statInfo, setStatInfo] = useState(null); // [sigla, valor]
  const n = { attacks: [], affinities: {}, extra: {}, ...npc, attributes: npc.attributes || { dexterity: 8, insight: 8, might: 8, will: 8 } };
  const [inDialog, setInDialog] = useState(null);
  const test = useNpcTest(n, inDialog);
  // Botão de rolar um ataque ou uma magia (o resultado mostra o dano com o RA).
  const RollIt = ({ label, a1, a2, mod, vs, damage }) =>
    onPick || !SHORT[a1] || !SHORT[a2] ? null : (
      <button
        type="button"
        onClick={(e) => {
          setInDialog(e.currentTarget.closest("[role=dialog]"));
          test.rollAction({ label, a1: SHORT[a1], a2: SHORT[a2], mod, vs, damage });
        }}
        title={`Rolar ${label}`}
        aria-label={`Rolar ${label}`}
        className="grid size-9 shrink-0 place-items-center rounded-lg border bg-background text-muted-foreground outline-none transition-[color,border-color,transform] duration-150 hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
      >
        <Dices className="size-4" />
      </button>
    );
  // "DES d10 + VIG d6 + 2", com os dados de agora.
  const testText = (k1, k2, mod) => [k1, k2].map((k) => (SHORT[k] ? `${SHORT[k]} d${npcDie(n, k)}` : "?")).join(" + ") + (Number(mod) ? ` ${mod > 0 ? "+" : "−"} ${Math.abs(mod)}` : "");
  // Um ataque (`w` = a arma, quando há).
  const attackLine = (key, a, w) => {
    const [a1, a2] = w ? [w.att1, w.att2] : [a.attr1, a.attr2];
    const type = a.type || w?.type || "physical";
    const mod = safe(() => calcPrecision(a, n)) || 0;
    const damage = type === "nodmg" ? null : safe(() => calcDamage(a, n));
    const name = a.name || w?.name || "Ataque";
    const far = (w || a).range === "distance";
    const Range = far ? Crosshair : Sword;
    return (
      <ActionLine
        key={key}
        icon={type === "nodmg" ? <Range className="size-4 text-muted-foreground" /> : <TypeIcon type={type} />}
        name={name}
        badge={<Range className="size-3.5 shrink-0 text-muted-foreground" role="img" aria-label={far ? "À distância" : "Corpo a corpo"} />}
        line={[testText(a1, a2, mod), w && [a.name && a.name !== w.name && w.name, hands(w), w.martial && "marcial"].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
        damage={damage == null ? null : `RA + ${damage}`}
        type={damage == null ? "Sem dano" : typeLabel(t, type)}
        text={effectsOf(a).join(" ")}
        roll={RollIt({ label: name, a1, a2, mod, vs: "DEF", damage: damage == null ? null : (ra) => ({ damage: ra + (Number(damage) || 0), type }) })}
      />
    );
  };
  // Feitiço ou ação que espera um relógio: no combate (`moves`), dá para avançar e voltar.
  const clockFor = (list, it, i) => moveClock(it) && <MoveClock npc={n} it={it} id={moveKey(n, list, it, i)} moves={study ? undefined : moves} />;
  const spellLine = (s, i) => {
    const off = s.type === "offensive";
    const type = s.damagetype || "physical";
    const many = Number(s.maxTargets) > 1 ? Number(s.maxTargets) : 0;
    const mod = safe(() => calcMagic(n)) || 0;
    // "Até três criaturas" já está dito no PM ("por alvo, até 3").
    const target = many && /^até .+ criaturas$/i.test(s.target || "") ? "" : s.target;
    const dealt = off && type !== "nodmg" ? npcSpellDamage(s, n, 0).damage : null;
    const damage = type === "nodmg" ? null : (ra) => npcSpellDamage(s, n, ra);
    return (
      <ActionLine
        key={i}
        icon={!off ? <HandHeart className="size-4 text-emerald-600 dark:text-emerald-400" /> : type === "nodmg" ? <Zap className="size-4 text-rose-600 dark:text-rose-400" /> : <TypeIcon type={type} />}
        name={s.name || "Magia"}
        badge={<span className={cn("shrink-0 text-[0.6875rem] font-medium", off ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400")}>{off ? "ofensiva" : "apoio"}</span>}
        line={[off && testText(s.attr1, s.attr2, mod), `${Number(s.mp) || 0} PM${many ? ` por alvo, até ${many}` : ""}`, target, s.duration].filter(Boolean).join(" · ")}
        damage={dealt != null ? `RA + ${dealt}` : null}
        type={dealt != null ? typeLabel(t, npcSpellDamage(s, n, 0).type || type) : null}
        text={s.effect}
        extra={clockFor("spells", s, i)}
        roll={off ? RollIt({ label: s.name || "Magia", a1: s.attr1, a2: s.attr2, mod, vs: "DEF M", damage }) : null}
      />
    );
  };
  if (!onPick && Object.keys(test.dice).length) n.combatStats = { ...n.combatStats, dice: test.dice };
  const hp = maxHp ?? safe(() => calcHP(n));
  const mp = safe(() => calcMP(n));
  const sees = (level) => !study || study >= level;
  // Defesa total: dado do atributo (com as condições do combate) + bônus; armadura marcial e valor fixo não usam o dado.
  const { def, mdef } = npcDefenses(n);
  const affs = DAMAGE.filter((d) => AFF[n.affinities?.[d]]);
  const immune = STATUS.filter(([k]) => n.immunities?.[k]);
  const worn = [["Armadura", n.armor], ["Escudo", n.shield]].filter(([, x]) => x?.name && (x.cost > 0 || x.def || x.defbonus || x.mdefbonus));
  const opposed = n.extra?.opposed ? [{ name: "Especialista", effect: `+3 em testes opostos${n.extra.opposedWhen ? `: ${n.extra.opposedWhen}` : ""}.` }] : [];
  // No combate (e no companheiro): as condições que ele está sofrendo agora.
  const suffering = CONDITIONS.filter((c) => (n.combatStats?.statusEffects || []).some((s) => String(s).toLowerCase() === c.key));
  const species = SPECIES_RULE[n.species];
  const look = speciesView(n, t);
  const rank = rankLook(n.rank);
  const villain = villainTone(n.villain) || villainTone("minor");
  const counts = [
    [n.attacks?.length + (n.weaponattacks?.length || 0), "ataque", "ataques"],
    [n.spells?.length, "magia", "magias"],
    [n.actions?.length, "ação", "ações"],
    [n.special?.length, "regra", "regras"],
  ].filter(([c]) => c > 0);

  // O vilão Supremo pega fogo. O estudo dos jogadores não entrega que ele é vilão.
  const burning = n.villain === "supreme" && !study;

  return (
    <div className={cn("tw", burning && "px-3.5 pb-2.5 pt-14")}>
    <div className="relative">
    <article ref={ref} className={cn("tw @container overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}>
      {/* Cabeçalho */}
      <header className={cn("relative isolate flex gap-3 bg-gradient-to-r from-primary/25 via-primary/10 to-transparent p-3", n.mood && !study && "pt-7")}>
        {n.villain && <VillainAura npc={n} />}
        <div className="relative shrink-0">
        {!study && <ThoughtBubble mood={n.mood} />}
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border sm:size-24">
          {n.imgurl ? (
            <button type="button" aria-label={`Ampliar a imagem de ${n.name || "NPC"}`} onClick={() => setZoom(true)} className="absolute inset-0 cursor-zoom-in bg-cover bg-center outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring" style={{ backgroundImage: `url("${n.imgurl}")` }} />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground/50">
              <Skull className="size-8" />
            </span>
          )}
        </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h3 className="min-w-0 flex-1 text-lg font-bold leading-tight">{n.name || "Sem nome"}</h3>
            <span className="shrink-0 rounded-lg border px-2 py-0.5 text-xs font-bold tabular-nums" style={{ borderColor: levelColor(n.lvl ?? 5), backgroundColor: `color-mix(in srgb, ${levelColor(n.lvl ?? 5)} 22%, transparent)` }}>Nv {n.lvl ?? 5}</span>
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><look.icon className="size-3.5 text-primary" /> {look.name}</span>
            <span className="inline-flex items-center gap-1">
              <rank.icon className={cn("size-3.5", rank.tone)} /> {t(RANK_LABEL[n.rank || "soldier"] || "Soldier")}
              {n.rank === "groupvehicle" && SIZE[n.sizes] ? ` ${SIZE[n.sizes]}` : ""}
            </span>
            {n.traits && sees(2) ? <span className="min-w-0">{n.traits}</span> : null}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {onMood && <MoodPicker mood={n.mood} onChange={onMood} className="py-px text-[0.625rem]" />}
            {theme && !study && <ThemeChip npc={n} />}
            {n.villain && (
              <span className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[0.625rem] font-bold", villain.ring, villain.tone)}>
                <villain.icon className="size-3" /> {t(`${n.villain}_villain`)}
                {villainUltima(n.villain) != null && <span className="ml-1 font-semibold" title="Pontos de Ultima">· {villainUltima(n.villain)} PU</span>}
              </span>
            )}
            {!study && (n.tags || []).map((tg, i) => (
              <span key={`tag${i}`} className="rounded-md border px-1.5 py-px text-[0.625rem] font-semibold text-muted-foreground">{tg.name}</span>
            ))}
            {n.phases > 0 && !study && <span className="rounded-md bg-muted px-1.5 py-px text-[0.625rem] font-semibold">{phaseCount(n) > 1 ? `Fase ${(n.phaseAt || 0) + 1} de ${phaseCount(n)}` : `${n.phases} fase${n.phases > 1 ? "s" : ""}`}</span>}
            {n.multipart && !study && <span className="rounded-md bg-muted px-1.5 py-px text-[0.625rem] font-semibold">Multiparte: {n.multipart}</span>}
          </div>
          {n.description && !compact && !study && (
            <button type="button" onClick={() => setDescOpen((v) => !v)} className="mt-1.5 block text-left text-xs text-muted-foreground">
              <span className={cn(!descOpen && "line-clamp-2")}>
                <Md>{n.description}</Md>
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Números */}
      <div className={cn("grid gap-px border-y bg-border text-center", sees(2) ? "grid-cols-[repeat(20,minmax(0,1fr))] @xl:grid-cols-9" : "grid-cols-2")}>
        {sees(2) && ATTRS.map(([k, s]) => (
          <AttrDie
            key={k}
            short={s}
            size={npcDie(n, k)}
            over={npcDieOver(n, k)}
            base={n.attributes[k] || 6}
            count={(onPick ? pick : test.selection).filter((x) => x === (onPick ? k : s)).length}
            onClick={(e) => {
              if (onPick) return onPick(k);
              setInDialog(e.currentTarget.closest("[role=dialog]"));
              return test.toggle(s);
            }}
          />
        ))}
        {[
          ["PV", hp, "hp", "text-rose-700 dark:text-rose-400", typeof hp === "number" ? Math.floor(hp / 2) : null],
          ["PM", mp, "mp", "text-sky-700 dark:text-sky-400"],
          ["INIC", safe(() => calcInit(n)), Zap, ""],
          ["DEF", def, Shield, ""],
          ["DEF M", mdef, Sparkles, ""],
        ].filter((_, i) => i < 2 || sees(2)).map(([k, v, Icon, c, sub], _i, all) => (
          <button type="button" key={k} onClick={() => typeof v === "number" && setStatInfo([k, v])} aria-label={`${STAT_TITLE[k]}: ${v}. Ver como é calculado`} className={cn("bg-card px-1 py-1.5 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", all.length === 5 && "col-span-4 @xl:col-span-1")} title={sub != null ? `Em crise com ${sub} ou menos` : undefined}>
            <div className="flex items-center justify-center gap-0.5 whitespace-nowrap text-[0.5625rem] font-bold tracking-wide text-muted-foreground">
              {typeof Icon === "string" ? <VitalIcon kind={Icon} value={1} max={1} color={Icon === "hp" ? "var(--aq-hp, #e11d48)" : "var(--aq-mp, #0284c7)"} className="size-2.5" /> : <Icon className="size-2.5" />} {k}
            </div>
            <div className={cn("text-sm font-bold tabular-nums", c)}>{v}</div>
            {sub != null && <div className="text-[0.625rem] font-medium leading-tight tabular-nums text-muted-foreground">crise {sub}</div>}
          </button>
        ))}
      </div>

      {suffering.length > 0 && (
        <ul aria-label="Condições" className="m-0 flex list-none flex-wrap gap-1.5 border-b border-rose-500/30 bg-rose-500/5 px-4 py-2">
          {suffering.map((c) => (
            <li key={c.key} title={c.effect} className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <CondIcon icon={CONDITION_ICON[c.key]} cond={c.key} on className="size-3.5" /> {c.name}
            </li>
          ))}
        </ul>
      )}
      {!onPick && sees(2) && (test.selection.length > 0 || Object.keys(test.dice).length > 0) && <DieBoosts value={test.dice} onChange={test.setDice} className="border-b px-4 py-2" />}

      {/* Afinidades e imunidades */}
      {sees(2) && <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5">
        {(onAffinity ? DAMAGE : affs).map((d) => {
          const a = AFF[n.affinities?.[d]];
          const chipCls = cn("inline-flex items-center gap-0.5 rounded-md border px-1 py-0.5 text-[0.625rem] font-bold", !a && "opacity-35");
          const inner = (
            <>
              <TypeIcon type={d} />
              {a && <span className={cn("rounded px-0.5", a[1])}>{a[0]}</span>}
            </>
          );
          if (!onAffinity)
            return (
              <span key={d} title={`${typeLabel(t, d)}${a ? `: ${a[2]}` : ""}`} className={chipCls}>
                {inner}
              </span>
            );
          // No editor: tocar no ícone escolhe a afinidade daquele tipo.
          return <AffinityPicker key={d} d={d} a={a} value={n.affinities?.[d] || ""} cls={chipCls} inner={inner} onPick={(k) => onAffinity(d, k)} t={t} />;
        })}
        {immune.length > 0 && (
          <span className="inline-flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
            <ShieldCheck className="size-3.5" /> Imune a {immune.map(([, l]) => l.toLowerCase()).join(", ")}
          </span>
        )}
        {!affs.length && !immune.length && <span className="text-[0.6875rem] text-muted-foreground">{onAffinity ? "Toque num ícone para definir." : "Sem afinidades."}</span>}
      </div>}

      {compact ? (
        <button
          type="button"
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-2 border-t px-4 py-2 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
        >
          <span>{counts.length ? counts.map(([c, one, many]) => `${c} ${c === 1 ? one : many}`).join(" · ") : "Sem ataques ou magias"}</span>
          <span className="flex items-center gap-1 font-medium">
            Ver ficha completa <ChevronDown className="size-3.5" />
          </span>
        </button>
      ) : (
        <AnimatePresence initial={false}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {sees(3) && (n.attacks?.length > 0 || n.weaponattacks?.length > 0) && (
              <Section icon={Sword} title="Ataques" count={(n.attacks?.length || 0) + (n.weaponattacks?.length || 0)}>
                {(n.attacks || []).map((a, i) => attackLine(`a${i}`, a))}
                {(n.weaponattacks || []).map((a, i) => attackLine(`w${i}`, a, a.weapon || {}))}
              </Section>
            )}
            {sees(3) && n.spells?.length > 0 && (
              <Section icon={Wand2} title="Magias" count={n.spells.length}>
                {n.spells.map(spellLine)}
              </Section>
            )}
            {!study && (worn.length > 0 || n.accessory?.name) && (
              <Section icon={Shield} title="Equipamento" count={worn.length + (n.accessory?.name ? 1 : 0)}>
                {worn.map(([kind, item]) => <Gear key={kind} kind={kind} item={item} />)}
                {n.accessory?.name && <li className="text-sm"><b>{n.accessory.name}</b> <span className="text-muted-foreground">(acessório) {n.accessory.effect && <Md>{n.accessory.effect}</Md>}</span></li>}
              </Section>
            )}
            {[
              ["actions", ListChecks, "Outras ações"],
              ["special", Swords, "Regras especiais"],
              ["raregear", Gem, "Equipamento raro"],
              ["notes", NotebookPen, "Notas"],
            ].map(([key, Icon, title]) =>
              !study && (n[key]?.length || (key === "special" && (species || opposed.length))) ? (
                <Section key={key} icon={Icon} title={title} count={(n[key]?.length || 0) + (key === "special" ? opposed.length + (species ? 1 : 0) : 0)}>
                  {[...(n[key] || []), ...(key === "special" ? opposed : []), ...(key === "special" && species ? [{ name: species[0], effect: species[1] }] : [])].map((it, i) => (
                    <li key={i} className="text-sm">
                      <b className="flex items-center gap-1.5 font-semibold">{key === "special" && powerOf(it) && React.createElement(powerOf(it).icon, { className: cn("size-3.5 shrink-0", powerOf(it).tone), "aria-hidden": true })}{it.name || "Sem nome"}</b>
                      {key === "actions" && moveClock(it) && <span className="my-1 block">{clockFor("actions", it, i)}</span>}
                      {it.effect && <span className="block text-muted-foreground"><Md>{it.effect}</Md></span>}
                    </li>
                  ))}
                </Section>
              ) : null
            )}
            {onToggle && (
              <button type="button" onClick={onToggle} className="flex w-full items-center justify-center gap-1 border-t px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground">
                Recolher <ChevronDown className="size-3.5 rotate-180" />
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      )}
      {!onPick && test.ui}
      {statInfo && (() => {
        const [k, v] = statInfo;
        const { rows, note } = statBreakdown(n, k, v);
        return (
          <Dialog open onOpenChange={(o) => !o && setStatInfo(null)}>
            <DialogContent className="tw sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>{STAT_TITLE[k]} ({k}): {v}</DialogTitle>
                <DialogDescription>{n.name || "NPC"} · como chega a esse número</DialogDescription>
              </DialogHeader>
              <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
                {rows.map(([label, x], i) => (
                  <li key={i} className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-1.5">
                    <span className="text-muted-foreground">{label}</span>
                    <b className="tabular-nums">{i > 0 && x >= 0 ? "+" : ""}{x}</b>
                  </li>
                ))}
                <li className="flex items-center justify-between gap-3 border-t px-3 pt-2 font-semibold"><span>Total</span><span className="tabular-nums">{v}</span></li>
              </ul>
              {note && <p className="m-0 text-xs text-muted-foreground">{note}</p>}
            </DialogContent>
          </Dialog>
        );
      })()}
      {zoom && (
        <Dialog open onOpenChange={setZoom}>
          <DialogContent bottomSheet={false} className="tw w-fit max-w-[94vw] p-3 sm:max-w-3xl">
            <DialogHeader className="pr-8"><DialogTitle>{n.name || "NPC"}</DialogTitle><DialogDescription className="sr-only">Imagem ampliada</DialogDescription></DialogHeader>
            <img src={n.imgurl} alt={n.name || "NPC"} className="max-h-[78vh] max-w-full rounded-lg object-contain" />
          </DialogContent>
        </Dialog>
      )}
    </article>
    {burning && <VillainFire />}
    </div>
    </div>
  );
}
