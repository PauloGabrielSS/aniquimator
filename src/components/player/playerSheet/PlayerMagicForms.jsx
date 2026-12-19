import React, { useState } from "react";
import { LogOut, Pencil, Plus, Sparkles, Trash2, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiquidButton } from "@/components/ui/liquid-button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import SpendToggle from "../../shell/SpendToggle";
import { useTranslate } from "../../../translation/translate";
import { damageType } from "../../../libs/damageTypes";
import { AURAS, FOCUSES, MOTIVATIONS, auraText, enterForm, focus, formArmors, formCost, formWeapons, knightLevel, leaveForm } from "../../../libs/magicForms";
import DamageAura from "../equipment/DamageAura";
import CastFlash from "../spells/CastFlash";
import AllyPicker, { applyToAllies, useGroupAllies } from "./AllyPicker";

const selectCls = "h-9 w-full min-w-0 rounded-md border bg-background px-2 text-sm outline-none focus:border-primary";
const newForm = () => ({ id: Math.random().toString(36).slice(2, 10), name: "", motivation: "affection", aura: "courage", focuses: [], type: "", weapon: "", armor: "", weaponQuality: "", armorQuality: "" });

export function Choice({ on, onClick, disabled, children, color }) {
  return (
    <button type="button" aria-pressed={!!on} disabled={disabled} onClick={onClick} className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-40", on ? "border-primary bg-primary/15 text-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground")} style={on && color ? { borderColor: color, background: color + "22" } : undefined}>
      {children}
    </button>
  );
}
export function Labeled({ label, hint, children }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{label}{hint && <span className="font-normal opacity-75"> · {hint}</span>}</p>
      {children}
    </div>
  );
}

function FormEditor({ form, onClose, onSave, level, enhanced, t }) {
  const [f, setF] = useState(form);
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const toggleFocus = (k) => {
    const on = f.focuses.includes(k);
    const focuses = on ? f.focuses.filter((x) => x !== k) : [...f.focuses, k].slice(-2);
    const next = { ...f, focuses };
    if (!focuses.some((x) => focus(x).type === next.type)) next.type = focus(focuses[0])?.type || "";
    if (!formWeapons(next).some((w) => w.name === next.weapon)) next.weapon = "";
    if (!formArmors(next).some((a) => a.name === next.armor)) next.armor = "";
    setF(next);
  };
  const ready = f.name.trim() && f.focuses.length === 2;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[90vh] flex-col gap-4 overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Forma mágica</DialogTitle>
          <DialogDescription>Uma motivação, uma aura e dois focos. Codex Extra, p. 50.</DialogDescription>
        </DialogHeader>
        <Labeled label="Nome da forma">
          <Input value={f.name} maxLength={50} placeholder="ex.: Aurora Escarlate" onChange={(e) => set({ name: e.target.value })} />
        </Labeled>
        <Labeled label="Motivação">
          <div className="flex flex-wrap gap-1.5">{MOTIVATIONS.map((m) => <Choice key={m.key} on={f.motivation === m.key} onClick={() => set({ motivation: m.key })}>{m.name}</Choice>)}</div>
        </Labeled>
        <Labeled label="Aura">
          <div className="flex flex-wrap gap-1.5">{AURAS.map((a) => <Choice key={a.key} on={f.aura === a.key} onClick={() => set({ aura: a.key })}>{a.name}</Choice>)}</div>
          <p className="text-sm">{auraText(f)}</p>
        </Labeled>
        <Labeled label="Focos" hint={`${f.focuses.length}/2`}>
          <div className="flex flex-wrap gap-1.5">{FOCUSES.map((x) => <Choice key={x.key} on={f.focuses.includes(x.key)} color={damageType(x.type)?.color} onClick={() => toggleFocus(x.key)}>{x.name}</Choice>)}</div>
          {f.focuses.map((k) => {
            const x = focus(k);
            return <p key={k} className="text-xs text-muted-foreground"><b className="text-foreground">{x.name}:</b> {x.weaponText}, armadura básica{x.martial ? " (marcial ou não)" : " não marcial"}, dano de {damageType(x.type).label.toLowerCase()}. Aparência: {x.look}.</p>;
          })}
        </Labeled>
        {f.focuses.length > 0 && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Labeled label="Arma">
                <select aria-label="Arma da forma" className={selectCls} value={f.weapon} onChange={(e) => set({ weapon: e.target.value })}>
                  <option value="">Manter a minha</option>
                  {formWeapons(f).map((w) => <option key={w.name} value={w.name}>{t(w.name)} (RA+{w.damage})</option>)}
                </select>
              </Labeled>
              <Labeled label="Armadura">
                <select aria-label="Armadura da forma" className={selectCls} value={f.armor} onChange={(e) => set({ armor: e.target.value })}>
                  <option value="">Manter a minha</option>
                  {formArmors(f).map((a) => <option key={a.name} value={a.name}>{t(a.name)}</option>)}
                </select>
              </Labeled>
              <Labeled label="Tipo de dano">
                <select aria-label="Tipo de dano da forma" className={selectCls} value={f.type} onChange={(e) => set({ type: e.target.value })}>
                  {f.focuses.map((k) => <option key={k} value={focus(k).type}>{damageType(focus(k).type).label}</option>)}
                </select>
              </Labeled>
            </div>
            <p className="-mt-2 text-xs text-muted-foreground">Se mantiver a sua arma, só o tipo de dano dela muda.</p>
            {enhanced > 0 && (
              <Labeled label="Transformação Aprimorada" hint={`${enhanced} ite${enhanced === 1 ? "m" : "ns"} no total, característica de até ${40 * level} z`}>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input value={f.weaponQuality} disabled={!f.weapon} maxLength={300} placeholder="Característica da arma" onChange={(e) => set({ weaponQuality: e.target.value })} />
                  <Input value={f.armorQuality} disabled={!f.armor} maxLength={300} placeholder="Característica da armadura" onChange={(e) => set({ armorQuality: e.target.value })} />
                </div>
              </Labeled>
            )}
          </>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button disabled={!ready} onClick={() => onSave({ ...f, name: f.name.trim() })}>Salvar forma</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Magitransformação do Cavaleiro Mágico: criar formas e transformar. */
export default function PlayerMagicForms({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [editing, setEditing] = useState(null);
  const [useMp, setUseMp] = useState(true);
  const [targets, setTargets] = useState([]);
  const [flash, setFlash] = useState(null); // clarão ao transformar nesta tela
  const allies = useGroupAllies(player.id);
  const np = knightLevel(player, "Magitransformation");
  const forms = player.magicForms || [];
  if (!np && !forms.length) return null;

  const can = isEditMode && !!setPlayer;
  const cost = formCost(player);
  const mp = player.stats?.mp?.current ?? 0;
  const active = forms.find((f) => f.id === player.magicFormActive?.id);
  const burning = knightLevel(player, "Burning Heart");
  const save = (f) => {
    setPlayer((p) => {
      const l = p.magicForms || [];
      return { ...p, magicForms: l.some((x) => x.id === f.id) ? l.map((x) => (x.id === f.id ? f : x)) : [...l, f] };
    });
    setEditing(null);
  };
  const transform = (f) => {
    setFlash({ id: crypto.randomUUID(), form: f.id });
    setPlayer((p) => enterForm(p, f, { cost: useMp ? cost : 0, t }));
    if (f.motivation === "affection" && targets.length)
      applyToAllies(allies, targets, { title: `Aura de ${AURAS.find((a) => a.key === f.aura)?.name}`, text: `Imune à condição ${AURAS.find((a) => a.key === f.aura)?.cond}.`, duration: "Cena", fromName: player.name });
  };

  return (
    <div className="tw mt-3">
      <SectionCard
        icon={WandSparkles}
        title="Magitransformação"
        subtitle={active ? `Transformado: ${active.name}` : `${forms.length} de ${np} forma${np === 1 ? "" : "s"} · ${cost} PM`}
        action={can && forms.length > 0 && !active && <SpendToggle checked={useMp} onChange={setUseMp} amount={cost} have={mp} />}
      >
        <div className="flex flex-col gap-3">
          {can && !active && forms.some((f) => f.motivation === "affection") && allies.length > 0 && <AllyPicker allies={allies} selected={targets} onChange={setTargets} label="Aura de afeto em" />}
          {forms.map((f) => {
            const on = active?.id === f.id;
            const color = damageType(f.type)?.color || "var(--primary)";
            const fresh = on && flash?.form === f.id;
            return (
              <div key={f.id} className={cn("relative isolate rounded-xl border p-3", on && "aq-merged overflow-hidden border-2", fresh && "aq-merged-in")} style={{ "--aura": color }}>
                {on && <><DamageAura type={f.type} /><DamageAura type="arcane" color={color} /></>}
                {fresh && <CastFlash key={flash.id} kind={f.type || "arcane"} color={color} strong />}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-40 flex-1">
                    <p className="font-semibold">{f.name}</p>
                    <p className="text-xs text-muted-foreground">{MOTIVATIONS.find((m) => m.key === f.motivation)?.name} · {f.focuses.map((k) => focus(k)?.name).join(" e ")}</p>
                  </div>
                  {can && (on ? (
                    <Button size="sm" onClick={() => setPlayer(leaveForm)}><LogOut /> Encerrar</Button>
                  ) : (
                    <LiquidButton size="sm" disabled={useMp && mp < cost} onClick={() => transform(f)}><Sparkles className="size-3.5" /> Transformar</LiquidButton>
                  ))}
                  {can && !on && (
                    <>
                      <Button variant="ghost" size="icon-sm" aria-label={`Editar ${f.name}`} onClick={() => setEditing(f)}><Pencil /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Excluir ${f.name}`} onClick={() => setPlayer((p) => ({ ...p, magicForms: (p.magicForms || []).filter((x) => x.id !== f.id) }))}><Trash2 /></Button>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-sm">{auraText(f)}</p>
                <p className="text-sm">
                  {f.weapon ? t(f.weapon) : "Sua arma"} com dano de <b style={{ color: damageType(f.type)?.color }}>{damageType(f.type)?.label.toLowerCase()}</b>; {f.armor ? t(f.armor) : "sua armadura"}.
                </p>
                {on && burning > 0 && <p className="mt-1 text-sm">Coração Ardente: +{burning * 2} de dano ao evocar um Laço de desconfiança, inferioridade ou ódio para causar dano.</p>}
              </div>
            );
          })}
          {can && forms.length < np && (
            <Button variant="outline" size="sm" className="self-start" onClick={() => setEditing(newForm())}><Plus /> Criar forma mágica</Button>
          )}
          <p className="text-xs text-muted-foreground">Dura até o fim da cena. O equipamento da forma entra no lugar do seu e o original volta ao encerrar. Encerre também se morrer ou ficar inconsciente.</p>
        </div>
      </SectionCard>
      {editing && <FormEditor key={editing.id} form={editing} onClose={() => setEditing(null)} onSave={save} level={Number(player.lvl) || 0} enhanced={knightLevel(player, "Enhanced Transformation")} t={t} />}
    </div>
  );
}
