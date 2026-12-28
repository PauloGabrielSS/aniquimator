import { npcDefenses, rankSummary } from "../../libs/combat";
import React, { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Check, Crown, LoaderCircle, Sparkles, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import ImagePicker from "@/components/shell/ImagePicker";
import { TypeIcon } from "../types";
import { useTranslate } from "../../translation/translate";
import { COMPANION_SPECIES } from "../../libs/companion";
import { SPECIES_INFO } from "../../libs/npcSpecies";
import { calcAvailableSkills, calcHP, calcInit, calcMP } from "../../libs/npcs";
import { typeLabel } from "@/libs/damageTypes";

/* ---------- Regras usadas na criação (as mesmas do editor e do Livro Básico) ---------- */

const SPECIES = [
  { id: "Beast", label: "Beast", note: "Animais e feras. Sem afinidades grátis." },
  { id: "Construct", label: "Construct", desc: "**Constructs** are Immune to **poison** damage and Resistant to **earth** damage, and immune to **poisoned**." },
  { id: "Demon", label: "Demon", desc: "**Demons** are Resistant to two damage types of your choice.", pick: { kind: "rs", count: 2 } },
  { id: "Elemental", label: "Elemental", desc: "**Elementals** are Immune to **poison** damage, Immune to a second damage type of your choice, and immune to **poisoned**.", pick: { kind: "im", count: 1 } },
  { id: "Monster", label: "Monster", note: "Criaturas estranhas e aberrações. Sem afinidades grátis." },
  { id: "Plant", label: "Plant", desc: "**Plants** are Vulnerable to (choose one: **air**, **bolt**, **fire**, **ice**) damage.", pick: { kind: "vu", count: 1, only: ["wind", "bolt", "fire", "ice"] } },
  { id: "Undead", label: "Undead", desc: "**Undead** are Immune to **dark** and **poison** damage, and Vulnerable to **light** damage." },
  { id: "Humanoid", label: "Humanoid", note: "Pessoas e povos. Sem afinidades grátis." },
  { id: "Variant Humanoid", label: "Variant Humanoid", note: "Humanoide com um traço incomum. Sem afinidades grátis." },
];

/** Afinidades que já vêm com a espécie. */
const SPECIES_AFFINITIES = {
  Construct: { poison: "im", earth: "rs" },
  Elemental: { poison: "im" },
  Undead: { dark: "im", poison: "im", light: "vu" },
};

const DAMAGE = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];

// Perfis de dados de atributo dos PNJs (Livro Básico, criação de PNJs).
const PROFILES = [
  { id: "eq", name: "Equilibrado", dice: [8, 8, 8, 8] },
  { id: "sp", name: "Especializado", dice: [10, 8, 8, 6] },
  { id: "fo", name: "Focado", dice: [10, 10, 6, 6] },
  { id: "ex", name: "Extremo", dice: [12, 8, 6, 6] },
];

const ATTRS = [
  { key: "dexterity", short: "DES", name: "Destreza" },
  { key: "insight", short: "AST", name: "Astúcia" },
  { key: "might", short: "VIG", name: "Vigor" },
  { key: "will", short: "VON", name: "Vontade" },
];

const RANKS = [
  { id: "soldier", label: "Soldier", hint: "Inimigo comum" },
  { id: "elite", label: "Elite", hint: "Vale por dois" },
  { id: "champion1", label: "Champion(1)", hint: "Chefe" },
  { id: "champion2", label: "Champion(2)", hint: "Chefe" },
  { id: "champion3", label: "Champion(3)", hint: "Chefe" },
  { id: "champion4", label: "Champion(4)", hint: "Chefe" },
  { id: "champion5", label: "Champion(5)", hint: "Chefe" },
  { id: "champion6", label: "Champion(6)", hint: "Chefe" },
  { id: "companion", label: "Companion", hint: "Companheiro Fiel do Andarilho" },
];

const VILLAINS = [
  { id: "", label: "None" },
  { id: "minor", label: "minor_villain" },
  { id: "major", label: "major_villain" },
  { id: "supreme", label: "supreme_villain" },
];

const LEVELS = Array.from({ length: 12 }, (_, i) => (i + 1) * 5);

function Section({ n, title, hint, children }) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-baseline gap-2">
        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-[0.6875rem] font-bold text-primary-foreground">{n}</span>
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

function Chip({ on, onClick, children, className, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={on}
      className={cn(
        "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
        on ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/40" : "text-muted-foreground hover:bg-muted hover:text-foreground",
        className
      )}
    >
      {children}
    </button>
  );
}

/**
 * Criação guiada de PNJ: espécie, nível, patente, atributos e afinidades, com prévia dos números.
 * `companion` ({ level, pcLevel }): cria o Companheiro Fiel, com a patente e o nível já definidos.
 */
export default function NpcCreateDialog({ open, onOpenChange, onCreate, companion }) {
  const { t } = useTranslate();
  const [name, setName] = useState("");
  const [imgurl, setImgurl] = useState("");
  const firstSpecies = companion ? "Beast" : "Humanoid";
  const [species, setSpecies] = useState(firstSpecies);
  const [picks, setPicks] = useState([]); // escolhas da espécie (Demônio, Elemental, Planta)
  const [lvl, setLvl] = useState(5);
  const [rank, setRank] = useState(companion ? "companion" : "soldier");
  const [villain, setVillain] = useState("");
  const [profile, setProfile] = useState("eq");
  const [dice, setDice] = useState({ dexterity: 8, insight: 8, might: 8, will: 8 });
  const [busy, setBusy] = useState(false);

  const sp = SPECIES.find((s) => s.id === species);

  const reset = () => {
    setName("");
    setImgurl("");
    setSpecies(firstSpecies);
    setPicks([]);
    setLvl(5);
    setRank(companion ? "companion" : "soldier");
    setVillain("");
    setProfile("eq");
    setDice({ dexterity: 8, insight: 8, might: 8, will: 8 });
  };

  const chooseSpecies = (id) => {
    setSpecies(id);
    setPicks([]);
  };

  const chooseProfile = (id) => {
    const p = PROFILES.find((x) => x.id === id);
    setProfile(id);
    setDice(Object.fromEntries(ATTRS.map((a, i) => [a.key, p.dice[i]])));
  };

  // Trocar o dado de um atributo: quem tinha esse dado fica com o antigo (o perfil não muda).
  const setDie = (key, size) => {
    setDice((cur) => {
      if (cur[key] === size) return cur;
      const other = ATTRS.find((a) => a.key !== key && cur[a.key] === size);
      return other ? { ...cur, [key]: size, [other.key]: cur[key] } : cur;
    });
  };

  const togglePick = (type) => {
    if (!sp?.pick) return;
    setPicks((cur) =>
      cur.includes(type) ? cur.filter((x) => x !== type) : [...cur, type].slice(-sp.pick.count)
    );
  };

  const affinities = useMemo(() => {
    const a = { ...(SPECIES_AFFINITIES[species] || {}) };
    if (sp?.pick) picks.forEach((type) => (a[type] = sp.pick.kind));
    return a;
  }, [species, picks, sp]);

  const npc = useMemo(
    () => ({
      name: name.trim() || (companion ? "Companheiro" : "Novo NPC"),
      species,
      lvl,
      rank,
      villain,
      ...(rank === "companion" && { companionlvl: companion?.level || 1, companionpclvl: companion?.pcLevel || 5 }),
      imgurl,
      attributes: dice,
      attacks: [],
      extra: {},
      affinities,
    }),
    [name, species, lvl, rank, villain, imgurl, dice, affinities, companion?.level, companion?.pcLevel]
  );

  const stats = useMemo(() => {
    const safe = (fn) => {
      try {
        return fn(npc);
      } catch {
        return "—";
      }
    };
    return {
      hp: safe(calcHP),
      mp: safe(calcMP),
      init: safe(calcInit),
      // Defesa de verdade: o dado de DES/AST mais os bônus (a mesma conta do combate).
      def: safe((n) => npcDefenses(n).def),
      mdef: safe((n) => npcDefenses(n).mdef),
      skills: safe(calcAvailableSkills),
    };
  }, [npc]);

  const pickMissing = sp?.pick && picks.length < sp.pick.count;
  const profileDice = PROFILES.find((p) => p.id === profile).dice;
  const dieChoices = [...new Set(profileDice)].sort((a, b) => b - a);

  const create = async () => {
    setBusy(true);
    try {
      await onCreate({ ...npc, name: name.trim() || (companion ? "Companheiro" : "Novo NPC") });
      reset();
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{companion ? "Novo companheiro" : "Novo NPC"}</DialogTitle>
          <DialogDescription>
            Monte a base do NPC seguindo as regras de criação do Livro Básico. Ataques, magias e habilidades você adiciona depois, no editor.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 md:grid-cols-[1fr_220px]">
          <div className="space-y-6">
            <Section n={1} title="Identidade">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <div className="space-y-1.5">
                  <Label htmlFor="npc-name">Nome</Label>
                  <Input id="npc-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Lobo das Cinzas" autoFocus />
                </div>
              </div>
              <ImagePicker preset="portrait" compact value={imgurl} onChange={(v) => setImgurl(v || "")} />
            </Section>

            <Section n={2} title="Espécie" hint="define afinidades grátis">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {SPECIES.filter((s) => !companion || COMPANION_SPECIES.includes(s.id)).map((s) => (
                  <Chip key={s.id} on={species === s.id} onClick={() => chooseSpecies(s.id)} className="flex items-center gap-1.5 text-left">
                    {React.createElement(SPECIES_INFO.find((x) => x.id === s.id)?.icon || "span", { className: "size-3.5 shrink-0" })}
                    {t(s.label)}
                  </Chip>
                ))}
              </div>
              <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground [&_strong]:text-foreground">
                {sp?.desc ? <ReactMarkdown>{t(sp.desc)}</ReactMarkdown> : <p>{sp?.note}</p>}
              </div>
              {sp?.pick && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium">
                    {sp.pick.kind === "rs" ? "Escolha 2 resistências" : sp.pick.kind === "im" ? "Escolha a imunidade extra" : "Escolha a vulnerabilidade"}
                    <span className="ml-1 font-normal text-muted-foreground">
                      ({picks.length}/{sp.pick.count})
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(sp.pick.only || DAMAGE.filter((d) => !(SPECIES_AFFINITIES[species] || {})[d])).map((type) => (
                      <Chip key={type} on={picks.includes(type)} onClick={() => togglePick(type)} className="flex items-center gap-1.5">
                        <TypeIcon type={type} />
                        {typeLabel(t, type)}
                      </Chip>
                    ))}
                  </div>
                </div>
              )}
            </Section>

            {!companion && <Section n={3} title="Nível e patente">
              <div className="flex flex-wrap gap-1.5">
                {LEVELS.map((l) => (
                  <Chip key={l} on={lvl === l} onClick={() => setLvl(l)} className="min-w-10 tabular-nums">
                    {l}
                  </Chip>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {RANKS.map((r) => (
                  <Chip key={r.id} on={rank === r.id} onClick={() => (setRank(r.id), r.id === "companion" && setLvl(5))} className="text-left" title={`${r.hint}: ${rankSummary(r.id)}`}>
                    {t(r.label)}
                  </Chip>
                ))}
              </div>
              <p className="text-[0.6875rem] font-medium text-foreground/80">{rankSummary(rank)}</p>
              <p className="text-[0.6875rem] text-muted-foreground">
                Campeão (N): use o número de personagens jogadores que ele enfrenta. O companheiro do Andarilho é sempre de nível 5. Veículos ficam no editor.
              </p>
              {(
                <div className="space-y-1.5">
                  <p className="flex items-center gap-1 text-xs font-medium">
                    <Crown className="size-3.5 text-amber-500" /> Vilão
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {VILLAINS.map((v) => (
                      <Chip key={v.id || "none"} on={villain === v.id} onClick={() => setVillain(v.id)}>
                        {t(v.label)}
                      </Chip>
                    ))}
                  </div>
                </div>
              )}
            </Section>}

            <Section n={companion ? 3 : 4} title="Atributos" hint="escolha um perfil e distribua os dados">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {PROFILES.map((p) => (
                  <Chip key={p.id} on={profile === p.id} onClick={() => chooseProfile(p.id)} className="text-left">
                    <span className="block">{p.name}</span>
                    <span className="block text-[0.625rem] font-normal tabular-nums opacity-80">{p.dice.map((d) => `d${d}`).join(" ")}</span>
                  </Chip>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ATTRS.map((a) => (
                  <div key={a.key} className="rounded-xl border p-2 text-center">
                    <div className="text-[0.6875rem] font-semibold text-muted-foreground" title={a.name}>
                      {a.short}
                    </div>
                    <div className="text-xl font-bold tabular-nums">d{dice[a.key]}</div>
                    {dieChoices.length > 1 && (
                      <div className="mt-1 flex justify-center gap-1">
                        {dieChoices.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setDie(a.key, d)}
                            className={cn(
                              "rounded px-1.5 text-[0.625rem] font-semibold tabular-nums",
                              dice[a.key] === d ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
                            )}
                          >
                            d{d}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-[0.6875rem] text-muted-foreground">Ao trocar o dado de um atributo, ele troca de lugar com o atributo que tinha esse dado.</p>
            </Section>
          </div>

          {/* Prévia */}
          <aside className="space-y-3 md:sticky md:top-0 md:self-start">
            <div className="overflow-hidden rounded-2xl border bg-card">
              {imgurl ? (
                <img src={imgurl} alt="" className="aspect-[5/6] w-full object-cover" />
              ) : (
                <div className="grid aspect-[5/6] place-items-center bg-muted text-muted-foreground">
                  <Swords className="size-8 opacity-40" />
                </div>
              )}
              <div className="space-y-0.5 p-3">
                <p className="truncate font-semibold">{name.trim() || (companion ? "Companheiro" : "Novo NPC")}</p>
                <p className="truncate text-xs text-muted-foreground">
                  Nv. {lvl} · {t(sp?.label || species)} · {t(RANKS.find((r) => r.id === rank)?.label || rank)}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-center">
              {[
                ["PV", stats.hp, "text-rose-700 dark:text-rose-400"],
                ["PM", stats.mp, "text-sky-700 dark:text-sky-400"],
                ["DEF", stats.def, ""],
                ["DEF M.", stats.mdef, ""],
                ["INIC", stats.init, ""],
                ["Habilid.", stats.skills, "text-primary"],
              ].map(([k, v, c]) => (
                <div key={k} className="rounded-lg border px-2 py-1.5">
                  <div className="text-[0.625rem] font-semibold text-muted-foreground">{k}</div>
                  <div className={cn("text-base font-bold tabular-nums", c)}>{v}</div>
                </div>
              ))}
            </div>
            {Object.keys(affinities).length > 0 && (
              <div className="flex flex-wrap gap-1">
                {Object.entries(affinities).map(([type, v]) => (
                  <span key={type} className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.6875rem]" title={typeLabel(t, type)}>
                    <TypeIcon type={type} />
                    {v === "im" ? "Imune" : v === "rs" ? "Resiste" : v === "vu" ? "Vulnerável" : "Absorve"}
                  </span>
                ))}
              </div>
            )}
            <p className="text-[0.6875rem] text-muted-foreground">
              <Sparkles className="mr-1 inline size-3" />
              "Habilid." são os pontos de habilidade para gastar no editor (ataques especiais, magias, defesas extras…).
            </p>
          </aside>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={create} disabled={busy || pickMissing} title={pickMissing ? "Complete as escolhas da espécie" : undefined}>
            {busy ? <LoaderCircle className="animate-spin" /> : <Check />} {companion ? "Criar e escolher" : "Criar NPC"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
