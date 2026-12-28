import React, { useState } from "react";
import { CopyPlus, Gem, Megaphone, NotebookPen, ScrollText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { CostChip, fmtSP, useNpcSkillData } from "../NpcSkillMeter";
import { Field } from "./NpcBasicsForm";
import { clockText } from "../../../libs/npcClocks";
import CopyFromNpc from "../CopyFromNpc";
import RoutineEditor from "../RoutineEditor";
import { NPC_POWERS, newPower, powerOf } from "../../../libs/npcPowers";
import { rowKey } from "@/lib/rowKey";
import { ClockField, EditRow, Ideas, MakeButton, Segmented, SortList, focus, useList } from "./editRow";

const LISTS = ["actions", "special", "raregear", "notes"];
// As quatro listas do NPC que são só nome e texto. `cost`: gasta pontos de habilidade.
const KINDS = [
  {
    key: "actions", one: "Ação", icon: Megaphone, cost: true, tone: "text-amber-600 dark:text-amber-400",
    title: "Outra ação", hint: "Algo que ele faz na vez dele", none: "Ação sem nome", name: "Ex.: Rugido", text: "O que acontece quando ele usa?",
    ideas: ["Cada inimigo que ouve fica abalado.", "Chama um soldado, que entra no combate na próxima rodada.", "Carrega energia: o próximo ataque causa 10 de dano a mais.", "Voa até o fim do próximo turno."],
  },
  {
    key: "special", one: "Regra", icon: ScrollText, cost: true, tone: "text-violet-600 dark:text-violet-400",
    title: "Regra especial", hint: "Algo que vale o tempo todo", none: "Regra sem nome", name: "Ex.: Pele de pedra", text: "Quando vale e o que muda?",
    ideas: ["Em Crise, causa 5 de dano a mais.", "Enquanto houver um aliado de pé, tem resistência a todo dano.", "Quando sofre dano físico, o atacante fica envenenado.", "Ao ser derrotado, explode e causa dano a todos por perto."],
  },
  {
    key: "raregear", one: "Equipamento", icon: Gem, tone: "text-sky-600 dark:text-sky-400",
    title: "Equipamento raro", hint: "O que ele carrega e pode deixar cair", none: "Item sem nome", name: "Ex.: Lâmina rúnica", text: "Como é o item e o que ele faz?", ideas: [],
  },
  {
    key: "notes", one: "Nota", icon: NotebookPen, tone: "text-emerald-600 dark:text-emerald-400",
    title: "Nota", hint: "Táticas, falas e lembretes", none: "Nota sem título", name: "Ex.: Táticas", text: "O que você quer lembrar?",
    ideas: ["Tática: ", "Fala: ", "Fraqueza que os heróis podem descobrir: ", "O que ele quer: "],
  },
];
const COSTS = [0, 0.5, 1, 1.5, 2, 3];
const costOf = (it) => parseFloat(it.spCost ?? 1) || 0;

function TraitCard({ kind, it, left, open, fresh, onChange, onKind, ...row }) {
  const power = kind.key === "special" ? powerOf(it) : null;
  const Icon = power?.icon || kind.icon;
  const tone = power?.tone || kind.tone;
  const ideas = power ? power.ideas : kind.ideas;
  const untouched = !it.effect || (power && it.effect === power.effect);
  const cost = kind.cost ? costOf(it) : 0;
  const costs = COSTS.includes(cost) ? COSTS : [...COSTS, cost].sort((a, b) => a - b);
  return (
    <EditRow tile={<Icon className={cn("size-4", tone)} />} name={it.name} placeholder={kind.none} badge={<span className={cn("shrink-0 text-[0.6875rem] font-medium", kind.tone)}>{kind.one.toLowerCase()}</span>} note={kind.key === "actions" ? clockText(it) : null} line={it.effect ? <span className={cn(!open && "line-clamp-2")}>{it.effect}</span> : "Sem descrição"} cost={cost} open={open} {...row}>
      <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
        <Field label="Nome">
          <Input value={it.name || ""} onChange={(e) => onChange({ name: e.target.value })} placeholder={kind.name} className="h-10" />
        </Field>
        <Field label="Tipo">
          <Segmented label="Tipo" value={kind.key} onChange={onKind} options={KINDS.map((k) => [k.key, <><k.icon key="i" className="size-3.5" /> {k.one}</>, k.hint])} />
        </Field>
      </div>
      <Field label="O que faz">
        <Textarea autoFocus={fresh} onFocus={(e) => fresh && e.target.setSelectionRange(e.target.value.length, e.target.value.length)} rows={3} value={it.effect || ""} onChange={(e) => onChange({ effect: e.target.value })} placeholder={kind.text} aria-label="Descrição" />
        {power && <p className="m-0 text-[0.6875rem] text-muted-foreground">Poder do Livro Básico, p. {power.page}{power.once ? ". Só pode ser pego uma vez" : ""}.</p>}
        {untouched && ideas.length > 0 && <Ideas list={ideas} onPick={(effect) => onChange({ effect })} />}
      </Field>
      {kind.key === "actions" && <ClockField it={it} onChange={onChange} />}
      {kind.cost && (
        <Field label="Quantos pontos custa">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented label="Custo em pontos de habilidade" value={cost} onChange={(spCost) => onChange({ spCost })} options={costs.map((c) => [c, c === 0 ? "Grátis" : c === 0.5 ? "½" : fmtSP(c)])} />
            {left < 0 && <span className="inline-flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-400"><CostChip cost={-left} extra={1} left={0} /> acima do limite</span>}
          </div>
        </Field>
      )}
    </EditRow>
  );
}

/** Ações, regras, equipamento raro e notas do NPC numa lista só, uma aberta por vez. */
export default function NpcTraitsForm({ npc, setNpc }) {
  const apis = { actions: useList(setNpc, "actions"), special: useList(setNpc, "special"), raregear: useList(setNpc, "raregear"), notes: useList(setNpc, "notes") };
  const [open, setOpen] = useState(null); // rowKey do aberto
  const [fresh, setFresh] = useState(null); // recém-criado: o texto já vem com o cursor
  const [copying, setCopying] = useState(false);
  const skill = useNpcSkillData(npc);
  const left = skill.avail - skill.used;
  const addNew = (key, item) => {
    apis[key].add(item);
    setOpen(rowKey(item));
    setFresh(rowKey(item));
  };
  // Trocar o tipo: sai de uma lista e entra no fim da outra, ainda aberto.
  const changeKind = (from, i, to) => {
    if (from !== to) setNpc((p) => ({ ...p, [from]: (p[from] || []).filter((_, j) => j !== i), [to]: [...(p[to] || []), p[from][i]] }));
  };
  const taken = (id) => NPC_POWERS[id].once && (npc.special || []).some((x) => x.power === id);
  return (
    <div className="tw space-y-2">
      {KINDS.map((kind) => (
        <SortList key={kind.key} items={npc[kind.key]} onReorder={apis[kind.key].reorder} openKey={open}>
          {(it, i, handle) => {
            const id = rowKey(it);
            const api = apis[kind.key];
            return (
              <TraitCard
                kind={kind}
                it={it}
                left={left}
                handle={handle}
                open={open === id}
                fresh={fresh === id}
                onOpen={() => (setFresh(null), setOpen(open === id ? null : id))}
                onChange={(patch) => api.update(i, patch)}
                onKind={(to) => changeKind(kind.key, i, to)}
                onRemove={() => (setOpen(null), api.remove(i, it.name || kind.one.toLowerCase()))}
                onCopy={() => addNew(kind.key, { ...it, name: `${it.name || kind.one} (cópia)` })}
                onUp={i > 0 ? () => api.move(i, -1) : null}
                onDown={i < npc[kind.key].length - 1 ? () => api.move(i, 1) : null}
              />
            );
          }}
        </SortList>
      ))}
      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <MakeButton key={k.key} icon={k.icon} title={k.title} hint={k.hint} onClick={() => addNew(k.key, { name: "", effect: "", ...(k.cost && { spCost: 1 }) })} />
        ))}
        <MakeButton icon={CopyPlus} title="De outro NPC" hint="Copiar de um dos seus" onClick={() => setCopying(true)} />
      </div>
      <div role="group" aria-label="Poderes prontos do livro" className="flex flex-wrap items-center gap-1.5">
        <span className="mr-0.5 text-xs text-muted-foreground">Poderes do livro:</span>
        {Object.entries(NPC_POWERS).map(([id, p]) => (
          <button key={id} type="button" disabled={taken(id)} title={taken(id) ? "Só pode ser pego uma vez" : p.hint} onClick={() => addNew("special", newPower(id))} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-background px-3 text-xs font-medium transition-[background-color,transform] duration-150 hover:bg-accent active:scale-95 disabled:pointer-events-none disabled:opacity-45", focus)}>
            <p.icon className={cn("size-3.5", p.tone)} /> {p.name} <CostChip cost={1} left={left} />
          </button>
        ))}
      </div>
      <div className="border-t pt-4">
        <RoutineEditor npc={npc} value={npc.routine} onChange={(routine) => setNpc((p) => ({ ...p, routine }))} />
      </div>
      <CopyFromNpc open={copying} onClose={() => setCopying(false)} lists={LISTS} npcId={npc.id} onPick={(list, item) => apis[list].add(item)} />
    </div>
  );
}
