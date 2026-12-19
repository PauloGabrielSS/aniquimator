import React, { useMemo, useState } from "react";
import { removeDocs } from "@/lib/undoRemove";
import { addDoc, collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { Castle, Coins, Copy, Dices, Footprints, Gem, Lightbulb, Plus, RefreshCw, Rocket, Save, Sparkles, Trash2, Undo2, Wand2 } from "lucide-react";
import { auth, firestore } from "../../firebase";
import Layout from "../../components/Layout";
import PageHeader from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiquidButton } from "@/components/ui/liquid-button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { globalConfirm } from "../../utility/globalConfirm";
import { SectionCard } from "../../components/player/informations/EditPlayerBasics";
import { Pills } from "../../components/player/informations/QuirkPicker";
import { Labeled } from "../../components/player/playerSheet/PlayerMagicForms";
import { OpportunityList } from "../../components/player/playerSheet/Opportunity";
import { ProgressClock } from "../../components/player/informations/EditPlayerNotes";
import { Stepper } from "../../components/npc/forms/NpcBasicsForm";
import MaterialGenerator, { selectCls } from "../../components/gm/MaterialGenerator";
import { Markdown } from "../../components/shell/MarkdownField";
import { OPTIONAL_RULES, PLAYTEST_LABEL } from "../../libs/playtest";
import PlaytestSwitch, { usePlaytestTools } from "@/components/shell/PlaytestSwitch";
import rareItems, { RARE_KINDS, rareSource } from "../../libs/rareItems";
import {
  DAMAGE_TIERS, DANGERS, DANGER_CLOCKS, DISCOVERIES, DUNGEON, ENEMY_POWERS, QUALITY_ORIGINS, THREATS, TRANSPORTS, TRICK_THEN, TRICK_WHEN,
  pick, randomDungeon, reward, rollDie, suggestTreasure, tierValue, travelResult,
} from "../../libs/gmTables";

const copy = (text) =>
  navigator.clipboard?.writeText(text).then(() => toast.success("Copiado"), () => toast.error("Não foi possível copiar"));
export const CopyButton = ({ text, label = "Copiar" }) => (
  <Button size="sm" variant="ghost" onClick={() => copy(text)}><Copy /> {label}</Button>
);

/** Guarda na conta do mestre (só ele vê): jornadas e masmorras. */
function useGmDocs() {
  const [user] = useAuthState(auth);
  const q = useMemo(() => (user ? query(collection(firestore, "gm-tools"), where("uid", "==", user.uid)) : null), [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const [docs, loading] = useCollectionData(q, { idField: "id" });
  const run = (p) => p.catch((e) => toast.error(e.message || "Não foi possível salvar"));
  return {
    docs: docs || [],
    loading,
    add: (data) => run(addDoc(collection(firestore, "gm-tools"), { uid: user.uid, createdAt: Date.now(), ...data })),
    update: (id, patch) => run(updateDoc(doc(firestore, "gm-tools", id), patch)),
    remove: (id, label) => run(removeDocs(doc(firestore, "gm-tools", id), label || "registro")),
  };
}

/** Texto que só grava ao sair do campo. */
function NoteField({ value, onSave, label, rows = 2, placeholder }) {
  const [v, setV] = useState(value || "");
  React.useEffect(() => setV(value || ""), [value]);
  return <Textarea aria-label={label} rows={rows} value={v} maxLength={4000} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={() => v !== (value || "") && onSave(v)} />;
}

const KIND = {
  danger: { name: "Perigo", cls: "border-rose-500/60 bg-rose-500/10", list: DANGERS },
  discovery: { name: "Descoberta", cls: "border-emerald-500/60 bg-emerald-500/10", list: DISCOVERIES },
  calm: { name: "Dia tranquilo", cls: "" },
};
const SCALES = [["0", "No mapa"], ["1", "Entre planetas"], ["2", "Entre estrelas"]];

function Travel({ gm }) {
  const [threat, setThreat] = useState("low");
  const [lvl, setLvl] = useState(5);
  const j = gm.docs.filter((d) => d.kind === "journey").sort((a, b) => b.createdAt - a.createdAt)[0];
  const scale = Number(j?.scale) || 0;
  const options = TRANSPORTS.filter((x) => x.mult[scale] > 0);
  const tr = options.find((x) => x.name === j?.transport) || options[0];
  const days = j ? Math.max(1, Math.ceil((Number(j.distance) || 1) / tr.mult[scale])) : 0;
  const log = j?.log || [];
  const T = THREATS.find((x) => x.key === threat);

  const day = () => {
    const n = rollDie(T.die);
    const kind = travelResult(n);
    return { die: T.die, n, kind, text: KIND[kind].list ? pick(KIND[kind].list) : "", note: "" };
  };
  const setDay = (i, patch) => gm.update(j.id, { log: log.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
  const start = () => gm.add({ kind: "journey", name: "Nova jornada", distance: 3, scale: 0, transport: "A pé", log: [] });
  const restart = async () => {
    if (log.length && !(await globalConfirm("Começar outra jornada? O registro desta será apagado."))) return;
    gm.update(j.id, { name: "Nova jornada", log: [] });
  };

  return (
    <div className="space-y-4">
      <SectionCard icon={Footprints} title="Jornada" subtitle="Livro Básico, p. 106" action={j && <Button size="sm" variant="ghost" onClick={restart}><Undo2 /> Recomeçar</Button>}>
        {gm.loading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : !j ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Registre cada dia de Viagem: 1 no dado é descoberta, 6 ou mais é perigo.</p>
            <Button onClick={start}><Plus /> Começar jornada</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Labeled label="Nome"><Input key={j.id + j.name} defaultValue={j.name} maxLength={80} aria-label="Nome da jornada" onBlur={(e) => e.target.value !== j.name && gm.update(j.id, { name: e.target.value })} /></Labeled>
              <Labeled label="Escala">
                <select aria-label="Escala" className={cn(selectCls, "w-full")} value={scale} onChange={(e) => gm.update(j.id, { scale: Number(e.target.value), transport: TRANSPORTS.find((x) => x.mult[Number(e.target.value)] > 0).name })}>
                  {SCALES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
                </select>
              </Labeled>
              <Labeled label={scale ? "Distância em dias" : "Distância em dias a pé"}>
                <div className="flex gap-1.5">
                  <Stepper className="flex-1" value={Number(j.distance) || 1} min={1} max={365} label="Distância" onChange={(v) => gm.update(j.id, { distance: v })} />
                  {scale === 1 && <Button variant="outline" size="icon" title="Sortear 1d6+1 dias" aria-label="Sortear distância entre planetas" onClick={() => gm.update(j.id, { distance: rollDie(6) + 1 })}><Rocket /></Button>}
                </div>
              </Labeled>
              <Labeled label="Transporte">
                <select aria-label="Transporte" className={cn(selectCls, "w-full")} value={tr.name} onChange={(e) => gm.update(j.id, { transport: e.target.value })}>
                  {options.map((x) => <option key={x.name} value={x.name}>{x.name} (×{x.mult[scale]}{x.cost ? `, ${x.cost} z` : ""})</option>)}
                </select>
              </Labeled>
            </div>
            <p className="text-sm font-medium">Dia {Math.min(log.length, days)} de {days}{log.length >= days ? " · o grupo chegou" : ""}{tr.seats ? ` · leva cerca de ${tr.seats} passageiros` : ""}</p>
            <div className="space-y-2">
              <Pills label="Ameaça do dia" value={threat} onChange={setThreat} options={THREATS.map((x) => [x.key, `${x.name} · d${x.die}`])} />
              <p className="text-xs text-muted-foreground">Ex.: {T.ex}. Se o dia cruza várias áreas, use a maior ameaça.</p>
              <div className="flex flex-wrap gap-2">
                <LiquidButton onClick={() => gm.update(j.id, { log: [...log, day()] })}><Dices className="size-4" /> Rolar dia {log.length + 1}</LiquidButton>
                {log.length > 0 && <Button variant="outline" onClick={() => gm.update(j.id, { log: [...log.slice(0, -1), day()] })}><RefreshCw /> Refazer o último</Button>}
                {log.length > 0 && <Button variant="ghost" onClick={() => gm.update(j.id, { log: log.slice(0, -1) })}><Trash2 /> Apagar o último</Button>}
              </div>
            </div>
            <ol className="space-y-2">
              {log.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => (
                <li key={i} className={cn("space-y-2 rounded-xl border p-3 text-sm", KIND[x.kind].cls)}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">Dia {i + 1}: {KIND[x.kind].name} <span className="text-xs font-normal text-muted-foreground">d{x.die} → {x.n}</span></p>
                    {x.text && <Button size="sm" variant="ghost" onClick={() => setDay(i, { text: pick(KIND[x.kind].list.filter((t) => t !== x.text)) })}><RefreshCw /> Outra ideia</Button>}
                  </div>
                  {x.text && <p>{x.text}</p>}
                  <NoteField label={`Anotação do dia ${i + 1}`} rows={1} value={x.note} placeholder="O que aconteceu?" onSave={(note) => setDay(i, { note })} />
                </li>
              ))}
            </ol>
          </div>
        )}
      </SectionCard>
      <SectionCard icon={Sparkles} title="Dano de perigos" subtitle="Por nível do grupo">
        <div className="flex flex-wrap items-center gap-4">
          <Labeled label="Nível"><Stepper className="w-32" value={lvl} min={5} max={50} label="Nível do grupo" onChange={setLvl} /></Labeled>
          {DAMAGE_TIERS.map(([k, name]) => <p key={k} className="text-sm">{name}<b className="block text-2xl tabular-nums">{tierValue(k, lvl)}</b></p>)}
        </div>
      </SectionCard>
    </div>
  );
}

function Dungeons({ gm }) {
  const [d, setD] = useState(randomDungeon);
  const list = gm.docs.filter((x) => x.kind === "dungeon").sort((a, b) => b.createdAt - a.createdAt);
  const [openId, setOpenId] = useState(null);
  const addClock = (x, name, n) => gm.update(x.id, { clocks: [...(x.clocks || []), { name, sections: n, state: Array(n).fill(false) }] });
  const del = async (x) => (await globalConfirm(`Excluir "${x.name}"?`)) && gm.remove(x.id, x.name);
  return (
    <div className="space-y-4">
      <SectionCard icon={Castle} title="Gerador de masmorras" subtitle="Na linha do Livro Básico, p. 262" action={<Button size="sm" onClick={() => setD(randomDungeon())}><Dices /> Sortear tudo</Button>}>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(DUNGEON).map(([k, t]) => (
            <div key={k} className="flex items-center justify-between gap-2 rounded-xl border p-3">
              <div><p className="text-xs text-muted-foreground">{t.name}</p><p className="font-semibold">{d[k]}</p></div>
              <Button size="icon-sm" variant="ghost" aria-label={`Sortear ${t.name}`} onClick={() => setD((s) => ({ ...s, [k]: pick(t.list.filter((x) => x !== s[k])) }))}><RefreshCw /></Button>
            </div>
          ))}
        </div>
        <Button className="mt-3" onClick={() => { gm.add({ kind: "dungeon", name: d.concept, ...d, notes: "", clocks: [] }); toast.success("Guardada no arquivo"); }}><Save /> Guardar no arquivo</Button>
      </SectionCard>
      <SectionCard icon={Save} title="Arquivo de masmorras" subtitle={`${list.length} guardada${list.length === 1 ? "" : "s"} · só você vê`}>
        {!list.length && <p className="text-sm text-muted-foreground">Guarde masmorras prontas para usar quando o grupo surpreender você.</p>}
        <ul className="space-y-2">
          {list.map((x) => {
            const open = openId === x.id;
            return (
              <li key={x.id} className="rounded-xl border p-3">
                <div className="flex items-center gap-2">
                  <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : x.id)} className="min-w-0 flex-1 text-left">
                    <span className="block font-semibold">{x.name}</span>
                    <span className="block text-xs text-muted-foreground">{x.focus} · {x.dwellers}</span>
                  </button>
                  <Button size="icon-sm" variant="ghost" aria-label={`Excluir ${x.name}`} onClick={() => del(x)}><Trash2 /></Button>
                </div>
                {open && (
                  <div className="mt-3 space-y-3 text-sm">
                    <Labeled label="Nome"><Input defaultValue={x.name} maxLength={80} aria-label="Nome da masmorra" onBlur={(e) => e.target.value.trim() && e.target.value !== x.name && gm.update(x.id, { name: e.target.value.trim() })} /></Labeled>
                    <div className="grid gap-2 sm:grid-cols-2">{Object.entries(DUNGEON).map(([k, t]) => <p key={k}><span className="text-xs text-muted-foreground">{t.name}: </span>{x[k]}</p>)}</div>
                    <Labeled label="Salas, obstáculos e recompensas"><NoteField label="Anotações da masmorra" rows={5} value={x.notes} onSave={(notes) => gm.update(x.id, { notes })} /></Labeled>
                    <Labeled label="Relógios de perigo">
                      <div className="grid gap-2 sm:grid-cols-2">
                        {(x.clocks || []).map((c, i) => {
                          const set = (state) => gm.update(x.id, { clocks: x.clocks.map((y, k) => (k === i ? { ...y, state } : y)) });
                          return <ProgressClock key={i} clock={c} editable onChange={set} onReset={() => set(Array(c.sections).fill(false))} onRemove={() => gm.update(x.id, { clocks: x.clocks.filter((_, k) => k !== i) })} />;
                        })}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {DANGER_CLOCKS.map((c) => (
                          <div key={c.n} className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="text-muted-foreground">{c.n} seções, ameaça {c.hint}:</span>
                            {c.ex.map((name) => <Button key={name} size="sm" variant="outline" onClick={() => addClock(x, name, c.n)}><Plus /> {name}</Button>)}
                          </div>
                        ))}
                      </div>
                    </Labeled>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </SectionCard>
    </div>
  );
}

function Rewards() {
  const [lvl, setLvl] = useState(5);
  const [pcs, setPcs] = useState(4);
  const [kinds, setKinds] = useState("all");
  const [loot, setLoot] = useState(null);
  const r = reward(lvl, pcs);
  const pool = rareItems.filter((x) => (kinds === "all" ? x.kind !== "module" : x.kind === kinds));
  return (
    <div className="space-y-4">
      <SectionCard icon={Coins} title="Recompensas" subtitle="Livro Básico, p. 264">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Labeled label="Maior nível entre os PJs"><Stepper className="w-32" value={lvl} min={5} max={50} label="Nível" onChange={setLvl} /></Labeled>
            <Labeled label="PJs no grupo"><Stepper className="w-32" value={pcs} min={2} max={8} label="PJs" onChange={setPcs} /></Labeled>
            <p className="text-sm">Recompensa média<b className="block text-2xl tabular-nums">{r.budget} z</b></p>
            <p className="text-sm">Item mais caro<b className="block text-2xl tabular-nums">{r.max === Infinity ? "sem limite" : `${r.max} z`}</b></p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Tipo de tesouro" className={selectCls} value={kinds} onChange={(e) => setKinds(e.target.value)}>
              <option value="all">Qualquer item raro</option>
              {Object.entries(RARE_KINDS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
            <Button onClick={() => setLoot(suggestTreasure(pool, r))}><Dices /> Sugerir tesouro</Button>
            {loot && <CopyButton text={[...loot.items.map((x) => `${x.name} (${x.cost} z)`), `${loot.zenit} z`].join("\n")} />}
          </div>
          {loot && (
            <ul className="space-y-1.5 text-sm" role="status">
              {loot.items.map((x) => <li key={x.id} className="rounded-xl border px-3 py-2"><b>{x.name}</b> · {x.cost} z <span className="text-xs text-muted-foreground">{rareSource(x)}</span><p>{x.quality.replace(/\*\*/g, "")}</p></li>)}
              <li className="rounded-xl border px-3 py-2"><b>{loot.zenit} z</b> em zênites, materiais ou Pontos de Inventário</li>
            </ul>
          )}
        </div>
      </SectionCard>
      <SectionCard icon={Gem} title="Materiais" subtitle="Também servem de recompensa · Atlas: Fantasia Natural, p. 74">
        <MaterialGenerator action={(m) => <CopyButton text={`${m.name} (${m.source}, ${m.trait.toLowerCase()}), ${m.cost} z`} />} />
      </SectionCard>
    </div>
  );
}

function Ideas() {
  const [trick, setTrick] = useState(null);
  const [pk, setPk] = useState("combat");
  const [power, setPower] = useState(null);
  const [origin, setOrigin] = useState("air");
  const [armed, setArmed] = useState(true);
  const [hit, setHit] = useState(null);
  const O = QUALITY_ORIGINS[origin];
  const usable = O.list.filter((x) => armed || !x[2]);
  return (
    <div className="space-y-4">
      <SectionCard icon={Wand2} title="Truque de chefe" subtitle="Guia do Mestre, p. 22 · conta como um poder">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setTrick([pick(TRICK_WHEN), pick(TRICK_THEN)])}><Dices /> Sortear truque</Button>
          {trick && <CopyButton text={`Quando: ${trick[0]}.\nEfeito: ${trick[1]}`} />}
        </div>
        {trick && <div className="mt-3 rounded-xl border p-3 text-sm" role="status"><p><b>Quando:</b> {trick[0].toLowerCase()}.</p><p><b>Efeito:</b> {trick[1]}</p></div>}
        <p className="mt-2 text-xs text-muted-foreground">Dê pistas claras: truque bom é o que os jogadores conseguem descobrir durante a cena.</p>
      </SectionCard>
      <SectionCard icon={Sparkles} title="Poder de inimigo" subtitle="Guia do Mestre, p. 24">
        <div className="space-y-3">
          <Pills label="Tipo de cena" value={pk} onChange={(k) => { setPk(k); setPower(null); }} options={Object.entries(ENEMY_POWERS).map(([k, x]) => [k, x.name])} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setPower(pick(ENEMY_POWERS[pk].list))}><Dices /> Sortear poder</Button>
            {power && <CopyButton text={power} />}
          </div>
          {power && <p className="rounded-xl border p-3 text-sm" role="status">{power}</p>}
        </div>
      </SectionCard>
      <SectionCard icon={Gem} title="Características por origem" subtitle="Para criar itens raros · Guia do Mestre, p. 31">
        <div className="space-y-3">
          <Pills label="Origem" value={origin} onChange={(k) => { setOrigin(k); setHit(null); }} options={Object.entries(QUALITY_ORIGINS).map(([k, x]) => [k, x.name])} />
          <p className="text-xs text-muted-foreground">Ex.: {O.ex}.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => setHit(pick(usable))}><Dices /> Sortear</Button>
            <label className="flex items-center gap-2 text-sm"><Switch checked={armed} onCheckedChange={(v) => { setArmed(v); setHit(null); }} /> Incluir as que só servem em armas</label>
          </div>
          <ul className="space-y-1.5">
            {usable.map((x) => (
              <li key={x[1]} className={cn("flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-sm", hit === x && "border-2 border-primary bg-primary/10")}>
                <span><b>+{x[0]} z</b>{x[2] ? " · só armas" : ""}<br />{x[1]}</span>
                <CopyButton text={`${x[1]} (+${x[0]} z)`} />
              </li>
            ))}
          </ul>
        </div>
      </SectionCard>
      <SectionCard icon={Lightbulb} title="Oportunidades" subtitle="Para sucessos e falhas críticas · Livro Básico, p. 41">
        <OpportunityList />
      </SectionCard>
    </div>
  );
}

/** Regras opcionais do material de teste: a mesa decide quais usar. */
function OptionalRules() {
  const [on, setOn] = usePlaytestTools();
  const groups = [...new Set(OPTIONAL_RULES.map((r) => r[1]))];
  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm"><b>{PLAYTEST_LABEL}.</b> Regras ainda em teste. Use só as que a mesa inteira aceitar. O site não muda nenhuma conta por causa delas.</p>
      <PlaytestSwitch on={on} onChange={setOn} />
      {on && groups.map((g) => (
        <section key={g}>
          <h2 className="m-0 mb-2 text-sm font-semibold">{g}</h2>
          <ul className="m-0 grid grid-cols-1 items-start gap-2 p-0 md:grid-cols-2">
            {OPTIONAL_RULES.filter((r) => r[1] === g).map(([title, , page, text]) => (
              <li key={title} className="list-none rounded-xl border bg-card p-3.5 text-sm">
                <div className="mb-1 flex items-baseline justify-between gap-2"><b className="font-semibold">{title}</b><span className="shrink-0 text-xs text-muted-foreground">p. {page}</span></div>
                <Markdown>{text}</Markdown>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const TABS = [["travel", "Viagem"], ["dungeon", "Masmorras"], ["reward", "Recompensas"], ["ideas", "Ideias"], ["rules", "Regras opcionais"]];

/** Ferramentas do mestre. */
export default function GmTools() {
  const [tab, setTab] = useState("travel");
  const gm = useGmDocs();
  return (
    <Layout>
      <div className="tw">
        <PageHeader title="Mestre" description="Viagem, masmorras, recompensas e ideias para a mesa. Os textos são resumos; a página indicada leva à regra completa." />
        <div className="mb-4"><Pills label="Ferramenta" value={tab} onChange={setTab} options={TABS} /></div>
        {tab === "travel" && <Travel gm={gm} />}
        {tab === "dungeon" && <Dungeons gm={gm} />}
        {tab === "reward" && <Rewards />}
        {tab === "ideas" && <Ideas />}
        {tab === "rules" && <OptionalRules />}
      </div>
    </Layout>
  );
}
