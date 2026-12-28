import React from "react";
import { AlignLeft, Crown, IdCard, Image as ImageIcon, Layers, Minus, Music, PawPrint, Plus, Puzzle, ShieldHalf, Sparkles, Tags, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { SumResult, useSumField } from "@/lib/sumField";
import ImagePicker from "@/components/shell/ImagePicker";
import { useTranslate } from "../../../translation/translate";
import { attributeBalance, balanceAttributes } from "../../../libs/npcLevel";
import { phaseCount } from "../../../libs/npcPhases";
import { npcDefenses } from "../../../libs/combat";
import { RankPicker, SpeciesPicker } from "../pickers/NpcPickers";
import LevelPicker from "../pickers/LevelPicker";
import { FREE_AFFINITIES, FREE_STATUS } from "../../../libs/npcs";
import { toast } from "@/components/shell/toast";
import { PhaseTrack } from "../PhaseBar";
import { ThemeField } from "../NpcTheme";
import VillainPicker from "../pickers/VillainPicker";
import TraitsInput from "../pickers/TraitsInput";

/* Peças reaproveitadas pelos formulários do editor de NPC. */

export function Field({ label, hint, children, className, icon: Icon, aside }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <div className="flex items-center gap-1.5">
          {Icon && <Icon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />}
          <Label className="text-[0.8125rem] font-semibold text-foreground/90">{label}</Label>
          {aside && <span className="ml-auto text-[0.6875rem] text-muted-foreground">{aside}</span>}
        </div>
      )}
      {children}
      {hint && <p className="text-[0.6875rem] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function NativeSelect({ value, onChange, children, className, ...rest }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-9 w-full rounded-md border bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40",
        className
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Stepper({ value, onChange, step = 1, min = -Infinity, max = Infinity, className, label }) {
  const set = (v) => onChange(Math.max(min, Math.min(max, v)));
  const { input, result } = useSumField({ value, onChange: set, min, max });
  return (
    <div className={cn("relative flex h-9 items-center rounded-md border bg-background", className)}>
      <button type="button" onClick={() => set((Number(value) || 0) - step)} className="grid h-full w-8 shrink-0 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-40" disabled={value <= min} aria-label={`Diminuir ${label || ""}`}>
        <Minus className="size-3.5" />
      </button>
      <input
        {...input}
        className="h-full w-full min-w-0 bg-transparent text-center text-sm font-semibold tabular-nums outline-none"
        aria-label={label}
      />
      <button type="button" onClick={() => set((Number(value) || 0) + step)} className="grid h-full w-8 shrink-0 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-40" disabled={value >= max} aria-label={`Aumentar ${label || ""}`}>
        <Plus className="size-3.5" />
      </button>
      <SumResult value={result} above />
    </div>
  );
}

export function SubCard({ icon: Icon, title, children, className, action }) {
  return (
    <div className={cn("rounded-xl border bg-background/60 p-3", className)}>
      {(title || action) && (
        <div className="mb-2.5 flex items-center gap-2">
          {Icon && <Icon className="size-4 text-primary" />}
          <p className="text-sm font-semibold">{title}</p>
          <span className="ml-auto">{action}</span>
        </div>
      )}
      {children}
    </div>
  );
}

const ATTRS = [
  ["dexterity", "DES", "Destreza"],
  ["insight", "AST", "Astúcia"],
  ["might", "VIG", "Vigor"],
  ["will", "VON", "Vontade"],
];
const PROFILES = [
  ["Jack of All Trades", [8, 8, 8, 8]],
  ["Standard", [10, 8, 8, 6]],
  ["Specialized", [10, 10, 6, 6]],
  ["Super Specialized", [12, 8, 6, 6]],
];

/** Afinidades e imunidades que vêm com a espécie. */
const speciesDefaults = (id) => ({ affinities: { ...FREE_AFFINITIES[id] }, immunities: Object.fromEntries((FREE_STATUS[id] || []).map((k) => [k, true])) });

/** Card "Básico" do editor de NPC. */
export default function NpcBasicsForm({ npc, setNpc, phases }) {
  const { t } = useTranslate();
  const set = (key, value) => setNpc((p) => ({ ...p, [key]: value }));
  const setExtra = (patch) => setNpc((p) => ({ ...p, extra: { ...(p.extra || {}), ...patch } }));
  const rank = npc.rank || "soldier";
  const isVehicle = rank === "groupvehicle";
  const isCompanion = rank === "companion";
  // O companheiro é sempre de nível 5; o veículo sobe de 1 em 1, os outros de 5 em 5.
  const setRank = (v) => setNpc((p) => ({ ...p, rank: v, ...(v === "companion" ? { lvl: 5 } : isVehicle && v !== "groupvehicle" && { lvl: Math.max(5, Math.min(60, Math.round((Number(p.lvl) || 5) / 5) * 5)) }) }));
  const attrs = npc.attributes || { dexterity: 8, insight: 8, might: 8, will: 8 };
  const dice = ATTRS.map(([k]) => attrs[k]).sort((a, b) => b - a).join(",");
  const profile = PROFILES.find(([, d]) => [...d].sort((a, b) => b - a).join(",") === dice);

  const { due, missing } = attributeBalance(npc);
  const over = missing < 0;
  const free = !!npc.extra?.freeAttrs;
  const plural = (n, one, many) => (n === 1 ? one : many);

  return (
    <div className="tw space-y-4">
      <div className="grid gap-4 md:grid-cols-[1fr_176px]">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome" icon={IdCard} className="sm:col-span-2">
              <Input value={npc.name || ""} maxLength={100} onChange={(e) => set("name", e.target.value)} placeholder="Nome do NPC" className="h-10 text-base font-medium" />
            </Field>
            <Field label="Espécie" icon={PawPrint} aside="muda as afinidades grátis">
              <SpeciesPicker
                npc={npc}
                t={t}
                onPick={({ base, name, icon }) => {
                  const swap = base !== (npc.species || "Beast");
                  setNpc((p) => ({
                    ...p,
                    species: base,
                    ...(swap && speciesDefaults(base)),
                    extra: { ...(p.extra || {}), speciesName: name || undefined, speciesIcon: name ? icon : undefined },
                  }));
                  // Trocar a espécie refaz afinidades e imunidades: dá para voltar só isso.
                  if (!swap) return;
                  const { species, affinities, immunities, extra } = npc;
                  toast("Espécie trocada: afinidades e imunidades mudaram", "info", 8000, {
                    scope: "sheet",
                    action: { label: "Desfazer", run: () => setNpc((p) => ({ ...p, species, affinities, immunities, extra: { ...(p.extra || {}), speciesName: extra?.speciesName, speciesIcon: extra?.speciesIcon } })) },
                  });
                }}
              />
            </Field>
            {!isCompanion && (
              <Field label="Nível" icon={TrendingUp} hint={isVehicle ? "Veículos sobem de 1 em 1." : undefined} aside={missing > 0 ? <span className="font-medium text-amber-700 dark:text-amber-400">{missing === 1 ? "falta 1 aumento de atributo" : `faltam ${missing} aumentos de atributo`}</span> : null}>
                {isVehicle ? (
                  <Stepper label="nível" value={npc.lvl ?? 5} step={1} min={1} max={60} onChange={(v) => set("lvl", v)} />
                ) : (
                  <LevelPicker value={npc.lvl ?? 5} onChange={(v) => set("lvl", v)} />
                )}
              </Field>
            )}
            <Field label="Patente" icon={ShieldHalf} className="sm:col-span-2">
              <RankPicker value={rank} onChange={setRank} />
            </Field>
            {isCompanion && (
              <>
                <Field label="Nível de habilidade (Companheiro Fiel)">
                  <NativeSelect value={npc.companionlvl || 1} onChange={(v) => set("companionlvl", Number(v))}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label="Nível do personagem dono">
                  <Stepper label="nível do personagem" value={npc.companionpclvl || 5} min={1} max={60} onChange={(v) => set("companionpclvl", v)} />
                </Field>
              </>
            )}
            {isVehicle && (
              <Field label="Tamanho do veículo">
                <NativeSelect value={npc.sizes || ""} onChange={(v) => set("sizes", v)}>
                  <option value="">—</option>
                  <option value="small">Pequeno</option>
                  <option value="medium">Médio</option>
                  <option value="large">Grande</option>
                </NativeSelect>
              </Field>
            )}
          </div>

          {/* Vilão */}
          <SubCard
            icon={Crown}
            title="Vilão"
            className={cn("transition-[border-color,background-color] duration-300", npc.villain === "minor" && "border-amber-500/40 bg-amber-500/5", npc.villain === "major" && "border-orange-500/45 bg-orange-500/5", npc.villain === "supreme" && "border-rose-500/50 bg-rose-500/5")}
          >
            <VillainPicker value={npc.villain || ""} onChange={(v) => set("villain", v)} />
            {phases && (
              <Field label="Fases" icon={Layers} className="mt-4" aside={phaseCount(npc) > 1 ? "a 0 PV, passa para a próxima" : null}>
                <PhaseTrack {...phases} />
              </Field>
            )}
            <Field label="Parte de um inimigo maior" icon={Puzzle} className="mt-4">
              <Input value={npc.multipart || ""} maxLength={200} onChange={(e) => set("multipart", e.target.value)} placeholder="Só se for multiparte. Ex.: braço esquerdo do colosso" />
            </Field>
          </SubCard>
        </div>

        <Field label="Imagem" icon={ImageIcon} hint="Credite o artista na descrição.">
          <ImagePicker minimal preset="portrait" value={npc.imgurl || ""} onChange={(v) => set("imgurl", v || "")} />
        </Field>
      </div>

      <Field label="Traços" icon={Tags} aside="Enter ou vírgula separa">
        <TraitsInput value={npc.traits || ""} onChange={(v) => set("traits", v)} />
      </Field>

      <Field label="Descrição" icon={AlignLeft} aside="aceita **negrito** e *itálico*">
        <Textarea
          value={npc.description || ""}
          maxLength={5000}
          rows={4}
          className="max-h-[60vh] min-h-28"
          onChange={(e) => set("description", e.target.value)}
          placeholder="Aparência, comportamento, onde vive…"
        />
      </Field>

      <Field label="Música tema" icon={Music} aside={phaseCount(npc) > 1 ? "cada fase tem a sua" : null}>
        <ThemeField npc={npc} setNpc={setNpc} />
      </Field>

      <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
        <SubCard
          icon={Sparkles}
          title="Atributos"
          action={
            isVehicle ? null : free ? (
              <span className="flex items-center gap-2 text-[0.6875rem]">
                <span className="rounded-md bg-muted px-1.5 py-0.5 font-semibold text-muted-foreground">Livre</span>
                <button type="button" onClick={() => setExtra({ freeAttrs: undefined })} className="min-h-7 rounded font-medium text-primary hover:underline">Seguir a regra do nível</button>
              </span>
            ) : (
              <span className={cn("rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold", !missing ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" : over ? "bg-rose-500/15 text-rose-800 dark:text-rose-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-300")}>
                {!missing ? (profile ? t(profile[0]) : "Certo para o nível") : over ? `${-missing} ${plural(-missing, "aumento", "aumentos")} a mais` : `${plural(missing, "Falta", "Faltam")} ${missing}`}
              </span>
            )
          }
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ATTRS.map(([key, short, name]) => (
              <div key={key} className="rounded-lg border bg-card p-2 text-center">
                <p className="text-[0.6875rem] font-semibold text-muted-foreground" title={name}>
                  {short}
                </p>
                <p className="text-xl font-bold tabular-nums">d{attrs[key]}</p>
                <div className="mt-1 flex justify-center gap-0.5">
                  {[6, 8, 10, 12].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setNpc((p) => ({ ...p, attributes: { ...(p.attributes || attrs), [key]: d } }))}
                      className={cn(
                        "rounded px-1 text-[0.625rem] font-semibold tabular-nums",
                        attrs[key] === d ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
                        // O próximo passo que resolve: maior quando falta, menor quando sobra.
                        missing > 0 && d === attrs[key] + 2 && "text-amber-800 ring-1 ring-amber-500/70 dark:text-amber-300",
                        over && d === attrs[key] - 2 && "text-rose-800 ring-1 ring-rose-500/70 dark:text-rose-300"
                      )}
                    >
                      d{d}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {missing !== 0 && (
            <div role="status" className={cn("mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border px-2.5 py-2 text-xs", over ? "border-rose-500/40 bg-rose-500/5" : "border-amber-500/40 bg-amber-500/5")}>
              <span className="min-w-0 flex-1 basis-56">
                {isCompanion ? "Companheiros começam sem aumentos." : due ? `No nível ${npc.lvl ?? 5} são ${due} ${plural(due, "aumento", "aumentos")}.` : `Os aumentos começam no nível 20.`}{" "}
                {over ? `Desça ${-missing} ${plural(-missing, "dado", "dados")} nas opções marcadas.` : `Suba ${missing} ${plural(missing, "dado", "dados")} nas opções marcadas.`}
              </span>
              <Button type="button" size="sm" variant="outline" onClick={() => setNpc((p) => ({ ...p, attributes: { ...(p.attributes || {}), ...balanceAttributes(p) } }))}>Ajustar para mim</Button>
              <Button type="button" size="sm" variant="ghost" title="Não avisar mais neste NPC" onClick={() => setExtra({ freeAttrs: true })}>Deixar livre</Button>
            </div>
          )}
        </SubCard>
        <SubCard title="Perfis de atributos" className="text-xs">
          <ul className="space-y-1">
            {PROFILES.map(([label, d]) => (
              <li key={label} className={cn("flex justify-between gap-2", profile?.[0] === label && "font-semibold text-foreground")}>
                <span className="text-muted-foreground">{t(label)}</span>
                <span className="tabular-nums">{d.map((x) => `d${x}`).join(" ")}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[0.6875rem] text-muted-foreground">Nos níveis 20, 40 e 60, o NPC aumenta um atributo em um tamanho de dado (máximo d12).</p>
        </SubCard>
      </div>

      {/* Ajustes de defesa: prévia do número final e como ele se forma. */}
      <SubCard icon={ShieldHalf} title="Ajuste de defesas" action={<span className="text-[0.6875rem] text-muted-foreground">bônus custa ⅓ de ponto cada</span>}>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["defOverride", "def", "DEF", "dexterity", "DES"],
            ["mDefOverride", "mDef", "DEF M.", "insight", "AST"],
          ].map(([flag, key, label, attr, short]) => {
            const on = !!npc.extra?.[flag];
            const bonus = Number(npc.extra?.[key]) || 0;
            const total = npcDefenses(npc)[key === "def" ? "def" : "mdef"];
            const base = npcDefenses({ ...npc, extra: { ...(npc.extra || {}), [flag]: false, [key]: 0 } })[key === "def" ? "def" : "mdef"];
            const armorFixed = key === "def" && npc.armor?.def > 0;
            return (
              <div key={key} className="flex flex-col gap-2.5 rounded-lg border bg-card p-2.5">
                <div className="flex items-center gap-3">
                  <div className={cn("grid size-14 shrink-0 place-items-center rounded-xl border-2 text-2xl font-bold tabular-nums", key === "def" ? "border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300" : "border-violet-500/50 bg-violet-500/10 text-violet-700 dark:text-violet-300")} aria-label={`${label} final ${total}`}>
                    {total}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-sm font-semibold">{label}</p>
                    <p className="m-0 text-[0.6875rem] leading-snug text-muted-foreground tabular-nums">
                      {on ? "Valor fixo: ignora dado, armadura e escudo." : <>{armorFixed ? `Armadura ${npc.armor.def}` : `d${attrs[attr]} de ${short}`}{base - (armorFixed ? npc.armor.def : attrs[attr]) ? ` + equipamento ${base - (armorFixed ? npc.armor.def : attrs[attr])}` : ""} = {base}{bonus ? <b className="text-foreground"> {bonus > 0 ? "+" : "−"} {Math.abs(bonus)} de bônus</b> : ""}</>}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div role="radiogroup" aria-label={`Como ajustar a ${label}`} className="inline-flex rounded-lg bg-muted p-0.5 text-xs font-medium">
                    {[[false, "Somar bônus"], [true, "Valor fixo"]].map(([v, txt]) => (
                      <button key={txt} type="button" role="radio" aria-checked={on === v} onClick={() => on !== v && setExtra({ [flag]: v, [key]: v ? total : 0 })} className={cn("min-h-7 rounded-md px-2.5", on === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}>{txt}</button>
                    ))}
                  </div>
                  <Stepper label={on ? `${label} fixa` : `bônus de ${label}`} value={bonus} min={on ? 0 : -20} max={40} onChange={(v) => setExtra({ [key]: v })} className="w-32" />
                </div>
              </div>
            );
          })}
        </div>
      </SubCard>
    </div>
  );
}
