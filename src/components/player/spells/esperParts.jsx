import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Brain, Crosshair, Flag, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { SkillIcon } from "../../../libs/skillIcons";
import { TypeIcon } from "../stats/types";
import { SPELL_TILE } from "../../../libs/spellIcons";
import ClassTile from "./ClassTile";
import { damageType } from "../../../libs/damageTypes";
import SpendToggle from "../../shell/SpendToggle";

// Esper (Atlas: Techno Fantasy, p. 151–152): dons reagem a eventos; custo 5 × Relógio Mental (mín. 5 PM).
export const GIFTS = [
  { name: "esper_gift_atmokinesis", event: "esper_event_you_deal_damage", types: ["wind", "bolt"], kind: "dmg" },
  { name: "esper_gift_clairvoyance", event: "esper_event_npc_focus_or_bond", kind: "info" },
  { name: "esper_gift_gravitokinesis", event: "esper_event_you_deal_damage", types: ["earth", "physical"], kind: "dmg" },
  { name: "esper_gift_life_transference", event: "esper_event_enemies_lose_hp", kind: "hp" },
  { name: "esper_gift_photokinesis", event: "esper_event_you_deal_damage", types: ["dark", "light"], kind: "dmg" },
  { name: "esper_gift_psychic_backlash", event: "esper_event_succ_opp_check_lose_hp", kind: "mploss" },
  { name: "esper_gift_psychic_shield", event: "esper_event_enemy_acc_mag_check", kind: "shield" },
  { name: "esper_gift_reassuring_presence", event: "esper_event_cover_ally", kind: "mp" },
  { name: "esper_gift_thermokinesis", event: "esper_event_you_deal_damage", types: ["fire", "ice"], kind: "dmg" },
].map((g) => ({ ...g, effect: `${g.name}_desc` }));

const CUSTOM = "esper_gift_custom_name";
const meta = (g) => GIFTS.find((x) => x.name === g.name) || {};
export const giftName = (g, t) => (g.name === CUSTOM ? g.customName || "Dom próprio" : t(g.name));
const eventText = (g, t) => {
  if (g.name === CUSTOM) return g.event || "";
  const k = meta(g).event || g.event;
  return k ? t(k) : "";
};
const effectText = (g, t) => (g.name === CUSTOM ? g.effect || "" : t(g.effect || `${g.name}_desc`));

function skillLevel(player, name) {
  let lvl = 0;
  (player?.classes || []).forEach((c) => (c.skills || []).forEach((s) => s.skillName === name && (lvl = Math.max(lvl, Number(s.currentLvl) || 0))));
  return lvl;
}

/** Resumo numérico do dom com o Relógio Mental atual. */
function Quick({ g, C, level, wlp }) {
  const m = meta(g);
  const lv = level >= 40 ? 20 : level >= 20 ? 10 : 0;
  const chip = "inline-flex items-center gap-1 rounded-md bg-violet-500/12 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-violet-700 dark:text-violet-300";
  switch (m.kind) {
    case "dmg":
      return (
        <span className="flex flex-wrap items-center gap-1">
          <span className={chip}>+{2 + C} de dano</span>
          {m.types.map((k) => (
            <span key={k} className="inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[0.6875rem] font-semibold [&_svg]:size-3" style={{ color: damageType(k)?.color, borderColor: damageType(k)?.color + "70" }}>
              <TypeIcon type={k} /> {damageType(k)?.label}
            </span>
          ))}
        </span>
      );
    case "hp":
      return <span className={chip}>Recupera {5 + 5 * C + lv} PV (em crise)</span>;
    case "mp":
      return <span className={chip}>Recupera {10 + 5 * C + lv} PM</span>;
    case "mploss":
      return <span className={chip}>Inimigo perde {5 + 5 * C + lv} PM</span>;
    case "shield":
      return <span className={chip}>DEF e DEF M = {wlp + 2 * C}</span>;
    default:
      return null;
  }
}

/** Relógio Mental: 4 seções em anel, em tons de violeta. */
function MindClock({ value }) {
  const seg = (i) => {
    const a0 = (i * 90 + 4 - 90) * (Math.PI / 180);
    const a1 = ((i + 1) * 90 - 4 - 90) * (Math.PI / 180);
    const R = 46;
    const r = 30;
    const p = (a, rad) => `${50 + rad * Math.cos(a)} ${50 + rad * Math.sin(a)}`;
    return `M${p(a0, R)}A${R} ${R} 0 0 1 ${p(a1, R)}L${p(a1, r)}A${r} ${r} 0 0 0 ${p(a0, r)}Z`;
  };
  return (
    <svg viewBox="0 0 100 100" className="size-24 shrink-0" aria-label={`Relógio Mental ${value} de 4`}>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={seg(i)} className={cn("transition-colors duration-300", i < value ? "fill-violet-500" : "fill-muted-foreground/25")} />
      ))}
      <text x="50" y="51" textAnchor="middle" dominantBaseline="middle" className="fill-foreground text-[0.9375rem] font-black">{value}</text>
    </svg>
  );
}

// Dons sem tipo de dano têm cor própria.
const GIFT_COLOR = {
  esper_gift_clairvoyance: "#5b57b8", esper_gift_life_transference: "#a3213f", esper_gift_psychic_backlash: "#8a2f8f",
  esper_gift_psychic_shield: "#2f64a8", esper_gift_reassuring_presence: "#1f8060",
};
/** Dom no centro das ondas mentais; nos de dois tipos de dano, o centro tem a cor de um e as ondas a do outro. */
export function GiftBadge({ name, size = "md" }) {
  const [a, b] = GIFTS.find((g) => g.name === name)?.types || [];
  const color = SPELL_TILE[a] || GIFT_COLOR[name] || "#6d3fc0";
  return <ClassTile shape="waves" color={color} color2={SPELL_TILE[b]} icon={<SkillIcon skillName={name} className="opacity-100" />} className={size === "sm" ? "size-9" : undefined} />;
}

/** Card de um dom. */
export function GiftCard({ gift, action, active, C = 0, level = 0, wlp = 6 }) {
  const { t } = useTranslate();
  const ev = eventText(gift, t);
  return (
    <article className={cn("flex flex-col gap-2 rounded-xl border bg-background/40 p-3", active && "border-violet-500 bg-violet-500/5")}>
      <div className="flex items-start gap-3">
        <GiftBadge name={gift.name} />
        <div className="min-w-0 flex-1">
          <h4 className="font-bold leading-tight">{giftName(gift, t)}</h4>
          {ev && (
            <div className="mt-1 flex gap-1 text-[0.6875rem] text-muted-foreground [&_p]:m-0 [&_strong]:text-foreground">
              <Zap className="mt-0.5 size-3 shrink-0 text-amber-500" />
              <ReactMarkdown>{ev}</ReactMarkdown>
            </div>
          )}
        </div>
        {action}
      </div>
      <Quick g={gift} C={C} level={level} wlp={wlp} />
      <div className="text-sm text-foreground/85 [&_p]:m-0 [&_strong]:text-foreground">
        <ReactMarkdown>{effectText(gift, t)}</ReactMarkdown>
      </div>
    </article>
  );
}

/**
 * Painel do Esper: Relógio Mental (custo e força dos dons), usar um dom (gasta 5 × relógio,
 * mín. 5 PM, e preenche 1 seção depois), foco cognitivo e nova cena.
 */
export function EsperPanel({ data = {}, player, onUpdate, onSpendMp, editable, spend }) {
  const { t } = useTranslate();
  const gifts = data.gifts || [];
  const C = Math.min(4, Number(data.clock) || 0);
  const cost = Math.max(5, 5 * C);
  const [ownUse, setOwnUse] = useState(true);
  const useMp = spend ? spend.useMp : ownUse;
  const mp = player?.stats?.mp?.current;
  const level = player?.lvl || 0;
  const wlp = player?.attributes?.willpower || 6;
  const focusLvl = skillLevel(player, "Cognitive Focus");
  const hyperLvl = skillLevel(player, "Hypercognition");
  const can = editable && !!onUpdate;
  const [last, setLast] = useState(null);
  const lack = useMp && onSpendMp && mp != null && mp < cost;

  const use = (g) => {
    if (lack) return;
    if (useMp && onSpendMp) onSpendMp(cost);
    setLast({ g, C, cost: useMp && onSpendMp ? cost : 0 });
    onUpdate({ clock: Math.min(4, C + 1) });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-2xl border bg-gradient-to-br from-violet-900/25 via-fuchsia-950/10 to-transparent p-4 sm:flex-row sm:items-center">
        <MindClock value={C} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-violet-700 dark:text-violet-300">Relógio Mental</span>
          <span className="text-sm">
            Próximo dom custa <b className="text-[#0284c7] dark:text-sky-400">{cost} PM</b> e usa <b>{C}</b> seç{C === 1 ? "ão" : "ões"} na fórmula. Depois de usar, preencha 1 seção.
          </span>
          {can && (
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="outline" onClick={() => onUpdate({ clock: Math.max(0, C - 1) })} disabled={C <= 0}>− seção</Button>
              <Button size="sm" variant="outline" onClick={() => onUpdate({ clock: Math.min(4, C + 1) })} disabled={C >= 4}>+ seção</Button>
              <Button size="sm" variant="ghost" onClick={() => { onUpdate({ clock: 0 }); setLast(null); }}><Flag className="size-3.5" /> Nova cena</Button>
              {!spend && onSpendMp && <SpendToggle checked={ownUse} onChange={setOwnUse} amount={cost} have={mp} className="ml-auto" />}
            </div>
          )}
          {(focusLvl > 0 || hyperLvl > 0) && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Crosshair className="size-3.5 text-violet-500" />
              {can ? (
                <input value={data.focus || ""} onChange={(e) => onUpdate({ focus: e.target.value })} placeholder="Foco deste turno" className="h-7 w-40 rounded-md border bg-background px-2 text-xs text-foreground" />
              ) : (
                data.focus && <b className="text-foreground">{data.focus}</b>
              )}
              {focusLvl > 0 && <span>Foco Cognitivo: +{focusLvl} nos testes contra o foco; +{focusLvl * 2} PV/PM ao curá-lo.</span>}
              {hyperLvl > 0 && <span>Hipercognição: −{hyperLvl} PM (−{hyperLvl * 2} se só ele for alvo).</span>}
            </div>
          )}
        </div>
      </div>

      {last && (
        <div className="flex items-center gap-3 rounded-xl border-2 border-violet-500 bg-violet-500/10 p-3 text-sm">
          <Brain className="size-5 shrink-0 text-violet-500" />
          <div className="min-w-0 flex-1">
            <b>{giftName(last.g, t)}</b> com relógio em {last.C}{last.cost ? <span className="text-xs text-sky-700 dark:text-sky-400"> (−{last.cost} PM)</span> : null}
            <div className="mt-1"><Quick g={last.g} C={last.C} level={level} wlp={wlp} /></div>
          </div>
          <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setLast(null)}>ok</button>
        </div>
      )}
      {lack && <span className="text-xs font-medium text-red-500">PM insuficientes para usar um dom ({cost} PM).</span>}

      {gifts.length === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Nenhum dom. Cada nível de Dons Psíquicos dá um.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] items-start gap-2">
          {gifts.map((g, i) => (
            <GiftCard
              key={i}
              gift={g}
              C={C}
              level={level}
              wlp={wlp}
              active={last && last.g === g}
              action={
                can && (
                  <Button size="sm" onClick={() => use(g)} disabled={lack} className="shrink-0 bg-violet-600 text-white hover:bg-violet-700">
                    <Sparkles className="size-3.5" /> {cost} PM
                  </Button>
                )
              }
            />
          ))}
        </div>
      )}
      <p className="text-[0.6875rem] text-muted-foreground">Um dom por evento. Números já incluem o bônus do 20º/40º nível.</p>
    </div>
  );
}
