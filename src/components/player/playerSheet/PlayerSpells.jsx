import { removeAt } from "@/lib/undoRemove";
import SpellDefaultModal from "../spells/SpellDefaultModal";
import SpellEntropistGambleModal from "../spells/SpellEntropistGambleModal";
import { TextNumbers, usePlayerNumbers } from "@/components/shell/TextMath";
import { spellNh } from "@/libs/textMath";
import { useSpend } from "@/lib/spend";
import ExpandSearch from "@/components/shell/ExpandSearch";
import { useSheetJump } from "@/lib/sheetJump";
import { TypeIcon } from "../stats/types";
import React, { useEffect, useRef, useMemo, useState } from "react";
import { categorySetter, foldCategories, spellOwnersInOrder } from "../../../libs/spellCategories";
import RollVerdict from "@/components/shell/RollVerdict";
import InlineMd from "../../shell/InlineMd";
import OpportunityButton from "./Opportunity";
import { derivePlayer } from "../../../libs/playerDerived";
import { Switch } from "@/components/ui/switch";
import SpendToggle from "../../shell/SpendToggle";
import { ChevronDown, Crosshair, Dices, Droplet, Package, Search, Settings2, Sparkles, Trash2, Wand2, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { useTranslate } from "../../../translation/translate";
import attributes from "../../../libs/attributes";
import { ClassBadge, classColor } from "../../../libs/classIcons";
import ShowToTable from "../../table/ShowToTable";
import { AddSpell } from "./SpellSlots";
import SpellBook, { isOffense, KindLabel, SpellMenu } from "./SpellBook";
import SpellDefault from "../spells/SpellDefault";
import { GambleTable, gambleTone } from "../spells/SpellEntropistGamble";
import { motion } from "motion/react";
import { spellTargets } from "../../../libs/skillTargets";
import SendToBattle, { ActionStatus, TargetPicker } from "../../battle/SendToBattle";
import { ignoresResistance } from "../../battle/AffTag";
import useFoes from "@/hooks/useFoes";
import CastIsland, { useOnlyOne } from "./CastIsland";
import { Num } from "./IslandShell";
import useEvokeBond from "./EvokeBond";
import { bondsText } from "./AttributeRoller";
import { spendFabula } from "../../../libs/fabula";
import { inCrisis, spellDamageOf, spellMp, spellPreview } from "../../../libs/spellCost";
import CastFlash, { castKind, spellColor } from "../spells/CastFlash";
import { castRings, charge, manaOrb } from "@/lib/buttonFx";
import { spellChoice, choiceAsk, choiceLabel, choiceTitle } from "../../../libs/resistSources";
import { damageType } from "../../../libs/damageTypes";
import { ipCost, skillLevel } from "../../../libs/passives";
import { healingPower, spellblades } from "../../../libs/attackOptions";
import { spellConds } from "../../../libs/spellConds";
import { healFrom } from "../../../libs/healing";
import { paidWithHp, tellDealt } from "../../../libs/triggers";
import { statusName } from "../../../libs/combat";
import { IslandChips } from "./PrepIsland";
import { AttrPick } from "./BoostChoice";
import { effectBoosts, withAttr } from "../../../libs/effectBoosts";
import AllyPicker, { useGroupAllies, applyToTargets, SELF_ID } from "./AllyPicker";

import { shareRoll } from "@local-db/groups";
import { guard } from "@/components/shell/ConfirmHost";
import { toast } from "@/components/shell/toast";
import { normalizeCustom } from "../../../libs/playerEquipment";
import { SPRING } from "@/lib/motion";

const rollDie = (n) => 1 + Math.floor(Math.random() * n);

/** Atributos atuais (com condições, aumentos e efeitos). */
function currentAttributes(player) {
  const { DES, AST, VIG, VON } = derivePlayer(player).attrs;
  return { dexterity: DES.current, insight: AST.current, might: VIG.current, will: VON.current, willpower: VON.current };
}

function magicBonus(player) {
  const eq = (list) => (list || []).find((x) => x.isEquipped)?.magicModifier || 0;
  return (player.modifiers?.magicPrec || 0) + eq(player.armor) + eq(player.shields) + eq(player.accessories);
}

function DieFace({ value, size, label, tone }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <div className={cn("grid size-12 place-items-center rounded-xl border-2 text-xl font-bold tabular-nums", tone)}>{value}</div>
      <span className="text-[0.625rem] font-semibold uppercase text-muted-foreground">
        {label} · d{size}
      </span>
    </div>
  );
}

/**
 * Artilharia Mágica (Elementalista): feitiço ofensivo com arma arcana equipada ganha 【NH × 2】 no Teste Mágico.
 * `level` = NH somado das classes; `armed` = há arma arcana (comum ou personalizada) equipada.
 */
export function magicArtillery(player) {
  const level = (player.classes || []).flatMap((c) => c.skills || []).filter((sk) => sk?.skillName === "Magic Artillery").reduce((n, sk) => n + (Number(sk.currentLvl) || 0), 0);
  // "Arcane" no catálogo, "weapon_category_arcane" nas personalizadas.
  const arcane = (c) => /arcane/i.test(c || "");
  const armed = (player.weapons || []).some((w) => w.isEquipped && arcane(w.category)) || (player.customWeapons || []).some((w) => w.isEquipped && arcane(normalizeCustom(w).category));
  return { level, armed, bonus: level * 2 };
}

/** O que aconteceu, em uma ou duas linhas, dentro da ilha. */
function CastResult({ result, dealt, paid, useMp, status, t }) {
  if (result.kind === "gamble") {
    const r = result.chosen != null ? result.rolls[result.chosen] : null;
    return <p className="m-0 line-clamp-2 text-sm">{r ? <><b className="tabular-nums">{r.first}</b>: <InlineMd>{t(r.effect)}</InlineMd></> : "Escolha no cartão o resultado que você quer usar"}</p>;
  }
  return (
    <>
      <p className="m-0 flex flex-wrap items-baseline gap-x-3 text-sm">
        {result.kind === "test" ? (
          <>
            <span><b className="text-xl font-black tabular-nums leading-none">{result.total}</b> <span className="text-xs text-muted-foreground">no teste</span></span>
            {dealt.damage != null && <span className="inline-flex items-center gap-1 font-bold tabular-nums text-red-700 dark:text-red-400">{dealt.damage} de dano{dealt.type && <span className="inline-flex [&_svg]:size-4"><TypeIcon type={dealt.type} /></span>}</span>}
            {dealt.mpLoss != null && <b className="tabular-nums">−{dealt.mpLoss} PM no alvo</b>}
            {result.conds?.length > 0 && <b>{result.conds.map(statusName).join(" e ")}</b>}
            {result.crit && <b className="text-amber-700 dark:text-amber-300">Crítico!</b>}
            {result.fumble && <b className="text-red-600 dark:text-red-400">Falha crítica</b>}
          </>
        ) : (
          <span className="font-semibold">Lançado{paid.names?.length ? ` em ${paid.names.join(", ")}` : ""}{paid.bled ? ` (−${paid.bled} PV)` : useMp && paid.cost > 0 ? ` (−${paid.cost} PM)` : ""}</span>
        )}
      </p>
      {status && <p className="m-0 mt-0.5 text-xs text-muted-foreground">{status}</p>}
    </>
  );
}

/** Painel de lançamento: alvos, custo, rolagem e resultado. */
export function CastPanel({ spell, player, setPlayer, onClose, useMp, useIp }) {
  const { t } = useTranslate();
  const attrs = currentAttributes(player);
  const gamble = spell.spellType === "gamble";
  const artillery = magicArtillery(player);
  const canArtillery = spell.isOffensive && !gamble && artillery.level > 0;
  // Ligada sozinha quando há arma arcana equipada; a pessoa pode ligar ou desligar.
  const [useArtillery, setUseArtillery] = useState(artillery.armed);
  const multi = gamble ? (spell.maxTargets || 1) > 1 : (spell.maxTargets ?? 1) !== 1;
  const maxT = gamble ? spell.maxTargets || 1 : spell.maxTargets > 1 ? spell.maxTargets : 10;
  const [targets, setTargets] = useState(1);
  const [result, setResult] = useState(null);
  const [paid, setPaid] = useState({ cost: 0, count: 1 }); // o que o último lançamento gastou
  const [flash, setFlash] = useState(null); // clarão no card: um por lançamento
  const castBtn = useRef(null);
  const panel = useRef(null);
  const [preparing, setPreparing] = useState(true); // escolhendo alvos: a ilha fica embaixo da tela
  const [showing, setShowing] = useState(false); // a ilha mostra o resultado por alguns segundos
  const [sendState, setSendState] = useState(""); // envio automático ao mestre: "sending" | "failed" | ""
  useOnlyOne(preparing || showing, () => (result ? (setPreparing(false), setShowing(false)) : onClose()));
  const allies = useGroupAllies(player.id);
  const aims = spellTargets(spell, t);
  const lasting = !spell.isOffensive && !!spell.duration && !/instant/i.test(`${spell.duration} ${t(spell.duration)}`);
  const tested = !!spell.isOffensive && !gamble;
  const evoke = useEvokeBond(player);
  const bond = tested ? evoke.bond : null;
  const onlyMe = lasting && aims.self && !aims.ally ? [SELF_ID] : [];
  const [allyIds, setAllyIds] = useState(onlyMe);
  const choosing = spellChoice(spell.name); // feitiços de "escolha um tipo de dano"
  const [dtype, setDtype] = useState("");
  // "Escolha um atributo": o escolhido vai no título do efeito, e a ficha de quem recebe soma sozinha.
  const attrPick = lasting ? effectBoosts({ title: "", text: t(spell.description || "") })?.choose : null;
  const [attr, setAttr] = useState("");
  const plainText = (x) => String(t(x || "")).replace(/\*\*/g, "").replace(/[【】]/g, "").trim().slice(0, 780);
  const { mp: each, reduced } = spellMp(spell, player);
  // Ofensivo em combate aberto: os alvos são os adversários; tocar no cartão de um deles também marca.
  const { fight, foes, setFoes, marked: foeMarks } = useFoes(player, { on: !!spell.isOffensive && !gamble, max: multi ? maxT : 1 });
  const marked = spell.isOffensive ? foeMarks
    : allyIds.map((id) => (id === SELF_ID ? { id, name: "Em mim", img: player.info?.imgurl } : allies.find((a) => a.id === id))).filter(Boolean);
  const picked = gamble ? [] : marked;
  // Cada alvo marcado conta no custo; o contador serve para quem não está na lista.
  const count = multi ? Math.min(maxT, Math.max(1, targets, picked.length)) : 1;
  const cost = each * count;
  const mp = player.stats?.mp?.current ?? 0;
  const ip = player.stats?.ip?.current ?? 0;
  // Vismagus: sem PM para o custo todo, paga o dobro em PV (nunca até 0).
  const hp = player.stats?.hp?.current ?? 0;
  const hpCost = cost * 2;
  const canBleed = useMp && mp < cost && skillLevel(player, "Vismagus") > 0 && hp > hpCost;
  const [bleed, setBleed] = useState(false);
  const bled = canBleed && bleed;
  const lackMp = useMp && mp < cost && !bled;
  const pi = ipCost(player, 2);
  const lackIp = spell.isMagisphere && useIp && ip < pi;
  // Lâmina Mágica: o teste usa a fórmula de Precisão de uma arma equipada.
  const blades = tested && !multi ? spellblades(player, cost) : [];
  const [bladeKey, setBladeKey] = useState("");
  const blade = blades.find((w) => w.key === bladeKey);
  const test = blade ? { a: blade.att1, b: blade.att2, plus: blade.prec } : { a: spell.attr1, b: spell.attr2, plus: 0 };
  const bonus = magicBonus(player) + (canArtillery && useArtillery ? artillery.bonus : 0) + test.plus;
  // Poder Curativo: com arma arcana, cada aliado alvo também recupera PV.
  const mend = !spell.isOffensive && !gamble && artillery.armed ? healingPower(player) : 0;
  const [mending, setMending] = useState(true);
  // Condições que o feitiço põe em quem for atingido (vão com o pedido ao mestre).
  const inflicts = tested ? spellConds(t(spell.description || "")) : { fixed: [], choose: [] };
  const [cond, setCond] = useState("");
  const conds = [...inflicts.fixed, ...(inflicts.choose.includes(cond) ? [cond] : [])];
  const color = spellColor(spell, t);
  const big = (useMp && cost >= 20) || spell.spellType === "ritual";
  const mpMax = player.stats?.mp?.max || 0;

  const removeTarget = (id) => (spell.isOffensive ? setFoes((v) => v.filter((x) => x !== id)) : setAllyIds((v) => v.filter((x) => x !== id)));
  const seen = gamble ? null : spellPreview(spell, t(spell.description), player);
  const pierce = ignoresResistance(t(spell.description));
  // O resultado sai da ilha sozinho; esperando o mestre, fica mais tempo para mostrar a resposta.
  const answer = result?.ref ? fight?.battle?.actions?.find((a) => a.ref === result.ref) : null;
  const waiting = sendState === "sending" || answer?.status === "pending";
  useEffect(() => {
    if (!showing) return undefined;
    const id = setTimeout(() => setShowing(false), waiting ? 30000 : 8000);
    return () => clearTimeout(id);
  }, [showing, waiting, result]);

  const pay = () =>
    setPlayer((p) => {
      const st = { ...p.stats };
      if (bled) st.hp = { ...st.hp, current: Math.max(1, st.hp.current - hpCost) };
      else if (useMp) st.mp = { ...st.mp, current: Math.max(0, st.mp.current - cost) };
      if (spell.isMagisphere && useIp) st.ip = { ...st.ip, current: Math.max(0, st.ip.current - pi) };
      const next = { ...p, stats: st };
      return bond ? spendFabula(next) : next;
    });

  // Com "Confirmar antes de ações importantes" ligado, pergunta antes de gastar PM ou PI.
  const cast = () => {
    if (lackMp || lackIp) return;
    const pays = [bled ? `${hpCost} PV` : useMp && cost > 0 && `${cost} PM`, spell.isMagisphere && useIp && `${pi} PI`, bond && "1 Ponto de Fabula"].filter(Boolean);
    // Feitiço caro (20 PM ou mais) ou ritual: o botão carrega antes de soltar.
    const go = () => (big ? charge(castBtn.current, doCast) : doCast());
    if (!pays.length) return go();
    guard({ title: `Gastar ${pays.join(" e ")}?`, text: `Para lançar ${t(spell.name || "") || "o feitiço"}.`, ok: "Lançar" }, go);
  };
  const doCast = () => {
    if (bled) paidWithHp();
    pay();
    setPaid({ cost, count, bled: bled ? hpCost : 0, names: picked.map((x) => x.name) });
    setPreparing(false);
    setShowing(true);
    setSendState(spell.isOffensive && !gamble && fight && foes.length ? "sending" : "");
    // A Aposta com vários dados pede uma escolha no cartão; o resto cabe na ilha.
    if (gamble && count > 1) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    castRings(castBtn.current, color, big);
    if (useMp && !bled && cost > 0) manaOrb(castBtn.current);
    const burst = (strong = false) => setFlash({ id: crypto.randomUUID(), kind: castKind(spell, t), strong });
    if (allyIds.length && !spell.isOffensive && !gamble) {
      // Pago com PV, o feitiço não devolve os seus próprios PV.
      const healsHp = /^instant/i.test(t(spell.duration || "")) && !!healFrom(plainText(spell.description), { level: Number(player.lvl) || 0 })?.hp;
      const ids = bled && healsHp ? allyIds.filter((x) => x !== SELF_ID) : allyIds;
      if (ids.length < allyIds.length) toast("Vismagus: o feitiço não recupera os seus PV.");
      const friends = allyIds.filter((x) => x !== SELF_ID);
      if (mend && mending && friends.length)
        applyToTargets({ allies, ids: friends, setPlayer, from: player, kind: "spell", effect: { title: "Poder Curativo", text: `Recupera ${mend} PV.`, duration: "Instantânea", fromName: player.name || "Aliado" } });
      applyToTargets({
        allies,
        ids,
        setPlayer,
        from: player,
        kind: "spell",
        effect: {
          title: choosing && dtype ? choiceTitle(spell.name, dtype) : attrPick && attr ? withAttr(t(spell.name || "Feitiço"), attr) : t(spell.name || "Feitiço"),
          text: plainText(spell.description),
          duration: spell.duration ? t(spell.duration) : "",
          fromName: player.name || "Aliado",
          source: spell.isMagisphere ? "magisphere" : "spell",
        },
      });
      setAllyIds(onlyMe);
    }
    if (gamble) {
      burst();
      const size = attrs[spell.attr] || 6;
      const rolls = Array.from({ length: count }, () => {
        const first = rollDie(size);
        const row = (spell.targets || []).find((e) => first >= e.rangeFrom && first <= e.rangeTo);
        const r = { first, size, effect: row ? row.effect : "No effect" };
        if (row?.secondRoll) {
          r.second = rollDie(6);
          r.secondEffect = (row.secondEffects || []).find((e) => e.dieValue === r.second)?.effect || "No effect";
        }
        return r;
      });
      setResult({ kind: "gamble", rolls, chosen: rolls.length === 1 ? 0 : null });
      if (rolls.length === 1) shareGamble(rolls, 0);
    } else if (spell.isOffensive) {
      const s1 = attrs[test.a] || 6;
      const s2 = attrs[test.b] || 6;
      const d1 = rollDie(s1);
      const d2 = rollDie(s2);
      burst(d1 === d2 && d1 >= 6);
      shareRoll(player, {
        title: spell.name || "Feitiço",
        text: bond ? bondsText([bond]) : "",
        dice: [
          { attr: test.a, size: s1, value: d1 },
          { attr: test.b, size: s2, value: d2 },
        ],
        total: d1 + d2 + bonus + (bond?.value || 0),
        totalLabel: "Teste de magia",
        extra: Math.max(d1, d2),
        extraLabel: "Maior dado (MD)",
        critSuccess: d1 === d2 && d1 >= 6,
        critFail: d1 === 1 && d2 === 1,
      });
      setResult({
        ref: crypto.randomUUID(),
        kind: "test", d1, d2, s1, s2,
        total: d1 + d2 + bonus + (bond?.value || 0),
        hr: Math.max(d1, d2),
        crit: d1 === d2 && d1 >= 6,
        fumble: d1 === 1 && d2 === 1,
        bond, conds, attrs: test,
      });
      if (!(d1 === 1 && d2 === 1) && spellDamageOf(spell, t(spell.description), Math.max(d1, d2), player).damage != null) tellDealt(player.id, true);
      evoke.clear();
    } else {
      burst();
      setResult({ kind: "cast", ref: crypto.randomUUID() });
    }
  };

  // Compartilha a Aposta quando o resultado é escolhido (com todos os dados rolados).
  const shareGamble = (rolls, i) => {
    const r = rolls[i];
    shareRoll(player, {
      title: `${spell.spellName || spell.name || "Aposta"} (Aposta)`,
      text: [
        rolls.length > 1 ? `Rolou ${rolls.length}d${r.size}: ${rolls.map((x) => x.first).join(", ")}` : `Rolou 1d${r.size}`,
        `Escolheu **${r.first}**: ${t(r.effect)}`,
        r.second ? `Efeito extra (d6 → **${r.second}**): ${t(r.secondEffect)}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    });
  };
  const choose = (i) => {
    if (!result || result.chosen != null) return;
    setResult({ ...result, chosen: i });
    shareGamble(result.rolls, i);
  };
  const gambleSorted = gamble ? [...(spell.targets || [])].sort((a, b) => a.rangeFrom - b.rangeFrom) : [];
  const toneOf = (face) => {
    const k = gambleSorted.findIndex((r) => face >= r.rangeFrom && face <= r.rangeTo);
    return k >= 0 ? gambleTone(k) : null;
  };

  const a1 = attributes[result?.attrs?.a || test.a]?.shortcaps;
  const a2 = attributes[result?.attrs?.b || test.b]?.shortcaps;
  const dealt = result?.kind === "test" ? spellDamageOf(spell, t(spell.description), result.hr, player) : {};

  return (
    <div ref={panel} className="mt-2 flex flex-col gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
      {flash && <CastFlash key={flash.id} kind={flash.kind} color={gamble ? "#a855f7" : undefined} strong={flash.strong} />}
      <CastIsland
        open={preparing || showing}
        player={player}
        dmgType={spell.isOffensive ? seen?.type : undefined}
        fx={castKind(spell, t)}
        pierce={pierce}
        pill={[picked.map((x) => x.name).join(", "), useMp && !showing ? `${cost} PM` : ""].filter(Boolean).join(" · ")}
        anchor={panel}
        preview={(seen || bond) && <span className="inline-flex items-center gap-1">{seen?.text}{seen?.type && <><span className="inline-flex [&_svg]:size-3.5"><TypeIcon type={seen.type} /></span><span className="sr-only">de {damageType(seen.type)?.label}</span></>}{bond && <span className="text-primary">teste +{bond.value}</span>}</span>}
        onRemove={removeTarget}
        result={showing && result ? <CastResult result={result} dealt={dealt} paid={paid} useMp={useMp} t={t} status={
          answer ? <ActionStatus action={answer} npcs={fight.battle.npcs} /> : sendState === "sending" ? "Enviando ao mestre…" : sendState === "failed" ? "Não foi enviado: tente pelo cartão" : fight && spell.isOffensive && !gamble && !foes.length ? "Escolha o alvo no cartão para enviar" : ""
        } /> : null}
        color={color}
        title={t(spell.name || spell.spellName || "") || "Feitiço"}
        targets={picked}
        count={gamble ? `${count} dado${count > 1 ? "s" : ""}` : picked.length < count ? (picked.length ? `mais ${count - picked.length}` : multi || spell.isOffensive ? `${count} alvo${count > 1 ? "s" : ""}` : "Nenhum alvo marcado") : ""}
        onCancel={showing ? () => setShowing(false) : onClose}
        cost={
          <div className="flex flex-col items-end gap-0.5">
            <span className={cn("font-semibold", lackMp ? "text-red-600 dark:text-red-400" : useMp ? "text-[#0284c7] dark:text-sky-400" : "text-muted-foreground")} title={reduced ? "Custo em Crise" : undefined}>
              {bled ? <span className="text-rose-700 dark:text-rose-400"><Num value={hpCost} /> PV → <Num value={hp - hpCost} /></span> : lackMp ? `Faltam ${cost - mp} PM` : useMp ? <><Num value={cost} /> PM</> : "Sem gastar PM"}
            </span>
            {useMp && cost > 0 && mpMax > 0 && !lackMp && !bled && (
              <span data-cost-preview="" className="inline-flex items-center gap-1.5 text-[#0284c7] dark:text-sky-400">
                <span className="aq-cost-bar" aria-hidden="true">
                  <i style={{ width: `${Math.min(100, (mp / mpMax) * 100)}%` }} />
                  <b style={{ left: `${Math.max(0, ((mp - cost) / mpMax) * 100)}%`, width: `${Math.min(100, (cost / mpMax) * 100)}%` }} />
                </span>
                <span className="aq-cost-after"><span className="sr-only">Restam </span>→ <Num value={mp - cost} /></span>
              </span>
            )}
            {spell.isMagisphere && useIp && <span className={lackIp ? "text-red-600 dark:text-red-400" : "text-[#059669] dark:text-emerald-400"}>{pi} PI (tem {ip})</span>}
          </div>
        }
      >
        {tested && evoke.button}
        <Button
          ref={castBtn}
          onClick={cast}
          disabled={lackMp || lackIp}
          style={{ "--aq-spell": color }}
          className={cn("aq-spell rounded-full", big && "aq-spell-rune", spell.isOffensive && !gamble && "bg-red-600 text-white hover:bg-red-700")}
        >
          {spell.isOffensive || gamble ? <Dices className="size-4" /> : <Wand2 className="size-4" />}
          {spell.isOffensive || gamble ? "Lançar e rolar" : "Lançar"}
        </Button>
      </CastIsland>
      {!preparing && (
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="ghost" onClick={onClose}>Fechar</Button>
          <Button size="sm" variant="outline" onClick={() => { setShowing(false); setPreparing(true); }}><Wand2 className="size-4" /> Preparar de novo</Button>
        </div>
      )}
      {preparing && (multi || canArtillery) && (
      <div className="flex flex-wrap items-center gap-3">
        {multi && (
          <div className="flex items-center gap-1.5 text-xs">
            {gamble ? "Dados" : "Alvos"}
            <Button size="icon" variant="outline" className="size-7" aria-label="Diminuir" disabled={count <= Math.max(1, picked.length)} onClick={() => setTargets(count - 1)}>−</Button>
            <span className="w-5 text-center text-sm font-bold tabular-nums">{count}</span>
            <Button size="icon" variant="outline" className="size-7" aria-label="Aumentar" disabled={count >= maxT} onClick={() => setTargets(count + 1)}>+</Button>
          </div>
        )}
        {canArtillery && (
          <button
            type="button"
            aria-pressed={useArtillery}
            onClick={() => setUseArtillery((v) => !v)}
            title={artillery.armed ? "Artilharia Mágica: arma arcana equipada" : "Artilharia Mágica pede uma arma arcana equipada"}
            className={cn("inline-flex min-h-7 items-center gap-1 rounded-full border px-2 text-xs font-medium transition-colors", useArtillery ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted")}
          >
            <Crosshair className="size-3.5" /> Artilharia Mágica +{artillery.bonus}
            {!artillery.armed && <span className="text-[0.625rem] opacity-70">(sem arma arcana)</span>}
          </button>
        )}
      </div>
      )}
      {preparing && (blades.length > 0 || canBleed || inflicts.choose.length > 0 || (mend > 0 && aims.ally)) && (
        <div className="flex flex-col gap-2 text-xs">
          {inflicts.choose.length > 0 && <IslandChips label="Condição que o alvo sofre" value={cond} onChange={(v) => setCond(cond === v ? "" : v)} items={inflicts.choose.map((v) => ({ v, label: statusName(v) }))} />}
          {blades.length > 0 && <IslandChips label="Lâmina Mágica: testar com" value={bladeKey} onChange={(v) => setBladeKey(bladeKey === v ? "" : v)} items={blades.map((w) => ({ v: w.key, label: `Lâmina Mágica: ${attributes[w.att1]?.shortcaps} + ${attributes[w.att2]?.shortcaps}${w.prec ? ` +${w.prec}` : ""} (${t(w.name)})` }))} />}
          {canBleed && <IslandChips label="Como pagar" value={bled ? "hp" : ""} onChange={() => setBleed(!bleed)} items={[{ v: "hp", label: `Vismagus: pagar ${hpCost} PV no lugar de ${cost} PM` }]} />}
          {mend > 0 && aims.ally && <IslandChips label="Poder Curativo" value={mending ? "on" : ""} onChange={() => setMending(!mending)} items={[{ v: "on", label: `Poder Curativo: +${mend} PV em cada aliado` }]} />}
        </div>
      )}
      {preparing && spell.isOffensive && !gamble && fight && (
        <TargetPicker npcs={fight.battle.npcs} value={foes} onChange={setFoes} max={multi ? maxT : 1} dmgType={seen?.type} pierce={pierce} />
      )}
      {preparing && choosing && (
        <div role="group" aria-label={choiceAsk(choosing)} className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-medium text-muted-foreground">{choiceAsk(choosing)}</span>
          {choosing.types.map((k) => (
            <button key={k} type="button" aria-pressed={dtype === k} onClick={() => setDtype(dtype === k ? "" : k)}
              className={cn("flex min-h-8 items-center gap-1 rounded-full border px-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", dtype === k ? "border-violet-500 bg-violet-500/15 font-semibold" : "hover:bg-muted")}>
              {choiceLabel(k)}
            </button>
          ))}
        </div>
      )}
      {preparing && attrPick && <AttrPick keys={attrPick} value={attr} onChange={setAttr} />}
      {preparing && !spell.isOffensive && !gamble && (aims.self || aims.ally) && (
        <AllyPicker allies={aims.ally ? allies : []} selected={allyIds} onChange={setAllyIds} max={multi ? maxT : 1} self={aims.self ? { img: player.info?.imgurl } : undefined} label="Aplicar em" />
      )}
      {preparing && lasting && (aims.self || aims.ally) && !allyIds.length && <span className="text-xs text-muted-foreground">Marque quem recebe para o efeito aparecer no Status.</span>}

      {result?.kind === "test" && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-4 rounded-lg border bg-background p-3",
            result.crit && "border-amber-400 bg-amber-400/10",
            result.fumble && "border-red-500 bg-red-500/10"
          )}
        >
          <DieFace value={result.d1} size={result.s1} label={a1} tone="border-red-500/50" />
          <span className="text-lg text-muted-foreground">+</span>
          <DieFace value={result.d2} size={result.s2} label={a2} tone="border-red-500/50" />
          {bonus !== 0 && <span className="text-sm font-semibold text-muted-foreground">{bonus > 0 ? `+ ${bonus}` : `− ${-bonus}`}</span>}
          {result.bond && <span className="text-sm font-semibold text-primary">+ {result.bond.value} Laço</span>}
          <div className="flex flex-col items-center">
            <span className="text-[0.625rem] font-bold uppercase text-muted-foreground">Precisão</span>
            <span className="text-3xl font-black tabular-nums">{result.total}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[0.625rem] font-bold uppercase text-muted-foreground">RA</span>
            <span className="text-2xl font-bold tabular-nums">{result.hr}</span>
          </div>
          {dealt.damage != null && (
            <div className="flex flex-col items-center" title={dealt.bonusParts?.join(" · ") || undefined}>
              <span className="text-[0.625rem] font-bold uppercase text-muted-foreground">Dano</span>
              <span className="flex items-center gap-1 text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">
                {dealt.damage}
                {dealt.type && <span className="flex scale-75"><TypeIcon type={dealt.type} /></span>}
              </span>
            </div>
          )}
          <RollVerdict key={result.total + "-" + result.d1} crit={result.crit} fumble={result.fumble} className="w-full">
            <OpportunityButton fail={result.fumble} />
          </RollVerdict>
        </div>
      )}
      {result?.kind === "cast" && (
        <div className="flex items-center gap-2 rounded-lg border bg-background p-3 text-sm">
          <Sparkles className="size-4 text-primary" /> Feitiço lançado{useMp ? ` (−${paid.cost} PM)` : ""}.
        </div>
      )}
      {(result?.kind === "test" || result?.kind === "cast") && (
        <SendToBattle
          key={result.ref}
          player={player}
          start={spell.isOffensive ? foes : undefined}
          auto={sendState === "sending"}
          onAuto={(e) => setSendState(e ? "failed" : "")}
          action={{
            ref: result.ref,
            kind: "spell",
            title: `${t(spell.name) || "Feitiço"}${dealt.mpLoss != null ? ` (alvo perde ${dealt.mpLoss} PM)` : ""}`,
            vs: "mdef",
            max: paid.count,
            ...(result.kind === "test" && { total: result.total, crit: result.crit, fumble: result.fumble, ...dealt, mploss: dealt.mpLoss, conds: result.conds }),
          }}
        />
      )}
      {gamble && (
        <p className="-mt-1 text-xs text-muted-foreground">
          {count} dado{count > 1 ? "s" : ""} de {attributes[spell.attr]?.shortcaps} (d{attrs[spell.attr] || 6}) · {Number(spell.mp) || 0} PM por dado
          {multi ? " · role mais dados para ter mais opções e escolher uma" : ""}
        </p>
      )}
      {result?.kind === "gamble" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">
              {result.chosen == null ? "Toque no resultado que você quer usar:" : "Resultado escolhido"}
            </span>
            {result.chosen != null && result.rolls.length > 1 && <span className="text-[0.6875rem] text-muted-foreground">Enviado para a mesa</span>}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {result.rolls.map((r, i) => {
              const tone = toneOf(r.first);
              const chosen = result.chosen === i;
              const dim = result.chosen != null && !chosen;
              return (
                <motion.button
                  key={i}
                  type="button"
                  initial={{ opacity: 0, y: 8, rotate: -6 }}
                  animate={{ opacity: dim ? 0.45 : 1, y: 0, rotate: 0 }}
                  transition={{ delay: i * 0.08, ...SPRING }}
                  onClick={() => choose(i)}
                  disabled={result.chosen != null}
                  className={cn(
                    "flex items-start gap-2.5 rounded-xl border bg-background p-2.5 text-left text-sm transition-shadow",
                    result.chosen == null && "hover:ring-2 hover:ring-primary/40",
                    chosen && "ring-2 ring-primary"
                  )}
                >
                  <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-xl font-black tabular-nums text-white shadow-sm", tone ? tone.bg : "bg-muted-foreground")}>{r.first}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[0.625rem] font-semibold uppercase text-muted-foreground">
                      d{r.size}
                      {chosen && <span className="rounded-full bg-primary px-1.5 text-primary-foreground">Escolhido</span>}
                    </span>
                    <InlineMd className="block leading-snug">{t(r.effect)}</InlineMd>
                    {r.second != null && (
                      <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="grid size-5 place-items-center rounded bg-muted text-[0.6875rem] font-bold tabular-nums text-foreground">{r.second}</span>
                        d6 · {t(r.secondEffect)}
                      </span>
                    )}
                  </span>
                </motion.button>
              );
            })}
          </div>
          <GambleTable
            gamble={spell}
            size={attrs[spell.attr] || 6}
            highlight={result.chosen != null ? [result.rolls[result.chosen].first] : result.rolls.map((r) => r.first)}
            compact
          />
        </div>
      )}
    </div>
  );
}

function GambleCard({ spell, action, footer, size }) {
  const { t } = useTranslate();
  const [open, setOpen] = useState(false);
  return (
    <article className="tw relative isolate mb-2 rounded-xl border border-l-[3px] border-l-purple-500 bg-background/40 px-3 py-2.5">
      {/* No celular, custo e botões descem para a linha de baixo. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-300">
          <Dices className="size-5" />
        </span>
        <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-0">
          <div className="truncate font-bold">{spell.spellName || spell.name || "Aposta"}</div>
          <div className="flex flex-wrap gap-1 text-[0.6875rem] text-muted-foreground">
            <span className="rounded-md bg-purple-500/12 px-1.5 py-0.5 font-semibold text-purple-700 dark:text-purple-300">Aposta</span>
            <span className="rounded-md bg-muted/70 px-1.5 py-0.5">
              {attributes[spell.attr]?.shortcaps}
              {size ? ` · d${size}` : ""}
            </span>
            <span className="rounded-md bg-muted/70 px-1.5 py-0.5">até {spell.maxTargets || 1} dado{(spell.maxTargets || 1) > 1 ? "s" : ""}</span>
            <span className="rounded-md bg-muted/70 px-1.5 py-0.5">{(spell.targets || []).length} resultados</span>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3">
        <span className="flex shrink-0 flex-col items-center rounded-lg bg-sky-500/12 px-2.5 py-1 text-sky-700 dark:text-sky-300">
          <span className="text-lg font-bold leading-none tabular-nums">{spell.mp}<span className="text-xs">×D</span></span>
          <span className="text-[0.625rem] font-semibold uppercase">PM</span>
        </span>
        {action}
        <button type="button" onClick={() => setOpen((v) => !v)} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted" aria-label="Ver tabela">
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
        </div>
      </div>
      {open && (
        <div className="mt-2 border-t border-dashed pt-2">
          <GambleTable gamble={spell} size={size} compact />
        </div>
      )}
      {footer}
    </article>
  );
}

const FILTERS = [
  { id: "all", label: "Todos" },
  { id: "off", label: "Ofensivos" },
  { id: "sup", label: "Suporte" },
];

/** `book`: o grimório de duas páginas (`SpellBook`), no PC; senão, a lista de cartões. */
export default function PlayerSpells({ player, setPlayer, isEditMode, book = false }) {
  const { t } = useTranslate();
  const numbers = usePlayerNumbers(player);
  const [q, setQ] = useState("");
  const [finding, setFinding] = useState(false); // lupa do topo aberta (PC)
  const [filter, setFilter] = useState("all");
  const [clsFilter, setClsFilter] = useState(""); // nome da classe; vazio = todas
  const [casting, setCasting] = useState(null);
  const [editing, setEditing] = useState(null); // { cls, at }: feitiço aberto para configurar
  const [page, setPage] = useState(null); // feitiço aberto no grimório
  const [useMp, setUseMp] = useSpend(player?.id, "mp");
  const [useIp, setUseIp] = useSpend(player?.id, "ip");

  useSheetJump("spell", ({ id, act }) => {
    setQ("");
    setFilter("all");
    setClsFilter("");
    setPage(id);
    if (act === "prepare") setCasting(id);
  });

  const groups = useMemo(() => {
    const out = [];
    spellOwnersInOrder(player).forEach((c) => {
      const spells = (c.spells || [])
        .map((s, i) => ({ ...s, _key: `${c.name}-${i}`, _at: i }))
        .filter((s) => s && (s.spellType === "default" || s.spellType === "gamble") && s.showInPlayerSheet !== false);
      // A–Z até a pessoa escolher a ordem em "Organizar".
      // Ofensivos primeiro, depois os de suporte, sem mexer na ordem dentro de cada grupo.
      const kinds = (list) => [...list.filter(isOffense), ...list.filter((s) => !isOffense(s))];
      if (spells.length) out.push({ cls: c, spells: kinds(c.spellsOrdered ? spells : spells.sort((a, b) => String(a.name || a.spellName).localeCompare(String(b.name || b.spellName)))) });
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.classes, player.spellCategories, player.spellOrder]);

  const total = groups.reduce((n, g) => n + g.spells.length, 0);
  if (!total) return null;

  const match = (s) => {
    const name = String(s.name || s.spellName || "").toLowerCase();
    const desc = String(s.description || "").toLowerCase();
    const qq = q.trim().toLowerCase();
    if (qq && !name.includes(qq) && !desc.includes(qq)) return false;
    if (filter === "off") return s.isOffensive || s.spellType === "gamble";
    if (filter === "sup") return !s.isOffensive && s.spellType !== "gamble";
    return true;
  };
  const mp = player.stats?.mp;
  const bonus = magicBonus(player);
  const can = isEditMode && !!setPlayer;

  const actionOf = (s, cls) => {
    const isCasting = casting === s._key;
    // Cartão do feitiço para "Mostrar à mesa".
    const card = () => ({
      kind: "spell",
      name: s.name || "Feitiço",
      icon: s.icon || "",
      by: player?.name || "",
      cls: t(cls.name),
      color: classColor(cls.name) || "",
      offensive: !!s.isOffensive,
      targets: Object.keys(spellTargets({ name: s.name, targetDesc: s.targetDesc, isOffensive: s.isOffensive }, t) || {}).filter((k) => spellTargets({ name: s.name, targetDesc: s.targetDesc, isOffensive: s.isOffensive }, t)[k]),
      facts: [
        ["PM", s.mp != null && s.mp !== "" ? `${s.mp}${s.maxTargets > 1 ? " × alvo" : ""}` : ""],
        ["Alvo", s.targetDesc || ""],
        ["Duração", s.duration || ""],
        ["Teste", s.isOffensive && attributes[s.attr1] && attributes[s.attr2] ? `${attributes[s.attr1].shortcaps} + ${attributes[s.attr2].shortcaps}` : ""],
      ].filter((f) => f[1]),
      text: s.description || "",
    });
    return can && (
      <span className="flex shrink-0 items-center gap-1">
      <ShowToTable compact player={player} name={s.name || "o feitiço"} card={card} />
      <Button data-ripple
        size="sm"
        variant={isCasting ? "secondary" : "outline"}
        onClick={() => setCasting(isCasting ? null : s._key)}
        style={{ "--aq-spell": spellColor(s, t) }}
        className={cn("aq-spell shrink-0", s.isOffensive && !isCasting && "border-red-600/50 text-red-600 hover:bg-red-600/10 dark:text-red-400")}
      >
        {isCasting ? <X className="size-4" /> : <Wand2 className="size-4" />} {isCasting ? "Fechar" : "Preparar"}
      </Button>
      </span>
    );
  };
  // Botão direito no feitiço: configurar e remover sem abrir o cadeado. Remover tem Desfazer no aviso.
  const setSheet = can ? categorySetter(setPlayer) : undefined; // entende também as categorias criadas pelo jogador
  const nameOf = (s) => t(s.name || s.spellName || "") || "feitiço";
  const removeSpell = (cls, at) => {
    const ci = foldCategories(player).classes.findIndex((c) => c.name === cls.name);
    if (ci < 0) return;
    setCasting(null);
    removeAt(setSheet, ["classes", ci, "spells"], at, nameOf(cls.spells[at]));
  };
  const saveSpell = (next) => {
    const { index: _index, ...spell } = next;
    setSheet((p) => ({ ...p, classes: p.classes.map((c) => (c.name === editing.cls.name ? { ...c, spells: c.spells.map((x, i) => (i === editing.at ? spell : x)) } : c)) }));
    setEditing(null);
  };
  const menuOf = (s, cls) =>
    can &&
    (({ Item, Sep, Label }) => (
      <>
        <Label>{nameOf(s)}</Label>
        <Item onSelect={() => (setPage(s._key), setCasting(s._key))}><Wand2 /> Preparar</Item>
        <Item onSelect={() => setEditing({ cls, at: s._at })}><Settings2 /> Configurar</Item>
        <Sep />
        <Item variant="destructive" onSelect={() => removeSpell(cls, s._at)}><Trash2 /> Remover</Item>
      </>
    ));
  const Editor = editing && (editing.cls.spells[editing.at]?.spellType === "gamble" ? SpellEntropistGambleModal : SpellDefaultModal);
  const footerOf = (s) => casting === s._key && <CastPanel spell={s} player={player} setPlayer={setPlayer} onClose={() => setCasting(null)} useMp={useMp} useIp={useIp} />;

  return (
    <div className="tw mt-3">
      {Editor && (() => {
        const spell = { ...editing.cls.spells[editing.at], index: editing.at };
        return <Editor open isEditMode cls={editing.cls.name} spell={spell} gamble={spell} onClose={() => setEditing(null)} onSave={(_i, next) => saveSpell(next)} onDelete={() => (removeSpell(editing.cls, editing.at), setEditing(null))} />;
      })()}
      <SectionCard
        icon={Sparkles}
        title="Feitiços"
        meter={{ value: mp?.current ?? 0, max: mp?.max ?? 0, color: "var(--aq-mp, #0284c7)" }}
        action={
          (can || (book && total > 3)) && (
            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
              {book && total > 3 && <ExpandSearch open={finding} onOpen={setFinding} value={q} onChange={setQ} label="Buscar feitiço" />}
              {can && <>
              <SpendToggle checked={useMp} onChange={setUseMp} have={mp?.current ?? 0} />
              {groups.some((g) => g.spells.some((x) => x.isMagisphere)) && <SpendToggle kind="ip" checked={useIp} onChange={setUseIp} label="Gastar PI (magisferas)" have={player.stats?.ip?.current ?? 0} />}
              <AddSpell player={player} setPlayer={setPlayer} />
              </>}
            </div>
          )
        }
        subtitle={`${total} feitiço${total === 1 ? "" : "s"} · ${mp?.current ?? 0}/${mp?.max ?? 0} PM${bonus ? ` · bônus de precisão mágica ${bonus > 0 ? "+" : ""}${bonus}` : ""}`}
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    filter === f.id ? (f.id === "off" ? "border-red-600 bg-red-600 text-white" : "border-primary bg-primary text-primary-foreground") : "hover:bg-muted"
                  )}
                >
                  {f.id === "off" && <Zap className="size-3" />}
                  {f.label}
                </button>
              ))}
            </div>
            {groups.length > 1 && (
              <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar por classe">
                {groups.map(({ cls }) => {
                  const on = clsFilter === cls.name;
                  return (
                    <button key={cls.name} type="button" aria-pressed={on} onClick={() => setClsFilter(on ? "" : cls.name)}
                      className={cn("flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition-colors", on ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted")}>
                      <ClassBadge name={cls.name} look={cls.look} size="xs" />
                      {t(cls.name)}
                    </button>
                  );
                })}
              </div>
            )}
            {!book && total > 3 && (
              <label className="relative ml-auto">
                <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar feitiço"
                  className="h-8 w-44 rounded-lg border bg-background pl-7 pr-2 text-sm outline-none focus:border-primary"
                />
              </label>
            )}
          </div>

          {book && (
            <SpellBook
              groups={groups.filter((g) => !clsFilter || g.cls.name === clsFilter).map((g) => ({ ...g, spells: g.spells.filter(match) })).filter((g) => g.spells.length)}
              selected={page}
              onSelect={(k) => {
                setPage(k);
                if (casting && casting !== k) setCasting(null);
              }}
              player={player}
              attrs={currentAttributes(player)}
              action={actionOf}
              menu={menuOf}
              footer={(s) => casting === s._key && <div className="mt-3">{footerOf(s)}</div>}
            />
          )}
          {!book && groups.map(({ cls, spells }) => {
            if (clsFilter && cls.name !== clsFilter) return null;
            const list = spells.filter(match);
            if (!list.length) return null;
            return (
              <div key={cls.name} className="flex flex-col gap-1">
                {groups.length > 1 && (
                  <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <ClassBadge name={cls.name} look={cls.look} size="sm" level={parseInt(cls.lvl, 10) || 0} mastered={(parseInt(cls.lvl, 10) || 0) >= 10} />
                    {t(cls.name)}
                    <span className="h-px flex-1 bg-border" />
                  </p>
                )}
                {list.map((s, i) => {
                  const action = actionOf(s, cls);
                  const footer = footerOf(s);
                  return <React.Fragment key={s._key}><KindLabel list={list} i={i} />{s.spellType === "gamble" ? (
                    <SpellMenu key={s._key} items={menuOf(s, cls)}><GambleCard spell={s} action={action} footer={footer} size={currentAttributes(player)[s.attr]} /></SpellMenu>
                  ) : (
                    <TextNumbers key={s._key} numbers={numbers} nh={spellNh(s, cls, numbers.skills, t)}>
                    <SpellMenu items={menuOf(s, cls)}>
                    <SpellDefault
                      cls={cls.name}
                      spell={s}
                      spellName={s.name}
                      mp={s.mp}
                      maxTargets={s.maxTargets}
                      targetDesc={s.targetDesc}
                      duration={s.duration}
                      description={s.description}
                      isOffensive={s.isOffensive}
                      attr1={s.attr1}
                      attr2={s.attr2}
                      isMagisphere={s.isMagisphere || false}
                      showInPlayerSheet
                      isEditMode={false}
                      crisis={inCrisis(player)}
                      collapsible
                      action={action}
                      footer={footer}
                    />
                    </SpellMenu>
                    </TextNumbers>
                  )}</React.Fragment>;
                })}
              </div>
            );
          })}
          {groups.every((g) => !g.spells.some(match)) && <p className="py-3 text-center text-sm text-muted-foreground">Nenhum feitiço encontrado.</p>}
        </div>
      </SectionCard>
    </div>
  );
}
