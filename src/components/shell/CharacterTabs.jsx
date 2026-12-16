import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Ghost, Plus, Search, Swords, UserRound, X } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { appUrl } from "@/lib/appUrl";
import { firestore, auth } from "@/firebase";
import { collection, query, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { closeCharTab, closeOtherCharTabs, moveCharTab, openCharTab, tabKey, tabPath, useCharTabs } from "@/libs/charTabs";

/** Ícone e cor de cada tipo de aba. */
const KIND = {
  pc: { icon: UserRound, label: "Personagens", one: "personagem", collection: "player-personal", cls: "" },
  npc: { icon: Ghost, label: "NPCs", one: "NPC", collection: "npc-personal", cls: "bg-violet-500 text-white" },
  combat: { icon: Swords, label: "Combates", one: "combate", collection: "encounters", cls: "bg-rose-500 text-white" },
};

function Avatar({ type = "pc", img, name, className }) {
  const [bad, setBad] = useState(false);
  const K = KIND[type] || KIND.pc;
  if (type === "combat")
    return (
      <span className={cn("grid shrink-0 place-items-center rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400", className)}>
        <Swords className="size-3.5" />
      </span>
    );
  return (
    <span className={cn("relative shrink-0", className)}>
      {img && !bad ? (
        <img src={img} alt="" onError={() => setBad(true)} className="size-full rounded-full object-cover" />
      ) : (
        <span className="grid size-full place-items-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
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

/** Lista para abrir em uma nova aba (só carrega quando aberta). */
function OpenList({ type, openKeys, onPick }) {
  const [user] = useAuthState(auth);
  const K = KIND[type];
  const q = useMemo(() => (user ? query(collection(firestore, K.collection), where("uid", "==", user.uid)) : null), [user, K.collection]);
  const [list, loading] = useCollectionData(q, { idField: "id" });
  const [text, setText] = useState("");
  const shown = (list || [])
    .filter((c) => !text.trim() || String(c.name || "").toLowerCase().includes(text.trim().toLowerCase()))
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "pt-BR"));
  const meta = (c) =>
    type === "combat"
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
                <Avatar type={type} img={type === "pc" ? c.info?.imgurl : c.imgurl} name={c.name} className="size-6" />
                <span className="min-w-0 flex-1 truncate">{c.name || "Sem nome"}</span>
                <span className="shrink-0 text-[10px] text-muted-foreground">{meta(c)}</span>
                {open && <span className="shrink-0 rounded bg-muted px-1 text-[10px] text-muted-foreground">aberta</span>}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

/**
 * Abas na barra do topo: cada personagem, NPC ou combate aberto vira uma aba.
 * Clique para trocar, X (ou clique do meio) para fechar, + para abrir outro.
 */
export default function CharacterTabs({ activeKey }) {
  const tabs = useCharTabs();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [addType, setAddType] = useState(() => activeKey?.split(":")[0] || "pc");
  const [menu, setMenu] = useState(null); // chave da aba com o menu de contexto
  const drag = useRef(null);
  const scroller = useRef(null);

  // Mantém a aba ativa visível quando há muitas.
  useEffect(() => {
    const el = scroller.current?.querySelector(`[data-tab="${CSS.escape(activeKey || "")}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeKey, tabs.length]);

  const close = (key) => {
    const next = closeCharTab(key);
    if (key === activeKey) navigate(next ? tabPath(next) : "/");
  };

  const pick = (type, c) => {
    openCharTab({ type, id: c.id, name: c.name, img: type === "pc" ? c.info?.imgurl || "" : c.imgurl || "" }, activeKey);
    setAdding(false);
    navigate(tabPath({ type, id: c.id }));
  };

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <div ref={scroller} role="tablist" aria-label="Abas abertas" className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <AnimatePresence initial={false}>
          {tabs.map((t, i) => {
            const on = t.key === activeKey;
            return (
              <motion.div
                key={t.key}
                layout
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
                data-tab={t.key}
                draggable
                onDragStart={() => (drag.current = i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (drag.current != null) moveCharTab(drag.current, i);
                  drag.current = null;
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setMenu(t.key);
                }}
                className="shrink-0"
              >
                <Popover open={menu === t.key} onOpenChange={(v) => !v && setMenu(null)}>
                  <PopoverAnchor asChild>
                    <span
                      className={cn(
                        "group relative flex h-9 max-w-[180px] items-center gap-1.5 rounded-lg border pl-1.5 pr-1 text-sm transition-colors",
                        on ? "border-primary/50 bg-primary/12 font-semibold text-foreground" : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Link
                        to={tabPath(t)}
                        role="tab"
                        aria-selected={on}
                        title={`${t.name} · ${KIND[t.type]?.one || ""}`}
                        onAuxClick={(e) => {
                          if (e.button === 1) {
                            e.preventDefault();
                            close(t.key);
                          }
                        }}
                        className="flex min-w-0 items-center gap-1.5 outline-none"
                      >
                        <Avatar type={t.type} img={t.img} name={t.name} className="size-6" />
                        <span className="hidden truncate sm:inline">{t.name}</span>
                      </Link>
                      <button
                        type="button"
                        aria-label={`Fechar ${t.name}`}
                        onClick={() => close(t.key)}
                        className={cn("grid size-5 shrink-0 place-items-center rounded hover:bg-foreground/10", !on && "sm:opacity-0 sm:group-hover:opacity-100")}
                      >
                        <X className="size-3" />
                      </button>
                      {on && <motion.span layoutId="char-tab-line" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />}
                    </span>
                  </PopoverAnchor>
                  <PopoverContent align="start" className="tw z-[1200] w-48 p-1">
                    <button type="button" className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted" onClick={() => (setMenu(null), close(t.key))}>
                      Fechar aba
                    </button>
                    <button
                      type="button"
                      disabled={tabs.length < 2}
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
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <Popover open={adding} onOpenChange={setAdding}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Abrir outra aba"
            title="Abrir personagem, NPC ou combate"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="tw z-[1200] w-80 p-2">
          <div className="mb-2 grid grid-cols-3 gap-0.5 rounded-lg bg-muted p-0.5" role="tablist" aria-label="Tipo">
            {Object.entries(KIND).map(([id, K]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={addType === id}
                onClick={() => setAddType(id)}
                className={cn(
                  "flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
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
  );
}
