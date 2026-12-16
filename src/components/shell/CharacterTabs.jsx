import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Search, UserRound, X } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { appUrl } from "@/lib/appUrl";
import { firestore, auth } from "@/firebase";
import { collection, query, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { closeCharTab, closeOtherCharTabs, moveCharTab, openCharTab, useCharTabs } from "@/libs/charTabs";

function Avatar({ img, name, className }) {
  const [bad, setBad] = useState(false);
  return img && !bad ? (
    <img src={img} alt="" onError={() => setBad(true)} className={cn("shrink-0 rounded-full object-cover", className)} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground", className)}>
      {(name || "?").trim().charAt(0).toUpperCase() || <UserRound className="size-3" />}
    </span>
  );
}

/** Lista dos seus personagens para abrir em uma nova aba (só carrega quando aberta). */
function OpenList({ openIds, activeId, onPick }) {
  const [user] = useAuthState(auth);
  const q = useMemo(() => (user ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null), [user]);
  const [list, loading] = useCollectionData(q, { idField: "id" });
  const [text, setText] = useState("");
  const shown = (list || [])
    .filter((c) => !text.trim() || String(c.name || "").toLowerCase().includes(text.trim().toLowerCase()))
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "pt-BR"));
  return (
    <div className="flex flex-col gap-1.5">
      <label className="relative">
        <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Buscar personagem"
          className="h-8 w-full rounded-md border bg-background pl-7 pr-2 text-sm outline-none focus:border-primary"
        />
      </label>
      <div className="max-h-72 overflow-y-auto">
        {loading && !list ? (
          <p className="px-2 py-3 text-center text-xs text-muted-foreground">Carregando…</p>
        ) : shown.length === 0 ? (
          <p className="px-2 py-3 text-center text-xs text-muted-foreground">Nenhum personagem encontrado.</p>
        ) : (
          shown.map((c) => {
            const open = openIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onPick(c)}
                className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted", c.id === activeId && "bg-primary/10")}
              >
                <Avatar img={c.info?.imgurl} name={c.name} className="size-6" />
                <span className="min-w-0 flex-1 truncate">{c.name || "Sem nome"}</span>
                <span className="shrink-0 text-[10px] text-muted-foreground">Nv {c.lvl}</span>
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
 * Abas de personagens na barra do topo: cada ficha aberta vira uma aba.
 * Clique para trocar, X (ou clique do meio) para fechar, + para abrir outra.
 */
export default function CharacterTabs({ activeId }) {
  const tabs = useCharTabs();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [menu, setMenu] = useState(null); // id da aba com o menu de contexto
  const drag = useRef(null);
  const scroller = useRef(null);

  // Mantém a aba ativa visível quando há muitas.
  useEffect(() => {
    const el = scroller.current?.querySelector(`[data-tab="${activeId}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeId, tabs.length]);

  const close = (id) => {
    const next = closeCharTab(id);
    if (id === activeId) navigate(next ? `/pc-gallery/${next}` : "/pc-gallery");
  };

  const pick = (c) => {
    openCharTab({ id: c.id, name: c.name, img: c.info?.imgurl || "" }, activeId);
    setAdding(false);
    navigate(`/pc-gallery/${c.id}`);
  };

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <div ref={scroller} role="tablist" aria-label="Personagens abertos" className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <AnimatePresence initial={false}>
          {tabs.map((t, i) => {
            const on = t.id === activeId;
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
                data-tab={t.id}
                draggable
                onDragStart={() => (drag.current = i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (drag.current != null) moveCharTab(drag.current, i);
                  drag.current = null;
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setMenu(t.id);
                }}
                className="shrink-0"
              >
                <Popover open={menu === t.id} onOpenChange={(v) => !v && setMenu(null)}>
                  <PopoverAnchor asChild>
                    <span
                      className={cn(
                        "group relative flex h-9 max-w-[180px] items-center gap-1.5 rounded-lg border pl-1.5 pr-1 text-sm transition-colors",
                        on ? "border-primary/50 bg-primary/12 font-semibold text-foreground" : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Link
                        to={`/pc-gallery/${t.id}`}
                        role="tab"
                        aria-selected={on}
                        title={t.name}
                        onAuxClick={(e) => {
                          if (e.button === 1) {
                            e.preventDefault();
                            close(t.id);
                          }
                        }}
                        className="flex min-w-0 items-center gap-1.5 outline-none"
                      >
                        <Avatar img={t.img} name={t.name} className="size-6" />
                        <span className="hidden truncate sm:inline">{t.name}</span>
                      </Link>
                      <button
                        type="button"
                        aria-label={`Fechar ${t.name}`}
                        onClick={() => close(t.id)}
                        className={cn("grid size-5 shrink-0 place-items-center rounded hover:bg-foreground/10", !on && "sm:opacity-0 sm:group-hover:opacity-100")}
                      >
                        <X className="size-3" />
                      </button>
                      {on && <motion.span layoutId="char-tab-line" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />}
                    </span>
                  </PopoverAnchor>
                  <PopoverContent align="start" className="tw z-[1200] w-48 p-1">
                    <button type="button" className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted" onClick={() => (setMenu(null), close(t.id))}>
                      Fechar aba
                    </button>
                    <button
                      type="button"
                      disabled={tabs.length < 2}
                      className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-40"
                      onClick={() => {
                        setMenu(null);
                        closeOtherCharTabs(t.id);
                        if (t.id !== activeId) navigate(`/pc-gallery/${t.id}`);
                      }}
                    >
                      Fechar as outras
                    </button>
                    <button type="button" className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted" onClick={() => (setMenu(null), window.open(appUrl(`/pc-gallery/${t.id}`), "_blank"))}>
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
            aria-label="Abrir outro personagem"
            title="Abrir outro personagem"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="tw z-[1200] w-72 p-2">
          {adding && <OpenList openIds={tabs.map((t) => t.id)} activeId={activeId} onPick={pick} />}
        </PopoverContent>
      </Popover>
    </div>
  );
}
