import React, { useState } from "react";
import { Music2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiquidButton } from "@/components/ui/liquid-button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import SpendToggle from "../../shell/SpendToggle";
import { useTranslate } from "../../../translation/translate";
import { currentDice } from "../../../libs/playerEquipment";
import { damageType } from "../../../libs/damageTypes";
import { TypeIcon } from "../stats/types";
import DamageAura from "../equipment/DamageAura";
import CastFlash from "../spells/CastFlash";
import { Md } from "../spells/TinkererParts";
import AllyPicker, { applyToTargets, useGroupAllies } from "./AllyPicker";

const CUSTOM = "magichant_custom_name";
const VOLUMES = [["low", 10], ["medium", 20], ["high", 30]];

/** Escala com os textos prontos e a cor do tipo de dano. */
function readKey(k, t) {
  const own = k.name === CUSTOM;
  const field = (f) => (own ? k[f] || "" : t(k[f] || ""));
  const type = String(k.type || "").toLowerCase();
  return { name: own ? k.customName || "Escala própria" : t(k.name), type: damageType(type) ? type : null, color: damageType(type)?.color || "#a78bfa", typeText: damageType(type)?.label.toLowerCase() || field("type"), status: field("status"), attribute: field("attribute"), recovery: field("recovery") };
}

/** Efeito do tom com os valores da escala e os números do personagem. */
function verseText(tone, key, player, t) {
  if (tone.name === CUSTOM) return tone.effect || "";
  const will = currentDice(player).will || 6;
  const bonus = player.lvl >= 40 ? 20 : player.lvl >= 20 ? 10 : 0;
  if (tone.name === "magichant_tone_calm") return `Cada alvo recupera **${10 + will * 2 + bonus} ${key.recovery}**.${/PM|MP/.test(key.recovery) ? " Não tem efeito em você." : ""}`;
  if (tone.name === "magichant_tone_frantic") return `Cada alvo sofre **${will * 2 + bonus}** de dano de **${key.typeText}**.`;
  const values = [[/tipo da escala/i, key.typeText], [/condição da escala/i, String(key.status).toLowerCase()], [/atributo da escala/i, key.attribute], [/pv ou pm/i, key.recovery]];
  return String(t(tone.effect || "")).replace(/\s*【\*\*(.+?)\*\*】\s*/g, (_m, x) => ` **${values.find(([re]) => re.test(x))?.[1] || x}** `).replace(/\s+([.,;)])/g, "$1").replace(/\bda (?=\*\*)/g, "de ").trim();
}

function Picks({ label, children }) {
  return (
    <div>
      <p className="m-0 mb-1.5 text-xs font-semibold text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>{children}</div>
    </div>
  );
}

function Pick({ on, onClick, color, children }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/12" : "bg-background/40 text-muted-foreground hover:border-primary/50 hover:text-foreground")}
      style={on && color ? { borderColor: color, background: `color-mix(in oklab, ${color} 18%, transparent)`, color: "var(--foreground)" } : undefined}
    >
      {children}
    </button>
  );
}

/** Magicanto do Virtuoso na ficha de combate: volume + escala + tom = verso. Atlas: Alta Fantasia. */
export default function PlayerMagichant({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const allies = useGroupAllies(player.id);
  const [useMp, setUseMp] = useState(true);
  const [vol, setVol] = useState(0);
  const [keyAt, setKeyAt] = useState(0);
  const [toneAt, setToneAt] = useState(0);
  const [ids, setIds] = useState([]);
  const [verse, setVerse] = useState(null); // verso cantado, até dispensar ou cantar outro

  const spells = (player.classes || []).flatMap((c) => c.spells || []).filter((s) => s?.spellType === "magichant" && s.showInPlayerSheet !== false);
  if (!spells.length) return null;
  const keys = spells.flatMap((s) => s.keys || []).map((k) => readKey(k, t));
  const tones = spells.flatMap((s) => s.tones || []);
  const can = isEditMode && !!setPlayer;
  const key = keys[keyAt] || keys[0];
  const tone = tones[toneAt] || tones[0];
  const toneName = (x) => (x.name === CUSTOM ? x.customName || "Tom próprio" : t(x.name));
  const [volKey, cost] = VOLUMES[vol];
  const mp = player.stats?.mp?.current ?? 0;
  const text = key && tone ? verseText(tone, key, player, t) : "";

  const sing = () => {
    if (useMp) setPlayer((p) => ({ ...p, stats: { ...p.stats, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - cost) } } }));
    const title = `${toneName(tone)} em ${key.name}`;
    setVerse({ id: crypto.randomUUID(), title, text, volume: volKey, cost: useMp ? cost : 0, color: key.color });
    const targets = volKey === "high" ? [] : ids;
    if (targets.length) applyToTargets({ allies, ids: targets, setPlayer, kind: "spell", effect: { title, text: text.replace(/\*\*/g, "").slice(0, 780), duration: "Até o início do próximo turno de quem cantou", fromName: player.name || "Virtuoso" } });
    setIds([]);
  };

  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Music2}
        title="Magicanto"
        subtitle={verse ? `Cantando: ${verse.title}` : `${keys.length} escala${keys.length === 1 ? "" : "s"} e ${tones.length} ${tones.length === 1 ? "tom" : "tons"}`}
        action={can && <SpendToggle checked={useMp} onChange={setUseMp} amount={cost} have={mp} />}
      >
        {!key || !tone ? (
          <p className="m-0 rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Aprenda ao menos uma escala e um tom na aba Feitiços para cantar um verso.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {verse && (
              <div key={verse.id} role="status" data-volume={verse.volume} className="aq-merged aq-merged-in relative isolate flex items-start gap-3 overflow-hidden rounded-2xl border-2 p-3" style={{ "--aura": verse.color }}>
                <DamageAura type="sound" color={verse.color} />
                <CastFlash kind="arcane" color={verse.color} />
                <span className="grid size-11 shrink-0 place-items-center rounded-full text-white shadow" style={{ background: `linear-gradient(145deg, ${verse.color}, color-mix(in oklab, ${verse.color} 55%, black))` }}><Music2 className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-[11px] font-semibold text-foreground/75">Verso cantado{verse.cost ? ` · −${verse.cost} PM` : ""} · volume {t(`magichant_volume_${verse.volume}`).toLowerCase()}</p>
                  <p className="m-0 text-lg font-bold leading-tight">{verse.title}</p>
                  <Md className="mt-0.5">{verse.text}</Md>
                </div>
                <Button size="icon-sm" variant="ghost" aria-label="Encerrar o verso" title="Encerrar o verso" onClick={() => setVerse(null)}><X /></Button>
              </div>
            )}
            <Picks label={t("magichant_volume")}>
              {VOLUMES.map(([k, n], i) => (
                <Pick key={k} on={i === vol} onClick={() => setVol(i)}>{t(`magichant_volume_${k}`)} <span className="text-xs font-bold text-sky-700 dark:text-sky-300">{n} PM</span></Pick>
              ))}
            </Picks>
            <p className="m-0 -mt-1.5 text-xs text-muted-foreground">{t(`magichant_volume_${volKey}_target`)}</p>
            <Picks label={t("magichant_key")}>
              {keys.map((k, i) => (
                <Pick key={i} on={k === key} color={k.color} onClick={() => setKeyAt(i)}>{k.type && <TypeIcon type={k.type} />} {k.name}</Pick>
              ))}
            </Picks>
            <p className="m-0 -mt-1.5 text-xs text-muted-foreground">{[["Tipo", key.typeText], ["Condição", String(key.status).toLowerCase()], ["Atributo", key.attribute], ["Recuperação", key.recovery]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>
            <Picks label={t("magichant_tone")}>
              {tones.map((x, i) => <Pick key={i} on={x === tone} onClick={() => setToneAt(i)}>{toneName(x)}</Pick>)}
            </Picks>
            <div className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-3">
              <p className="m-0 text-sm font-semibold">{toneName(tone)} em {key.name}</p>
              <Md>{text}</Md>
              {can && volKey !== "high" && <AllyPicker allies={allies} selected={ids} onChange={setIds} max={volKey === "low" ? 1 : undefined} self={{ img: player.info?.imgurl }} label="Aplicar em" />}
              {can && (
                <LiquidButton size="sm" className="self-end" disabled={useMp && mp < cost} title={useMp && mp < cost ? "PM insuficientes" : undefined} onClick={sing}>
                  <Music2 className="size-4" /> Cantar verso · {cost} PM
                </LiquidButton>
              )}
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
