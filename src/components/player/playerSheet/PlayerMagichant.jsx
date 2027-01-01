import { useSpend } from "@/lib/spend";
import React, { useState } from "react";
import { Music2, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import SpendToggle from "../../shell/SpendToggle";
import { useTranslate } from "../../../translation/translate";
import { VOLUMES, afterVerse, readKey, toneLook, toneName, verseText } from "../../../libs/magichant";
import { getEquipment } from "../../../libs/playerEquipment";
import { TypeIcon } from "../stats/types";
import DamageAura from "../equipment/DamageAura";
import CastFlash from "../spells/CastFlash";
import ChantStaff from "../spells/ChantStaff";
import { VOLUME_ICON } from "../spells/SpellChanter";
import { KeyBadge, KeyFacts } from "../spells/chantParts";
import ClassTile from "../spells/ClassTile";
import { Md } from "../spells/TinkererParts";
import PrepIsland, { IslandChips } from "./PrepIsland";

function Picks({ step, label, className, children }) {
  return (
    <div role="group" aria-label={label}>
      <p className="m-0 mb-1.5 flex items-center gap-1.5 text-xs font-semibold"><span className="grid size-4.5 place-items-center rounded-full bg-primary/15 text-[0.625rem] font-bold text-primary">{step}</span> {label}</p>
      <div className={cn("grid gap-1.5", className)}>{children}</div>
    </div>
  );
}

function Pick({ on, onClick, color = "var(--primary)", icon, title, children }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("flex min-h-12 min-w-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left outline-none transition-[background-color,border-color,box-shadow] focus-visible:ring-2 focus-visible:ring-ring", !on && "bg-background/40 hover:border-foreground/30")}
      style={on ? { borderColor: color, background: `color-mix(in oklab, ${color} 16%, transparent)`, boxShadow: `inset 0 0 0 1px ${color}` } : undefined}
    >
      <span className="shrink-0" style={{ color }}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-semibold leading-tight">{title}</span>
        {children && <span className="block text-[0.6875rem] leading-tight text-muted-foreground">{children}</span>}
      </span>
    </button>
  );
}

/** O tom costuma ajudar ou atrapalhar: avisa quando o volume pega o lado errado. */
const mismatch = (tone, reach) => {
  const { side } = toneLook(tone);
  if (side === "enemy" && reach === "ally") return "Neste volume o verso pega os seus aliados.";
  if (side === "ally" && reach === "enemy") return "Neste volume o verso ajuda os inimigos.";
  return "";
};

/** Magicanto do Virtuoso na ficha de combate: volume + escala + tom = verso. Atlas: Alta Fantasia. */
export default function PlayerMagichant({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [useMp, setUseMp] = useSpend(player?.id, "mp");
  const [vol, setVol] = useState(0);
  const [keyAt, setKeyAt] = useState(0);
  const [toneAt, setToneAt] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const [verse, setVerse] = useState(null); // verso cantado, até dispensar ou cantar outro

  const spells = (player.classes || []).flatMap((c) => c.spells || []).filter((s) => s?.spellType === "magichant" && s.showInPlayerSheet !== false);
  if (!spells.length) return null;
  const keys = spells.flatMap((s) => s.keys || []).map((k) => readKey(k, t));
  const tones = spells.flatMap((s) => s.tones || []);
  const can = isEditMode && !!setPlayer;
  const key = keys[keyAt] || keys[0];
  const tone = tones[toneAt] || tones[0];
  const [volKey, cost, , reach] = VOLUMES[vol];
  const mp = player.stats?.mp?.current ?? 0;
  const text = key && tone ? verseText(tone, key, player, t) : "";
  const title = key && tone ? `${toneName(tone, t)} em ${key.name}` : "";
  const warn = tone ? mismatch(tone, reach) : "";

  const sing = () => {
    const armed = getEquipment(player).weapons.some((w) => /arcan/i.test(w.category || ""));
    setVerse({ id: crypto.randomUUID(), title, text, volume: volKey, cost: useMp ? cost : 0, color: key.color, tone, after: afterVerse(player, volKey, armed) });
  };

  return (
    <div className="tw mt-3">
      {can && preparing && key && tone && (
        <PrepIsland
          player={player}
          setPlayer={setPlayer}
          color={key.color}
          title={title}
          text={text}
          costs={[{ stat: "mp", n: cost }]}
          pay={useMp}
          allies={reach === "enemy" ? undefined : { max: volKey === "low" ? 1 : undefined, self: true, all: volKey === "medium", kind: "spell", effect: { title, text, duration: "Até o início do próximo turno de quem cantou", fromName: player.name || "Virtuoso" } }}
          foes={reach === "enemy" ? 30 : volKey === "low" ? 1 : 0}
          foeNote={`Verso ${title}: ${text}`}
          dmgType={/dano/i.test(text) ? key.type : undefined}
          hint={warn}
          ok="Cantar"
          icon={<Music2 className="size-4" />}
          done={text}
          onUse={sing}
          onClose={() => setPreparing(false)}
        >
          <IslandChips label="Volume" value={vol} onChange={setVol} items={VOLUMES.map(([k, n], i) => { const Icon = VOLUME_ICON[k]; return { v: i, label: `${t(`magichant_volume_${k}`)} · ${n} PM`, icon: <Icon /> }; })} />
          <IslandChips label="Tom" value={tones.indexOf(tone)} onChange={setToneAt} items={tones.map((x, i) => { const { icon: Icon } = toneLook(x); return { v: i, label: toneName(x, t), icon: <Icon /> }; })} />
          <IslandChips label="Escala" value={keys.indexOf(key)} onChange={setKeyAt} items={keys.map((k, i) => ({ v: i, label: k.name, color: k.color, icon: k.type ? <TypeIcon type={k.type} /> : <Music2 /> }))} />
        </PrepIsland>
      )}
      <SectionCard
        icon={Music2}
        title="Magicanto"
        subtitle={verse ? `Cantando: ${verse.title}` : `${keys.length} escala${keys.length === 1 ? "" : "s"} e ${tones.length} ${tones.length === 1 ? "tom" : "tons"}`}
        action={can && <SpendToggle checked={useMp} onChange={setUseMp} amount={cost} have={mp} />}
      >
        {!key || !tone ? (
          <p className="m-0 rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Aprenda ao menos uma escala e um tom na aba Feitiços para cantar um verso.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {verse && (
              <div key={verse.id} role="status" data-volume={verse.volume} className="aq-merged aq-merged-in relative isolate flex flex-col gap-2 overflow-hidden rounded-2xl border-2 p-3" style={{ "--aura": verse.color }}>
                <DamageAura type="sound" color={verse.color} />
                <CastFlash kind="arcane" color={verse.color} />
                <ChantStaff tone={verse.tone} color={verse.color} volume={verse.volume} playing />
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-[0.6875rem] font-semibold text-foreground/75">Verso cantado{verse.cost ? ` · −${verse.cost} PM` : ""} · volume {t(`magichant_volume_${verse.volume}`).toLowerCase()}</p>
                    <p className="m-0 text-lg font-bold leading-tight">{verse.title}</p>
                    <Md className="mt-0.5">{verse.text}</Md>
                  </div>
                  <Button size="icon-sm" variant="ghost" aria-label="Encerrar o verso" title="Encerrar o verso" onClick={() => setVerse(null)}><X /></Button>
                </div>
                {verse.after.length > 0 && (
                  <ul aria-label="Depois do verso" className="m-0 flex flex-col gap-1 rounded-xl bg-background/60 p-2.5 text-sm">
                    {verse.after.map(([name, what]) => <li key={name} className="list-none"><Md>{`**${name}:** ${what}`}</Md></li>)}
                  </ul>
                )}
              </div>
            )}
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <div className="flex min-w-0 flex-col gap-3.5">
                <Picks step={1} label="Volume" className="grid-cols-3">
                  {VOLUMES.map(([k, n, who], i) => {
                    const Icon = VOLUME_ICON[k];
                    return <Pick key={k} on={i === vol} onClick={() => setVol(i)} icon={<span className="max-sm:hidden"><Icon className="size-5" /></span>} title={t(`magichant_volume_${k}`)}><b className="text-sky-700 dark:text-sky-300">{n} PM</b> · {who}</Pick>;
                  })}
                </Picks>
                <Picks step={2} label="Escala" className="grid-cols-2 sm:grid-cols-3">
                  {keys.map((k, i) => <Pick key={i} on={k === key} color={k.color} onClick={() => setKeyAt(i)} icon={<KeyBadge k={k} className="size-8" />} title={k.name}><span className="first-letter:uppercase">{[k.typeText, k.status.toLowerCase()].filter(Boolean).join(", ")}</span></Pick>)}
                </Picks>
                <Picks step={3} label="Tom" className="grid-cols-2 sm:grid-cols-3">
                  {tones.map((x, i) => {
                    const { icon: Icon, short } = toneLook(x);
                    return <Pick key={i} on={x === tone} onClick={() => setToneAt(i)} icon={<ClassTile shape="disc" icon={<Icon />} className="size-8" />} title={toneName(x, t)}>{short}</Pick>;
                  })}
                </Picks>
              </div>
              <section aria-label="Seu verso" className="flex min-w-0 flex-col gap-2.5 rounded-2xl border p-3 transition-colors" style={{ borderColor: `color-mix(in oklab, ${key.color} 55%, transparent)`, background: `color-mix(in oklab, ${key.color} 7%, transparent)` }}>
                <ChantStaff tone={tone} color={key.color} volume={volKey} />
                <div>
                  <p className="m-0 text-base font-bold leading-tight">{toneName(tone, t)} em {key.name}</p>
                  <p className="m-0 text-xs text-muted-foreground">{t(`magichant_volume_${volKey}_target`)}</p>
                </div>
                <Md>{text}</Md>
                <KeyFacts k={key} />
                {warn && <p className="m-0 flex items-start gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300"><TriangleAlert className="mt-px size-3.5 shrink-0" /> {warn}</p>}
                {can && (
                  <Button data-ripple className="w-full" variant={preparing ? "secondary" : "default"} onClick={() => setPreparing(!preparing)}>
                    <Music2 className="size-4" /> {preparing ? "Fechar o preparo" : `Preparar verso · ${cost} PM`}
                  </Button>
                )}
                <p className="m-0 text-center text-[0.6875rem] text-muted-foreground">Um verso por turno, mesmo com várias ações.</p>
              </section>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
