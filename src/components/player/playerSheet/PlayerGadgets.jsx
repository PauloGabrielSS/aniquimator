import React, { useState } from "react";
import { currentText, infusionName } from "../../../libs/savedTexts";
import { Switch } from "@/components/ui/switch";
import SpendToggle from "../../shell/SpendToggle";
import { Bot, Check, Crosshair, FlaskConical, Lock, Orbit, Syringe, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { useTranslate } from "../../../translation/translate";
import { AlchemyRoller } from "../spells/SpellTinkererAlchemy";
import { infusionType } from "../spells/SpellTinkererInfusion";
import { Md, RANK_LABELS } from "../spells/TinkererParts";
import { damageType } from "../../../libs/damageTypes";
import { TypeIcon } from "../stats/types";
import AlchemyLog, { addMix } from "./AlchemyLog";

const CANNON_TYPES = ["physical", "wind", "bolt", "earth", "fire", "ice"];

function Block({ icon: Icon, title, badge, children }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-background/50 p-3">
      <div className="flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-primary/15 text-primary">
          <Icon className="size-4" />
        </span>
        <h4 className="text-sm font-bold uppercase tracking-wide">{title}</h4>
        {badge && <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-primary">{badge}</span>}
      </div>
      {children}
    </div>
  );
}

function magicannon(type, equipped) {
  return {
    base: { category: "Firearm", name: "Magicannon", cost: 0, att1: "dexterity", att2: "insight", prec: 1, damage: 10, type: "physical", hands: 2, ranged: true, martial: false },
    name: "Magicannon", category: "Firearm", melee: false, ranged: true, type, hands: 2, att1: "dexterity", att2: "insight",
    martial: false, damageBonus: false, damageReworkBonus: false, precBonus: false, rework: false, quality: "", qualityCost: "0",
    totalBonus: 0, selectedQuality: "", cost: 0, damage: 10, prec: 1, damageModifier: 0, precModifier: 0, defModifier: 0,
    mDefModifier: 0, isEquipped: equipped, dataType: "weapon", magicannon: true,
  };
}

export default function PlayerGadgets({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [cannonType, setCannonType] = useState("physical");
  const [equip, setEquip] = useState(false);
  const [useIp, setUseIp] = useState(true);
  const [flash, setFlash] = useState(null);

  const all = (player.classes || []).flatMap((c) => (c.spells || []).filter(Boolean));
  const visible = (type) => all.find((s) => s.spellType === type && s.showInPlayerSheet !== false);
  const alchemy = visible("tinkerer-alchemy");
  const infusion = visible("tinkerer-infusion");
  const magitech = visible("tinkerer-magitech");
  if (!alchemy && !infusion && !magitech) return null;

  const ip = player.stats?.ip?.current ?? 0;
  const mp = player.stats?.mp?.current ?? 0;
  const can = isEditMode && !!setPlayer;
  const spendStat = (key, n) =>
    setPlayer((p) => ({ ...p, stats: { ...p.stats, [key]: { ...p.stats[key], current: Math.max(0, (p.stats[key]?.current || 0) - n) } } }));
  const done = (id) => {
    setFlash(id);
    setTimeout(() => setFlash((f) => (f === id ? null : f)), 1500);
  };
  const UseButton = ({ id, cost, stat = "ip", label = "Usar", onUse }) => {
    const have = stat === "ip" ? ip : mp;
    const pay = stat === "ip" ? useIp : true;
    const lacking = pay && have < cost;
    return (
      <Button
        size="sm"
        variant={flash === id ? "secondary" : "outline"}
        disabled={!can || lacking}
        title={lacking ? `${stat === "ip" ? "PI" : "PM"} insuficientes` : undefined}
        onClick={() => {
          if (pay) spendStat(stat, cost);
          onUse && onUse();
          done(id);
        }}
      >
        {flash === id ? <Check className="size-3.5" /> : null}
        {label} · {cost} {stat === "ip" ? "PI" : "PM"}
      </Button>
    );
  };

  const createCannon = () =>
    setPlayer((p) => ({
      ...p,
      weapons: [
        ...(p.weapons || []).filter((w) => !w.magicannon).map((w) => (equip ? { ...w, isEquipped: false } : w)),
        magicannon(cannonType, equip),
      ],
      shields: equip ? (p.shields || []).map((s) => ({ ...s, isEquipped: false })) : p.shields,
    }));
  const hasCannon = (player.weapons || []).find((w) => w.magicannon);
  const magispheres = all.filter((s) => s.spellType === "default" && s.isMagisphere);
  const mRank = magitech?.rank || 1;

  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Wrench}
        title="Engenhocas"
        subtitle={`Inventor · ${ip} PI · ${mp} PM`}
        action={
          can && (
            <SpendToggle kind="ip" checked={useIp} onChange={setUseIp} have={ip} />
          )
        }
      >
        <div className="flex flex-col gap-3">
          {alchemy && (
            <Block icon={FlaskConical} title="Alquimia" badge={`Grau ${RANK_LABELS[(alchemy.rank || 1) - 1]}`}>
              <AlchemyRoller
                alchemy={alchemy}
                rank={alchemy.rank || 1}
                spend={can && useIp ? (n) => spendStat("ip", n) : undefined}
                ip={ip}
                showToggle={false}
                onMix={can ? (m) => setPlayer((p) => ({ ...p, alchemyLog: addMix(p.alchemyLog, m) })) : undefined}
              />
              <AlchemyLog player={player} setPlayer={can ? setPlayer : null} />
            </Block>
          )}

          {infusion && (
            <Block icon={Syringe} title="Infusões" badge="Ao acertar um ataque">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-2">
                {(infusion.effects || []).map((e, i) => {
                  const locked = (e.infusionRank || 1) > (infusion.rank || 1);
                  const text = currentText(e.effect, t);
                  const d = infusionType(text);
                  return (
                    <div key={i} className={cn("flex flex-col gap-1.5 rounded-lg border p-2.5", locked && "opacity-40")}>
                      <div className="flex items-center gap-2">
                        {d ? (
                          <span className="grid size-6 place-items-center rounded-md [&_svg]:size-3.5" style={{ background: d.color + "22" }}>
                            <TypeIcon type={d.key} />
                          </span>
                        ) : (
                          <Syringe className="size-4 text-primary" />
                        )}
                        <span className="text-sm font-bold">{infusionName(e.name, t)}</span>
                        {locked ? (
                          <Lock className="ml-auto size-3.5 text-muted-foreground" />
                        ) : (
                          <span className="ml-auto">
                            <UseButton id={`inf${i}`} cost={2} />
                          </span>
                        )}
                      </div>
                      <Md className="text-xs text-muted-foreground">{text}</Md>
                    </div>
                  );
                })}
              </div>
            </Block>
          )}

          {magitech && (
            <Block icon={Bot} title="Tecnomagia" badge={`Grau ${RANK_LABELS[mRank - 1]}`}>
              <div className="grid gap-2 lg:grid-cols-3">
                {/* Controle */}
                <div className="flex flex-col gap-2 rounded-lg border p-2.5">
                  <div className="flex items-center gap-2">
                    <Bot className="size-4 text-primary" />
                    <span className="text-sm font-bold">{t("Magitech Override")}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Teste Oposto 【AST + AST】 contra um construto soldado próximo: se vencer, você o controla até o fim da cena. Um por vez; ele se liberta se você ou um aliado o ferir.</p>
                  <div className="mt-auto"><UseButton id="override" cost={10} stat="mp" /></div>
                </div>

                {/* Magicanhão */}
                <div className={cn("flex flex-col gap-2 rounded-lg border p-2.5", mRank < 2 && "opacity-40")}>
                  <div className="flex items-center gap-2">
                    <Crosshair className="size-4 text-primary" />
                    <span className="text-sm font-bold">{t("Magicannon")}</span>
                    {mRank < 2 && <Lock className="ml-auto size-3.5" />}
                  </div>
                  <p className="text-xs text-muted-foreground">Precisão 【DES + AST】 +1 · Dano 【RA + 10】 · duas mãos · à distância</p>
                  {mRank >= 2 && (
                    <>
                      <div className="flex flex-wrap gap-1">
                        {CANNON_TYPES.map((k) => {
                          const dt = damageType(k);
                          const on = cannonType === k;
                          return (
                            <button
                              key={k}
                              type="button"
                              onClick={() => setCannonType(k)}
                              aria-pressed={on}
                              className={cn("flex min-h-7 items-center gap-1 rounded-full border px-2 py-0.5 text-[0.6875rem] font-medium [&_svg]:size-3", on ? "font-bold" : "text-muted-foreground hover:text-foreground")}
                              style={on ? { borderColor: dt.color, background: dt.color + "22", color: `color-mix(in oklab, ${dt.color} 55%, var(--foreground))` } : undefined}
                            >
                              <TypeIcon type={k} /> {dt.label}
                            </button>
                          );
                        })}
                      </div>
                      <label className="flex items-center gap-1.5 text-xs">
                        <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={equip} onChange={(e) => setEquip(e.target.checked)} /> Equipar ao criar
                      </label>
                      <p className="text-[0.6875rem] text-muted-foreground">
                        Criar usa a ação Inventário; em conflito, equipar pede a ação Equipamento.
                      </p>
                      {hasCannon && (
                        <span className="text-[0.6875rem] text-muted-foreground">
                          Atual: {damageType(hasCannon.type)?.label || hasCannon.type} — criar outro substitui este.
                        </span>
                      )}
                      <div className="mt-auto"><UseButton id="cannon" cost={3} label="Criar" onUse={createCannon} /></div>
                    </>
                  )}
                </div>

                {/* Magisferas */}
                <div className={cn("flex flex-col gap-2 rounded-lg border p-2.5", mRank < 3 && "opacity-40")}>
                  <div className="flex items-center gap-2">
                    <Orbit className="size-4 text-primary" />
                    <span className="text-sm font-bold">{t("Magispheres")}</span>
                    {mRank < 3 && <Lock className="ml-auto size-3.5" />}
                  </div>
                  {mRank >= 3 &&
                    (magispheres.length ? (
                      <ul className="flex flex-col gap-1.5">
                        {magispheres.map((s, i) => (
                          <li key={i} className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1">
                            <span className="min-w-0 flex-1 break-words sm:truncate text-xs font-semibold">{t(s.name)}</span>
                            <UseButton id={`ms${i}`} cost={2} label="Criar" />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">Nenhuma magisfera. Adicione feitiços marcados como magisfera na aba Feitiços.</p>
                    ))}
                </div>
              </div>
            </Block>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
