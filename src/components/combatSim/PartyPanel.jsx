import React, { useEffect, useMemo, useState } from "react";
import { Backpack, Check, Clock, Droplet, Hand, Heart, HeartCrack, Plus, Swords, Skull, UserPlus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { HitSpot, TrailFill } from "../battle/HitFx";
import { firestore } from "../../firebase";
import { doc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { useGroups } from "@local-db/groups";

const CONDITIONS = [
  ["slow", "Lento"],
  ["dazed", "Atordoado"],
  ["weak", "Fraco"],
  ["shaken", "Abalado"],
  ["enraged", "Furioso"],
  ["poisoned", "Envenenado"],
];

function Bar({ icon: Icon, value, max, color, label }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-1.5" title={`${label}: ${value}/${max}`}>
      <Icon className="size-3 shrink-0" style={{ color }} />
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <TrailFill pct={pct} color={color} />
      </div>
      <span className="w-12 shrink-0 text-right text-[10px] font-semibold tabular-nums">
        {value}
        <span className="font-normal text-muted-foreground">/{max}</span>
      </span>
    </div>
  );
}

/** Um personagem do grupo no encontro, com PV/PM/PI ao vivo da ficha. */
function PartyMember({ member, onRemove, onToggleTurn, readOnly, live, onBase }) {
  const [pc, loading] = useDocumentData(doc(firestore, "player-personal", member.id), { idField: "id" });
  // Com quantos PV, PM e PI entrou na luta, para o resumo do fim.
  const st = pc?.stats;
  useEffect(() => {
    if (!readOnly && !member.base && st?.hp) onBase?.(member.id, { hp: st.hp.current, mp: st.mp?.current ?? 0, ip: st.ip?.current ?? 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!st, !!member.base]);
  if (loading && !pc) return <div className="h-[104px] w-56 shrink-0 animate-pulse rounded-xl bg-muted" />;
  if (!pc)
    return (
      <div className="flex h-[104px] w-56 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed text-center text-xs text-muted-foreground">
        Ficha indisponível
        {!readOnly && (
          <button type="button" onClick={onRemove} className="text-destructive hover:underline">
            Tirar do encontro
          </button>
        )}
      </div>
    );
  // Com o combate aberto, os números vêm junto dele e chegam antes da ficha.
  const now = (k) => (live?.state?.v?.[k] ? { current: live.state.v[k][0], max: live.state.v[k][1] } : pc.stats?.[k] || { current: 0, max: 0 });
  const hp = now("hp");
  const mp = now("mp");
  const ip = now("ip");
  const down = hp.max > 0 && hp.current <= 0;
  const crisis = !down && hp.max > 0 && hp.current <= Math.floor(hp.max / 2);
  const conds = CONDITIONS.filter(([k]) => (live?.state ? live.state.c?.includes(k) : pc.statuses?.[k]));
  return (
    <div
      className={cn(
        "relative flex w-56 shrink-0 flex-col gap-1.5 rounded-xl border bg-card p-2 transition-[background-color,border-color,opacity,filter] duration-700",
        crisis && "border-rose-500/50 bg-rose-500/5",
        down && "opacity-60 grayscale",
        member.acted && "ring-1 ring-primary/40",
        live?.turn && "border-emerald-500/60 ring-2 ring-emerald-500/40"
      )}
    >
      <div className="flex items-center gap-2">
        <HitSpot key={live?.state ? "live" : "ficha"} value={hp.max > 0 ? hp.current : null} className="size-9">
        <span className="relative block size-9 overflow-hidden rounded-lg bg-muted">
          {pc.info?.imgurl ? (
            <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${pc.info.imgurl}")` }} />
          ) : (
            <span className="grid size-full place-items-center text-xs font-bold">{(pc.name || "?").slice(0, 2).toUpperCase()}</span>
          )}
        </span>
        </HitSpot>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight">{pc.name || "Sem nome"}</p>
          <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
            Nv {pc.lvl ?? 5}
            {crisis && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-rose-600 dark:text-rose-400">
                <HeartCrack className="size-3" /> Crise
              </span>
            )}
            {down && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-rose-600 dark:text-rose-400">
                <Skull className="size-3" /> Caído
              </span>
            )}
          </p>
        </div>
        {!readOnly && (
          <>
            <button
              type="button"
              onClick={onToggleTurn}
              title={member.acted ? "Já agiu nesta rodada" : "Marcar que agiu nesta rodada"}
              className={cn(
                "grid size-6 place-items-center rounded-md border text-[10px]",
                member.acted ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Check className="size-3.5" />
            </button>
            <button type="button" onClick={onRemove} className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Tirar do encontro">
              <X className="size-3.5" />
            </button>
          </>
        )}
      </div>
      <Bar icon={Heart} label="PV" value={hp.current} max={hp.max} color="#e11d48" />
      <Bar icon={Droplet} label="PM" value={mp.current} max={mp.max} color="#0284c7" />
      <Bar icon={Backpack} label="PI" value={ip.current} max={ip.max} color="#059669" />
      {conds.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {conds.map(([k, l]) => (
            <span key={k} className="rounded bg-amber-500/15 px-1 text-[9px] font-semibold text-amber-700 dark:text-amber-300">
              {l}
            </span>
          ))}
        </div>
      )}
      {live && !readOnly && (
        <div className="mt-auto flex gap-1.5">
          <button type="button" aria-pressed={live.turn} onClick={live.onTurn} title="Avisa a mesa de quem é a vez" className={cn("inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-md border text-[11px] font-semibold", live.turn ? "border-emerald-600 bg-emerald-600 text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            <Hand className="size-3" /> {live.turn ? "Na vez" : "É a vez"}
          </button>
          <button type="button" onClick={live.onHit} title="Dano, cura ou condição" className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-md border text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
            <Swords className="size-3" /> Dano
          </button>
        </div>
      )}
      {live?.hit && (
        <p className="m-0 flex items-center gap-1 text-[11px]">
          {live.hit.status === "pending" ? (
            <>
              <Clock className="size-3 shrink-0 text-amber-600" /> <span className="min-w-0 flex-1">Esperando aceitar{live.hit.amount ? ` (${live.hit.amount})` : ""}</span>
              <button type="button" className="text-muted-foreground hover:text-foreground hover:underline" onClick={() => live.onCancel(live.hit.id)}>Cancelar</button>
            </>
          ) : live.hit.status === "accepted" ? (
            <span className="text-muted-foreground">Aceitou: <b className="text-foreground">{live.hit.taken || "feito"}</b></span>
          ) : (
            <span className="text-muted-foreground">Recusou o último</span>
          )}
        </p>
      )}
    </div>
  );
}

/**
 * Personagens dos grupos em que você é mestre, dentro do encontro. Os números
 * vêm da ficha de cada jogador, ao vivo (quem altera é o jogador).
 */
export default function PartyPanel({ party = [], onChange, readOnly, live = null, onBase }) {
  const { groups } = useGroups();
  const mastered = useMemo(() => (groups || []).filter((g) => g.isOwner), [groups]);
  const [open, setOpen] = useState(false);
  const ids = new Set(party.map((m) => m.id));
  const toggle = (c, groupId) =>
    onChange(ids.has(c.id) ? party.filter((m) => m.id !== c.id) : [...party, { id: c.id, groupId, acted: false }]);
  const addGroup = (g) => {
    const extra = (g.characters || []).filter((c) => !ids.has(c.id)).map((c) => ({ id: c.id, groupId: g.id, acted: false }));
    onChange([...party, ...extra]);
  };
  if (readOnly && !party.length) return null;

  return (
    <div className="tw rounded-2xl border bg-card/70 p-2.5">
      <div className="mb-2 flex items-center gap-2">
        <Users className="size-4 text-primary" />
        <p className="text-sm font-semibold">Jogadores</p>
        <span className="rounded-md bg-muted px-1.5 text-[11px] font-semibold tabular-nums text-muted-foreground">{party.length}</span>
        {party.some((m) => m.acted) && !readOnly && (
          <button type="button" onClick={() => onChange(party.map((m) => ({ ...m, acted: false })))} className="text-[11px] text-muted-foreground hover:text-foreground">
            Limpar turnos
          </button>
        )}
        {!readOnly && mastered.length > 0 && (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button size="sm" variant="outline" className="ml-auto h-7">
                <UserPlus className="size-3.5" /> Adicionar do grupo
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="tw w-80 p-0">
              <div className="border-b px-3 py-2">
                <p className="text-sm font-semibold">Grupos em que você é mestre</p>
                <p className="text-[11px] text-muted-foreground">Marque quem participa deste encontro.</p>
              </div>
              <div className="max-h-80 overflow-y-auto p-1.5">
                {mastered.map((g) => (
                  <div key={g.id} className="mb-1.5">
                    <div className="flex items-center justify-between px-1.5 py-1">
                      <span className="truncate text-xs font-semibold text-muted-foreground">{g.name}</span>
                      {(g.characters || []).some((c) => !ids.has(c.id)) && (
                        <button type="button" onClick={() => addGroup(g)} className="text-[11px] font-medium text-primary hover:underline">
                          <Plus className="mr-0.5 inline size-3" />
                          Todos
                        </button>
                      )}
                    </div>
                    {(g.characters || []).length ? (
                      (g.characters || []).map((c) => {
                        const on = ids.has(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => toggle(c, g.id)}
                            className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted", on && "bg-primary/10")}
                          >
                            <span className={cn("grid size-4 place-items-center rounded border", on && "border-primary bg-primary text-primary-foreground")}>
                              {on && <Check className="size-3" />}
                            </span>
                            <span className="min-w-0 flex-1 truncate">{c.name}</span>
                            <span className="text-[10px] text-muted-foreground">Nv {c.lvl ?? "?"}</span>
                          </button>
                        );
                      })
                    ) : (
                      <p className="px-2 py-1 text-xs text-muted-foreground">Nenhum personagem neste grupo.</p>
                    )}
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
      {party.length ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {party.map((m) => (
            <PartyMember
              key={m.id}
              member={m}
              readOnly={readOnly}
              onBase={onBase}
              live={live && m.groupId === live.groupId ? { state: live.states[m.id], turn: live.turn === m.id, hit: live.hits.filter((h) => h.charId === m.id && h.status !== "cancelled").at(-1), onTurn: () => live.onTurn(m.id), onHit: () => live.onHit(m.id), onCancel: live.onCancel } : null}
              onRemove={() => onChange(party.filter((x) => x.id !== m.id))}
              onToggleTurn={() => onChange(party.map((x) => (x.id === m.id ? { ...x, acted: !x.acted } : x)))}
            />
          ))}
        </div>
      ) : mastered.length ? (
        <p className="text-xs text-muted-foreground">Adicione os personagens do seu grupo para acompanhar PV, PM e PI deles durante a luta.</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Para trazer jogadores, você precisa ser o mestre de um grupo (aba Grupos). Os personagens desse grupo aparecem aqui.
        </p>
      )}
    </div>
  );
}
