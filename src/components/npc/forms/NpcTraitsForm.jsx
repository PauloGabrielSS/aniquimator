import React, { useState } from "react";
import { Gem, Megaphone, NotebookPen, ScrollText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { CostChip, fmtSP, useNpcSkillData } from "../NpcSkillMeter";
import { Field } from "./NpcBasicsForm";
import { clockText } from "../../../libs/npcClocks";
import { ClockField, EditRow, Ideas, MakeButton, Segmented, useList } from "./editRow";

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

function TraitCard({ kind, it, left, open, onChange, onKind, ...row }) {
  const cost = kind.cost ? costOf(it) : 0;
  const costs = COSTS.includes(cost) ? COSTS : [...COSTS, cost].sort((a, b) => a - b);
  return (
    <EditRow tile={<kind.icon className={cn("size-4", kind.tone)} />} name={it.name} placeholder={kind.none} badge={<span className={cn("shrink-0 text-[0.6875rem] font-medium", kind.tone)}>{kind.one.toLowerCase()}</span>} note={kind.key === "actions" ? clockText(it) : null} line={it.effect ? <span className={cn(!open && "line-clamp-2")}>{it.effect}</span> : "Sem descrição"} cost={cost} open={open} {...row}>
      <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
        <Field label="Nome">
          <Input value={it.name || ""} onChange={(e) => onChange({ name: e.target.value })} placeholder={kind.name} className="h-10" />
        </Field>
        <Field label="Tipo">
          <Segmented label="Tipo" value={kind.key} onChange={onKind} options={KINDS.map((k) => [k.key, <><k.icon key="i" className="size-3.5" /> {k.one}</>, k.hint])} />
        </Field>
      </div>
      <Field label="O que faz">
        <Textarea rows={3} value={it.effect || ""} onChange={(e) => onChange({ effect: e.target.value })} placeholder={kind.text} aria-label="Descrição" />
        {!it.effect && kind.ideas.length > 0 && <Ideas list={kind.ideas} onPick={(effect) => onChange({ effect })} />}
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
  const [open, setOpen] = useState(null); // "actions:0"
  const skill = useNpcSkillData(npc);
  const left = skill.avail - skill.used;
  const size = (key) => (npc[key] || []).length;
  // Trocar o tipo: sai de uma lista e entra no fim da outra.
  const changeKind = (from, i, to) => {
    if (from === to) return;
    setNpc((p) => ({ ...p, [from]: (p[from] || []).filter((_, j) => j !== i), [to]: [...(p[to] || []), p[from][i]] }));
    setOpen(`${to}:${size(to)}`);
  };
  return (
    <div className="tw space-y-2">
      {KINDS.flatMap((kind) =>
        (npc[kind.key] || []).map((it, i, list) => {
          const id = `${kind.key}:${i}`;
          const api = apis[kind.key];
          const go = (dir) => (api.move(i, dir), setOpen(`${kind.key}:${i + dir}`));
          return (
            <TraitCard
              key={id}
              kind={kind}
              it={it}
              left={left}
              open={open === id}
              onOpen={() => setOpen(open === id ? null : id)}
              onChange={(patch) => api.update(i, patch)}
              onKind={(to) => changeKind(kind.key, i, to)}
              onRemove={() => (setOpen(null), api.remove(i, it.name || kind.one.toLowerCase()))}
              onCopy={() => (api.add({ ...it, name: `${it.name || kind.one} (cópia)` }), setOpen(`${kind.key}:${list.length}`))}
              onUp={i > 0 ? () => go(-1) : null}
              onDown={i < list.length - 1 ? () => go(1) : null}
            />
          );
        })
      )}
      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <MakeButton key={k.key} icon={k.icon} title={k.title} hint={k.hint} onClick={() => (apis[k.key].add({ name: "", effect: "", ...(k.cost && { spCost: 1 }) }), setOpen(`${k.key}:${size(k.key)}`))} />
        ))}
      </div>
    </div>
  );
}
