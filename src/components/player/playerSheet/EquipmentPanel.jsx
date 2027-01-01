import React, { useEffect, useMemo, useRef, useState } from "react";
import RollVerdict from "@/components/shell/RollVerdict";
import OpportunityButton from "./Opportunity";
import { useCardArt } from "@/components/shell/CardArt";
import { shareRoll } from "@local-db/groups";
import { FabulaReroll, bondsTotal, bondsText } from "./AttributeRoller";
import { bondsOf } from "../../battle/CheckForm";
import SendToBattle from "../../battle/SendToBattle";
import AttackIsland, { attackAction } from "../../battle/AttackIsland";
import { useMyBattle } from "@local-db/battles";
import { Feather, Sparkles, Sprout, Undo2, Wand2, Wrench } from "lucide-react";
import { CastPanel } from "./PlayerSpells";
import { spellMp } from "@/libs/spellCost";
import { weaponIcon } from "@/libs/weaponIcons";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";
import {
  ArrowLeftRight,
  Check,
  Link2,
  Plus,
  Crosshair,
  Gem,
  Hand,
  RotateCcw,
  Shield,
  ShieldHalf,
  Shirt,
  Sword,
  Swords,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Markdown } from "../../shell/MarkdownField";
import { useTranslate } from "../../../translation/translate";
import { CelCorner } from "@/components/shell/CelFx";
import { weaponFx } from "@/libs/celFx";
import { damageType } from "../../../libs/damageTypes";
import DamageAura from "../equipment/DamageAura";
import { TypeIcon, TypeName } from "../stats/types";
import { attrShort, currentDice, getEquipment, normalizeCustom, rollAttack } from "../../../libs/playerEquipment";
import { allItems, applyEquip, handsOf, isUnarmed, itemName, SlotPicker } from "../equipment/EquipmentInventory";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { playSfx } from "@/lib/sfx";
import { flyGear } from "@/lib/moves";
import { spendFabula } from "../../../libs/fabula";
import { paidWithHp, tellDealt } from "../../../libs/triggers";
import { askFabula, guard } from "@/components/shell/ConfirmHost";
import { toast } from "@/components/shell/toast";
import { evolveCustom, FORM_COST_LABEL, formCostOf, payResource, resourceHave, spellsOf, unevolveCustom } from "../../../libs/customWeaponForm";
import { SPRING_FLICK } from "@/lib/motion";

const plain = (text) =>
  String(text || "")
    .replace(/\*\*/g, "")
    .replace(/[【】]/g, "")
    .trim();
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `${n}` : "");

function Section({ icon: Icon, title, children, aside }) {
  return (
    <div className="px-4 py-4 sm:px-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">
          <Icon className="size-4 text-muted-foreground" /> {title}
        </h3>
        {aside}
      </div>
      {children}
    </div>
  );
}

function Stat({ label, value, hint }) {
  const body = (
    <div tabIndex={hint ? 0 : undefined} className={cn("min-w-0 rounded-lg bg-muted/60 px-2.5 py-1.5 outline-none", hint && "cursor-help")}>
      <div className="text-[0.625rem] font-semibold tracking-wide text-muted-foreground">{label}</div>
      <div className="flex items-center gap-1 text-sm font-semibold tabular-nums">{value}</div>
    </div>
  );
  if (!hint) return body;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{body}</TooltipTrigger>
      <TooltipContent className="max-w-64">{hint}</TooltipContent>
    </Tooltip>
  );
}

/** Rolagem de ataque e troca de forma, usadas no painel e na ficha compacta. */
export function useAttackRoll(player, setPlayer, isEditMode, eq) {
  const { t } = useTranslate();
  const [roll, setRoll] = useState(null); // { weapon, result, foes? }
  const [prep, setPrep] = useState(null); // arma preparada na ilha
  const [details, setDetails] = useState(false); // janela com Fabula, Laço e oportunidade
  const fight = useMyBattle(isEditMode ? player?.id : null, player?.groups);

  // Ponto de Fabula: re-rola só os dados escolhidos do ataque.
  const fabulaReroll = (indices) => askFabula(() => {
    const fp = player.info?.fabulapoints ?? 0;
    if (!roll || !indices.length || fp < 1) return;
    const old = roll.result;
    const dice = old.dice.map((d, i) => (indices.includes(i) ? { ...d, value: Math.floor(Math.random() * d.size) + 1, rerolled: true } : d));
    const [a, b] = dice.map((d) => d.value);
    const high = Math.max(a, b);
    const result = {
      ...old,
      dice,
      precision: a + b + old.precParts.weapon + old.precParts.bonus + bondsTotal(old.bonds),
      damage: old.mute ? 0 : high + old.damageParts.weapon + old.damageParts.bonus,
      damageParts: { ...old.damageParts, high },
      critFail: a === 1 && b === 1,
      critSuccess: a === b && a >= 6,
    };
    setRoll({ ...roll, result, id: Date.now(), spin: indices });
    setPlayer((p) => spendFabula(p));
    shareRoll(player, {
      title: `Ataque: ${roll.weapon.name || "Arma"} (re-rolado com Ponto de Fabula)`,
      dice: result.dice,
      total: result.precision,
      totalLabel: "Precisão",
      extra: `${result.damage}${result.type ? ` de ${t(result.type)}` : ""}`,
      extraLabel: "Dano",
      critSuccess: result.critSuccess,
      critFail: result.critFail,
    });
  }, "Para re-rolar os dados escolhidos.");

  // Evocar um Laço depois de rolar: gasta 1 Ponto de Fabula e soma a força dele (até +3) à Precisão. Um só por teste.
  const addBond = (bond) => askFabula(() => {
    if (!roll || !(Number(bond?.value) > 0) || roll.result.bonds?.length || (player.info?.fabulapoints ?? 0) < 1) return;
    setPlayer((p) => spendFabula(p));
    const old = roll.result;
    const result = { ...old, bonds: [...(old.bonds || []), bond], precision: old.precision + Number(bond.value) };
    setRoll({ ...roll, result });
    shareRoll(player, {
      title: `Ataque: ${roll.weapon.name || "Arma"} (Laço com ${bond.name})`,
      text: bondsText(result.bonds),
      dice: result.dice,
      total: result.precision,
      totalLabel: "Precisão",
      extra: `${result.damage}${result.type ? ` de ${t(result.type)}` : ""}`,
      extraLabel: "Dano",
      critSuccess: result.critSuccess,
      critFail: result.critFail,
    });
  }, `Para somar o Laço com ${bond.name} (+${bond.value}) à Precisão.`);

  // O ataque é preparado na ilha (Laço e, em combate aberto, alvos). Fora do combate, o resultado abre na janela.
  const doRoll = (weapon) => {
    setRoll(null);
    setDetails(false);
    setPrep(weapon);
  };
  const rollNow = (base, foes, bond, plan) => {
    let weapon = base;
    let lost = 0;
    if (plan?.shadow) {
      // Golpe das Sombras: o dado de Vigor sai agora. Quem chegaria a 0 PV não ataca.
      const size = currentDice(player).might;
      lost = Math.floor(Math.random() * size) + 1;
      const hp = player.stats?.hp?.current ?? 0;
      paidWithHp();
      if (lost >= hp) {
        setPlayer((p) => ({ ...p, stats: { ...p.stats, hp: { ...p.stats.hp, current: 0 } } }));
        toast.error(`Golpe das Sombras: o dado de Vigor deu ${lost} e levou os seus PV a 0. Não há ataque.`);
        return setPrep(null);
      }
      weapon = { ...base, damage: base.damage + plan.shadow + lost };
      toast(`Golpe das Sombras: −${lost} PV e +${plan.shadow + lost} de dano`);
    }
    if (lost || plan?.mp) setPlayer((p) => ({ ...p, stats: { ...p.stats, hp: { ...p.stats.hp, current: p.stats.hp.current - lost }, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - (plan.mp || 0)) } } }));
    if (!foes) setDetails(true);
    const result = rollAttack(player, weapon, eq.mods);
    if (plan?.mute) Object.assign(result, { mute: true, damage: 0 });
    else if (!result.critFail) tellDealt(player.id, false);
    if (bond) {
      result.bonds = [bond];
      result.precision += Number(bond.value);
      setPlayer((p) => spendFabula(p));
    }
    // "Rolar de novo" repete o ataque como ficou, sem gastar outra vez.
    setRoll({ weapon, result, plan: plan && { ...plan, shadow: 0, mp: 0 }, foes: foes || roll?.foes, auto: !!foes, id: Date.now(), ref: crypto.randomUUID() });
    shareRoll(player, {
      title: `Ataque: ${weapon.name || "Arma"}${bond ? ` (Laço com ${bond.name})` : ""}`,
      text: [bondsText(result.bonds), ...(plan?.notes || [])].filter(Boolean).join(" · "),
      dice: result.dice,
      total: result.precision,
      totalLabel: "Precisão",
      extra: `${result.damage}${result.type ? ` de ${t(result.type)}` : ""}`,
      extraLabel: "Dano",
      critSuccess: result.critSuccess,
      critFail: result.critFail,
    });
  };

  const swapForm = (weapon) => {
    if (!isEditMode || !weapon.original) return;
    const toSecond = weapon.original.activeForm !== "secondary";
    // Entrar na segunda forma pode custar PM, PV, PI ou Pontos de Fabula (formCost, no editor).
    const cost = toSecond ? formCostOf(weapon.original) : null;
    const swap = () =>
      setPlayer((p) => {
        const next = {
          ...p,
          customWeapons: (p.customWeapons || []).map((w) =>
            w === weapon.original ? { ...w, activeForm: w.activeForm === "secondary" ? "primary" : "secondary" } : w
          ),
        };
        return cost ? payResource(next, cost.kind, cost.amount) : next;
      });
    if (!cost) return swap();
    const unit = FORM_COST_LABEL[cost.kind];
    if (resourceHave(player, cost.kind) < cost.amount) return toast.error(`Faltam ${unit} para a segunda forma (custa ${cost.amount}).`);
    guard({ title: `Gastar ${cost.amount} ${unit}?`, text: `Para ${t(weapon.name)} entrar na segunda forma.`, ok: "Trocar" }, () => {
      swap();
      toast.success(`Segunda forma: −${cost.amount} ${unit}`);
    });
  };

  const dialog = (
    <>
      {prep && (
        <AttackIsland
          player={player}
          weapon={prep}
          mods={eq.mods}
          roll={roll}
          details={details}
          t={t}
          onRoll={rollNow}
          onDetails={() => setDetails(true)}
          onClose={() => {
            setPrep(null);
            if (!details) setRoll(null);
          }}
        />
      )}
      <RollDialog
        roll={details ? roll : null}
        player={isEditMode ? player : null}
        onClose={() => {
          setDetails(false);
          if (prep && fight) return;
          setPrep(null);
          setRoll(null);
        }}
        onReroll={() => roll && rollNow(roll.weapon, undefined, undefined, roll.plan)}
        t={t}
        fp={isEditMode ? player.info?.fabulapoints ?? 0 : undefined}
        onFabula={isEditMode ? fabulaReroll : undefined}
        bonds={isEditMode ? bondsOf(player) : undefined}
        onAddBond={isEditMode ? addBond : undefined}
      />
    </>
  );
  // Evolução da arma personalizada: troca pela outra (ou volta), com confirmação.
  const evolve = (weapon, back = false) => {
    if (!isEditMode || !weapon.original) return;
    const w = weapon.original;
    const to = back ? w.evolvedFrom?.name : w.evolution?.name;
    guard({ title: back ? `Voltar para ${to || "a forma anterior"}?` : `${w.name || "A arma"} evolui para ${to || "outra arma"}?`, text: back ? "A forma evoluída fica guardada para evoluir de novo." : w.evolution?.evolveWhen || "Dá para voltar depois.", ok: back ? "Voltar" : "Evoluir" }, () => {
      setPlayer((p) => ({ ...p, customWeapons: (p.customWeapons || []).map((x) => (x === w ? (back ? unevolveCustom(x) : evolveCustom(x)) : x)) }));
      if (!back) toast.success(`${w.name || "A arma"} evoluiu para ${to || "outra arma"}!`);
    });
  };
  return { doRoll, swapForm, evolve, dialog };
}

/**
 * Acesso rápido: equipa uma arma (comum ou personalizada) ou escudo do inventário sem sair da ficha.
 * Usa a mesma regra de mãos da aba Equipamento (applyEquip).
 */
function QuickEquip({ player, setPlayer, t }) {
  const [open, setOpen] = useState(false);
  const stowed = allItems(player).filter((e) => ["weapon", "custom", "shield"].includes(e.kind) && !e.item.isEquipped);
  if (!stowed.length) return null;
  const equip = (entry) => {
    playSfx("equip");
    let swapped = [];
    setPlayer((p) => {
      const out = applyEquip(p, entry, true);
      swapped = out.swapped;
      return out.next;
    });
    setOpen(false);
    const name = entry.kind === "custom" ? normalizeCustom(entry.item).name : t(entry.item.name || "");
    toast.success(`${name || "Item"} equipado${swapped.length ? `. Guardado: ${swapped.filter(Boolean).map((n) => t(n)).join(", ")}` : ""}`);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline" className="bg-background/70">
          <Sword /> Equipar
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="tw w-72 p-1.5">
        <p className="px-2 pb-1 pt-1 text-xs font-semibold">Do inventário</p>
        <p className="px-2 pb-1.5 text-[0.6875rem] text-muted-foreground">Sem mãos livres, o que está nas mãos volta para o inventário.</p>
        <div className="max-h-72 overflow-y-auto">
          {stowed.map((e) => {
            const w = e.kind === "custom" ? normalizeCustom(e.item) : e.item;
            const Icon = e.kind === "shield" ? ShieldHalf : e.kind === "custom" ? Wrench : Sword;
            const hands = e.kind === "shield" ? 1 : e.kind === "custom" ? w.hands : Number(w.hands) || 1;
            return (
              <button key={e.key} type="button" onClick={() => equip(e)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none">
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{t(w.name || "") || "Sem nome"}</span>
                <span className="shrink-0 text-[0.6875rem] text-muted-foreground">
                  {e.kind === "shield" ? "escudo" : `${attrShort(w.att1)}+${attrShort(w.att2)}`} · {hands} {hands === 1 ? "mão" : "mãos"}
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Feitiço preso à arma personalizada: custo, alvo e efeito, e o botão Lançar abre o mesmo painel dos feitiços. */
function WeaponSpellRow({ spell, player, setPlayer, isEditMode }) {
  const [casting, setCasting] = useState(false);
  const { mp, reduced } = spellMp(spell, player);
  return (
    <div className="mt-2 border-t pt-2">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="size-4 shrink-0 text-primary" />
        <span className="text-sm font-semibold">{spell.name}</span>
        <Badge variant="secondary" className={cn("text-[0.6875rem]", reduced && "text-amber-700 dark:text-amber-300")} title={reduced ? "Custo reduzido em Crise" : undefined}>
          {mp} PM{reduced ? " · Crise" : ""}
        </Badge>
        {spell.isOffensive && (
          <Badge variant="outline" className="text-[0.6875rem]">
            {attrShort(spell.attr1)} + {attrShort(spell.attr2)}
            {spell.damage !== "" && spell.damage != null ? ` · RA ${signed(Number(spell.damage))}` : ""}
          </Badge>
        )}
        <span className="text-[0.6875rem] text-muted-foreground">{[spell.targetDesc, spell.duration].filter(Boolean).join(" · ")}</span>
        {isEditMode && (
          <Button size="sm" variant={casting ? "secondary" : "outline"} className="ml-auto" onClick={() => setCasting((v) => !v)}>
            <Wand2 /> {casting ? "Fechar" : "Preparar"}
          </Button>
        )}
      </div>
      {spell.description && <Markdown terms className="mt-1 text-xs text-muted-foreground">{String(spell.description)}</Markdown>}
      {casting && (
        <div className="mt-2">
          <CastPanel spell={spell} player={player} setPlayer={setPlayer} onClose={() => setCasting(false)} useMp useIp={false} />
        </div>
      )}
    </div>
  );
}

/** Carta de uma arma em uso: números, trocar de forma, evoluir, rolar, qualidade e feitiços presos a ela. */
function WeaponCard({ w, mods, t, player, setPlayer, isEditMode, doRoll, swapForm, evolve, className }) {
  const [rolls, setRolls] = useState(0); // cada rolagem mexe o fundo uma vez
  const precBonus = w.melee ? mods.precMelee : mods.precRanged;
  const dmgBonus = w.melee ? mods.dmgMelee : mods.dmgRanged;
  const totalPrec = w.prec + precBonus;
  const totalDmg = w.damage + dmgBonus;
  const Icon = weaponIcon(w.icon) || (w.melee ? Sword : Crosshair);
  return (
    <motion.div
      layout
      className={cn("relative isolate rounded-xl border p-3 transition-colors hover:bg-muted/40", className)}
    >
      <DamageAura type={w.type || "physical"} className="lg:hidden" />
      <CelCorner kind={weaponFx(w)} color={damageType(w.type || "physical")?.color} beat={rolls} className="hidden lg:block" />
      <div className="flex flex-wrap items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1 basis-40">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold">{t(w.name)}</span>
            {w.martial && <Badge variant="outline" className="text-[0.625rem]">Marcial</Badge>}
            {w.isSecondaryForm && <Badge variant="outline" className="text-[0.625rem]">Forma 2</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">
            {t(w.category)} · {w.melee ? "Corpo a corpo" : "À distância"} · {w.hands === 2 ? "Duas mãos" : "Uma mão"}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:w-auto">
          <Stat
            label="PRECISÃO"
            value={`${attrShort(w.att1)} + ${attrShort(w.att2)}${totalPrec ? ` ${signed(totalPrec)}` : ""}`}
            hint={
              <>
                <p className="font-semibold">Teste de Precisão</p>
                <p>
                  {attrShort(w.att1)} + {attrShort(w.att2)} (dados atuais)
                </p>
                {w.prec !== 0 && <p>Arma: {signed(w.prec)}</p>}
                {precBonus !== 0 && <p>Bônus de {w.melee ? "corpo a corpo" : "distância"}: {signed(precBonus)}</p>}
              </>
            }
          />
          <Stat
            label="DANO"
            value={
              <>
                <span>RA {signed(totalDmg) || "+0"}</span>
                <span className="flex scale-75">
                  <TypeIcon type={w.type} />
                </span>
              </>
            }
            hint={
              <>
                <p className="font-semibold">
                  Dano: <TypeName type={w.type} />
                </p>
                <p>Rolagem alta (RA) do teste + {w.damage} da arma</p>
                {dmgBonus !== 0 && <p>Bônus de {w.melee ? "corpo a corpo" : "distância"}: {signed(dmgBonus)}</p>}
                {w.bonusParts?.map((x) => <p key={x}>{x} (já somado)</p>)}
              </>
            }
          />
        </div>
        {isEditMode && (
          <div className="flex gap-1 self-center">
            {w.isTransforming && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" onClick={() => swapForm(w)} aria-label="Trocar forma da arma">
                    <ArrowLeftRight />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{w.original?.activeForm !== "secondary" && formCostOf(w.original) ? `Trocar forma (custa ${formCostOf(w.original).amount} ${FORM_COST_LABEL[formCostOf(w.original).kind]})` : "Trocar forma"}</TooltipContent>
              </Tooltip>
            )}
            {w.original?.evolution && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" onClick={() => evolve(w)} aria-label={`Evoluir para ${w.original.evolution.name}`} className="text-emerald-700 dark:text-emerald-400">
                    <Sprout />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Evoluir para {w.original.evolution.name}</TooltipContent>
              </Tooltip>
            )}
            {w.original?.evolvedFrom && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" onClick={() => evolve(w, true)} aria-label={`Voltar para ${w.original.evolvedFrom.name}`}>
                    <Undo2 />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Voltar para {w.original.evolvedFrom.name}</TooltipContent>
              </Tooltip>
            )}
            <Button data-ripple onClick={() => (setRolls((n) => n + 1), doRoll(w))} aria-label={`Preparar ataque com ${t(w.name)}`}>
              <Swords /> Preparar
            </Button>
          </div>
        )}
      </div>
      {plain(w.quality) && <Markdown terms className="mt-2 border-t pt-2 text-xs text-muted-foreground">{String(w.quality)}</Markdown>}
      {w.original && spellsOf(w.original, w.isSecondaryForm).map((sp, k) => (
        <WeaponSpellRow key={`${w.isSecondaryForm ? "f2" : "f1"}-${k}`} spell={sp} player={player} setPlayer={setPlayer} isEditMode={isEditMode} />
      ))}
    </motion.div>
  );
}

function AccessoryCard({ item, t, slot, className }) {
  return (
    <div className={cn("relative isolate rounded-xl border p-3", className)}>
      <div className="flex items-center gap-2">
        <Gem className="size-4 text-muted-foreground" />
        <span className="font-semibold">{t(item.name)}</span>
        {!slot && <span className="text-xs text-muted-foreground">Acessório</span>}
      </div>
      {plain(item.quality) ? <Markdown terms className="mt-1 text-xs text-muted-foreground">{String(item.quality)}</Markdown> : <p className="mt-1 text-xs text-muted-foreground">Sem qualidades.</p>}
    </div>
  );
}

const HAND_KINDS = ["weapon", "custom", "shield"];

/** Um espaço do corpo: o nome dele, Trocar e a carta do que está ali; livre, a caixa tracejada abre o que cabe. */
function Slot({ icon: Icon, flip, label, entry, kinds, items, player, isEditMode, onToggle, t, wide, children }) {
  const pick = { player, editable: isEditMode, label, items, kinds, current: entry, onToggle, t };
  const fits = items.filter((e) => kinds.includes(e.kind) && !e.item.isEquipped).length;
  return (
    <div data-gear={entry?.key} data-gear-at={entry ? "slot" : undefined} role="group" aria-label={`${label}: ${entry ? "em uso" : "livre"}`} className={cn("flex min-w-0 flex-col gap-1.5", wide && "sm:col-span-2")}>
      <div className="flex h-6 items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Icon className={cn("size-3.5", flip && "-scale-x-100")} /> {label}
        {entry && isEditMode && (
          <SlotPicker {...pick} bare align="end" className="ml-auto flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium">
            <ArrowLeftRight className="size-3" /> Trocar
          </SlotPicker>
        )}
      </div>
      {entry ? children : (
        <SlotPicker {...pick} className="group/slot min-h-20 flex-1 flex-row items-center justify-start gap-3">
          <Icon aria-hidden="true" className={cn("size-7 shrink-0 text-muted-foreground/40", flip && "-scale-x-100")} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-muted-foreground">Livre</span>
            {isEditMode && <span className="block text-xs text-muted-foreground">{fits ? `${fits} ${fits === 1 ? "item cabe" : "itens cabem"} aqui` : "Nada na mochila cabe aqui"}</span>}
          </span>
          {isEditMode && fits > 0 && <Plus aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-hover/slot:text-primary" />}
        </SlotPicker>
      )}
    </div>
  );
}

/** Mãos, armadura e acessório: o que está em uso e o que está livre. Arma de duas mãos ocupa a linha das duas. */
function BodySlots({ player, setPlayer, eq, card }) {
  const { t, isEditMode } = card;
  const items = useMemo(() => allItems(player), [player]);
  const on = items.filter((e) => e.item.isEquipped);
  const byIndex = (kind) => on.filter((e) => e.kind === kind).sort((a, b) => a.index - b.index);
  // eq.weapons vem na ordem da ficha: as comuns, as personalizadas e, por fim, os Escudos Gêmeos.
  const armed = [...byIndex("weapon"), ...byIndex("custom")];
  const attack = new Map(armed.map((e, i) => [e.key, eq.weapons[i]]));
  // O ataque desarmado aparece para rolar, mas a mão dele conta como livre.
  const extra = [...armed.filter(isUnarmed).map((e) => attack.get(e.key)), ...eq.weapons.slice(armed.length)];
  const hands = [...on.filter((e) => attack.has(e.key) && !isUnarmed(e)), ...on.filter((e) => e.kind === "shield")];
  const used = hands.reduce((n, e) => n + handsOf(e.kind, e.item), 0);
  const slots = [...hands, ...Array(Math.max(0, 2 - used)).fill(null)];
  const toggle = (entry) => {
    const want = !entry.item.isEquipped;
    playSfx(want ? "equip" : "stow");
    flyGear(entry.key, want, itemName(entry, t));
    const { swapped } = applyEquip(player, entry, want);
    setPlayer((p) => applyEquip(p, entry, want).next);
    if (swapped.length) toast.success(`Guardado na mochila: ${swapped.filter(Boolean).map((n) => t(n)).join(", ")}`);
  };
  const common = { items: items.filter((e) => !(isUnarmed(e) && e.item.isEquipped)), player, isEditMode, onToggle: toggle, t };
  const armor = on.filter((e) => e.kind === "armor");
  const jewels = on.filter((e) => e.kind === "accessory");
  return (
    <div className="grid gap-x-3 gap-y-4 p-4 sm:grid-cols-2 sm:px-5">
      {slots.map((e, i) => {
        const two = e && handsOf(e.kind, e.item) === 2;
        return (
          <Slot key={e?.key || `livre-${i}`} {...common} icon={Hand} flip={i === 0} wide={two} label={two ? "Duas mãos" : i === 0 ? "Mão principal" : "Mão secundária"} entry={e} kinds={HAND_KINDS}>
            {e && (e.kind === "shield" ? <ArmorCard slot item={e.item} icon={ShieldHalf} kind="Escudo" t={t} className="flex-1" /> : <WeaponCard w={attack.get(e.key)} {...card} className="flex-1" />)}
          </Slot>
        );
      })}
      {extra.map((w) => <WeaponCard key={w.key} w={w} {...card} className="sm:col-span-2" />)}
      {(armor.length ? armor : [null]).map((e) => (
        <Slot key={e?.key || "armor"} {...common} icon={Shirt} label="Armadura" entry={e} kinds={["armor"]}>
          {e && <ArmorCard slot item={e.item} icon={Shirt} kind="Armadura" t={t} muted={eq.hasArmorModule} className="flex-1" />}
        </Slot>
      ))}
      {(jewels.length ? jewels : [null]).map((e) => (
        <Slot key={e?.key || "accessory"} {...common} icon={Gem} label="Acessório" entry={e} kinds={["accessory"]}>
          {e && <AccessoryCard slot item={e.item} t={t} className="flex-1" />}
        </Slot>
      ))}
    </div>
  );
}

/**
 * Painel de equipamento da ficha de batalha. `slots` (aba Equipamentos): organizado pelos espaços
 * do corpo, com os livres à vista; sem ele, só as listas do que está em uso.
 */
export default function EquipmentPanel({ player, setPlayer, isEditMode, title, hint, slots = false }) {
  const art = useCardArt(Swords);
  const { t } = useTranslate();
  const eq = useMemo(() => getEquipment(player), [player]);
  const { doRoll, swapForm, evolve, dialog } = useAttackRoll(player, setPlayer, isEditMode, eq);

  const empty = !eq.weapons.length && !eq.armor.length && !eq.shields.length && !eq.accessories.length;
  const { mods } = eq;
  const card = { mods, t, player, setPlayer, isEditMode, doRoll, swapForm, evolve };
  const modChips = [
    ["Precisão corpo a corpo", mods.precMelee],
    ["Precisão à distância", mods.precRanged],
    ["Dano corpo a corpo", mods.dmgMelee],
    ["Dano à distância", mods.dmgRanged],
  ].filter(([, v]) => v);

  return (
    <section data-slot="equipment-panel" className="tw overflow-hidden rounded-2xl border bg-card text-card-foreground">
      <header style={art?.style} className={cn("flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5", art ? art.head : "border-b border-primary/20 bg-primary/15")}>
        {art?.back()}
        <div className="flex items-center gap-2.5">
          {!art && (
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Swords className="size-4" />
            </span>
          )}
          <div className={art?.text}>
            <h2 className={cn("text-base font-semibold leading-tight", art?.title)}>{title || "Equipamento"}</h2>
            <p className="text-xs text-muted-foreground">{hint || "Itens equipados. Role ataques direto daqui; troque itens na aba Equipamento."}</p>
          </div>
        </div>
        {isEditMode && !slots && <QuickEquip player={player} setPlayer={setPlayer} t={t} />}
        {modChips.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {modChips.map(([label, v]) => (
              <Badge key={label} variant="secondary" className="font-medium">
                {label} {signed(v)}
              </Badge>
            ))}
          </div>
        )}
      </header>

      {empty && !slots && (
        <p className="px-5 py-6 text-center text-sm text-muted-foreground">
          Nada equipado. Use Equipar, aqui em cima, ou a aba Equipamento.
        </p>
      )}

      {slots ? <BodySlots player={player} setPlayer={setPlayer} eq={eq} card={card} /> : <div className="divide-y">
        {eq.weapons.length > 0 && (
          <Section icon={Sword} title="Armas">
            <div className="space-y-2">
              {eq.weapons.map((w) => <WeaponCard key={w.key} w={w} {...card} />)}
            </div>
          </Section>
        )}

        {(eq.armor.length > 0 || eq.shields.length > 0 || eq.accessories.length > 0) && (
          <Section icon={Shield} title="Proteção e acessórios">
            <div className="grid items-start gap-2 md:grid-cols-2 xl:grid-cols-3">
              {eq.armor.map((a, i) => (
                <ArmorCard key={`a${i}`} item={a} icon={Shirt} kind="Armadura" t={t} muted={eq.hasArmorModule} />
              ))}
              {eq.shields.map((s, i) => (
                <ArmorCard key={`s${i}`} item={s} icon={ShieldHalf} kind="Escudo" t={t} />
              ))}
              {eq.accessories.map((a, i) => <AccessoryCard key={`c${i}`} item={a} t={t} />)}
            </div>
          </Section>
        )}
      </div>}

      {dialog}
    </section>
  );
}

function ArmorCard({ item, icon: Icon, kind, t, muted, slot, className }) {
  const def = (Number(item.def) || 0) + (Number(item.defModifier) || 0);
  const mdef = (Number(item.mdef) || 0) + (Number(item.mDefModifier) || 0);
  const init = (Number(item.init) || 0) + (Number(item.initModifier) || 0);
  const isArmor = kind === "Armadura";
  const defText = isArmor ? (item.martial ? `${def}` : `DES ${signed(def) || "+0"}`) : signed(def) || "+0";
  const mdefText = isArmor ? `AST ${signed(mdef) || "+0"}` : signed(mdef) || "+0";
  return (
    <div className={cn("rounded-xl border p-3", muted && "opacity-60", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Icon className="size-4 text-muted-foreground" />
        <span className="font-semibold">{t(item.name)}</span>
        {!(slot && isArmor) && <span className="text-xs text-muted-foreground">{kind}</span>}
        {item.martial && <Badge variant="outline" className="text-[0.625rem]">Marcial</Badge>}
      </div>
      {muted && <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Substituída pelo módulo de armadura do veículo.</p>}
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        <Stat label="DEF" value={defText} hint={isArmor && !item.martial ? "Soma à sua Destreza atual." : isArmor ? "Armadura marcial: valor fixo." : "Soma à sua Defesa."} />
        <Stat label="DEF M." value={mdefText} hint={isArmor ? "Soma à sua Astúcia atual." : "Soma à sua Defesa Mágica."} />
        <Stat label="INIC" value={signed(init) || "0"} hint="Modifica sua Iniciativa." />
      </div>
      {plain(item.quality) && <Markdown className="mt-2 text-xs text-muted-foreground">{String(item.quality)}</Markdown>}
    </div>
  );
}

/** Resultado da rolagem: dados girando por um instante e depois o resultado. */
function RollDialog({ roll, player, onClose, onReroll, t, fp, onFabula, bonds, onAddBond }) {
  const reduce = useReducedMotion();
  const [spinning, setSpinning] = useState(false);
  const [faces, setFaces] = useState([1, 1]);
  const [picked, setPicked] = useState([]);
  const timer = useRef(null);
  useEffect(() => setPicked([]), [roll?.id]);
  const canFabula = !!onFabula && fp != null;
  const togglePick = (i) => setPicked((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));

  useEffect(() => {
    if (!roll) return undefined;
    const final = roll.result.dice.map((d) => d.value);
    if (reduce) {
      setFaces(final);
      setSpinning(false);
      return undefined;
    }
    setSpinning(true);
    let n = 0;
    timer.current = window.setInterval(() => {
      n += 1;
      setFaces(roll.result.dice.map((d, i) => (!roll.spin || roll.spin.includes(i) ? Math.floor(Math.random() * d.size) + 1 : d.value)));
      if (n >= 8) {
        window.clearInterval(timer.current);
        setFaces(final);
        setSpinning(false);
      }
    }, 55);
    return () => window.clearInterval(timer.current);
  }, [roll?.id, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = roll?.result;
  const tone = r?.critSuccess ? "success" : r?.critFail ? "fail" : null;

  return (
    <Dialog open={!!roll} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Ataque com {roll ? t(roll.weapon.name) : ""}</DialogTitle>
          <DialogDescription>
            {roll ? `${attrShort(roll.weapon.att1)} + ${attrShort(roll.weapon.att2)}` : ""}
          </DialogDescription>
        </DialogHeader>
        {r && (
          <div className="space-y-4">
            <div className="flex justify-center gap-3">
              {r.dice.map((d, i) => (
                <motion.button
                  type="button"
                  key={i}
                  disabled={!canFabula || spinning}
                  onClick={() => togglePick(i)}
                  aria-pressed={picked.includes(i)}
                  title={canFabula ? "Escolher para re-rolar com Ponto de Fabula" : undefined}
                  animate={
                    spinning && (!roll.spin || roll.spin.includes(i))
                      ? { rotate: [0, 90, 180, 270, 360], y: [0, -6, 0] }
                      : { rotate: 0, y: picked.includes(i) ? -4 : 0 }
                  }
                  transition={spinning ? { duration: 0.45, repeat: Infinity, ease: "linear" } : { ...SPRING_FLICK }}
                  className={cn(
                    "relative grid size-16 place-items-center rounded-2xl border-2 bg-background text-2xl font-bold tabular-nums shadow-sm disabled:cursor-default",
                    canFabula && !spinning && "cursor-pointer hover:border-amber-400/70",
                    !spinning && d.value === Math.max(...r.dice.map((x) => x.value)) && "border-primary",
                    picked.includes(i) && "border-amber-500 ring-2 ring-amber-400/50"
                  )}
                >
                  {d.rerolled && !spinning && (
                    <Feather className="absolute right-1 top-1 size-3 text-amber-500" aria-label="Re-rolado com Ponto de Fabula" />
                  )}
                  <div className="text-center leading-none">
                    {faces[i]}
                    <div className="mt-1 text-[0.625rem] font-semibold text-muted-foreground">
                      d{d.size} {d.attr}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>

            <AnimatePresence>
              {!spinning && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  {tone && (
                    <RollVerdict crit={tone === "success"} fumble={tone === "fail"}>
                      <OpportunityButton fail={tone === "fail"} />
                    </RollVerdict>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl border p-3">
                      <div className="text-[0.6875rem] font-semibold text-muted-foreground">PRECISÃO</div>
                      <div className="text-3xl font-bold tabular-nums">{r.precision}</div>
                      <div className="text-[0.6875rem] text-muted-foreground">
                        {r.dice[0].value} + {r.dice[1].value}
                        {r.precParts.weapon ? ` ${signed(r.precParts.weapon)}` : ""}
                        {r.precParts.bonus ? ` ${signed(r.precParts.bonus)}` : ""}
                        {r.bonds?.length ? <span className="text-primary"> +{bondsTotal(r.bonds)} laço</span> : null}
                      </div>
                    </div>
                    <div className="rounded-xl border p-3">
                      <div className="text-[0.6875rem] font-semibold text-muted-foreground">DANO</div>
                      <div className="flex items-center justify-center gap-1 text-3xl font-bold tabular-nums">
                        {r.damage}
                        <span className="flex scale-90">
                          <TypeIcon type={r.type} />
                        </span>
                      </div>
                      <div className="text-[0.6875rem] text-muted-foreground">
                        RA {r.damageParts.high} + {r.damageParts.weapon}
                        {r.damageParts.bonus ? ` ${signed(r.damageParts.bonus)}` : ""} · <TypeName type={r.type} />
                      </div>
                    </div>
                  </div>
                  {player && (
                    <SendToBattle
                      key={roll.ref}
                      player={player}
                      start={roll.foes}
                      action={attackAction(roll, t)}
                    />
                  )}
                  {canFabula && <FabulaReroll count={r.dice.length} selected={picked} fp={fp} onReroll={() => onFabula(picked)} />}
                  {(r.bonds?.length > 0 || (onAddBond && bonds?.some((b) => b.value > 0))) && (
                    <div className={cn("space-y-1.5 rounded-xl border px-3 py-2", r.bonds?.length > 0 && "aq-bonded")}>
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <Link2 className="size-3.5 text-primary" /> Evocar Laço
                        {r.bonds?.length > 0 && <span className="ml-auto tabular-nums text-primary">+{bondsTotal(r.bonds)}</span>}
                      </div>
                      <p className="m-0 text-[0.6875rem] text-muted-foreground">{r.bonds?.length ? "Somado à Precisão." : fp > 0 ? `Soma a força de um Laço à Precisão. Gasta 1 de ${fp} PF.` : "Sem Pontos de Fabula."}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(bonds || []).filter((b) => b.value > 0).map((b) => {
                          const used = (r.bonds || []).some((x) => x.name === b.name);
                          return (
                            <Button key={b.name} size="sm" variant={used ? "secondary" : "outline"} disabled={used || !onAddBond || r.bonds?.length > 0 || !(fp > 0) || r.critFail} onClick={() => onAddBond(b)} className="h-7 px-2 text-xs">
                              {used ? <Check /> : <Plus />} {b.name} +{b.value}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={onClose}>
                      Fechar
                    </Button>
                    <Button data-ripple onClick={onReroll}>
                      <RotateCcw /> Rolar de novo
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
