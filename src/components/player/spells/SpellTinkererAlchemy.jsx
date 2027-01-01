import { ipCost } from "../../../libs/passives";
import React, { useState } from "react";
import { currentText } from "../../../libs/savedTexts";
import { Switch } from "@/components/ui/switch";
import SpendToggle from "../../shell/SpendToggle";
import { Crosshair, Dices, FlaskConical, Pencil, RotateCcw, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import InlineMd from "../../shell/InlineMd";
import { cn } from "@/lib/utils";
import { playSfx, warmSfx } from "@/lib/sfx";
import { useTranslate } from "../../../translation/translate";
import { mixColor } from "../../../libs/alchemyLook";
import { motion } from "motion/react";
import { SPRING } from "@/lib/motion";
import CastIsland, { IslandCost, useBriefly, useOnlyOne } from "../playerSheet/CastIsland";
import AllyPicker, { SELF_ID, useGroupAllies } from "../playerSheet/AllyPicker";
import { markSent, sendMix } from "../playerSheet/AlchemyLog";
import { TargetPicker } from "../../battle/SendToBattle";
import { detectDamageTypes } from "../../../libs/damageTypes";
import useFoes, { standingFoes, tellMaster } from "@/hooks/useFoes";
import { toast } from "@/components/shell/toast";
import AlchemyFlask from "./AlchemyFlask";
import { DamageChips, HowItWorks, Md, PartTitle, RankLadder, RANK_LABELS } from "./TinkererParts";

const DICE = [2, 3, 4];
const MIX = ["básica", "avançada", "superior"];
/** Quem a poção afeta, pelo texto da tabela de alvos (vale para tabelas editadas). */
export function potionAims(text) {
  const s = String(text || "").toLowerCase();
  return { foe: /inimig|enem(y|ies)/.test(s), many: /\btod[oa]s?\b|\bcada\b|\bevery\b|\beach\b/.test(s) };
}
const d20 = () => 1 + Math.floor(Math.random() * 20);

/** Dado de 20 lados desenhado (losango), com o valor. */
function Die({ value, role, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative grid size-12 place-items-center transition-transform",
        !disabled && "hover:-translate-y-0.5",
        disabled && !role && "opacity-40"
      )}
      title={role === "target" ? "Usado no alvo" : role === "effect" ? "Usado no efeito" : "Clique para usar"}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0">
        <polygon
          points="24,2 45,14 45,34 24,46 3,34 3,14"
          className={cn(
            "stroke-2",
            role === "target" ? "fill-sky-500/20 stroke-sky-500" : role === "effect" ? "fill-emerald-500/20 stroke-emerald-500" : "fill-muted stroke-border"
          )}
        />
      </svg>
      <span className="relative text-base font-bold tabular-nums">{value}</span>
      {role && (
        <span className={cn("absolute -bottom-1.5 rounded px-1 text-[0.5625rem] font-bold uppercase text-white", role === "target" ? "bg-sky-700" : "bg-emerald-700")}>
          {role === "target" ? "alvo" : "efeito"}
        </span>
      )}
    </button>
  );
}

/**
 * Rolagem de mistura: rola os d20, o jogador escolhe um dado para o alvo e um
 * dado (ou um efeito "Qualquer") para o efeito. `spend` (opcional) gasta os PI.
 * `onMix({ id, mix, target, effect })` avisa a mistura pronta; trocar os dados
 * da mesma rolagem avisa de novo com o mesmo `id`.
 * Com `player` e `setPlayer` (ficha), a mistura é preparada: a ilha embaixo leva
 * do custo aos dados e aos alvos, e a poção é aplicada por ali.
 */
export function AlchemyRoller({ alchemy, rank = 1, spend, ip, onResult, onMix, showToggle = true, player, setPlayer }) {
  const table = !!player && !!setPlayer;
  const { t } = useTranslate();
  const targets = alchemy.targets || [];
  const effects = alchemy.effects || [];
  const anyEffects = effects.filter((e) => e.dieValue === 0);
  const [mix, setMix] = useState(rank);
  const [dice, setDice] = useState([]);
  const [tIdx, setTIdx] = useState(null);
  const [eIdx, setEIdx] = useState(null);
  const [anyIdx, setAnyIdx] = useState(null);
  const [useIp, setUseIp] = useState(true);
  const cost = ipCost(player, mix + 2);
  const short = spend && (useIp || !showToggle) && ip != null && ip < cost;

  React.useEffect(() => setMix((m) => Math.min(m, rank) || rank), [rank]);

  const tVal = tIdx != null ? dice[tIdx] : null;
  const eVal = eIdx != null ? dice[eIdx] : null;
  const tRow = tVal != null ? targets.find((r) => tVal >= r.rangeFrom && tVal <= r.rangeTo) : null;
  const eRow = anyIdx != null ? anyEffects[anyIdx] : eVal != null ? effects.find((r) => r.dieValue === eVal) : null;
  React.useEffect(() => { onResult && onResult(tRow || null, eRow || null); }, [tRow, eRow]); // eslint-disable-line

  // A rolha estoura quando a mistura fica pronta (alvo e efeito escolhidos), uma vez por rolagem.
  const popped = React.useRef(true);
  const ready = !!tRow && !!eRow;
  const rollId = React.useRef(null);
  const rolledMix = React.useRef(mix);
  React.useEffect(() => {
    if (ready && rollId.current) onMix?.({ id: rollId.current, mix: MIX[rolledMix.current - 1], target: currentText(tRow.effect, t), effect: currentText(eRow.effect, t) });
  }, [tRow, eRow]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!ready || popped.current) return;
    popped.current = true;
    playSfx("alchemy");
  }, [ready]);

  const roll = () => {
    if (short) return;
    popped.current = false;
    rollId.current = crypto.randomUUID();
    rolledMix.current = mix;
    warmSfx("alchemy");
    if (spend && (useIp || !showToggle)) spend(cost);
    setDice(Array.from({ length: DICE[mix - 1] || 2 }, d20));
    setTIdx(null);
    setEIdx(null);
    setAnyIdx(null);
  };
  const pick = (i) => {
    if (i === tIdx) return setTIdx(null);
    if (i === eIdx) return setEIdx(null);
    if (tIdx == null) setTIdx(i);
    else if (eIdx == null && anyIdx == null) setEIdx(i);
  };
  const pickAny = (i) => {
    setEIdx(null);
    setAnyIdx(anyIdx === i ? null : i);
  };
  // ---- Preparo na ficha: dados e depois alvos ----
  const panel = React.useRef(null);
  const [preparing, setPreparing] = useState(false);
  const [applied, setApplied] = useState(false);
  const [ids, setIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const [brew, setBrew] = useState(null); // a poção aplicada, mostrada na ilha por alguns segundos
  const [showing, setShowing] = useBriefly();
  useOnlyOne(preparing || showing, () => (setPreparing(false), setShowing(false)));
  const allies = useGroupAllies(table ? player.id : null);
  const aims = potionAims(tRow ? currentText(tRow.effect, t) : "");
  const { fight, foes, setFoes, marked } = useFoes(player, { on: table && preparing && aims.foe, max: aims.many ? 30 : 1 });
  // Chuva de Poções: cura de uma criatura pode ir a mais NH, com metade para cada.
  const heals = eRow ? /recupera[^.]*(PV|PM|Pontos de (Vida|Mente))/i.test(currentText(eRow.effect, t)) : false;
  const rain = table && heals && !aims.foe && !aims.many ? (player.classes || []).flatMap((c) => c.skills || []).filter((s) => s?.skillName === "Potion Rain").reduce((n, s) => n + (Number(s.currentLvl) || 0), 0) : 0;
  // O dado do alvo já marca todo mundo quando a poção afeta todos.
  React.useEffect(() => {
    if (!table || applied) return;
    setIds(tRow && !aims.foe && aims.many ? [SELF_ID, ...allies.filter((a) => !a.npc).map((a) => a.id)] : []);
  }, [tRow]); // eslint-disable-line react-hooks/exhaustive-deps
  const battleOn = !!fight;
  React.useEffect(() => {
    if (!table || applied || !battleOn) return;
    if (aims.foe) setFoes((v) => (aims.many ? standingFoes(fight.battle.npcs) : v.slice(-1)));
  }, [tRow, battleOn]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = !tRow ? [] : aims.foe ? marked : ids.map((id) => (id === SELF_ID ? { id, name: "Em mim", img: player.info?.imgurl } : allies.find((a) => a.id === id))).filter(Boolean);
  const brewType = eRow ? detectDamageTypes(currentText(eRow.effect, t))[0] : undefined;
  const reset = () => {
    setDice([]);
    setTIdx(null);
    setEIdx(null);
    setAnyIdx(null);
    setApplied(false);
    setShowing(false);
    setPreparing(true);
  };
  const apply = async () => {
    const made = { id: rollId.current, mix: MIX[rolledMix.current - 1], target: currentText(tRow.effect, t), effect: currentText(eRow.effect, t) };
    setBusy(true);
    try {
      if (chosen.length && aims.foe) {
        await tellMaster(fight, player, `Poção ${made.mix}: ${made.effect}`, chosen.map((x) => x.id));
        markSent(setPlayer, made.id, chosen.map((x) => x.name));
        toast.success("Poção enviada ao mestre");
      } else if (chosen.length) {
        await sendMix({ mix: made, ids, allies, player, setPlayer, note: rain && chosen.length > 1 ? " (Chuva de Poções: metade da cura para cada criatura)" : "" });
      }
      setBrew({ mix: made.mix, effect: made.effect, status: chosen.length ? `${aims.foe ? "Enviada ao mestre" : "Aplicada"}: ${chosen.map((x) => x.name).join(", ")}` : made.target });
      setApplied(true);
      setPreparing(false);
      setShowing(true);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const effectDone = eIdx != null || anyIdx != null;

  return (
    <div ref={panel} className="flex flex-col gap-3 rounded-xl border bg-card p-3">
      {table && (
        <CastIsland
          open={preparing || showing}
          player={player}
          dmgType={brewType}
          pill={preparing ? (dice.length ? chosen.map((x) => x.name).join(", ") || "Escolha os dados" : `${cost} PI`) : ""}
          result={showing && brew ? (
            <>
              <p className="m-0 line-clamp-3 text-sm font-semibold"><InlineMd>{brew.effect}</InlineMd></p>
              <DamageChips text={brew.effect} className="mt-1" />
              <p className="m-0 mt-0.5 text-xs text-muted-foreground"><InlineMd>{brew.status}</InlineMd></p>
            </>
          ) : null}
          top={preparing && (dice.length ? (
            <div className="flex flex-col gap-2 px-4 pt-3">
              <div className="flex items-center gap-2">
                <AlchemyFlask rollId={rollId.current} target={tRow ? currentText(tRow.effect, t) : null} effect={eRow ? currentText(eRow.effect, t) : null} className="w-12 shrink-0" />
                {dice.map((v, i) => (
                  <motion.span key={`${rollId.current}-${i}`} initial={{ opacity: 0, y: -18, rotate: -90 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...SPRING, delay: i * 0.07 }}>
                    <Die value={v} role={i === tIdx ? "target" : i === eIdx ? "effect" : null} onClick={() => pick(i)} disabled={tIdx != null && effectDone && i !== tIdx && i !== eIdx} />
                  </motion.span>
                ))}
              </div>
              {tIdx != null && eIdx == null && anyEffects.length > 0 && (
                <div role="group" aria-label="Efeitos sempre disponíveis" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
                  {anyEffects.map((e, i) => (
                    <button key={i} type="button" aria-pressed={anyIdx === i} onClick={() => pickAny(i)} className={cn("min-h-8 shrink-0 rounded-full border border-dashed px-2.5 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", anyIdx === i ? "border-solid border-emerald-500 bg-emerald-500/15 font-semibold" : "hover:bg-muted")}>
                      <InlineMd>{currentText(e.effect, t)}</InlineMd>
                    </button>
                  ))}
                </div>
              )}
              {eRow && <p className="m-0 line-clamp-2 text-xs"><InlineMd>{currentText(eRow.effect, t)}</InlineMd></p>}
            </div>
          ) : rank > 1 ? (
            <div role="group" aria-label="Tipo de mistura" className="flex gap-1.5 overflow-x-auto px-4 pt-3 [scrollbar-width:none]">
              {MIX.slice(0, rank).map((m, i) => (
                <button key={m} type="button" aria-pressed={mix === i + 1} onClick={() => setMix(i + 1)} className={cn("min-h-8 shrink-0 rounded-full border px-2.5 text-xs font-medium capitalize outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", mix === i + 1 ? "border-emerald-500 bg-emerald-500/15" : "hover:bg-muted")}>{m}</button>
              ))}
            </div>
          ) : null)}
          anchor={panel}
          color={mixColor(tRow && currentText(tRow.effect, t), eRow && currentText(eRow.effect, t)) || "#10b981"}
          title={`Mistura ${MIX[(dice.length ? rolledMix.current : mix) - 1]}`}
          targets={chosen}
          onRemove={(id) => (aims.foe ? setFoes : setIds)((v) => v.filter((x) => x !== id))}
          count={!dice.length ? "Os dados decidem os alvos" : tIdx == null ? "Escolha o dado do alvo" : !tRow ? "Dado sem alvo na tabela" : !effectDone ? "Escolha o efeito" : chosen.length ? "" : aims.foe && !fight ? (aims.many ? "Todos os inimigos" : "Um inimigo") : "Ninguém marcado"}
          cost={dice.length ? <span className="text-muted-foreground">{spend ? "PI já pagos" : "Sem gastar PI"}</span> : <IslandCost cost={cost} have={ip ?? 0} on={!!spend} />}
          onCancel={() => (preparing ? setPreparing(false) : setShowing(false))}
        >
          {dice.length ? (
            <Button className="rounded-full" disabled={!ready || busy} onClick={apply}><FlaskConical className="size-4" /> {chosen.length ? "Aplicar" : "Concluir"}</Button>
          ) : (
            <Button className="rounded-full" disabled={short} onClick={roll}><Dices className="size-4" /> Rolar {DICE[mix - 1]}d20</Button>
          )}
        </CastIsland>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Dices className="size-4 text-primary" />
        <span className="text-sm font-bold uppercase tracking-wide">Preparar mistura</span>
        <div className="flex gap-1">
          {MIX.slice(0, rank).map((m, i) => (
            <button
              key={m}
              type="button"
              disabled={table && dice.length > 0 && !applied}
              onClick={() => setMix(i + 1)}
              className={cn("rounded-full border px-2 py-0.5 text-xs font-medium", mix === i + 1 ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              {m} · {i + 3} PI
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {spend && showToggle && (
            <SpendToggle kind="ip" checked={useIp} onChange={setUseIp} amount={cost} have={ip} />
          )}
          {table ? (
            !preparing && (
              <Button size="sm" onClick={() => (dice.length && !applied ? setPreparing(true) : reset())}>
                <FlaskConical className="size-4" /> {dice.length ? (applied ? "Preparar outra" : "Continuar") : "Preparar"}
              </Button>
            )
          ) : (
          <Button size="sm" onClick={roll} disabled={short}>
            {dice.length ? <RotateCcw className="size-4" /> : <Dices className="size-4" />}
            {dice.length ? "Rolar de novo" : `Rolar ${DICE[mix - 1]}d20`}
          </Button>
          )}
        </div>
      </div>
      {short && !dice.length && <span className="text-xs font-medium text-red-500">PI insuficientes para criar esta mistura ({cost} PI).</span>}
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:gap-4">
      <AlchemyFlask rollId={dice.length ? rollId.current : null} target={tRow ? currentText(tRow.effect, t) : null} effect={eRow ? currentText(eRow.effect, t) : null} className="w-28 shrink-0" />
      <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
      {dice.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {dice.map((v, i) => (
              <Die
                key={i}
                value={v}
                role={i === tIdx ? "target" : i === eIdx ? "effect" : null}
                onClick={() => pick(i)}
                disabled={applied || (tIdx != null && effectDone && i !== tIdx && i !== eIdx)}
              />
            ))}
            <span className="text-xs text-muted-foreground">
              {tIdx == null ? "Clique no dado para o ALVO" : !effectDone ? "Agora o dado para o EFEITO, ou um efeito “Qualquer”" : "Clique de novo para trocar"}
            </span>
          </div>
          {anyEffects.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.6875rem] font-semibold uppercase text-muted-foreground">Efeito {t("Any")}:</span>
              {anyEffects.map((e, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={applied}
                  onClick={() => pickAny(i)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border border-dashed px-2 py-1 text-xs transition-colors",
                    anyIdx === i ? "border-solid border-emerald-500 bg-emerald-500/15 font-semibold" : "hover:bg-muted"
                  )}
                >
                  <InlineMd>{currentText(e.effect, t)}</InlineMd>
                  <DamageChips text={currentText(e.effect, t)} />
                </button>
              ))}
            </div>
          )}
          {table && preparing && tRow && (aims.foe ? (
            fight && <TargetPicker npcs={fight.battle.npcs} value={foes} onChange={setFoes} max={aims.many ? 30 : 1} dmgType={brewType} />
          ) : (
            <>
              <AllyPicker allies={allies} selected={ids} onChange={setIds} max={aims.many ? undefined : 1 + rain} label="Quem recebe" self={{ img: player.info?.imgurl }} />
              {rain > 0 && <span className="text-xs text-muted-foreground">Chuva de Poções: até {1 + rain} criaturas; com mais de uma, cada uma recupera metade.</span>}
            </>
          ))}
          {(tRow || eRow) && (
            <div className="rounded-lg border-l-4 border-primary bg-primary/5 p-3 text-sm">
              <Sparkles className="mr-1 inline size-4 text-primary" />
              <b>{tRow ? <InlineMd>{currentText(tRow.effect, t)}</InlineMd> : "…"}</b> {eRow ? <InlineMd>{currentText(eRow.effect, t)}</InlineMd> : "…"}
              {eRow && <DamageChips text={currentText(eRow.effect, t)} className="mt-1.5" />}
            </div>
          )}
        </>
      ) : (
        <p className="text-xs text-muted-foreground">
          Role os dados e escolha qual vai para o alvo e qual para o efeito. Os efeitos “{t("Any")}” podem ser escolhidos no lugar do dado de efeito. Cada escolha muda a cor do frasco.
        </p>
      )}
      </div>
      </div>
    </div>
  );
}

export default function SpellTinkererAlchemy({ alchemy, onEditRank, onEditTargets, onEditEffects, isEditMode }) {
  const { t } = useTranslate();
  const rank = alchemy.rank || 1;
  const hidden = alchemy.showInPlayerSheet === false;
  const targets = alchemy.targets || [];
  const effects = alchemy.effects || [];
  const anyEffects = effects.filter((e) => e.dieValue === 0);
  const [hl, setHl] = useState([null, null]);
  const [tRow, eRow] = hl;

  return (
    <div className="tw flex flex-col gap-4">
      <HowItWorks>
        <Md>{t("You may perform the **Inventory** action to rapidly craft a **potion** with powerful but somewhat unpredictable effects. When you do so, choose one type of **mix** among those you have unlocked (**basic**, **advanced** or **superior**) and spend the appropriate amount of Inventory Points.")}</Md>
        <Md className="mt-2">{t("When you create a mix, roll the amount of twenty-sided dice indicated by that mix, then assign one of those rolls to the **target** table and one to the **effect** table . Discard all remaining dice, then describe the effects of the mix!")}</Md>
        <Md className="mt-2">{t('Effects marked with "**Any**" on the **effect** table are always available and can be chosen if none of the available effects appeal to you.')}</Md>
      </HowItWorks>

      <RankLadder rank={rank} onEdit={onEditRank} isEditMode={isEditMode} hidden={hidden} />

      {/* Misturas disponíveis */}
      <div className="grid gap-2 sm:grid-cols-3">
        {RANK_LABELS.map((r, i) => {
          const on = i + 1 <= rank;
          return (
            <div key={r} className={cn("rounded-xl border p-3", on ? "border-primary/40 bg-primary/5" : "opacity-50")}>
              <div className="flex items-center gap-2">
                <FlaskConical className={cn("size-4", on ? "text-primary" : "text-muted-foreground")} />
                <span className="text-sm font-bold">Mistura {MIX[i]}</span>
                <span className="ml-auto rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300">{i + 3} PI</span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                <Dices className="size-3.5" /> Role {DICE[i]}d20 · use 1 no alvo e 1 no efeito
              </div>
            </div>
          );
        })}
      </div>

      <AlchemyRoller alchemy={alchemy} rank={rank} onResult={(a, b) => setHl([a, b])} />

      {/* Alvos */}
      <div className="flex flex-col gap-2">
        <PartTitle
          icon={Users}
          right={isEditMode && <Button size="sm" variant="ghost" onClick={onEditTargets}><Pencil className="size-3.5" /> Editar</Button>}
        >
          Alvo · a poção afeta…
        </PartTitle>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {targets.map((r, i) => {
            const hit = r === tRow;
            return (
              <li key={i} className={cn("flex items-center gap-3 rounded-lg border p-2 text-sm transition-colors", hit && "border-sky-500 bg-sky-500/10")}>
                <span className="w-14 shrink-0 rounded-md bg-sky-500/15 py-1 text-center text-xs font-bold tabular-nums text-sky-700 dark:text-sky-300">
                  {r.rangeFrom}–{r.rangeTo}
                </span>
                <InlineMd>{currentText(r.effect, t)}</InlineMd>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Efeitos */}
      <div className="flex flex-col gap-2">
        <PartTitle
          icon={Crosshair}
          right={isEditMode && <Button size="sm" variant="ghost" onClick={onEditEffects}><Pencil className="size-3.5" /> Editar</Button>}
        >
          Efeito · cada criatura afetada…
        </PartTitle>
        {anyEffects.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {anyEffects.map((e, i) => (
              <span key={i} className={cn("flex items-center gap-1.5 rounded-lg border border-dashed px-2 py-1 text-xs", e === eRow && "border-solid border-emerald-500 bg-emerald-500/10")}>
                <span className="rounded bg-foreground px-1.5 py-px text-[0.625rem] font-bold uppercase text-background">{t("Any")}</span>
                <InlineMd>{currentText(e.effect, t)}</InlineMd>
                <DamageChips text={currentText(e.effect, t)} />
              </span>
            ))}
          </div>
        )}
        <ul className="grid gap-1.5 md:grid-cols-2">
          {effects
            .filter((e) => e.dieValue !== 0)
            .map((e, i) => {
              const text = currentText(e.effect, t);
              const hit = e === eRow;
              return (
                <li
                  key={i}
                  className={cn("flex items-start gap-3 rounded-lg border p-2 text-sm transition-colors", hit && "border-emerald-500 bg-emerald-500/10")}
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-md bg-emerald-500/15 text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {e.dieValue}
                  </span>
                  <span className="flex flex-col gap-1">
                    <InlineMd>{text}</InlineMd>
                    <DamageChips text={text} />
                  </span>
                </li>
              );
            })}
        </ul>
      </div>
    </div>
  );
}
