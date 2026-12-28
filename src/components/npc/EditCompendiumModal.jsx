import React, { useEffect, useMemo, useState } from "react";
import { Check, HandHeart, Plus, Sword, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { attrShort } from "../../libs/combat";
import { npcAttacks } from "../../libs/npcAttacks";
import { SPELL_SOURCES, chooseSpell, spellChoices, spellCostText, spellbook } from "../../libs/npcSpellbook";
import { useTranslate } from "../../translation/translate";
import { Segmented } from "../player/equipment/GearEditor";
import { SearchBox, norm } from "../player/informations/QuirkPicker";
import { TypeIcon } from "../player/stats/types";
import { Markdown } from "@/components/shell/MarkdownField";
import { DAMAGE_TYPES, typeLabel } from "@/libs/damageTypes";

const Chip = ({ children }) => <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-xs">{children}</span>;
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
const pill = (on) => cn("flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm font-medium transition-colors", focus, on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground");
const sourceName = (id) => SPELL_SOURCES.find(([k]) => k === id)[1];

/** Uma linha que abre no toque. */
function Row({ open, onOpen, icon, name, line, side, has, children }) {
  return (
    <li className={cn("list-none rounded-xl border", open && "border-primary/60 bg-primary/5")}>
      <button type="button" aria-expanded={open} onClick={onOpen} className={cn("flex min-h-13 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-muted/50", focus)}>
        <span className="grid size-5 shrink-0 place-items-center">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
            {name}
            {has && <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"><Check className="size-3" /> no NPC</span>}
          </span>
          <span className="block text-xs text-muted-foreground">{line}</span>
        </span>
        <span className="shrink-0 text-xs font-medium tabular-nums">{side}</span>
      </button>
      {open && <div className="flex flex-col gap-3 px-3 pb-3">{children}</div>}
    </li>
  );
}

const AddButton = ({ has, onClick }) => <Button size="sm" variant={has ? "outline" : "default"} className="self-start" onClick={onClick}><Plus /> {has ? "Colocar de novo" : "Colocar no NPC"}</Button>;

/** O feitiço aberto: o texto, e as escolhas que o livro pede ao montar a ficha do NPC. */
function SpellBody({ s, has, onSave, t }) {
  const ask = spellChoices(s);
  const [type, setType] = useState(null);
  const [status, setStatus] = useState([]);
  const done = chooseSpell(s, { type, typeName: type && t(type), status });
  const flip = (x) => setStatus(status.includes(x) ? status.filter((y) => y !== x) : [...status, x].slice(-ask.status.count));
  return (
    <>
      <Markdown>{done.effect}</Markdown>
      {onSave && ask.type && (
        <div role="group" aria-label="Tipo de dano" className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Tipo de dano</span>
          <div className="flex flex-wrap gap-1">
            {DAMAGE_TYPES.map(({ key }) => (
              <button key={key} type="button" aria-pressed={type === key} aria-label={typeLabel(t, key)} title={typeLabel(t, key)} onClick={() => setType(type === key ? null : key)} className={cn("flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-colors", focus, type === key ? "border-primary bg-primary/12" : "bg-background hover:bg-accent")}>
                <TypeIcon type={key} /> {type === key && typeLabel(t, key)}
              </button>
            ))}
          </div>
        </div>
      )}
      {onSave && ask.status && (
        <div role="group" aria-label="Condição" className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">{ask.status.count === 2 ? "Duas condições" : "Condição"}</span>
          <div className="flex flex-wrap gap-1">
            {ask.status.list.map((x) => <button key={x} type="button" aria-pressed={status.includes(x)} onClick={() => flip(x)} className={cn("h-9 rounded-lg border px-3 text-xs font-semibold capitalize transition-colors", focus, status.includes(x) ? "border-primary bg-primary/12" : "bg-background hover:bg-accent")}>{x}</button>)}
          </div>
        </div>
      )}
      {onSave && <AddButton has={has} onClick={() => onSave(done)} />}
    </>
  );
}

function Spells({ q, has, onSave, t }) {
  const [source, setSource] = useState("npc");
  const [type, setType] = useState("all");
  const [picked, setPicked] = useState(null);
  const text = norm(q.trim());
  // A busca olha todas as listas; sem ela, vale a aba.
  const found = useMemo(() => spellbook.filter((s) => (type === "all" || (type === "off") === (s.type === "offensive")) && (!text || norm(s.name).includes(text))), [text, type]);
  const list = text ? found : found.filter((s) => s.source === source);
  const pages = SPELL_SOURCES.find(([id]) => id === source)[2];
  return (
    <>
      <div className="flex flex-col gap-2">
        {!text && (
          <div role="group" aria-label="Lista de feitiços" className="flex gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SPELL_SOURCES.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={source === id} onClick={(e) => (setSource(id), setPicked(null), e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }))} className={pill(source === id)}>
                {label} <span className="text-xs tabular-nums opacity-75">{found.filter((s) => s.source === id).length}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented value={type} onChange={setType} options={[["all", "Todos"], ["off", "Ofensivos"], ["sup", "Apoio"]]} />
          <span className="text-xs text-muted-foreground">{text ? `${list.length} em todas as listas` : `Livro Básico, p. ${pages}`}</span>
        </div>
      </div>
      <ul key={text ? "q" : source} className="m-0 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-0.5">
        {list.map((s) => {
          const id = `${s.source}:${s.key}`;
          const off = s.type === "offensive";
          const fixed = s.damage != null && !spellChoices(s).type;
          return (
            <Row
              key={id}
              open={picked === id}
              onOpen={() => setPicked(picked === id ? null : id)}
              icon={fixed ? <TypeIcon type={s.damagetype} /> : off ? <Zap className="size-4 text-rose-700 dark:text-rose-400" /> : <HandHeart className="size-4 text-emerald-700 dark:text-emerald-400" />}
              name={s.name}
              line={[text && sourceName(s.source), s.damage != null && `RA + ${s.damage}${fixed ? ` ${t(s.damagetype)}` : ""}`, s.target, s.duration].filter(Boolean).join(" · ")}
              side={spellCostText(s)}
              has={has(s.name)}
            >
              <SpellBody s={s} has={has(s.name)} onSave={onSave} t={t} />
            </Row>
          );
        })}
        {!list.length && <li className="list-none py-8 text-center text-sm text-muted-foreground">Nenhum feitiço com esse nome.</li>}
      </ul>
    </>
  );
}

function Attacks({ q, has, onSave, t }) {
  const [picked, setPicked] = useState(null);
  const list = npcAttacks.filter((x) => !q.trim() || norm(`${x.name} ${x.category || ""}`).includes(norm(q.trim())));
  return (
    <ul className="m-0 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-0.5">
      {list.map((x) => (
        <Row
          key={x.name + x.category}
          open={picked === x}
          onOpen={() => setPicked(picked === x ? null : x)}
          icon={<Sword className="size-4 text-primary" />}
          name={x.name}
          line={`RA + ${5 + (x.flatdmg || 0)} ${t(x.type)} · ${x.range === "distance" ? "à distância" : "corpo a corpo"}`}
          side={x.category}
          has={has(x.name)}
        >
          <div className="flex flex-wrap gap-1">
            <Chip>【{attrShort(x.attr1)} + {attrShort(x.attr2)}】{x.flathit > 0 ? ` +${x.flathit}` : ""}</Chip>
            <Chip>RA + {5 + (x.flatdmg || 0)} <TypeIcon type={x.type} /> {typeLabel(t, x.type)}</Chip>
            <Chip>{x.hands === 1 ? "Uma mão" : "Duas mãos"}</Chip>
            {x.martial && <Chip>Marcial</Chip>}
          </div>
          {onSave && <AddButton has={has(x.name)} onClick={() => onSave(x)} />}
        </Row>
      ))}
      {!list.length && <li className="list-none py-8 text-center text-sm text-muted-foreground">Nenhum ataque com esse nome.</li>}
    </ul>
  );
}

/**
 * Feitiços ou ataques prontos para NPCs. Com `onSave`, mostra só o que a aba pediu (`typeName`: "spell" ou
 * "basic") e continua aberto para pôr vários; sem ele, é consulta e dá para alternar entre os dois.
 */
export default function EditCompendiumModal({ open, onClose, typeName = "spell", onSave, names = [] }) {
  const { t } = useTranslate();
  const [kind, setKind] = useState(typeName);
  const [q, setQ] = useState("");
  useEffect(() => {
    if (!open) return;
    setKind(typeName);
    setQ("");
  }, [open, typeName]);
  const has = (name) => names.includes(name);
  const spells = kind === "spell";
  const List = spells ? Spells : Attacks;
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex h-[85vh] flex-col gap-3 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{onSave ? (spells ? "Compêndio de feitiços" : "Compêndio de ataques") : "Compêndio"}</DialogTitle>
          <DialogDescription>{!onSave ? "Toque em um item para ler." : spells ? "Os da lista de NPC e os de classe. Toque para ler, escolher e copiar." : "Toque em um ataque para ler e copiar para o NPC."}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          {!onSave && <Segmented value={kind} onChange={setKind} options={[["spell", "Feitiços"], ["basic", "Ataques básicos"]]} />}
          <div className="min-w-40 flex-1"><SearchBox value={q} onChange={setQ} placeholder={spells ? "Buscar em todas as listas" : "Buscar"} /></div>
        </div>
        <List q={q} has={has} onSave={onSave} t={t} />
      </DialogContent>
    </Dialog>
  );
}
