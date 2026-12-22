import React, { useEffect, useMemo, useRef, useState } from "react";
import RollVerdict from "@/components/shell/RollVerdict";
import OpportunityButton from "./Opportunity";
import { LiquidButton } from "@/components/ui/liquid-button";
import { shareRoll } from "@local-db/groups";
import { FabulaReroll } from "./AttributeRoller";
import SendToBattle from "../../battle/SendToBattle";
import { Feather } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";
import {
  ArrowLeftRight,
  Crosshair,
  Dices,
  Gem,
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
import DamageAura from "../equipment/DamageAura";
import { TypeIcon, TypeName } from "../stats/types";
import { attrShort, getEquipment, rollAttack } from "../../../libs/playerEquipment";
import { spendFabula } from "../../../libs/fabula";
import { askFabula } from "@/components/shell/ConfirmHost";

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
      <div className="text-[10px] font-semibold tracking-wide text-muted-foreground">{label}</div>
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
  const [roll, setRoll] = useState(null); // { weapon, result }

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
      precision: a + b + old.precParts.weapon + old.precParts.bonus,
      damage: high + old.damageParts.weapon + old.damageParts.bonus,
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

  const doRoll = (weapon) => {
    const result = rollAttack(player, weapon, eq.mods);
    setRoll({ weapon, result, id: Date.now(), ref: crypto.randomUUID() });
    shareRoll(player, {
      title: `Ataque: ${weapon.name || "Arma"}`,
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
    setPlayer((p) => ({
      ...p,
      customWeapons: (p.customWeapons || []).map((w) =>
        w === weapon.original ? { ...w, activeForm: w.activeForm === "secondary" ? "primary" : "secondary" } : w
      ),
    }));
  };

  const dialog = (
      <RollDialog
        roll={roll}
        player={isEditMode ? player : null}
        onClose={() => setRoll(null)}
        onReroll={() => roll && doRoll(roll.weapon)}
        t={t}
        fp={isEditMode ? player.info?.fabulapoints ?? 0 : undefined}
        onFabula={isEditMode ? fabulaReroll : undefined}
      />
  );
  return { doRoll, swapForm, dialog };
}

/** Painel de equipamento da ficha de batalha. */
export default function EquipmentPanel({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const eq = useMemo(() => getEquipment(player), [player]);
  const { doRoll, swapForm, dialog } = useAttackRoll(player, setPlayer, isEditMode, eq);

  const empty = !eq.weapons.length && !eq.armor.length && !eq.shields.length && !eq.accessories.length;
  const { mods } = eq;
  const modChips = [
    ["Precisão corpo a corpo", mods.precMelee],
    ["Precisão à distância", mods.precRanged],
    ["Dano corpo a corpo", mods.dmgMelee],
    ["Dano à distância", mods.dmgRanged],
  ].filter(([, v]) => v);

  return (
    <section data-slot="equipment-panel" className="tw overflow-hidden rounded-2xl border bg-card text-card-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/20 bg-primary/15 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Swords className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight">Equipamento</h2>
            <p className="text-xs text-muted-foreground">Itens equipados. Role ataques direto daqui; troque itens na aba Equipamento.</p>
          </div>
        </div>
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

      {empty && (
        <p className="px-5 py-6 text-center text-sm text-muted-foreground">
          Nada equipado. Equipe armas e armaduras na aba Equipamento.
        </p>
      )}

      <div className="divide-y">
        {eq.weapons.length > 0 && (
          <Section icon={Sword} title="Armas">
            <div className="space-y-2">
              {eq.weapons.map((w) => {
                const precBonus = w.melee ? mods.precMelee : mods.precRanged;
                const dmgBonus = w.melee ? mods.dmgMelee : mods.dmgRanged;
                const totalPrec = w.prec + precBonus;
                const totalDmg = w.damage + dmgBonus;
                const Icon = w.melee ? Sword : Crosshair;
                return (
                  <motion.div
                    key={w.key}
                    layout
                    className="relative isolate rounded-xl border p-3 transition-colors hover:bg-muted/40"
                  >
                    <DamageAura type={w.type || "physical"} />
                    <div className="flex flex-wrap items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1 basis-40">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold">{t(w.name)}</span>
                          {w.martial && <Badge variant="outline" className="text-[10px]">Marcial</Badge>}
                          {w.isSecondaryForm && <Badge variant="outline" className="text-[10px]">Forma 2</Badge>}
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
                              <TooltipContent>Trocar forma</TooltipContent>
                            </Tooltip>
                          )}
                          <LiquidButton onClick={() => doRoll(w)} aria-label={`Rolar ataque com ${t(w.name)}`}>
                            <Dices /> Rolar
                          </LiquidButton>
                        </div>
                      )}
                    </div>
                    {plain(w.quality) && <Markdown className="mt-2 border-t pt-2 text-xs text-muted-foreground">{String(w.quality)}</Markdown>}
                  </motion.div>
                );
              })}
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
              {eq.accessories.map((a, i) => (
                <div key={`c${i}`} className="relative isolate rounded-xl border p-3">
                  <span aria-hidden="true" className="aq-glint aq-glint-gem"><i style={{ animationDelay: `${i * 1.7}s` }} /></span>
                  <div className="flex items-center gap-2">
                    <Gem className="size-4 text-muted-foreground" />
                    <span className="font-semibold">{t(a.name)}</span>
                    <span className="text-xs text-muted-foreground">Acessório</span>
                  </div>
                  {plain(a.quality) ? <Markdown className="mt-1 text-xs text-muted-foreground">{String(a.quality)}</Markdown> : <p className="mt-1 text-xs text-muted-foreground">Sem qualidades.</p>}
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>

      {dialog}
    </section>
  );
}

function ArmorCard({ item, icon: Icon, kind, t, muted }) {
  const def = (Number(item.def) || 0) + (Number(item.defModifier) || 0);
  const mdef = (Number(item.mdef) || 0) + (Number(item.mDefModifier) || 0);
  const init = (Number(item.init) || 0) + (Number(item.initModifier) || 0);
  const isArmor = kind === "Armadura";
  const defText = isArmor ? (item.martial ? `${def}` : `DES ${signed(def) || "+0"}`) : signed(def) || "+0";
  const mdefText = isArmor ? `AST ${signed(mdef) || "+0"}` : signed(mdef) || "+0";
  return (
    <div className={cn("rounded-xl border p-3", muted && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-2">
        <Icon className="size-4 text-muted-foreground" />
        <span className="font-semibold">{t(item.name)}</span>
        <span className="text-xs text-muted-foreground">{kind}</span>
        {item.martial && <Badge variant="outline" className="text-[10px]">Marcial</Badge>}
      </div>
      {muted && <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">Substituída pelo módulo de armadura do veículo.</p>}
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
function RollDialog({ roll, player, onClose, onReroll, t, fp, onFabula }) {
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
                  transition={spinning ? { duration: 0.45, repeat: Infinity, ease: "linear" } : { type: "spring", stiffness: 400, damping: 18 }}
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
                    <div className="mt-1 text-[10px] font-semibold text-muted-foreground">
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
                      <div className="text-[11px] font-semibold text-muted-foreground">PRECISÃO</div>
                      <div className="text-3xl font-bold tabular-nums">{r.precision}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {r.dice[0].value} + {r.dice[1].value}
                        {r.precParts.weapon ? ` ${signed(r.precParts.weapon)}` : ""}
                        {r.precParts.bonus ? ` ${signed(r.precParts.bonus)}` : ""}
                      </div>
                    </div>
                    <div className="rounded-xl border p-3">
                      <div className="text-[11px] font-semibold text-muted-foreground">DANO</div>
                      <div className="flex items-center justify-center gap-1 text-3xl font-bold tabular-nums">
                        {r.damage}
                        <span className="flex scale-90">
                          <TypeIcon type={r.type} />
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        RA {r.damageParts.high} + {r.damageParts.weapon}
                        {r.damageParts.bonus ? ` ${signed(r.damageParts.bonus)}` : ""} · <TypeName type={r.type} />
                      </div>
                    </div>
                  </div>
                  {player && (
                    <SendToBattle
                      key={roll.ref}
                      player={player}
                      action={{ ref: roll.ref, kind: "attack", title: t(roll.weapon.name) || "Ataque", total: r.precision, crit: r.critSuccess, fumble: r.critFail, damage: r.damage, type: r.type, vs: "def" }}
                    />
                  )}
                  {canFabula && <FabulaReroll count={r.dice.length} selected={picked} fp={fp} onReroll={() => onFabula(picked)} />}
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={onClose}>
                      Fechar
                    </Button>
                    <LiquidButton onClick={onReroll}>
                      <RotateCcw /> Rolar de novo
                    </LiquidButton>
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
