import { rankSummary, turnCount } from "../../../libs/combat";
import React from "react";
import { Crown, Minus, Plus, ShieldHalf, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { SumResult, useSumField } from "@/lib/sumField";
import ImagePicker from "@/components/shell/ImagePicker";
import { useTranslate } from "../../../translation/translate";
import { phaseCount } from "../../../libs/npcPhases";

/* Peças reaproveitadas pelos formulários do editor de NPC. */

export function Field({ label, hint, children, className }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && <Label className="text-xs font-semibold text-muted-foreground">{label}</Label>}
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

const SPECIES = ["Beast", "Construct", "Demon", "Elemental", "Monster", "Plant", "Undead", "Humanoid", "Variant Humanoid"];
const RANKS = [
  ["soldier", "Soldier"],
  ["elite", "Elite"],
  ["champion1", "Champion(1)"],
  ["champion2", "Champion(2)"],
  ["champion3", "Champion(3)"],
  ["champion4", "Champion(4)"],
  ["champion5", "Champion(5)"],
  ["champion6", "Champion(6)"],
  ["companion", "Companion"],
  ["groupvehicle", "Group Vehicle"],
];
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

/** Afinidades e imunidades que vêm com a espécie (iguais ao editor antigo). */
function speciesDefaults(value) {
  if (value === "Construct") return { affinities: { poison: "im", earth: "rs" }, immunities: { poisoned: true } };
  if (value === "Elemental") return { affinities: { poison: "im" }, immunities: { poisoned: true } };
  if (value === "Plant") return { affinities: {}, immunities: { dazed: true, shaken: true, enraged: true } };
  if (value === "Undead") return { affinities: { dark: "im", poison: "im", light: "vu" }, immunities: { poisoned: true } };
  return { affinities: {}, immunities: {} };
}

/** Card "Básico" do editor de NPC. */
export default function NpcBasicsForm({ npc, setNpc }) {
  const { t } = useTranslate();
  const set = (key, value) => setNpc((p) => ({ ...p, [key]: value }));
  const setExtra = (patch) => setNpc((p) => ({ ...p, extra: { ...(p.extra || {}), ...patch } }));
  const rank = npc.rank || "soldier";
  const isVehicle = rank === "groupvehicle";
  const isCompanion = rank === "companion";
  const attrs = npc.attributes || { dexterity: 8, insight: 8, might: 8, will: 8 };
  const dice = ATTRS.map(([k]) => attrs[k]).sort((a, b) => b - a).join(",");
  const profile = PROFILES.find(([, d]) => [...d].sort((a, b) => b - a).join(",") === dice);

  return (
    <div className="tw space-y-4">
      <div className="grid gap-4 md:grid-cols-[1fr_200px]">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome">
              <Input value={npc.name || ""} maxLength={100} onChange={(e) => set("name", e.target.value)} placeholder="Nome do NPC" />
            </Field>
            <Field label="Traços" hint="Palavras que descrevem o NPC (ex.: astuto, guardião, faminto).">
              <Input value={npc.traits || ""} maxLength={200} onChange={(e) => set("traits", e.target.value)} />
            </Field>
            <Field label="Espécie" hint="Trocar a espécie redefine as afinidades e imunidades grátis dela.">
              <NativeSelect
                value={npc.species || "Beast"}
                onChange={(v) => setNpc((p) => ({ ...p, species: v, ...speciesDefaults(v) }))}
              >
                {SPECIES.map((s) => (
                  <option key={s} value={s}>
                    {t(s)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Patente" hint={rankSummary(rank)}>
              <NativeSelect value={rank} onChange={(v) => set("rank", v)}>
                {RANKS.map(([id, label]) => (
                  <option key={id} value={id} title={rankSummary(id)}>
                    {t(label)}
                    {id === "elite" || id.startsWith("champion") ? ` · ${turnCount(id)} ${turnCount(id) === 1 ? "turno" : "turnos"}` : ""}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {!isCompanion && (
              <Field label="Nível" hint={isVehicle ? "Veículos sobem de 1 em 1." : "De 5 em 5, até 60."}>
                <Stepper
                  label="nível"
                  value={npc.lvl ?? 5}
                  step={isVehicle ? 1 : 5}
                  min={isVehicle ? 1 : 5}
                  max={60}
                  onChange={(v) => set("lvl", v)}
                />
              </Field>
            )}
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
          <SubCard icon={Crown} title="Vilão" className={cn(npc.villain && "border-amber-500/40 bg-amber-500/5")}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Tipo">
                <NativeSelect value={npc.villain || ""} onChange={(v) => set("villain", v)}>
                  <option value="">{t("None")}</option>
                  <option value="minor">{t("minor_villain")}</option>
                  <option value="major">{t("major_villain")}</option>
                  <option value="supreme">{t("supreme_villain")}</option>
                </NativeSelect>
              </Field>
              {phaseCount(npc) > 1 ? (
                <Field label="Fases" hint="Monte e troque no topo da página.">
                  <p className="m-0 flex h-9 items-center text-sm font-semibold">{phaseCount(npc)} fases montadas</p>
                </Field>
              ) : (
                <Field label="Fases" hint="Só a etiqueta. Para dar uma ficha a cada fase, use o topo da página.">
                  <Stepper label="fases" value={npc.phases || 0} min={0} max={10} onChange={(v) => set("phases", v)} />
                </Field>
              )}
              <Field label="Multiparte" hint="Links das outras partes vão bem nas notas.">
                <Input value={npc.multipart || ""} maxLength={200} onChange={(e) => set("multipart", e.target.value)} placeholder="Ex.: Braço esquerdo" />
              </Field>
            </div>
          </SubCard>
        </div>

        <Field label="Imagem" hint="Lembre de creditar o artista na descrição ou nas notas.">
          <ImagePicker preset="portrait" value={npc.imgurl || ""} onChange={(v) => set("imgurl", v || "")} />
        </Field>
      </div>

      <Field label="Descrição">
        <Textarea
          value={npc.description || ""}
          maxLength={5000}
          rows={4}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Aparência, comportamento, onde vive… (aceita **negrito** e *itálico*)"
        />
      </Field>

      <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
        <SubCard
          icon={Sparkles}
          title="Atributos"
          action={
            <span className={cn("rounded-md px-1.5 py-px text-[0.6875rem] font-semibold", profile ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-300")}>
              {profile ? t(profile[0]) : "Fora dos perfis"}
            </span>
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
                        attrs[key] === d ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      d{d}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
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

      {/* Ajustes de defesa */}
      <SubCard icon={ShieldHalf} title="Ajuste de defesas" className="space-y-0">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["defOverride", "def", "DEF"],
            ["mDefOverride", "mDef", "DEF M."],
          ].map(([flag, key, label]) => {
            const on = !!npc.extra?.[flag];
            return (
              <div key={key} className="flex items-end gap-3 rounded-lg border bg-card p-2.5">
                <Field label={on ? `${label}: valor fixo` : `${label}: bônus`} className="flex-1">
                  <Stepper label={label} value={npc.extra?.[key] || 0} min={-20} max={40} onChange={(v) => setExtra({ [key]: v })} />
                </Field>
                <label className="flex items-center gap-2 pb-2 text-xs text-muted-foreground">
                  <Switch checked={on} onCheckedChange={(v) => setExtra({ [flag]: v, [key]: v ? npc.extra?.[key] || 0 : undefined })} />
                  Valor fixo
                </label>
              </div>
            );
          })}
        </div>
      </SubCard>
    </div>
  );
}
