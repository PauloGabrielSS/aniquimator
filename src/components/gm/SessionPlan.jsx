import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowDown, ArrowUp, Check, ChevronDown, ClipboardList, Clock3, Copy, EyeOff, Gem, MonitorUp, Pencil, Plus, ScrollText, Skull, Swords, Trash2, Undo2, X } from "lucide-react";
import { addDoc, collection, query, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { addClock, setClock, setHandout, useTable } from "@local-db/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/shell/toast";
import { Markdown } from "@/components/shell/MarkdownField";
import { HandoutForm, HandoutViewer, handoutName } from "@/components/table/TablePanel";
import { cn } from "@/lib/utils";
import { firestore } from "../../firebase";
import useGmDocs from "../../hooks/useGmDocs";
import { globalConfirm } from "../../utility/globalConfirm";
import { MAX_SCENES, copySession, currentScene, finishScene, newScene, newSession, sceneEncounter, scenesOf } from "../../libs/sessionPlan";
import { NativeSelect } from "../npc/forms/NpcBasicsForm";
import { ProgressClock } from "../player/informations/EditPlayerNotes";

const MAX_ENCOUNTERS = 50; // o mesmo limite da lista de combates
const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

/** Campo que só grava ao sair. */
function Lazy({ value, onSave, as: As = Input, ...rest }) {
  const [v, setV] = useState(value || "");
  useEffect(() => setV(value || ""), [value]);
  return <As value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== (value || "") && onSave(v)} {...rest} />;
}

const Part = ({ icon: Icon, title, action, children }) => (
  <div className="flex flex-col gap-2">
    <div className="flex min-h-8 flex-wrap items-center gap-2">
      <h4 className="m-0 flex flex-1 items-center gap-1.5 text-sm font-semibold"><Icon className="size-4 text-primary" /> {title}</h4>
      {action}
    </div>
    {children}
  </div>
);

/** Escolher da lista e acrescentar. */
function AddSelect({ label, options, onAdd }) {
  if (!options.length) return null;
  return (
    <NativeSelect aria-label={label} value="" onChange={(v) => v && onAdd(v)} className="max-w-64">
      <option value="">{label}</option>
      {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </NativeSelect>
  );
}

function SceneNpcs({ scene, npcs, editing, set, from }) {
  const navigate = useNavigate();
  const list = scene.npcs || [];
  if (!list.length && !editing) return null;
  const change = (id, by) => set({ npcs: list.map((x) => (x.id === id ? { ...x, n: Math.min(9, (x.n || 1) + by) } : x)).filter((x) => x.n > 0) });
  return (
    <Part icon={Skull} title="NPCs" action={editing && <AddSelect label="Acrescentar NPC" options={npcs.filter((n) => !list.some((x) => x.id === n.id)).map((n) => [n.id, `${n.name || "Sem nome"} · Nv ${n.lvl ?? 5}`])} onAdd={(id) => set({ npcs: [...list, { id, n: 1 }] })} />}>
      {list.length > 0 && (
        <ul className="m-0 flex flex-wrap gap-1.5 p-0">
          {list.map((x) => {
            const n = npcs.find((y) => y.id === x.id);
            return (
              <li key={x.id} className="flex max-w-full list-none items-center gap-1 rounded-xl border bg-background/60 p-1">
                <button type="button" disabled={!n} title={n ? "Abrir a ficha" : "Este NPC foi excluído"} onClick={() => navigate(`/npc-gallery/${x.id}`, { state: { from } })} className="flex min-w-0 items-center gap-2 rounded-lg pr-1.5 text-left text-sm outline-none enabled:hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted bg-cover bg-center text-[0.625rem] font-bold text-muted-foreground" style={n?.imgurl ? { backgroundImage: `url("${n.imgurl}")` } : undefined}>{!n?.imgurl && (n?.name || "?").slice(0, 2).toUpperCase()}</span>
                  <span className="min-w-0 break-words font-medium">{n ? n.name || "Sem nome" : "NPC excluído"}{x.n > 1 && <b className="ml-1 tabular-nums text-primary">×{x.n}</b>}</span>
                </button>
                {editing && n && <Button size="icon-sm" variant="ghost" aria-label={`Mais um ${n.name}`} onClick={() => change(x.id, 1)}><Plus /></Button>}
                {editing && <Button size="icon-sm" variant="ghost" aria-label={`${x.n > 1 ? "Menos um" : "Tirar"} ${n?.name || "NPC"}`} onClick={() => change(x.id, -1)}><X /></Button>}
              </li>
            );
          })}
        </ul>
      )}
    </Part>
  );
}

function SceneCombat({ scene, npcs, encounters, uid, group, editing, set, from }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const enc = encounters.find((e) => e.id === scene.encounterId);
  if (!editing && !enc && !(scene.npcs || []).length) return null;
  const create = async () => {
    if (encounters.length >= MAX_ENCOUNTERS) return toast.error(`Você já tem ${MAX_ENCOUNTERS} combates guardados. Exclua algum antigo.`);
    setBusy(true);
    try {
      const ref = await addDoc(collection(firestore, "encounters"), sceneEncounter(scene, npcs, uid, group));
      set({ encounterId: ref.id });
      toast.success("Combate criado com os NPCs da cena");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Part icon={Swords} title="Combate" action={editing && <AddSelect label={enc ? "Trocar o combate" : "Ligar um combate pronto"} options={encounters.filter((e) => e.id !== scene.encounterId).map((e) => [e.id, e.name || "Sem nome"])} onAdd={(encounterId) => set({ encounterId })} />}>
      <div className="flex flex-wrap items-center gap-2">
        {enc ? (
          <>
            <Button size="sm" variant="outline" className="max-w-full" onClick={() => navigate(`/combat-sim/${enc.id}`, { state: { from } })}><Swords /> <span className="truncate">Abrir {enc.name || "combate"}</span></Button>
            {editing && <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => set({ encounterId: "" })}><X /> Desligar da cena</Button>}
          </>
        ) : (scene.npcs || []).length ? (
          <Button size="sm" variant="outline" disabled={busy} onClick={create}><Plus /> Criar com os NPCs da cena</Button>
        ) : (
          <p className="m-0 text-sm text-muted-foreground">Acrescente NPCs à cena para criar um combate com eles, ou ligue um que já existe.</p>
        )}
      </div>
    </Part>
  );
}

function SceneClocks({ scene, group, table, editing, set }) {
  const [name, setName] = useState("");
  const [n, setN] = useState(6);
  const list = scene.clocks || [];
  if (!list.length && !editing) return null;
  const run = (p) => p.catch((e) => toast.error(e.message));
  const put = (i, patch) => set({ clocks: list.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const add = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (list.some((c) => same(c.name, name))) return toast.error("Esta cena já tem um relógio com esse nome.");
    set({ clocks: [...list, { name: name.trim(), sections: n, state: Array(n).fill(false) }] });
    setName("");
  };
  return (
    <Part icon={Clock3} title="Relógios">
      {list.length > 0 && (
        <ul className="m-0 grid grid-cols-1 gap-2 p-0 sm:grid-cols-2">
          {list.map((c, i) => {
            // Já está na mesa: daqui em diante os dois são o mesmo relógio.
            const live = group && table.clocks.find((x) => same(x.name, c.name) && x.sections === c.sections);
            const shown = live ? { ...c, state: Array.from({ length: c.sections }, (_, k) => k < live.filled) } : c;
            const save = (state) => (live ? run(setClock(group.id, live.id, { filled: state.filter(Boolean).length })) : put(i, { state }));
            return (
              <li key={c.name} className="flex list-none flex-col gap-1">
                <ProgressClock clock={shown} editable={editing} onChange={save} onReset={() => save(Array(c.sections).fill(false))} onRemove={() => set({ clocks: list.filter((_, j) => j !== i) })} />
                {group && (live ? (
                  <span className={cn("px-1.5 text-xs", live.public ? "font-medium text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>{live.public ? "Na mesa" : "Na mesa, só você vê"}</span>
                ) : (
                  <Button size="sm" variant="ghost" className="self-start text-primary" onClick={() => run(addClock(group.id, { name: c.name, sections: c.sections, filled: (c.state || []).filter(Boolean).length, public: true }).then(() => toast.success("A mesa já vê o relógio")))}><MonitorUp /> Pôr na mesa</Button>
                ))}
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <form onSubmit={add} className="flex flex-wrap items-center gap-2">
          <Input value={name} maxLength={40} aria-label="Nome do relógio" placeholder="Ex.: os guardas chegam" onChange={(e) => setName(e.target.value)} className="min-w-40 flex-1" />
          <NativeSelect aria-label="Seções" value={n} onChange={(v) => setN(Number(v))} className="w-32">{[4, 6, 8, 10, 12].map((x) => <option key={x} value={x}>{x} seções</option>)}</NativeSelect>
          <Button type="submit" variant="outline" disabled={!name.trim()}><Plus /> Relógio</Button>
        </form>
      )}
    </Part>
  );
}

function SceneHandouts({ scene, group, table, editing, set }) {
  const [form, setForm] = useState(false);
  const [view, setView] = useState(null);
  const ids = scene.handouts || [];
  const list = ids.map((x) => table.handouts.find((h) => h.id === x)).filter(Boolean);
  if (!group ? !editing || !GROUPS_AVAILABLE : !list.length && !editing) return null;
  const run = (p) => p.catch((e) => toast.error(e.message));
  const open = table.handouts.find((h) => h.id === view) || null;
  return (
    <Part icon={MonitorUp} title="Mostrar à mesa" action={group && editing && (
      <span className="flex flex-wrap gap-2">
        <AddSelect label="Usar um já guardado" options={table.handouts.filter((h) => !ids.includes(h.id)).map((h) => [h.id, handoutName(h)])} onAdd={(id) => set({ handouts: [...ids, id] })} />
        <Button size="sm" variant="outline" onClick={() => setForm(true)}><Plus /> Novo</Button>
      </span>
    )}>
      {!group && <p className="m-0 text-sm text-muted-foreground">Escolha a mesa do roteiro para preparar imagens e textos.</p>}
      {list.length > 0 && (
        <ul className="m-0 grid grid-cols-1 gap-2 p-0 sm:grid-cols-2">
          {list.map((h) => (
            <li key={h.id} className={cn("flex list-none items-center gap-2 rounded-xl border bg-background/60 p-1.5", h.shownAt && "border-emerald-500/50 bg-emerald-500/5")}>
              <button type="button" aria-label={`Abrir ${handoutName(h)}`} onClick={() => setView(h.id)} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-muted-foreground">{h.image ? <img src={h.image} alt="" loading="lazy" className="size-full object-cover" /> : <ScrollText className="size-4" />}</span>
                <span className="line-clamp-2 min-w-0 break-words text-sm font-medium leading-snug">{handoutName(h)}</span>
              </button>
              {h.shownAt ? <Button size="sm" variant="ghost" onClick={() => run(setHandout(group.id, h.id, { show: false }))}><EyeOff /> Recolher</Button> : <Button size="sm" variant="outline" onClick={() => run(setHandout(group.id, h.id, { show: true }).then(() => toast.success("Na tela da mesa")))}><MonitorUp /> Mostrar</Button>}
              {editing && <Button size="icon-sm" variant="ghost" title="Tirar da cena (continua guardado no Painel)" aria-label={`Tirar ${handoutName(h)} da cena`} onClick={() => set({ handouts: ids.filter((x) => x !== h.id) })}><X /></Button>}
            </li>
          ))}
        </ul>
      )}
      <HandoutViewer handout={open} from={open?.shownAt ? "A mesa está vendo." : undefined} onClose={() => setView(null)} />
      {group && <HandoutForm groupId={group.id} editing={null} open={form} onClose={() => setForm(false)} onAdded={(h) => set({ handouts: [...ids, h.id] })} />}
    </Part>
  );
}

function Scene({ scene, index, count, open, now, editing, onOpen, set, onMove, onRemove, onFinish, onNow, ctx }) {
  const bits = [scene.npcs?.length && `${scene.npcs.reduce((t, x) => t + (x.n || 1), 0)} NPC${scene.npcs.reduce((t, x) => t + (x.n || 1), 0) > 1 ? "s" : ""}`, scene.encounterId && ctx.encounters.some((e) => e.id === scene.encounterId) && "combate", scene.clocks?.length && `${scene.clocks.length} relógio${scene.clocks.length > 1 ? "s" : ""}`, scene.handouts?.length && "para mostrar", scene.treasure && "tesouro"].filter(Boolean);
  const props = { scene, editing, set, ...ctx };
  return (
    <li className={cn("list-none rounded-2xl border bg-card", now && "border-primary/60", scene.done && !open && "opacity-70")}>
      <div className="flex items-center gap-1 p-2">
        <button type="button" aria-expanded={open} onClick={onOpen} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums", scene.done ? "bg-emerald-600 text-white" : now ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{scene.done ? <Check className="size-4" aria-label="Feita" /> : index + 1}</span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm font-semibold leading-snug">{scene.title || "Cena sem título"}</span>
            <span className="block text-xs text-muted-foreground">{now && !scene.done && <b className="font-semibold text-primary">Agora{bits.length ? " · " : ""}</b>}{bits.join(" · ")}</span>
          </span>
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {open && (
        <div className="flex flex-col gap-5 border-t px-3.5 py-4">
          {editing && (
            <div className="-mb-1 flex flex-wrap items-center gap-1.5">
              <Button size="icon-sm" variant="ghost" disabled={!index} aria-label="Subir a cena" title="Subir a cena" onClick={() => onMove(-1)}><ArrowUp /></Button>
              <Button size="icon-sm" variant="ghost" disabled={index === count - 1} aria-label="Descer a cena" title="Descer a cena" onClick={() => onMove(1)}><ArrowDown /></Button>
              <Button size="icon-sm" variant="ghost" disabled={count === 1} aria-label="Excluir a cena" title="Excluir a cena" className="hover:text-destructive" onClick={onRemove}><Trash2 /></Button>
            </div>
          )}
          {!editing && !scene.notes && !scene.npcs?.length && !scene.encounterId && !scene.clocks?.length && !scene.handouts?.length && !scene.treasure && (
            <p className="m-0 text-sm text-muted-foreground">Cena vazia. Use “Editar roteiro” para preencher.</p>
          )}
          <div className={cn("grid grid-cols-1 gap-5", (editing || scene.notes) && "lg:grid-cols-2 lg:gap-8")}>
          {editing ? (
            <div className="flex flex-col gap-3">
              <label className="block space-y-1 text-sm font-medium">Título
                <Lazy value={scene.title} maxLength={80} placeholder="O baile mascarado" onSave={(title) => set({ title: title.trim() })} />
              </label>
              <label className="block space-y-1 text-sm font-medium">O que acontece
                <Lazy as={Textarea} rows={8} value={scene.notes} maxLength={6000} placeholder="Situação, quem está lá, o que os jogadores podem descobrir. Aceita **negrito** e listas." onSave={(notes) => set({ notes })} />
              </label>
            </div>
          ) : (
            scene.notes && <Markdown className="max-w-prose break-words">{scene.notes}</Markdown>
          )}
          <div className="flex min-w-0 flex-col gap-5">
          <SceneNpcs {...props} />
          <SceneCombat {...props} />
          <SceneClocks {...props} />
          <SceneHandouts {...props} />
          {(editing || scene.treasure) && (
            <Part icon={Gem} title="Tesouro">
              {editing ? <Lazy as={Textarea} rows={2} value={scene.treasure} maxLength={1000} aria-label="Tesouro" placeholder="300 zênites, a chave da torre" onSave={(treasure) => set({ treasure })} /> : <p className="m-0 max-w-prose whitespace-pre-wrap break-words text-sm">{scene.treasure}</p>}
            </Part>
          )}
          </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
            {scene.done ? (
              <Button size="sm" variant="ghost" onClick={() => set({ done: false })}><Undo2 /> Ainda não acabou</Button>
            ) : (
              <>
                {!now && <Button size="sm" variant="outline" onClick={onNow}>Jogar esta agora</Button>}
                <Button size="sm" onClick={onFinish}><Check /> Concluir cena</Button>
              </>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/** Um roteiro aberto: as cenas em ordem, com a atual em destaque. */
function Session({ s, gm, npcs, encounters, groups, fixedGroup, startEditing, onClose }) {
  const { pathname } = useLocation();
  const [editing, setEditing] = useState(startEditing); // roteiro abre para ler
  const scenes = scenesOf(s);
  const now = currentScene(s);
  const [openId, setOpenId] = useState(now?.id);
  const group = groups.find((g) => g.id === s.groupId && g.isOwner) || null;
  const table = useTable(group?.id);
  // Sair de um campo grava e, no mesmo toque, um botão pode mudar outra coisa:
  // as mudanças partem sempre do mais novo, não do que a tela mostrava.
  const latest = useRef(s);
  useEffect(() => {
    latest.current = s;
  }, [s]);
  const update = (patch) => {
    latest.current = { ...latest.current, ...patch };
    return gm.update(s.id, patch);
  };
  const setScene = (id, patch) => update({ scenes: scenesOf(latest.current).map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const add = () => {
    const scene = newScene();
    update({ scenes: [...scenesOf(latest.current), scene] });
    setOpenId(scene.id);
  };
  const move = (i, by) => {
    const next = [...scenesOf(latest.current)];
    next.splice(i + by, 0, next.splice(i, 1)[0]);
    update({ scenes: next });
  };
  const finish = (id) => {
    const patch = finishScene(latest.current, id);
    update(patch);
    setOpenId(patch.current === id ? null : patch.current);
    if (patch.scenes.every((x) => x.done)) toast.success("Todas as cenas concluídas");
  };
  const done = scenes.filter((x) => x.done).length;
  const ctx = { npcs, encounters, uid: gm.uid, group, table, from: pathname };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-3">
        {editing ? (
          <>
            <label className="block min-w-52 flex-1 space-y-1 text-sm font-medium">Nome do roteiro
              <Lazy value={s.name} maxLength={80} onSave={(name) => name.trim() && update({ name: name.trim() })} />
            </label>
            {!fixedGroup && GROUPS_AVAILABLE && (
              <label className="block w-full space-y-1 text-sm font-medium sm:w-56">Mesa
                <NativeSelect value={s.groupId || ""} onChange={(groupId) => update({ groupId })}>
                  <option value="">Nenhum</option>
                  {groups.filter((g) => g.isOwner).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </NativeSelect>
              </label>
            )}
          </>
        ) : (
          <div className="min-w-52 flex-1">
            <h3 className="m-0 text-lg font-semibold break-words">{s.name}</h3>
            <span className="text-sm text-muted-foreground">{[!fixedGroup && group?.name, `${done} de ${scenes.length} cenas feitas`].filter(Boolean).join(" · ")}</span>
          </div>
        )}
        <Button variant={editing ? "default" : "outline"} aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? <><Check /> Pronto</> : <><Pencil /> Editar roteiro</>}</Button>
        {onClose && <Button variant="ghost" onClick={onClose}>Ver todos</Button>}
      </div>
      <ol className="m-0 flex flex-col gap-2 p-0">
        {scenes.map((x, i) => (
          <Scene
            key={x.id}
            scene={x}
            index={i}
            count={scenes.length}
            open={openId === x.id}
            now={now?.id === x.id}
            editing={editing}
            onOpen={() => setOpenId(openId === x.id ? null : x.id)}
            set={(patch) => setScene(x.id, patch)}
            onMove={(by) => move(i, by)}
            onRemove={async () => (await globalConfirm(`Excluir a cena “${x.title || "sem título"}”? Os NPCs, o combate e os itens ligados a ela continuam guardados.`)) && update({ scenes: scenesOf(latest.current).filter((y) => y.id !== x.id) })}
            onFinish={() => finish(x.id)}
            onNow={() => update({ current: x.id })}
            ctx={ctx}
          />
        ))}
      </ol>
      {editing && scenes.length < MAX_SCENES && <Button variant="outline" className="self-start" onClick={add}><Plus /> Cena</Button>}
    </div>
  );
}

/** Roteiros de sessão do mestre. Com `groupId`, só os daquele grupo (Painel). */
export default function SessionPlan({ groupId }) {
  const gm = useGmDocs();
  const { groups } = useGroups();
  const mine = (name) => (gm.uid ? query(collection(firestore, name), where("uid", "==", gm.uid)) : null);
  const npcQuery = useMemo(() => mine("npc-personal"), [gm.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const encQuery = useMemo(() => mine("encounters"), [gm.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const [npcData] = useCollectionData(npcQuery, { idField: "id" });
  const [encData] = useCollectionData(encQuery, { idField: "id" });
  const npcs = useMemo(() => [...(npcData || [])].sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR")), [npcData]);
  const encounters = encData || [];
  const list = gm.docs.filter((d) => d.kind === "session" && (!groupId || d.groupId === groupId)).sort((a, b) => b.createdAt - a.createdAt);
  const [openId, setOpenId] = useState(null);
  const [name, setName] = useState("");
  const [fresh, setFresh] = useState(null); // recém-criado: já abre editando
  const open = list.find((s) => s.id === openId);
  const create = async (e) => {
    e?.preventDefault();
    const ref = await gm.add(newSession(name.trim() || `Sessão ${list.length + 1}`, groupId || ""));
    setName("");
    if (ref?.id) (setFresh(ref.id), setOpenId(ref.id));
  };
  if (open)
    return (
      <div className="flex flex-col gap-2">
        <nav aria-label="Roteiros" className="flex flex-wrap items-center gap-1.5">
          {list.map((s) => (
            <button key={s.id} type="button" aria-current={s.id === open.id} onClick={() => (setFresh(null), setOpenId(s.id))} className={cn("max-w-56 truncate rounded-full border px-3 py-1 text-sm", s.id === open.id ? "border-primary bg-primary/12 font-semibold text-primary" : "hover:bg-muted")}>{s.name}</button>
          ))}
          <Button size="sm" variant="ghost" onClick={create}><Plus /> Novo roteiro</Button>
        </nav>
        <Session key={open.id} s={open} gm={gm} npcs={npcs} encounters={encounters} groups={groups || []} fixedGroup={!!groupId} startEditing={fresh === open.id} onClose={() => setOpenId(null)} />
      </div>
    );
  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={create} className="flex flex-wrap gap-2">
        <Input value={name} maxLength={80} aria-label="Nome do roteiro" placeholder={`Sessão ${list.length + 1}`} onChange={(e) => setName(e.target.value)} className="min-w-48 max-w-sm flex-1" />
        <Button type="submit"><Plus /> Criar roteiro</Button>
      </form>
      {list.length ? (
        <ul className="m-0 grid grid-cols-1 gap-2 p-0 md:grid-cols-2">
          {list.map((s) => {
            const scenes = scenesOf(s);
            const now = currentScene(s);
            const done = scenes.filter((x) => x.done).length;
            const g = (groups || []).find((x) => x.id === s.groupId);
            return (
              <li key={s.id} className="flex list-none items-center gap-1 rounded-2xl border bg-card p-2">
                <button type="button" onClick={() => (setFresh(null), setOpenId(s.id))} className="min-w-0 flex-1 rounded-xl px-2 py-1.5 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="block break-words text-sm font-semibold">{s.name}</span>
                  <span className="block text-xs text-muted-foreground">{[!groupId && g?.name, done === scenes.length ? "Concluído" : `${done} de ${scenes.length} cenas`, done < scenes.length && now?.title && `agora: ${now.title}`].filter(Boolean).join(" · ")}</span>
                </button>
                <Button size="icon-sm" variant="ghost" title="Copiar" aria-label={`Copiar ${s.name}`} onClick={() => gm.add(copySession(s)).then(() => toast.success("Roteiro copiado"))}><Copy /></Button>
                <Button size="icon-sm" variant="ghost" title="Excluir" aria-label={`Excluir ${s.name}`} className="hover:text-destructive" onClick={() => gm.remove(s.id, s.name)}><Trash2 /></Button>
              </li>
            );
          })}
        </ul>
      ) : (
        !gm.loading && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed px-4 py-8 text-center">
            <ClipboardList className="size-7 text-muted-foreground/60" />
            <p className="m-0 max-w-md text-sm text-muted-foreground">Monte a sessão em cenas, cada uma com anotações, NPCs, combate, relógios, imagens e tesouro. Na hora de jogar, é só abrir e ir concluindo. Só você vê.</p>
          </div>
        )
      )}
    </div>
  );
}
