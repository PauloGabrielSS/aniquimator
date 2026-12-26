import React, { useEffect, useMemo, useRef, useState } from "react";
import { SORT_TRANSITION, rubberbandInside, rubberbandListY, SPRING } from "@/lib/motion";
import { Link, useNavigate } from "react-router-dom";
import { closestCenter, DndContext, MouseSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, horizontalListSortingStrategy, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Ghost, GripVertical, Pin, PinOff, Plus, Search, Swords, UserRound, UsersRound, X } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { appUrl } from "@/lib/appUrl";
import { firestore, auth } from "@/firebase";
import { collection, query, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { closeCharTab, closeOtherCharTabs, openCharTab, orderCharTabs, pinCharTab, tabKey, tabPath, useCharTabs } from "@/libs/charTabs";

/** Ícone e cor de cada tipo de aba. */
const KIND = {
  pc: { icon: UserRound, label: "Personagens", one: "personagem", collection: "player-personal", cls: "" },
  npc: { icon: Ghost, label: "NPCs", one: "NPC", collection: "npc-personal", cls: "bg-violet-600 text-white" },
  combat: { icon: Swords, label: "Combates", one: "combate", collection: "encounters", cls: "bg-rose-600 text-white" },
  group: { icon: UsersRound, label: "Mesas", one: "mesa", cls: "bg-emerald-600 text-white" },
  battle: { icon: Swords, label: "Combates da mesa", one: "combate da mesa", cls: "bg-rose-600 text-white" },
};

function Avatar({ type = "pc", img, name, className }) {
  const [bad, setBad] = useState(false);
  const K = KIND[type] || KIND.pc;
  if (type === "combat" || type === "battle")
    return (
      <span className={cn("grid shrink-0 place-items-center rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400", className)}>
        <Swords className="size-3.5" />
      </span>
    );
  return (
    <span className={cn("relative shrink-0", className)}>
      {img && !bad ? (
        <img src={img} alt="" draggable={false} onError={() => setBad(true)} className="size-full rounded-full object-cover" />
      ) : (
        <span className="grid size-full place-items-center rounded-full bg-muted text-[0.625rem] font-bold text-muted-foreground">
          {(name || "?").trim().charAt(0).toUpperCase() || "?"}
        </span>
      )}
      {type !== "pc" && (
        <span className={cn("absolute -bottom-0.5 -right-0.5 grid size-3 place-items-center rounded-full ring-1 ring-background", K.cls)}>
          <K.icon className="size-2" />
        </span>
      )}
    </span>
  );
}

// Combates da mesa abrem pela aba Combates da mesa, não pela lista de "abrir".
const TYPES = Object.entries(KIND).filter(([id]) => id !== "battle" && (id !== "group" || GROUPS_AVAILABLE));

/** Listas para abrir em uma nova aba (só carregam quando abertas). */
function OpenList(props) {
  return props.type === "group" ? <GroupList {...props} /> : <DocList {...props} />;
}
function GroupList(props) {
  const { groups, loaded } = useGroups();
  return <PickList {...props} list={loaded ? groups : null} loading={!loaded} />;
}
function DocList({ type, ...props }) {
  const [user] = useAuthState(auth);
  const K = KIND[type];
  const q = useMemo(() => (user ? query(collection(firestore, K.collection), where("uid", "==", user.uid)) : null), [user, K.collection]);
  const [list, loading] = useCollectionData(q, { idField: "id" });
  return <PickList type={type} {...props} list={list} loading={loading} />;
}
const imgOf = (type, c) => (type === "pc" ? c.info?.imgurl : type === "group" ? c.avatar || c.image : c.imgurl) || "";

function PickList({ type, openKeys, onPick, list, loading }) {
  const K = KIND[type];
  const [text, setText] = useState("");
  const shown = (list || [])
    .filter((c) => !text.trim() || String(c.name || "").toLowerCase().includes(text.trim().toLowerCase()))
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "pt-BR"));
  const meta = (c) =>
    type === "group"
      ? c.isOwner ? "mestre" : ""
      : type === "combat"
      ? `${(c.selectedNPCs || []).length} NPC${(c.selectedNPCs || []).length === 1 ? "" : "s"} · rodada ${c.round || 1}`
      : c.lvl != null
        ? `Nv ${c.lvl}`
        : "";
  return (
    <div className="flex flex-col gap-1.5">
      <label className="relative">
        <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Buscar ${K.one}`}
          className="h-8 w-full rounded-md border bg-background pl-7 pr-2 text-sm outline-none focus:border-primary"
        />
      </label>
      <div className="max-h-72 overflow-y-auto">
        {loading && !list ? (
          <p className="px-2 py-3 text-center text-xs text-muted-foreground">Carregando…</p>
        ) : shown.length === 0 ? (
          <p className="px-2 py-3 text-center text-xs text-muted-foreground">Nada encontrado.</p>
        ) : (
          shown.map((c) => {
            const open = openKeys.includes(tabKey(type, c.id));
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onPick(type, c)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted"
              >
                <Avatar type={type} img={imgOf(type, c)} name={c.name} className="size-6" />
                <span className="min-w-0 flex-1 truncate">{c.name || "Sem nome"}</span>
                <span className="shrink-0 text-[0.625rem] text-muted-foreground">{meta(c)}</span>
                {open && <span className="shrink-0 rounded bg-muted px-1 text-[0.625rem] text-muted-foreground">aberta</span>}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

/** Aba que acompanha o mouse (ou o dedo) enquanto é arrastada. */
function SortableTab({ id, axis = "x", className, children, ...props }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id, transition: SORT_TRANSITION });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...props}
      style={{ transform: transform ? (axis === "x" ? `translate3d(${Math.round(transform.x)}px,0,0)` : `translate3d(0,${Math.round(transform.y)}px,0)`) : undefined, transition, WebkitTouchCallout: "none" }}
      className={cn("relative select-none rounded-lg", isDragging && "z-10 cursor-grabbing bg-background opacity-95 shadow-lg ring-1 ring-primary/40", className)}
    >
      {children}
    </div>
  );
}

// Soltar em cima do link contaria como clique e trocaria de aba.
const blockClick = (e) => {
  e.preventDefault();
  e.stopPropagation();
};

/**
 * Abas na barra do topo: cada personagem, NPC, combate ou grupo aberto vira uma aba.
 * Clique para trocar, X (ou clique do meio) para fechar, + para abrir outro.
 * Arraste para mudar a ordem (no celular, segure e arraste).
 */
export default function CharacterTabs({ activeKey }) {
  const tabs = useCharTabs();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [addType, setAddType] = useState(() => activeKey?.split(":")[0] || "pc");
  const [menu, setMenu] = useState(null); // chave da aba com o menu de contexto
  const drag = useRef(null); // { moved } enquanto uma aba é arrastada
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }));
  const strip = useRef(null);
  const [width, setWidth] = useState(0);
  const [wide, setWide] = useState(() => typeof window === "undefined" || window.matchMedia("(min-width: 640px)").matches);
  const [moreOpen, setMoreOpen] = useState(false);

  // Mede o espaço da faixa de abas para saber quantas cabem.
  useEffect(() => {
    const el = strip.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const on = () => setWide(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);

  // Abas com largura fixa: as que não cabem vão para o botão "+N".
  // A aba ativa sempre fica entre as visíveis.
  const TAB_W = wide ? 150 : 52;
  const PIN_W = 40; // aba fixada: só o retrato
  const GAP = 4;
  const MORE_W = 48;
  // Celular apertado: o "+" vai para dentro da lista do "+N".
  const merged = !wide && tabs.length > 1 && width > 0 && width < 152;
  // Faixa minúscula (celular de 320 px) com uma aba só: o "+" sai para não cobrir o "×" da aba;
  // abrir outra continua pelo menu e pelas páginas.
  const tinyAlone = !wide && tabs.length === 1 && width > 0 && width < TAB_W + 8 + 36 + GAP * 2;
  const hideAdd = merged || tinyAlone;
  const ADD_W = hideAdd ? -GAP : 36; // botão "+" de abrir outra aba
  const fit = (w) => Math.max(1, Math.floor((w + GAP) / (TAB_W + GAP)));
  // No celular só a aba ativa tem o "×" (24 px) e ganha 8 px para caber: as outras ficam
  // inteiras como link (52 px de toque, em vez de 10 px espremidos ao lado do ×).
  const ACTIVE_X = wide ? 0 : 8;
  // As fixadas aparecem sempre; o resto divide o espaço que sobra.
  const pinned = tabs.filter((t) => t.pinned);
  const loose = tabs.filter((t) => !t.pinned);
  const active = tabs.find((t) => t.key === activeKey);
  const room = width - ADD_W - GAP - (active && !active.pinned ? ACTIVE_X : 0) - pinned.length * (PIN_W + GAP);
  let cap = width ? fit(room) : loose.length;
  if (cap < loose.length || merged) cap = fit(room - MORE_W - GAP); // é na lista que fica o "+"
  let shown = loose.slice(0, cap);
  if (active && !active.pinned && !shown.includes(active)) shown = [...shown.slice(0, cap - 1), active];
  const visible = [...pinned, ...shown];
  const hidden = loose.filter((t) => !shown.includes(t));

  const keys = visible.map((t) => t.key);
  const startDrag = () => {
    drag.current = { moved: false };
    window.addEventListener("click", blockClick, true);
  };
  const endDrag = (list, { active: a, over } = {}) => {
    drag.current = null;
    setTimeout(() => window.removeEventListener("click", blockClick, true), 60);
    if (a && over && a.id !== over.id) orderCharTabs(arrayMove(list, list.indexOf(a.id), list.indexOf(over.id)));
  };
  // Só na horizontal e sem sair da faixa de abas.
  // Dentro da faixa acompanha o dedo; nas pontas, resiste como elástico.
  const keepInStrip = ({ transform, draggingNodeRect: r }) => rubberbandInside(transform, r, strip.current?.getBoundingClientRect(), "x");
  const all = tabs.map((t) => t.key);
  const shift = (key, step) => {
    setMenu(null);
    const i = keys.indexOf(key);
    orderCharTabs(arrayMove(keys, i, i + step));
  };

  const close = (key) => {
    const next = closeCharTab(key);
    if (key === activeKey) navigate(next ? tabPath(next) : "/");
  };

  const pick = (type, c) => {
    openCharTab({ type, id: c.id, name: c.name, img: imgOf(type, c) }, activeKey);
    setAdding(false);
    navigate(tabPath({ type, id: c.id }));
  };

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <div ref={strip} className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
      {/* São links de navegação (com fechar e arrastar), não abas de verdade: nav + aria-current. */}
      <nav aria-label="Abas abertas" className="flex min-w-0 items-center gap-1">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[keepInStrip]}
          autoScroll={false}
          onDragStart={startDrag}
          onDragMove={({ delta }) => {
            if (drag.current && Math.abs(delta.x) > 4) {
              drag.current.moved = true;
              if (menu) setMenu(null);
            }
          }}
          onDragEnd={(e) => endDrag(keys, e)}
          onDragCancel={() => endDrag(keys)}
        >
        <SortableContext items={keys} strategy={horizontalListSortingStrategy}>
        <AnimatePresence initial={false}>
          {visible.map((t, i) => {
            const on = t.key === activeKey;
            const pin = !!t.pinned;
            return (
              <motion.div
                key={t.key}
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ ...SPRING }}
                className="shrink-0"
              >
                <SortableTab
                  id={t.key}
                  data-tab={t.key}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (!drag.current?.moved) setMenu(t.key);
                  }}
                >
                <Popover open={menu === t.key} onOpenChange={(v) => !v && setMenu(null)}>
                  <PopoverAnchor asChild>
                    <span
                      style={{ width: pin ? PIN_W : TAB_W + (on ? ACTIVE_X : 0) }}
                      className={cn(
                        "group relative flex h-9 items-center gap-1 rounded-lg border text-sm transition-colors sm:gap-1.5",
                        pin ? "justify-center px-0" : "pl-1.5 pr-1",
                        on ? "border-primary/50 bg-primary/12 font-semibold text-foreground" : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Link
                        to={tabPath(t)}
                        draggable={false}
                        aria-current={on ? "page" : undefined}
                        title={`${t.name} · ${KIND[t.type]?.one || ""}${pin ? " · fixada" : ""}`}
                        aria-label={pin ? `${t.name} (fixada)` : undefined}
                        onAuxClick={(e) => {
                          if (e.button === 1 && !pin) {
                            e.preventDefault();
                            close(t.key);
                          }
                        }}
                        className={cn("flex min-w-0 items-center gap-1.5 outline-none", pin ? "justify-center" : "flex-1")}
                      >
                        <Avatar type={t.type} img={t.img} name={t.name} className="size-6" />
                        {!pin && <span className="hidden truncate sm:inline">{t.name}</span>}
                      </Link>
                      {pin && <Pin aria-hidden className="pointer-events-none absolute right-0.5 top-0.5 size-2.5 rotate-45 text-muted-foreground" />}
                      {!pin && (wide || on) && (
                      <button
                        type="button"
                        aria-label={`Fechar ${t.name}`}
                        onClick={() => close(t.key)}
                        className={cn("grid size-6 shrink-0 place-items-center rounded sm:size-5 hover:bg-foreground/10", !on && "sm:opacity-0 sm:group-hover:opacity-100")}
                      >
                        <X className="size-3" />
                      </button>
                      )}
                      {on && <motion.span layoutId="char-tab-line" layoutDependency={activeKey} className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />}
                    </span>
                  </PopoverAnchor>
                  <PopoverContent align="start" className="tw z-[1200] w-48 p-1">
                    <button type="button" className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted" onClick={() => (setMenu(null), pinCharTab(t.key, !pin))}>
                      {pin ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />} {pin ? "Desafixar aba" : "Fixar aba"}
                    </button>
                    <button type="button" className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted" onClick={() => (setMenu(null), close(t.key))}>
                      Fechar aba
                    </button>
                    {[["esquerda", -1, i === 0 || (!pin && i === pinned.length)], ["direita", 1, i === visible.length - 1 || (pin && i === pinned.length - 1)]].map(([side, step, off]) => (
                      <button key={side} type="button" disabled={off} className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-40" onClick={() => shift(t.key, step)}>
                        Mover para a {side}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={tabs.length - pinned.length < (pin ? 1 : 2)}
                      className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-40"
                      onClick={() => {
                        setMenu(null);
                        closeOtherCharTabs(t.key);
                        if (t.key !== activeKey) navigate(tabPath(t));
                      }}
                    >
                      Fechar as outras
                    </button>
                    <button type="button" className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted" onClick={() => (setMenu(null), window.open(appUrl(tabPath(t)), "_blank"))}>
                      Abrir em nova janela
                    </button>
                  </PopoverContent>
                </Popover>
                </SortableTab>
              </motion.div>
            );
          })}
        </AnimatePresence>
        </SortableContext>
        </DndContext>
      </nav>
      {hidden.length > 0 && (
        <Popover open={moreOpen} onOpenChange={setMoreOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Mais ${hidden.length} abas`}
              title="Ver todas as abas abertas"
              className="flex h-9 shrink-0 items-center gap-0.5 rounded-lg border px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              style={{ width: MORE_W - 4 }}
            >
              +{hidden.length}
              <ChevronDown className="size-3" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="tw z-[1200] w-72 p-1">
            <p className="m-0 px-2 pb-1 pt-1.5 text-[0.6875rem] font-medium text-muted-foreground">Abas abertas · {wide ? "arraste" : "segure e arraste"} para mudar a ordem</p>
            <div className="max-h-80 overflow-y-auto overflow-x-hidden">
              <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[rubberbandListY]} onDragStart={startDrag} onDragEnd={(e) => endDrag(all, e)} onDragCancel={() => endDrag(all)}>
                <SortableContext items={all} strategy={verticalListSortingStrategy}>
                  {tabs.map((t) => (
                    <SortableTab key={t.key} id={t.key} axis="y" data-tab-row={t.key} onContextMenu={(e) => e.preventDefault()} className={cn("flex items-center gap-1 hover:bg-muted", t.key === activeKey && "bg-primary/10 font-semibold")}>
                      <Link to={tabPath(t)} draggable={false} aria-current={t.key === activeKey ? "page" : undefined} onClick={() => setMoreOpen(false)} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-1 pr-2 text-sm">
                        <GripVertical className="size-3.5 shrink-0 cursor-grab text-muted-foreground/60" />
                        <Avatar type={t.type} img={t.img} name={t.name} className="size-6" />
                        <span className="min-w-0 flex-1 truncate">{t.name}</span>
                        {t.pinned && <Pin aria-label="fixada" className="size-3 shrink-0 rotate-45 text-muted-foreground" />}
                        <span className="shrink-0 text-[0.625rem] font-normal text-muted-foreground">{KIND[t.type]?.one}</span>
                      </Link>
                      <button type="button" aria-label={`Fechar ${t.name}`} onClick={() => close(t.key)} className="mr-1 grid size-7 shrink-0 place-items-center rounded text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
                        <X className="size-3.5" />
                      </button>
                    </SortableTab>
                  ))}
                </SortableContext>
              </DndContext>
            </div>
            {merged && (
              <button type="button" onClick={() => (setMoreOpen(false), setTimeout(() => setAdding(true), 0))} className="mt-1 flex min-h-10 w-full items-center gap-2 rounded-md border-t px-2 text-left text-sm font-medium hover:bg-muted">
                <Plus className="size-4" /> Abrir outra aba
              </button>
            )}
          </PopoverContent>
        </Popover>
      )}
      <Popover open={adding} onOpenChange={setAdding}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Abrir outra aba"
            title="Abrir personagem, NPC, combate ou mesa"
            tabIndex={hideAdd ? -1 : undefined}
            aria-hidden={tinyAlone || undefined}
            className={cn("grid h-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", hideAdd ? "pointer-events-none -ml-1 w-0 overflow-hidden opacity-0" : "w-8")}
          >
            <Plus className="size-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="tw z-[1200] w-80 p-2">
          <div className="mb-2 grid auto-cols-fr grid-flow-col gap-0.5 rounded-lg bg-muted p-0.5" role="tablist" aria-label="Tipo">
            {TYPES.map(([id, K]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={addType === id}
                onClick={() => setAddType(id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1.5 text-[0.6875rem] font-medium transition-colors",
                  addType === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <K.icon className="size-3.5" /> {K.label}
              </button>
            ))}
          </div>
          {adding && <OpenList key={addType} type={addType} openKeys={tabs.map((t) => t.key)} onPick={pick} />}
        </PopoverContent>
      </Popover>
      </div>
    </div>
  );
}
