import React, { useState } from "react";
import { Dices, Flame, Minus, Plus, RotateCcw, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiquidButton } from "@/components/ui/liquid-button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { derivePlayer } from "../../../libs/playerDerived";
import { addSelfEffect } from "../../../libs/selfEffects";
import { ZERO_CONDITIONS, ZERO_EFFECTS, ZERO_SECTIONS, ZERO_TRIGGERS, ZERO_TYPES, randomZeroName, zeroGamble } from "../../../libs/zeroPowers";
import { Choice, Labeled } from "./PlayerMagicForms";

const selectCls = "h-9 w-full min-w-0 rounded-md border bg-background px-2 text-sm outline-none focus:border-primary";
const trig = (z) => ZERO_TRIGGERS.find((x) => x.key === z?.trigger);
const eff = (z) => ZERO_EFFECTS.find((x) => x.key === z?.effect);

/** Configuração do Poder Zero (aba Informações). */
export function EditZeroPower({ player, setPlayer, isEditMode }) {
  const z = player.zeroPower;
  if (!isEditMode && !z) return null;
  const set = (patch) => setPlayer((p) => ({ ...p, zeroPower: { clock: 0, ...(p.zeroPower || {}), ...patch } }));
  const T = trig(z);
  const E = eff(z);
  const toggle = (key, v, max) => {
    const l = z[key] || [];
    set({ [key]: l.includes(v) ? l.filter((x) => x !== v) : [...l, v].slice(-max) });
  };
  return (
    <div className="tw mb-3">
      <SectionCard
        icon={Flame}
        title="Poder Zero"
        subtitle="Regra opcional · Atlas: Alta Fantasia, p. 124"
        action={isEditMode && (z ? (
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={() => setPlayer((p) => ({ ...p, zeroPower: null }))}><Trash2 /> Remover</Button>
        ) : (
          <Button size="sm" onClick={() => set({ name: "", trigger: "", effect: "" })}><Plus /> Criar</Button>
        ))}
      >
        {!z ? (
          <p className="text-sm text-muted-foreground">Uma força que desperta quando o personagem está encurralado: um estopim enche o relógio, e o relógio cheio libera o efeito. Use só se o grupo combinou.</p>
        ) : (
          <fieldset disabled={!isEditMode} className="space-y-4">
            <Labeled label="Nome do poder">
              <div className="flex gap-2 sm:max-w-md">
                <Input value={z.name || ""} maxLength={60} placeholder="ex.: Lâmina do Último Amanhecer" onChange={(e) => set({ name: e.target.value })} />
                {isEditMode && <Button variant="outline" size="icon" aria-label="Sortear nome" onClick={() => set({ name: randomZeroName() })}><Dices /></Button>}
              </div>
            </Labeled>
            <div className="grid gap-4 lg:grid-cols-2">
              <Labeled label="Estopim" hint="único no grupo">
                <select aria-label="Estopim zero" className={selectCls} value={z.trigger || ""} onChange={(e) => set({ trigger: e.target.value })}>
                  <option value="">Escolha…</option>
                  {ZERO_TRIGGERS.map((x) => <option key={x.key} value={x.key}>{x.name}</option>)}
                </select>
                {T && <p className="text-sm">{T.text}</p>}
                {T?.note && <Input value={z.loved || ""} maxLength={60} placeholder="Quem você ama" onChange={(e) => set({ loved: e.target.value })} />}
              </Labeled>
              <Labeled label="Efeito" hint="único no grupo">
                <select aria-label="Efeito zero" className={selectCls} value={z.effect || ""} onChange={(e) => set({ effect: e.target.value, types: [], conditions: [] })}>
                  <option value="">Escolha…</option>
                  {ZERO_EFFECTS.map((x) => <option key={x.key} value={x.key}>{x.name}</option>)}
                </select>
                {E?.types && (
                  <div className="flex flex-wrap gap-1.5">{ZERO_TYPES.map((d) => <Choice key={d.key} color={d.color} on={(z.types || []).includes(d.key)} onClick={() => toggle("types", d.key, E.types)}>{d.label}</Choice>)}</div>
                )}
                {E?.conditions && (
                  <div className="flex flex-wrap gap-1.5">{ZERO_CONDITIONS.map((c) => <Choice key={c} on={(z.conditions || []).includes(c)} onClick={() => toggle("conditions", c, 2)}>{c}</Choice>)}</div>
                )}
                {E && <p className="text-sm">{E.text(z, player.lvl)}</p>}
              </Labeled>
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={!!z.dormant} onChange={(e) => set({ dormant: e.target.checked })} />
              <span>Ainda não despertou <span className="text-xs text-muted-foreground">(variante Poder Desperto: escolha o estopim só quando despertar)</span></span>
            </label>
          </fieldset>
        )}
      </SectionCard>
    </div>
  );
}

const DieBox = ({ v, hit }) => <span className={cn("grid size-8 place-items-center rounded-lg border text-sm font-black", hit ? "border-primary bg-primary text-primary-foreground" : "bg-background")}>{v}</span>;

/** Relógio Zero e ativação, na ficha. */
export default function PlayerZeroPower({ player, setPlayer, isEditMode }) {
  const [last, setLast] = useState(null);
  const z = player.zeroPower;
  const E = eff(z);
  const T = trig(z);
  if (!z || !E) return null;
  const can = isEditMode && !!setPlayer;
  const clock = Math.max(0, Math.min(ZERO_SECTIONS, Number(z.clock) || 0));
  const full = clock >= ZERO_SECTIONS;
  const fill = (n) => setPlayer((p) => ({ ...p, zeroPower: { ...p.zeroPower, clock: Math.max(0, Math.min(ZERO_SECTIONS, (Number(p.zeroPower.clock) || 0) + n)) } }));

  const awaken = () =>
    setPlayer((p) => {
      const hp = p.stats.hp;
      return { ...p, zeroPower: { ...p.zeroPower, dormant: false, clock: ZERO_SECTIONS }, stats: { ...p.stats, hp: { ...hp, current: Math.max(hp.current, Math.floor(hp.max / 2)) } } };
    });
  const fire = (parity) => {
    const text = E.text(z, player.lvl);
    setPlayer((p) => ({ ...p, zeroPower: { ...p.zeroPower, clock: 0 } }));
    if (E.duration) addSelfEffect(setPlayer, { kind: "skill", title: z.name || E.name, text, duration: E.duration });
    if (!E.roll) return setLast({ text });
    const dice = [1, 2, 3].map(() => Math.floor(Math.random() * 6) + 1);
    const ok = (d) => (d % 2 === 0) === (parity === "par");
    const total = dice.reduce((a, b) => a + b, 0);
    setLast({ dice: dice.map((v) => ({ v, hit: ok(v) })), parity, options: zeroGamble(dice.filter(ok).length, total, player.lvl, derivePlayer(player).crisisValue), triple: dice.every((d) => d === dice[0]) });
  };

  return (
    <div className="tw mt-3">
      <SectionCard icon={Flame} title={z.name || "Poder Zero"} subtitle={`${E.name}${T ? ` · estopim ${T.name}` : ""}`}>
        {z.dormant ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="min-w-56 flex-1">Este poder ainda não despertou. Desperte-o ao chegar a 0 PV em conflito ou num momento decisivo da história: você volta com PV de crise e o relógio cheio.</p>
            {can && <LiquidButton onClick={awaken}><Zap className="size-4" /> Despertar</LiquidButton>}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex gap-1" role="img" aria-label={`Relógio Zero: ${clock} de ${ZERO_SECTIONS}`}>
              {Array.from({ length: ZERO_SECTIONS }, (_, i) => <span key={i} className={cn("h-3.5 flex-1 rounded-full border transition-colors", i < clock ? "border-primary bg-primary" : "bg-muted/50", full && "animate-pulse")} />)}
            </div>
            {can && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Button size="sm" variant="outline" disabled={full} onClick={() => fill(1)}>Evoquei Traço ou Laço +1</Button>
                <Button size="sm" variant="outline" disabled={full} onClick={() => fill(1)}>Perdi PV +1</Button>
                {T && <Button size="sm" variant="outline" disabled={full} onClick={() => fill(T.fill)}>{T.name} +{T.fill}{T.varies ? " por alvo" : ""}</Button>}
                <Button size="icon-sm" variant="ghost" aria-label="Apagar uma seção" onClick={() => fill(-1)}><Minus /></Button>
                <Button size="sm" variant="ghost" onClick={() => { fill(-ZERO_SECTIONS); setLast(null); }}><RotateCcw /> Fim da cena</Button>
              </div>
            )}
            {T && <p className="text-xs text-muted-foreground">{T.name}{z.loved ? ` (${z.loved})` : ""}: {T.text}</p>}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
              <p className="min-w-56 flex-1 text-sm">{E.text(z, player.lvl)}</p>
              {can && (E.roll ? (
                <span className="flex gap-1.5">{["par", "ímpar"].map((x) => <LiquidButton key={x} size="sm" disabled={!full} onClick={() => fire(x)}>Apostar {x}</LiquidButton>)}</span>
              ) : (
                <LiquidButton disabled={!full} onClick={() => fire()}><Zap className="size-4" /> Ativar</LiquidButton>
              ))}
            </div>
            {last && (
              <div className="space-y-2 rounded-xl border-2 border-primary/50 bg-primary/10 p-3 text-sm" role="status">
                {last.dice ? (
                  <>
                    <p className="flex items-center gap-1.5">{last.dice.map((d, i) => <DieBox key={i} {...d} />)} <span className="ml-1">{last.dice.filter((d) => d.hit).length} {last.parity}</span></p>
                    {last.options.map((o, i) => <p key={o.n}><b>{i ? "ou" : "Efeito"}:</b> {o.text}</p>)}
                    {last.triple && <p className="font-semibold">Três iguais: faça também uma ação adicional.</p>}
                  </>
                ) : (
                  <p><b>Ativado.</b> {last.text}</p>
                )}
              </div>
            )}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
