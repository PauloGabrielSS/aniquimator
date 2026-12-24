import React, { useState } from "react";
import { removeAt } from "@/lib/undoRemove";
import { BookOpen, Plus, Sparkles, Sword, Swords, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../../types";
import { useTranslate } from "../../../translation/translate";
import { calcDamage, calcMagic, calcPrecision } from "../../../libs/npcs";
import { baseWeapons } from "../../../libs/equip";
import CompendiumHandler from "../CompendiumHandler";
import { Field, NativeSelect, Stepper } from "./NpcBasicsForm";

const ATTRS = [
  ["dexterity", "DES"],
  ["insight", "AST"],
  ["might", "VIG"],
  ["will", "VON"],
];
const DAMAGE = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];

/* ---------- Estrutura comum das listas ---------- */

function useList(setNpc, key) {
  const update = (i, patch) =>
    setNpc((p) => {
      const list = [...(p[key] || [])];
      list[i] = { ...list[i], ...patch };
      return { ...p, [key]: list };
    });
  const add = (item) => setNpc((p) => ({ ...p, [key]: [...(p[key] || []), item] }));
  const remove = (i, name) => removeAt(setNpc, [key], i, name);
  const move = (i, dir) =>
    setNpc((p) => {
      const list = [...(p[key] || [])];
      const j = i + dir;
      if (j < 0 || j >= list.length) return p;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...p, [key]: list };
    });
  return { update, add, remove, move };
}

export function ListShell({ icon: Icon, title, count, onAdd, addLabel = "Adicionar", onCompendium, empty, children }) {
  return (
    <div className="tw space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {Icon && <Icon className="size-4 text-primary" />}
        <p className="text-sm font-semibold">{title}</p>
        <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">{count}</span>
        <span className="ml-auto flex gap-1.5">
          {onCompendium && (
            <Button type="button" size="sm" variant="ghost" onClick={onCompendium}>
              <BookOpen /> Compêndio
            </Button>
          )}
          <Button type="button" size="sm" variant="outline" onClick={onAdd}>
            <Plus /> {addLabel}
          </Button>
        </span>
      </div>
      {count === 0 ? (
        <button
          type="button"
          onClick={onAdd}
          className="w-full rounded-xl border border-dashed px-3 py-5 text-center text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-muted/40 hover:text-foreground"
        >
          {empty}
        </button>
      ) : (
        <div className="space-y-2.5">{children}</div>
      )}
    </div>
  );
}

function ItemCard({ children, onRemove, onUp, onDown, accent, preview }) {
  return (
    <div className={cn("relative rounded-xl border bg-background/60 p-3", accent)}>
      <div className="absolute right-2 top-2 flex items-center gap-0.5">
        {onUp && (
          <button type="button" onClick={onUp} className="rounded px-1 text-xs text-muted-foreground hover:text-foreground" aria-label="Subir">
            ↑
          </button>
        )}
        {onDown && (
          <button type="button" onClick={onDown} className="rounded px-1 text-xs text-muted-foreground hover:text-foreground" aria-label="Descer">
            ↓
          </button>
        )}
        <button type="button" onClick={onRemove} className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Remover" title="Remover">
          <Trash2 className="size-3.5" />
        </button>
      </div>
      {preview && <div className="mb-2.5 mr-20 flex flex-wrap items-center gap-1.5 text-xs">{preview}</div>}
      {children}
    </div>
  );
}

const Chip = ({ children, className }) => (
  <span className={cn("inline-flex items-center gap-1 rounded-md border bg-card px-1.5 py-0.5 font-medium tabular-nums", className)}>{children}</span>
);

function AttrPair({ a1, a2, onChange }) {
  return (
    <div className="flex items-center gap-1.5">
      <NativeSelect value={a1} onChange={(v) => onChange({ attr1: v })} aria-label="Atributo 1" className="w-auto">
        {ATTRS.map(([k, s]) => (
          <option key={k} value={k}>
            {s}
          </option>
        ))}
      </NativeSelect>
      <span className="text-muted-foreground">+</span>
      <NativeSelect value={a2} onChange={(v) => onChange({ attr2: v })} aria-label="Atributo 2" className="w-auto">
        {ATTRS.map(([k, s]) => (
          <option key={k} value={k}>
            {s}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}

function DamageSelect({ value, onChange, allowNone, t }) {
  return (
    <NativeSelect value={value} onChange={onChange} aria-label="Tipo de dano">
      {DAMAGE.map((d) => (
        <option key={d} value={d}>
          {t(d)}
        </option>
      ))}
      {allowNone && <option value="nodmg">Sem dano</option>}
    </NativeSelect>
  );
}

const short = (k) => ATTRS.find(([a]) => a === k)?.[1] || "?";
const safe = (fn) => {
  try {
    return fn();
  } catch {
    return "?";
  }
};

/* ---------- Ataques básicos ---------- */

export function NpcAttacksForm({ npc, setNpc }) {
  const { t } = useTranslate();
  const { update, add, remove, move } = useList(setNpc, "attacks");
  const [compendium, setCompendium] = useState(false);
  const list = npc.attacks || [];
  return (
    <>
      <ListShell
        icon={Sword}
        title="Ataques básicos"
        count={list.length}
        addLabel="Ataque"
        onCompendium={() => setCompendium(true)}
        onAdd={() => add({ itemType: "basic", name: "", range: "melee", attr1: "dexterity", attr2: "dexterity", type: "physical", special: [] })}
        empty="Nenhum ataque. Clique para criar o primeiro."
      >
        {list.map((a, i) => {
          const prec = safe(() => calcPrecision(a, npc));
          const dmg = safe(() => calcDamage(a, npc));
          return (
            <ItemCard
              key={i}
              onRemove={() => remove(i, list[i]?.name)}
              onUp={i > 0 ? () => move(i, -1) : null}
              onDown={i < list.length - 1 ? () => move(i, 1) : null}
              preview={
                <>
                  <Chip>
                    {a.range === "distance" ? "🏹 À distância" : "⚔️ Corpo a corpo"}
                  </Chip>
                  <Chip>
                    【{short(a.attr1)} + {short(a.attr2)}】{prec > 0 ? ` +${prec}` : ""}
                  </Chip>
                  {a.type !== "nodmg" && (
                    <Chip>
                      <TypeIcon type={a.type} /> RA + {dmg} {t(a.type)}
                    </Chip>
                  )}
                </>
              }
            >
              <div className="grid gap-2.5 sm:grid-cols-[1fr_auto]">
                <Field label="Nome">
                  <Input value={a.name || ""} onChange={(e) => update(i, { name: e.target.value })} placeholder="Ex.: Garras afiadas" />
                </Field>
                <Field label="Alcance">
                  <div className="flex h-9 rounded-md border p-0.5">
                    {[
                      ["melee", "Corpo a corpo"],
                      ["distance", "À distância"],
                    ].map(([v, l]) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => update(i, { range: v })}
                        className={cn("rounded px-2 text-xs font-medium", a.range === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </Field>
              </div>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Teste de precisão">
                  <AttrPair a1={a.attr1} a2={a.attr2} onChange={(p) => update(i, p)} />
                </Field>
                <Field label="Dano">
                  <DamageSelect value={a.type} allowNone t={t} onChange={(v) => update(i, { type: v })} />
                </Field>
                <Field label="Bônus de precisão">
                  <Stepper label="precisão" value={a.flathit || 0} min={-10} max={20} onChange={(v) => update(i, { flathit: v })} />
                </Field>
                <Field label="Bônus de dano">
                  <Stepper label="dano" value={a.flatdmg || 0} min={-20} max={40} onChange={(v) => update(i, { flatdmg: v })} />
                </Field>
              </div>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[1fr_auto]">
                <Field label="Efeito especial" hint="Cada efeito especial custa 1 ponto de habilidade.">
                  <Input
                    value={a.special?.[0] || ""}
                    onChange={(e) => update(i, { special: e.target.value ? [e.target.value] : [] })}
                    placeholder="Ex.: o alvo fica lento."
                  />
                </Field>
                <label className="flex items-center gap-2 self-end pb-2 text-xs text-muted-foreground">
                  <Switch checked={!!a.extraDamage} onCheckedChange={(v) => update(i, { extraDamage: v })} />
                  Dano extra
                </label>
              </div>
            </ItemCard>
          );
        })}
      </ListShell>
      <CompendiumHandler npc={npc} setNpc={setNpc} typeName="basic" open={compendium} onClose={() => setCompendium(false)} />
    </>
  );
}

/* ---------- Ataques com arma ---------- */

/** Ataques que usam uma arma do livro: precisão e dano vêm dela. */
export function NpcWeaponAttacksForm({ npc, setNpc }) {
  const { t } = useTranslate();
  const { update, add, remove, move } = useList(setNpc, "weaponattacks");
  const list = npc.weaponattacks || [];
  return (
    <ListShell
      icon={Swords}
      title="Ataques com arma"
      count={list.length}
      addLabel="Ataque com arma"
      onAdd={() => add({ name: "", weapon: baseWeapons[0], type: baseWeapons[0].type, special: [] })}
      empty="Nenhum ataque com arma. Clique para escolher a primeira."
    >
      {list.map((a, i) => {
        const w = a.weapon || baseWeapons[0];
        const type = a.type || w.type;
        const prec = safe(() => calcPrecision(a, npc));
        return (
          <ItemCard
            key={i}
            onRemove={() => remove(i, list[i]?.name)}
            onUp={i > 0 ? () => move(i, -1) : null}
            onDown={i < list.length - 1 ? () => move(i, 1) : null}
            preview={
              <>
                <Chip>{w.range === "distance" ? "🏹 À distância" : "⚔️ Corpo a corpo"}</Chip>
                <Chip>
                  【{short(w.att1)} + {short(w.att2)}】{prec > 0 ? ` +${prec}` : ""}
                </Chip>
                {type !== "nodmg" && (
                  <Chip>
                    <TypeIcon type={type} /> RA + {safe(() => calcDamage(a, npc))} {t(type)}
                  </Chip>
                )}
                {w.martial && <Chip>Marcial</Chip>}
              </>
            }
          >
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Field label="Nome">
                <Input value={a.name || ""} onChange={(e) => update(i, { name: e.target.value })} placeholder={w.name} />
              </Field>
              <Field label="Arma">
                <NativeSelect
                  value={w.name}
                  onChange={(name) => {
                    const weapon = baseWeapons.find((x) => x.name === name);
                    // O tipo acompanha a arma, a menos que tenha sido trocado à mão.
                    if (weapon) update(i, { weapon, ...(type === w.type && { type: weapon.type }) });
                  }}
                >
                  {!baseWeapons.some((x) => x.name === w.name) && <option value={w.name}>{w.name}</option>}
                  {[...new Set(baseWeapons.map((x) => x.category))].map((c) => (
                    <optgroup key={c} label={t(c)}>
                      {baseWeapons.filter((x) => x.category === c).map((x) => (
                        <option key={x.name} value={x.name}>
                          {x.name} ({short(x.att1)} + {short(x.att2)}{x.prec > 0 ? ` +${x.prec}` : ""}, RA + {x.damage})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
              <Field label="Dano">
                <DamageSelect value={type} allowNone t={t} onChange={(v) => update(i, { type: v })} />
              </Field>
              <Field label="Bônus de precisão">
                <Stepper label="precisão" value={Number(a.flathit) || 0} min={-10} max={20} onChange={(v) => update(i, { flathit: v })} />
              </Field>
              <Field label="Bônus de dano">
                <Stepper label="dano" value={Number(a.flatdmg) || 0} min={-20} max={40} onChange={(v) => update(i, { flatdmg: v })} />
              </Field>
            </div>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[1fr_auto]">
              <Field label="Efeito especial" hint="Cada efeito especial custa 1 ponto de habilidade.">
                <Textarea rows={2} value={a.special?.[0] || ""} onChange={(e) => update(i, { special: e.target.value ? [e.target.value] : [] })} placeholder="Ex.: o alvo fica lento." />
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-xs text-muted-foreground">
                <Switch checked={!!a.extraDamage} onCheckedChange={(v) => update(i, { extraDamage: v })} />
                Dano extra
              </label>
            </div>
          </ItemCard>
        );
      })}
    </ListShell>
  );
}

/* ---------- Magias ---------- */

export function NpcSpellsForm({ npc, setNpc }) {
  const { t } = useTranslate();
  const { update, add, remove, move } = useList(setNpc, "spells");
  const [compendium, setCompendium] = useState(false);
  const list = npc.spells || [];
  const magic = safe(() => calcMagic(npc));
  return (
    <>
      <ListShell
        icon={Wand2}
        title="Magias"
        count={list.length}
        addLabel="Magia"
        onCompendium={() => setCompendium(true)}
        onAdd={() => add({ itemType: "spell", name: "", range: "melee", attr1: "insight", attr2: "will", type: "", damagetype: "physical", special: [] })}
        empty="Nenhuma magia. Clique para criar a primeira."
      >
        {list.map((s, i) => {
          const off = s.type === "offensive";
          return (
            <ItemCard
              key={i}
              accent={off ? "border-red-500/40" : undefined}
              onRemove={() => remove(i, list[i]?.name)}
              onUp={i > 0 ? () => move(i, -1) : null}
              onDown={i < list.length - 1 ? () => move(i, 1) : null}
              preview={
                <>
                  {off && <Chip className="border-red-500/40 text-red-700 dark:text-red-400">⚡ Ofensiva</Chip>}
                  <Chip>{s.mp || 0} PM{s.maxTargets ? ` × até ${s.maxTargets}` : ""}</Chip>
                  {off && (
                    <Chip>
                      【{short(s.attr1)} + {short(s.attr2)}】{magic > 0 ? ` +${magic}` : ""}
                    </Chip>
                  )}
                  {off && s.damagetype !== "nodmg" && (
                    <Chip>
                      {s.damage != null && s.damage !== "" && <>RA + {s.damage} </>}
                      <TypeIcon type={s.damagetype} /> {t(s.damagetype)}
                    </Chip>
                  )}
                </>
              }
            >
              <div className="grid gap-2.5 sm:grid-cols-[1fr_auto]">
                <Field label="Nome">
                  <Input value={s.name || ""} onChange={(e) => update(i, { name: e.target.value })} placeholder="Ex.: Labareda" />
                </Field>
                <label className="flex items-center gap-2 self-end pb-2 text-xs text-muted-foreground">
                  <Switch checked={off} onCheckedChange={(v) => update(i, { type: v ? "offensive" : "" })} />
                  Ofensiva (teste de magia)
                </label>
              </div>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Custo em PM">
                  <Stepper label="PM" value={Number(s.mp) || 0} min={0} max={200} step={5} onChange={(v) => update(i, { mp: v })} />
                </Field>
                <Field label="Máx. de alvos" hint="Vazio = alvo único.">
                  <Stepper label="alvos" value={Number(s.maxTargets) || 0} min={0} max={10} onChange={(v) => update(i, { maxTargets: v || null })} />
                </Field>
                <Field label="Alvo">
                  <Input list="npc-spell-targets" value={s.target || ""} onChange={(e) => update(i, { target: e.target.value })} placeholder="Uma criatura" />
                </Field>
                <Field label="Duração">
                  <Input list="npc-spell-durations" value={s.duration || ""} onChange={(e) => update(i, { duration: e.target.value })} placeholder="Instantânea" />
                </Field>
              </div>
              {off && (
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                  <Field label="Teste de magia">
                    <AttrPair a1={s.attr1} a2={s.attr2} onChange={(p) => update(i, p)} />
                  </Field>
                  <Field label="Tipo de dano">
                    <DamageSelect value={s.damagetype || "physical"} allowNone t={t} onChange={(v) => update(i, { damagetype: v })} />
                  </Field>
                  {s.damagetype !== "nodmg" && (
                    <Field label="Dano" hint="【RA + N】. Desligado, o combate procura o dano no texto do efeito." className="sm:col-span-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Switch checked={s.damage != null && s.damage !== ""} onCheckedChange={(v) => update(i, { damage: v ? 15 : null })} aria-label="Dano fixo" />
                        {s.damage != null && s.damage !== "" ? (
                          <>
                            <span className="text-sm font-semibold">【RA +</span>
                            <Stepper label="dano além do RA" value={Number(s.damage) || 0} min={0} max={99} step={5} onChange={(v) => update(i, { damage: v })} />
                            <span className="text-sm font-semibold">】</span>
                          </>
                        ) : (
                          <span className="text-xs text-muted-foreground">Sem dano fixo</span>
                        )}
                      </div>
                    </Field>
                  )}
                </div>
              )}
              <Field label="Efeito" className="mt-2.5">
                <Textarea rows={2} value={s.effect || ""} onChange={(e) => update(i, { effect: e.target.value })} placeholder="O que a magia faz." />
              </Field>
            </ItemCard>
          );
        })}
      </ListShell>
      {/* Sugestões: dá para escolher ou escrever outra coisa. */}
      <datalist id="npc-spell-targets">{["Você", "Uma criatura", "Até duas criaturas", "Até três criaturas", "Até quatro criaturas", "Até cinco criaturas", "Uma arma equipada", "Especial"].map((x) => <option key={x} value={x} />)}</datalist>
      <datalist id="npc-spell-durations">{["Cena", "Instantânea", "Especial"].map((x) => <option key={x} value={x} />)}</datalist>
      <CompendiumHandler npc={npc} setNpc={setNpc} typeName="spell" open={compendium} onClose={() => setCompendium(false)} />
    </>
  );
}

/* ---------- Listas de nome + efeito (ações, regras, equipamento raro, notas) ---------- */

/** Custo em pontos de habilidade (PH). Sem valor salvo, vale 1. */
function SpCost({ value, onChange, name }) {
  return (
    <label className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border bg-background pl-2.5 text-xs font-semibold text-muted-foreground" title="Custo em pontos de habilidade (aceita meio ponto: 0,5)">
      Custo
      <input
        type="number"
        step="0.5"
        inputMode="decimal"
        value={value ?? 1}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        onBlur={(e) => e.target.value === "" && onChange(1)}
        aria-label={`Custo em PH${name ? ` de ${name}` : ""}`}
        className="h-full w-12 bg-transparent text-center text-sm tabular-nums text-foreground outline-none"
      />
      <span className="pr-2.5">PH</span>
    </label>
  );
}

export function NpcTextListForm({ npc, setNpc, cost, field, title, icon = Sparkles, addLabel, empty, hint, namePlaceholder }) {
  const { update, add, remove, move } = useList(setNpc, field);
  const list = npc[field] || [];
  return (
    <ListShell icon={icon} title={title} count={list.length} addLabel={addLabel} onAdd={() => add({ name: "", effect: "", ...(cost && { spCost: 1 }) })} empty={empty}>
      {hint && <p className="-mt-1 text-[0.6875rem] text-muted-foreground">{hint}</p>}
      {list.map((it, i) => (
        <ItemCard key={i} onRemove={() => remove(i, list[i]?.name)} onUp={i > 0 ? () => move(i, -1) : null} onDown={i < list.length - 1 ? () => move(i, 1) : null}>
          <div className="mr-20 space-y-2">
            <div className="flex flex-wrap gap-2">
              <Input value={it.name || ""} onChange={(e) => update(i, { name: e.target.value })} placeholder={namePlaceholder} className="min-w-36 flex-1 basis-36 font-semibold" />
              {cost && <SpCost value={it.spCost} name={it.name} onChange={(v) => update(i, { spCost: v })} />}
            </div>
            <Textarea rows={2} value={it.effect || ""} onChange={(e) => update(i, { effect: e.target.value })} placeholder="Efeito / descrição" />
          </div>
        </ItemCard>
      ))}
    </ListShell>
  );
}

