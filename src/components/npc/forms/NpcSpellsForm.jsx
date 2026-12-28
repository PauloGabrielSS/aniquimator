import React, { useState } from "react";
import { BookOpen, CopyPlus, HandHeart, TrendingUp, Wand2, X, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../../types";
import { useTranslate } from "../../../translation/translate";
import { calcMagic, levelDamage, spellBonus } from "../../../libs/npcs";
import { npcSpellDamage } from "../../../libs/combat";
import CompendiumHandler from "../CompendiumHandler";
import CopyFromNpc from "../CopyFromNpc";
import { CostChip, useNpcSkillData } from "../NpcSkillMeter";
import { rowKey } from "@/lib/rowKey";
import { Field, Stepper } from "./NpcBasicsForm";
import { clockText } from "../../../libs/npcClocks";
import { AttrPicker, ClockField, DamagePicker, EditRow, Ideas, MakeButton, Segmented, SortList, dieOf, focus, norm, safe, short, signed, useList } from "./editRow";
import { typeLabel } from "@/libs/damageTypes";

const LISTS = ["spells"];
// Cada escolha grava o texto do alvo e o máximo de alvos juntos.
const TARGETS = [
  ["Você", "Você", 0],
  ["Uma criatura", "1", 0],
  ["Até duas criaturas", "até 2", 2],
  ["Até três criaturas", "até 3", 3],
  ["Até quatro criaturas", "até 4", 4],
  ["Até cinco criaturas", "até 5", 5],
];
const DURATIONS = ["Instantânea", "Cena"];
const IDEAS = {
  offensive: ["Cada alvo atingido fica lento.", "Cada alvo atingido fica atordoado.", "Cada alvo atingido fica abalado.", "Cada alvo atingido fica envenenado.", "O dano ignora resistências."],
  "": ["Cada alvo recupera 40 pontos de vida.", "Cada alvo se cura de todas as condições.", "Até a magia acabar, cada alvo tem resistência a um tipo de dano à escolha.", "Até a magia acabar, cada alvo causa 5 de dano a mais."],
};
const hasDamage = (s) => s.damage != null && s.damage !== "";
const fits = (list, text) => list.find((x) => norm(x) === norm(text));

/** Botão de ligar e desligar um bônus de dano. */
function Bonus({ on, icon: Icon, onClick, title, children }) {
  return (
    <button type="button" aria-pressed={on} title={title} onClick={onClick} className={cn("flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.98]", focus, on ? "border-primary/60 bg-primary/10" : "bg-background text-muted-foreground hover:bg-accent")}>
      <Icon className={cn("size-3.5", on && "text-primary")} /> {children}
    </button>
  );
}

/** Uma magia: a linha com o resultado pronto e, aberta, a edição. */
function SpellCard({ s, npc, t, left, open, onChange, ...row }) {
  const off = s.type === "offensive";
  const dealt = off ? npcSpellDamage(s, npc, 0).damage : null; // o que soma ao RA, já com os bônus
  const byLevel = levelDamage(npc);
  const parts = [s.levelDmg && byLevel && `${byLevel} do nível`, s.extraDamage && "5 do poder"].filter(Boolean);
  const type = s.damagetype || "physical";
  const many = Number(s.maxTargets) > 1 ? Number(s.maxTargets) : 0;
  const mp = Number(s.mp) || 0;
  const known = s.target ? TARGETS.find(([full]) => norm(full) === norm(s.target)) : many ? null : TARGETS[1];
  const [freeTarget, setFreeTarget] = useState(false);
  const [freeTime, setFreeTime] = useState(false);
  const otherTarget = freeTarget || !known;
  const time = s.duration ? fits(DURATIONS, s.duration) : DURATIONS[0];
  const otherTime = freeTime || !time;
  return (
    <EditRow
      tile={off && type !== "nodmg" ? <TypeIcon type={type} /> : off ? <Zap className="size-4 text-rose-600 dark:text-rose-400" /> : <HandHeart className="size-4 text-emerald-600 dark:text-emerald-400" />}
      name={s.name}
      placeholder="Magia sem nome"
      badge={<span className={cn("shrink-0 text-[0.6875rem] font-medium", off ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400")}>{off ? "ofensiva" : "apoio"}</span>}
      line={
        <>
          {off && <>{short(s.attr1)} {dieOf(npc, s.attr1)} + {short(s.attr2)} {dieOf(npc, s.attr2)}{signed(safe(() => calcMagic(npc)))} · </>}
          {off && type !== "nodmg" && <>{dealt != null && <b className="font-semibold text-foreground">RA + {dealt} </b>}{typeLabel(t, type)} · </>}
          {mp} PM{many ? ` por alvo, até ${many}` : ""}{s.duration && norm(s.duration) !== "instantanea" ? ` · ${s.duration}` : ""}{clockText(s) ? ` · ${clockText(s)}` : ""}
        </>
      }
      note={s.effect}
      cost={0.5 + (s.extraDamage ? 1 : 0)}
      open={open}
      {...row}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Field label="Nome">
          <Input value={s.name || ""} onChange={(e) => onChange({ name: e.target.value })} placeholder="Ex.: Labareda" className="h-10" />
        </Field>
        <Field label="Tipo">
          <Segmented label="Tipo de magia" value={off ? "offensive" : ""} onChange={(v) => onChange({ type: v })} options={[["offensive", <><Zap key="i" className="size-3.5" /> Ofensiva</>, "Faz um teste de magia contra o alvo"], ["", <><HandHeart key="i" className="size-3.5" /> Apoio</>, "Funciona sem teste"]]} />
        </Field>
      </div>
      {off && (
        <>
          <Field label="Acerta com">
            <AttrPicker npc={npc} a1={s.attr1} a2={s.attr2} onChange={onChange} />
          </Field>
          <Field label="Causa dano de">
            <DamagePicker value={type} t={t} onChange={(v) => onChange({ damagetype: v })} />
          </Field>
          {type !== "nodmg" && (
            <Field label="Quanto dano">
              <div className="flex flex-wrap items-center gap-2">
                {hasDamage(s) ? (
                  <>
                    <span className="text-sm font-semibold">RA +</span>
                    <Stepper label="dano além do RA" value={Number(s.damage) || 0} min={0} max={99} step={5} onChange={(v) => onChange({ damage: v })} className="w-36" />
                    <button type="button" aria-label="Tirar o dano fixo" title="Usar o dano escrito no efeito" onClick={() => onChange({ damage: null })} className={cn("grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground", focus)}><X className="size-4" /></button>
                  </>
                ) : (
                  <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    O combate usa o "RA + número" escrito no efeito.
                    <button type="button" onClick={() => onChange({ damage: 15 })} className={cn("min-h-9 rounded-lg border bg-background px-3 text-xs font-medium text-foreground hover:bg-accent", focus)}>Definir aqui</button>
                  </span>
                )}
                <Bonus on={!!s.levelDmg} icon={TrendingUp} onClick={() => onChange({ levelDmg: !s.levelDmg })} title="Livro Básico, p. 303: +5 nos níveis 20, 40 e 60">Somar o do nível <b className="tabular-nums">+{byLevel}</b></Bonus>
                <Bonus on={!!s.extraDamage} icon={Zap} onClick={() => onChange({ extraDamage: !s.extraDamage })} title="Dano melhorado (p. 307)">+5 de dano <CostChip cost={1} on={!!s.extraDamage} left={left} /></Bonus>
              </div>
              {dealt != null && (parts.length > 0 || byLevel > 0) && (
                <p className="m-0 text-xs text-muted-foreground">
                  Total: <b className="text-foreground">RA + {dealt}</b>{parts.length > 0 && ` (${dealt - spellBonus(s, npc)} + ${parts.join(" + ")})`}
                  {!s.levelDmg && byLevel > 0 && `. O +${byLevel} do nível não está somado: ligue se o número acima ainda não o inclui.`}
                </p>
              )}
            </Field>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-x-5 gap-y-3.5">
        <Field label="Alvos">
          <Segmented
            label="Alvos"
            value={otherTarget ? "outro" : known[0]}
            onChange={(v) => {
              if (v === "outro") return setFreeTarget(true);
              setFreeTarget(false);
              onChange({ target: v, maxTargets: TARGETS.find(([full]) => full === v)[2] || null });
            }}
            options={[...TARGETS.map(([full, label]) => [full, label, full]), ["outro", "Outro", "Escrever o alvo"]]}
          />
          {otherTarget && (
            <div className="flex flex-wrap items-center gap-2">
              <Input value={s.target || ""} onChange={(e) => (setFreeTarget(true), onChange({ target: e.target.value }))} placeholder="Ex.: uma arma equipada" aria-label="Alvo" className="h-9 min-w-40 flex-1" />
              <span className="text-xs text-muted-foreground">Máximo</span>
              <Stepper label="máximo de alvos" value={Number(s.maxTargets) || 0} min={0} max={10} onChange={(v) => onChange({ maxTargets: v || null })} className="w-28" />
            </div>
          )}
        </Field>
        <Field label={many ? "PM por alvo" : "PM"} hint={many && mp ? `Até ${mp * many} PM com ${many} alvos.` : undefined}>
          <Stepper label="PM" value={mp} min={0} max={200} step={5} onChange={(v) => onChange({ mp: v })} className="h-10 w-36" />
        </Field>
        <Field label="Duração">
          <Segmented
            label="Duração"
            value={otherTime ? "outra" : time}
            onChange={(v) => {
              if (v === "outra") return setFreeTime(true);
              setFreeTime(false);
              onChange({ duration: v });
            }}
            options={[["Instantânea", "Instantânea"], ["Cena", "Cena", "Dura até o fim da cena"], ["outra", "Outra", "Escrever a duração"]]}
          />
          {otherTime && <Input value={s.duration || ""} onChange={(e) => (setFreeTime(true), onChange({ duration: e.target.value }))} placeholder="Ex.: especial" aria-label="Duração" className="h-9" />}
        </Field>
      </div>
      <Field label="O que ela faz">
        <Textarea rows={3} value={s.effect || ""} onChange={(e) => onChange({ effect: e.target.value })} placeholder={off ? "O que acontece além do dano?" : "Quem ela ajuda e como?"} aria-label="Efeito" />
        {!s.effect && <Ideas list={IDEAS[off ? "offensive" : ""]} onPick={(effect) => onChange({ effect })} />}
      </Field>
      <ClockField it={s} onChange={onChange} />
    </EditRow>
  );
}

/** Magias do NPC: cada uma é uma linha que abre para editar, uma por vez. */
export default function NpcSpellsForm({ npc, setNpc }) {
  const { t } = useTranslate();
  const api = useList(setNpc, "spells");
  const [open, setOpen] = useState(null);
  const [compendium, setCompendium] = useState(false);
  const [copying, setCopying] = useState(false);
  const skill = useNpcSkillData(npc);
  const left = skill.avail - skill.used;
  const list = npc.spells || [];
  const addNew = (item) => (api.add(item), setOpen(rowKey(item)));
  const make = (extra) => addNew({ itemType: "spell", name: "", range: "melee", attr1: "insight", attr2: "will", damagetype: "physical", mp: 10, target: "Uma criatura", maxTargets: null, duration: "Instantânea", effect: "", special: [], levelDmg: true, ...extra });
  return (
    <div className="tw space-y-2">
      <SortList items={list} onReorder={api.reorder} openKey={open}>
        {(s, i, handle) => (
          <SpellCard
            s={s}
            npc={npc}
            t={t}
            left={left}
            handle={handle}
            open={open === rowKey(s)}
            onOpen={() => setOpen(open === rowKey(s) ? null : rowKey(s))}
            onChange={(patch) => api.update(i, patch)}
            onRemove={() => (setOpen(null), api.remove(i, s.name || "magia"))}
            onCopy={() => addNew({ ...JSON.parse(JSON.stringify(s)), name: `${s.name || "Magia"} (cópia)` })}
            onUp={i > 0 ? () => api.move(i, -1) : null}
            onDown={i < list.length - 1 ? () => api.move(i, 1) : null}
          />
        )}
      </SortList>
      <div className="flex flex-wrap gap-2">
        <MakeButton icon={Wand2} title="Magia ofensiva" hint="Faz um teste e causa dano" onClick={() => make({ type: "offensive", damage: 15 })} />
        <MakeButton icon={HandHeart} title="Magia de apoio" hint="Cura, protege ou fortalece" onClick={() => make({ type: "" })} />
        <MakeButton icon={BookOpen} title="Do compêndio" hint="Lista de NPC e feitiços de classe" onClick={() => setCompendium(true)} />
        <MakeButton icon={CopyPlus} title="De outro NPC" hint="Copiar de um dos seus" onClick={() => setCopying(true)} />
      </div>
      <CompendiumHandler npc={npc} setNpc={setNpc} typeName="spell" open={compendium} onClose={() => setCompendium(false)} />
      <CopyFromNpc open={copying} onClose={() => setCopying(false)} lists={LISTS} npcId={npc.id} onPick={(_list, item) => api.add(item)} />
    </div>
  );
}
