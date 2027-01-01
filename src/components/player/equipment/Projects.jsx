import React, { useState } from "react";
import { AlertTriangle, CalendarCheck, Check, Hammer, PackagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { AREAS, POWERS, PROJECT_EXAMPLES, USES, consumeMaterials, dailyProgress, materialsValue, needsIngredient, projectCost, projectNeed, tierValue } from "../../../libs/projects";
import { skillLevel } from "../../../libs/classResources";
import { Choice, Labeled } from "../playerSheet/PlayerMagicForms";
import { Stepper } from "../../npc/forms/NpcBasicsForm";
import MaterialGenerator, { selectCls } from "../../gm/MaterialGenerator";
import MaterialPicker from "./MaterialPicker";
import { projectsAllowed } from "./EquipmentInventory";

const uid = () => Math.random().toString(36).slice(2, 10);
const blank = () => ({ id: uid(), name: "", description: "", power: "minor", area: "individual", use: "consumable", flaw: false, flawText: "", ingredient: "", hasIngredient: false });

function ProjectDialog({ initial, player, onClose, onSave }) {
  const isNew = !initial.need;
  const [p, setP] = useState(initial);
  const [mats, setMats] = useState({});
  const [free, setFree] = useState(false);
  const vis = skillLevel(player, "Tinkerer", "Visionary");
  const set = (patch) => setP((s) => ({ ...s, ...patch }));
  const cost = isNew ? projectCost(p) : p.cost;
  const covered = Math.min(cost, vis * 100);
  const matValue = materialsValue(player, mats);
  const pay = free ? 0 : Math.max(0, cost - covered - matValue);
  const zenit = Number(player.info?.zenit) || 0;
  const lvl = Number(player.lvl) || 0;
  const W = POWERS[p.power];
  const Row = ({ label, k, opts }) => (
    <Labeled label={label}>
      <div className="flex flex-wrap gap-1.5">{Object.entries(opts).map(([key, o]) => <Choice key={key} on={p[k] === key} onClick={() => set({ [k]: key })}>{o.name}</Choice>)}</div>
      <p className="text-xs text-muted-foreground">{opts[p[k]].can || `Ex.: ${opts[p[k]].ex}.`}</p>
    </Labeled>
  );
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-4 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isNew ? "Novo projeto" : "Editar projeto"}</DialogTitle>
          <DialogDescription>Livro Básico, p. 134. O mestre dá a palavra final sobre o que é possível.</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 space-y-4 overflow-y-auto pr-1">
          {isNew && (
            <select aria-label="Começar de um exemplo" className={cn(selectCls, "w-full")} value="" onChange={(e) => e.target.value && setP({ ...blank(), id: p.id, ...PROJECT_EXAMPLES[Number(e.target.value)] })}>
              <option value="">Começar de um exemplo…</option>
              {PROJECT_EXAMPLES.map((x, i) => <option key={x.name} value={i}>{x.name} ({projectCost(x)} z)</option>)}
            </select>
          )}
          <Labeled label="Nome"><Input value={p.name} maxLength={60} placeholder="ex.: Botas magnéticas" onChange={(e) => set({ name: e.target.value })} /></Labeled>
          <Labeled label="O que faz"><Textarea rows={2} value={p.description} maxLength={600} placeholder="Como funciona e o que oferece" onChange={(e) => set({ description: e.target.value })} /></Labeled>
          {isNew && (
            <>
              <Row label="Potência" k="power" opts={POWERS} />
              <p className="-mt-2 text-xs">No seu nível: dano {W.dmg ? tierValue(W.dmg, lvl) : "não"} · cura {W.heal ? tierValue(W.heal, lvl) : "não"} · proteção de {W.guard}.</p>
              <Row label="Área" k="area" opts={AREAS} />
              <Row label="Uso" k="use" opts={USES} />
            </>
          )}
          <div className="space-y-2">
            {isNew && <label className="flex items-center gap-2 text-sm"><Switch checked={p.flaw} onCheckedChange={(v) => set({ flaw: v })} /> Defeito terrível (−25% do custo)</label>}
            {p.flaw && <Input value={p.flawText} maxLength={200} placeholder="Qual é o defeito?" onChange={(e) => set({ flawText: e.target.value })} />}
          </div>
          {needsIngredient(p) && (
            <Labeled label="Material especial" hint="definido pelo mestre, não pode ser comprado">
              <Input value={p.ingredient} maxLength={100} placeholder="ex.: Núcleo de um lodo elemental" onChange={(e) => set({ ingredient: e.target.value })} />
              <label className="flex items-center gap-2 text-sm"><Switch checked={p.hasIngredient} onCheckedChange={(v) => set({ hasIngredient: v })} /> Já temos</label>
            </Labeled>
          )}
          {isNew && (
            <div className="space-y-2 rounded-xl border p-3 text-sm">
              <p className="text-base font-bold">{cost} z · {projectNeed(cost)} de progresso</p>
              {covered > 0 && <p>Visionário cobre {covered} z.</p>}
              <MaterialPicker player={player} value={mats} onChange={setMats} />
              <label className="flex items-center gap-2"><Switch checked={free} onCheckedChange={setFree} /> Não descontar zênites desta ficha</label>
              <p className={cn("font-semibold", pay > zenit && "text-rose-700 dark:text-rose-400")}>A pagar: {pay} z (você tem {zenit} z)</p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button disabled={!p.name.trim() || (isNew && pay > zenit)} onClick={() => onSave({ ...p, name: p.name.trim(), ...(isNew ? { cost, need: projectNeed(cost), progress: 0 } : {}) }, isNew ? { pay, mats } : null)}>
            {isNew ? "Começar projeto" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Projetos de invenção e materiais (aba Equipamento). */
export default function Projects({ player, setPlayer, isEditMode }) {
  const [editing, setEditing] = useState(null);
  const [gen, setGen] = useState(false);
  const inventor = (player.classes || []).some((c) => c.name === "Tinkerer");
  const [crew, setCrew] = useState({ pcs: 1, tinkerers: inventor ? 1 : 0, visionary: skillLevel(player, "Tinkerer", "Visionary"), helpers: 0 });
  const list = player.projects || [];
  if (!isEditMode && !list.length) return <p className="tw m-0 py-6 text-center text-sm text-muted-foreground">Nenhum projeto ainda.</p>;
  // Só para classes que trabalham com projetos (Inventor, Gourmet); quem já tinha projetos continua vendo.
  if (player.classes && !projectsAllowed(player) && !list.length) return null;
  const perDay = dailyProgress(crew);
  const setList = (fn) => setPlayer((p) => ({ ...p, projects: fn(p.projects || []) }));
  const step = (id, n) => setList((l) => l.map((x) => (x.id === id ? { ...x, progress: Math.max(0, Math.min(x.need, (x.progress || 0) + n)) } : x)));
  const save = (proj, bill) => {
    setPlayer((p) => {
      const l = p.projects || [];
      const next = { ...p, projects: l.some((x) => x.id === proj.id) ? l.map((x) => (x.id === proj.id ? proj : x)) : [...l, proj] };
      if (bill) {
        next.items = consumeMaterials(p.items, bill.mats);
        next.info = { ...p.info, zenit: Math.max(0, (Number(p.info?.zenit) || 0) - bill.pay) };
      }
      return next;
    });
    setEditing(null);
  };
  const store = (x) =>
    setPlayer((p) => ({
      ...p,
      items: [...(p.items || []), { name: x.name, quantity: 1, cost: x.cost, description: [x.description, x.flawText && `Defeito: ${x.flawText}`, `Invenção · potência ${POWERS[x.power].name.toLowerCase()}, área ${AREAS[x.area].name.toLowerCase()}, ${USES[x.use].name.toLowerCase()}.`].filter(Boolean).join("\n\n") }],
      projects: (p.projects || []).map((y) => (y.id === x.id ? { ...y, stored: true } : y)),
    }));

  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Hammer}
        title="Projetos e materiais"
        subtitle={list.length ? `${list.filter((x) => x.progress < x.need).length} em andamento · ${list.filter((x) => x.progress >= x.need).length} concluído(s)` : "Invenções que levam dias para ficar prontas"}
        action={isEditMode && list.length > 0 && <Button size="sm" onClick={() => setEditing(blank())}><Plus /> Novo projeto</Button>}
      >
        <div className="flex flex-col gap-3">
          {!list.length && (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-4">
              <div>
                <p className="m-0 font-semibold">Crie o primeiro projeto</p>
                <p className="m-0 mt-1 text-sm text-muted-foreground">Escolha potência, área e uso: o custo e os dias de trabalho saem na hora. Você também pode partir de um exemplo pronto.</p>
              </div>
              <Button data-ripple onClick={() => setEditing(blank())}><Plus /> Criar projeto</Button>
              <p className="m-0 text-xs text-muted-foreground">Começar exige o poder certo, como Engenhocas do Inventor ou a peculiaridade Inventor Prodígio. Qualquer personagem pode ajudar.</p>
            </div>
          )}
          {isEditMode && list.some((x) => x.progress < x.need) && (
            <div className="rounded-xl border p-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[["pcs", "PJs trabalhando"], ["tinkerers", "Deles, Inventores"], ["visionary", "NP em Visionário"], ["helpers", "Ajudantes"]].map(([k, label]) => (
                  <Labeled key={k} label={label}><Stepper value={crew[k]} min={0} max={20} label={label} onChange={(v) => setCrew((c) => ({ ...c, [k]: v }))} /></Labeled>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Rende {perDay} por dia. Cada ajudante pago custa metade do projeto.</p>
            </div>
          )}
          {list.map((x) => {
            const done = x.progress >= x.need;
            const waiting = needsIngredient(x) && !x.hasIngredient;
            const left = x.need - x.progress;
            return (
              <div key={x.id} className={cn("rounded-xl border p-3 text-sm", done && "border-primary/60 bg-primary/5")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-48 flex-1">
                    <p className="font-semibold">{x.name}</p>
                    <p className="text-xs text-muted-foreground">{POWERS[x.power].name} · {AREAS[x.area].name} · {USES[x.use].name} · {x.cost} z</p>
                  </div>
                  {isEditMode && (
                    <span className="flex">
                      <Button variant="ghost" size="icon-sm" aria-label={`Editar ${x.name}`} onClick={() => setEditing(x)}><Pencil /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Excluir ${x.name}`} onClick={() => setList((l) => l.filter((y) => y.id !== x.id))}><Trash2 /></Button>
                    </span>
                  )}
                </div>
                {x.description && <p className="mt-1">{x.description}</p>}
                {x.flaw && <p className="mt-1 text-xs"><b>Defeito:</b> {x.flawText || "a definir"}</p>}
                {waiting && !done && <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300"><AlertTriangle className="size-3.5" /> Falta o material especial{x.ingredient ? `: ${x.ingredient}` : ""}.</p>}
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`Progresso de ${x.name}`} aria-valuenow={x.progress} aria-valuemin={0} aria-valuemax={x.need}>
                  <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(100 * x.progress) / x.need}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs tabular-nums">{x.progress} de {x.need}{done ? " · concluído" : perDay ? ` · ${left <= perDay ? "fica pronto neste dia" : `faltam ${Math.ceil(left / perDay)} dias`}` : ""}</span>
                  {isEditMode && (done ? (
                    x.stored ? <span className="flex items-center gap-1 text-xs font-semibold text-primary"><Check className="size-3.5" /> No inventário</span> : <Button size="sm" onClick={() => store(x)}><PackagePlus /> Guardar no inventário</Button>
                  ) : (
                    <span className="flex gap-1.5">
                      <Button size="sm" variant="ghost" aria-label={`Tirar 1 de ${x.name}`} onClick={() => step(x.id, -1)}>−1</Button>
                      <Button size="sm" variant="ghost" aria-label={`Somar 1 a ${x.name}`} onClick={() => step(x.id, 1)}>+1</Button>
                      <Button data-ripple size="sm" aria-label={`Fim do dia em ${x.name}`} disabled={!perDay} onClick={() => step(x.id, perDay)}><CalendarCheck /> Fim do dia (+{perDay})</Button>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
          {isEditMode && (
            <div className="rounded-xl border p-3">
              <label className="flex items-center gap-2 text-sm font-medium"><Switch checked={gen} onCheckedChange={setGen} /> Gerador de materiais</label>
              {gen && (
                <div className="mt-3">
                  <MaterialGenerator action={(m) => (
                    <Button size="sm" variant="outline" aria-label={`Guardar ${m.name}`} onClick={() => setPlayer((p) => ({ ...p, items: [...(p.items || []), { name: m.name, quantity: 1, cost: m.cost, material: true, description: `Material · ${m.source}, ${m.trait.toLowerCase()}.` }] }))}><Plus /> Guardar</Button>
                  )} />
                </div>
              )}
            </div>
          )}
        </div>
      </SectionCard>
      {editing && <ProjectDialog key={editing.id} initial={editing} player={player} onClose={() => setEditing(null)} onSave={save} />}
    </div>
  );
}
