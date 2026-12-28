import React, { useState, useEffect } from "react";
import { HoldButton } from "@/components/ui/fx-buttons";
import { removeDocs } from "@/lib/undoRemove";
import { closeCharTab } from "../../libs/charTabs";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/Layout";
import SettingsDialog from "../../components/combatSim/SettingsDialog";
import NewEncounterDialog from "@/components/combatSim/NewEncounterDialog";
import { t } from "../../translation/translate";
import { globalConfirm } from "../../utility/globalConfirm";
import PageHeader from "@/components/shell/PageHeader";
import { toast } from "@/components/shell/toast";
import { Button as UIButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CardContext, CardMenu } from "@/components/shell/CardMenu";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Clock3, Copy, Crown, Dices, History, NotebookPen, Play, Plus, Search, Settings2, Skull, Swords, Trash2, UsersRound } from "lucide-react";
import { useAuthState } from "@local-db/hooks-auth";
import { auth, firestore } from "../../firebase";
import { SignIn } from "../../components/auth";
import {
  collection,
  query,
  where,
  addDoc,
  doc,
} from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { closeBattle, useLiveBattles } from "@local-db/battles";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { clearHistory, removeFromHistory, useCombatHistory } from "@/lib/combatHistory";
import { CombatIcon } from "@/components/combatSim/CombatLookDialog";
import { SPRING } from "@/lib/motion";

// Quantos encontros cada pessoa pode guardar.
const MAX_ENCOUNTERS = 50;

export default function CombatSimulatorEncounters() {
  const [user, loading] = useAuthState(auth);
  return <Layout fullWidth={user}>{user ? <CombatSimEncounters user={user} /> : !loading && <SignIn />}</Layout>;
}

const CombatSimEncounters = ({ user }) => {
  const encountersRef = collection(firestore, "encounters");
  const encountersQuery = query(encountersRef, where("uid", "==", user.uid));
  const [encountersList, loading] = useCollectionData(encountersQuery, {
    idField: "id",
  });

  const [encounters, setEncounters] = useState([]);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  // NPCs da pessoa, para mostrar quem está em cada encontro.
  const [npcList] = useCollectionData(query(collection(firestore, "npc-personal"), where("uid", "==", user.uid)), { idField: "id" });
  const npcsById = React.useMemo(() => Object.fromEntries((npcList || []).map((n) => [n.id, n])), [npcList]);
  const [settingsOpen, setSettingsOpen] = useState(false); // State for settings dialog
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && encountersList) {
      const sortedEncounters = [...encountersList].sort(
        (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
      );
      setEncounters(sortedEncounters);
    }
  }, [encountersList, loading]);

  const handleSaveEncounter = async (data) => {
    if (encounters.length >= MAX_ENCOUNTERS) return;
    try {
      const ref = await addDoc(collection(firestore, "encounters"), { ...data, uid: user.uid });
      toast.success(t("combat_sim_encounter_created"));
      setCreating(false);
      handleNavigateToEncounter(ref.id);
    } catch (e) {
      console.error("Error saving encounter:", e);
      toast.error(t("combat_sim_error_creating_encounter"));
    }
  };

  const handleDeleteEncounter = async (id) => {
    const confirmDelete = await globalConfirm(
      t("combat_sim_delete_encounter_confirm")
    );

    if (!confirmDelete) return;

    const docRef = doc(firestore, "encounters", id);
    try {
      const enc = encounters.find((x) => x.id === id);
      const live = enc?.live;
      if (live) closeBattle(live.groupId, id).catch(() => {});
      // Se voltar, volta fechado para a mesa.
      await removeDocs(docRef, enc?.name || "encontro", { restore: ({ live: _l, init: _i, turn: _t, ...d }) => d });
      closeCharTab(`combat:${id}`);
    } catch (e) {
      console.error("Error deleting encounter:", e);
      toast.error(t("combat_sim_error_deleting_encounter"));
    }
  };

  const handleNavigateToEncounter = (id) => {
    navigate(`/combat-sim/${id}`, {
      state: {
        from: "/combat-sim",
      },
    });
  };


  const full = encounters.length >= MAX_ENCOUNTERS;

  const duplicate = async (enc) => {
    if (full) return;
    const copy = { ...enc };
    delete copy.id;
    for (const k of ["live", "init", "turn", "first", "surprise", "tally", "turnLog", "lastRound", "timers", "fightAt", "roundAt", "ultimaLog", "blitzLog", "lastAutoSaved"]) delete copy[k]; // a cópia começa do zero para a mesa
    copy.party = (copy.party || []).map(({ base: _b, ...m }) => ({ ...m, acted: false }));
    const now = new Date().toISOString();
    try {
      await addDoc(collection(firestore, "encounters"), {
        ...copy,
        name: `${enc.name || "Encontro"} (cópia)`,
        createdAt: now,
        updatedAt: now,
        uid: user.uid,
      });
      toast.success("Encontro duplicado");
    } catch (e) {
      console.error(e);
      toast.error(t("combat_sim_error_creating_encounter"));
    }
  };

  const menuOf = (enc) => (K) => (
    <>
      <K.Item onSelect={() => handleNavigateToEncounter(enc.id)}><Play /> Abrir</K.Item>
      <K.Item disabled={full} onSelect={() => duplicate(enc)}><Copy /> Duplicar</K.Item>
      <K.Sep />
      <K.Item variant="destructive" onSelect={() => handleDeleteEncounter(enc.id)}><Trash2 /> Excluir</K.Item>
    </>
  );

  // Mesas: só quem é mestre de uma mesa cria combates (no modo local, sem mesas, qualquer um).
  const { groups: groupList, loaded: groupsLoaded } = useGroups();
  const groups = groupList || [];
  const canCreate = !GROUPS_AVAILABLE || groups.some((g) => g.isOwner);
  const groupName = (gid) => (gid ? groups.find((g) => g.id === gid)?.name || "Mesa" : "Sem mesa");

  // Uma lista só: os encontros da pessoa (mestre) e os combates abertos em que ela joga.
  const live = useLiveBattles();
  const history = useCombatHistory();
  const items = React.useMemo(() => {
    const own = encounters.map((enc) => {
      const npcs = Array.isArray(enc.selectedNPCs) ? enc.selectedNPCs : [];
      return {
        kind: "own",
        key: `own:${enc.id}`,
        id: enc.id,
        name: enc.name || "Sem nome",
        round: enc.round || 1,
        at: new Date(enc.updatedAt || enc.lastAutoSaved || enc.createdAt || 0).getTime(),
        groupId: enc.live?.groupId || (enc.party || []).find((m) => m.groupId)?.groupId || enc.liveDefaults?.groupId || null,
        live: !!enc.live,
        npcs: npcs.length,
        enc,
      };
    });
    const playing = live
      .filter((b) => !b.own && b.encounterId)
      .map((b) => ({ kind: "player", key: `${b.groupId}~${b.encounterId}`, id: b.encounterId, name: b.title || "Combate", round: b.round || 1, at: b.openedAt || 0, groupId: b.groupId, live: true, img: b.img, icon: b.icon, npcs: 0 }));
    const ended = history
      .filter((h) => h.endedAt)
      .map((h) => ({ kind: "ended", master: h.role === "master", key: h.key, id: h.encounterId, name: h.title || "Combate", round: h.round || 1, at: h.endedAt, groupId: h.groupId, img: h.img, icon: h.icon, npcs: 0, h }));
    return { active: [...own, ...playing], ended };
  }, [encounters, live, history]);

  const [view, setView] = useListPrefs();
  const set = (patch) => setView({ ...view, ...patch });
  const base = view.tab === "ended" ? items.ended : items.active;
  const q = search.trim().toLowerCase();
  const shown = base
    .filter((x) => !q || x.name.toLowerCase().includes(q) || groupName(x.groupId).toLowerCase().includes(q))
    .filter((x) => view.mesa === "all" || (view.mesa === "none" ? !x.groupId : x.groupId === view.mesa))
    .filter((x) => view.tab === "ended" || view.role === "all" || (view.role === "master" ? x.kind === "own" : x.kind === "player"))
    .filter((x) => view.tab === "ended" || view.status === "all" || (view.status === "live" ? x.live : !x.live))
    .sort((a, b) =>
      sortBy === "name" ? a.name.localeCompare(b.name, "pt-BR") : sortBy === "round" ? b.round - a.round : sortBy === "npcs" ? b.npcs - a.npcs : b.at - a.at
    );
  // Mesas presentes na lista (para o filtro e para os grupos).
  const mesas = [...new Set(base.map((x) => x.groupId || "none"))].sort((a, b) => (a === "none" ? 1 : b === "none" ? -1 : groupName(a).localeCompare(groupName(b), "pt-BR")));
  const sections = view.byMesa
    ? mesas.map((m) => ({ id: m, title: groupName(m === "none" ? null : m), list: shown.filter((x) => (x.groupId || "none") === m) })).filter((s) => s.list.length)
    : [{ id: "all", title: null, list: shown }];

  const tileOf = (x, i) =>
    x.kind === "own" ? (
      <CardContext items={menuOf(x.enc)}>
        <EncounterTile enc={x.enc} index={i} npcsById={npcsById} live={x.live} mesa={x.groupId ? groupName(x.groupId) : null} onOpen={() => handleNavigateToEncounter(x.id)} menu={<CardMenu items={menuOf(x.enc)} />} />
      </CardContext>
    ) : (
      <PlayerTile item={x} index={i} mesa={groupName(x.groupId)} onOpen={x.kind === "player" || (x.master && encounters.some((e) => e.id === x.id)) ? () => navigate(`/combat-sim/${x.id}`) : null} onForget={x.kind === "ended" ? () => (removeFromHistory(x.key), toast(`${x.name} saiu do histórico`)) : null} />
    );

  const chip = (on) => cn("h-8 px-2.5 text-xs font-medium first:rounded-l-lg last:rounded-r-lg", on ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground");
  const playingCount = items.active.filter((x) => x.kind === "player").length;

  return (
    <div className="tw mx-auto max-w-6xl px-1 py-2">
      <PageHeader
        title="Combate"
        description={canCreate ? `Encontros salvos: ${encounters.length} de ${MAX_ENCOUNTERS}${playingCount ? ` · jogando em ${playingCount}` : ""}. Abra um para controlar rodadas, PV e turnos.` : "Os combates das suas mesas aparecem aqui. Abra um para acompanhar e agir."}
        actions={
          canCreate && (
            <UIButton variant="outline" onClick={() => setSettingsOpen(true)}>
              <Settings2 /> Configurações
            </UIButton>
          )
        }
      />

      {/* Novo encontro: só para quem é mestre de alguma mesa */}
      {canCreate ? (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Swords className="size-4" />
          </span>
          <div className="min-w-48 flex-1">
            <p className="m-0 text-sm font-semibold">{full ? `Limite de ${MAX_ENCOUNTERS} encontros atingido` : "Novo confronto"}</p>
            <p className="m-0 text-xs text-muted-foreground">{full ? "Exclua um encontro antigo para criar outro." : "Dê um nome, escolha a mesa e monte os lados no painel do combate."}</p>
          </div>
          <UIButton type="button" disabled={full} onClick={() => setCreating(true)}>
            <Plus /> Criar encontro
          </UIButton>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" title={`${encounters.length}/${MAX_ENCOUNTERS}`}>
            <div
              className={cn("h-full w-full origin-left rounded-full transition-[transform,background-color] duration-300 ease-[var(--aq-ease-out)]", full ? "bg-rose-500" : encounters.length > MAX_ENCOUNTERS * 0.8 ? "bg-amber-500" : "bg-primary")}
              style={{ transform: `scaleX(${Math.min(1, encounters.length / MAX_ENCOUNTERS)})` }}
            />
          </div>
        </div>
      ) : (
        groupsLoaded && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed bg-card p-3 text-sm">
            <UsersRound className="size-5 shrink-0 text-muted-foreground" />
            <span className="min-w-48 flex-1 text-muted-foreground">Para criar combates, você precisa ser mestre de uma mesa.</span>
            <UIButton size="sm" variant="outline" className="aq-arrow" onClick={() => navigate("/groups")}>Ir para as mesas <ArrowRight /></UIButton>
          </div>
        )
      )}

      {/* Ativos e encerrados */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Combates" className="inline-flex rounded-lg bg-muted p-0.5 text-sm font-medium">
          {[["active", "Ativos", items.active.length], ["ended", "Encerrados", items.ended.length]].map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={view.tab === id} onClick={() => set({ tab: id })} className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-md px-3", view.tab === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {label} <span className="tabular-nums text-xs text-muted-foreground">{n}</span>
            </button>
          ))}
        </div>
        {view.tab === "ended" && items.ended.length > 0 && (
          <HoldButton size="sm" variant="ghost" className="ml-auto" onConfirm={() => (clearHistory(), toast("Histórico deste aparelho limpo"))} title="Segure para apagar todos os encerrados deste aparelho">
            <Trash2 /> Segure para limpar
          </HoldButton>
        )}
      </div>

      {base.length > 0 && (
        <div className="mb-3 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar combate ou mesa" className="pl-8" />
            </div>
            <select aria-label="Mesa" value={view.mesa} onChange={(e) => set({ mesa: e.target.value })} className="h-9 rounded-lg border bg-background px-2 text-sm">
              <option value="all">Todas as mesas</option>
              {mesas.map((m) => <option key={m} value={m}>{groupName(m === "none" ? null : m)}</option>)}
            </select>
            <select aria-label="Ordenar" value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="h-9 rounded-lg border bg-background px-2 text-sm">
              <option value="recent">{view.tab === "ended" ? "Encerrados por último" : "Mais recentes"}</option>
              <option value="name">Nome (A a Z)</option>
              <option value="round">Mais rodadas</option>
              {view.tab === "active" && <option value="npcs">Mais NPCs</option>}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {view.tab === "active" && (
              <>
                <div role="group" aria-label="Papel" className="flex items-center rounded-lg border">
                  {[["all", "Todos"], ["master", "Mestre"], ["player", "Jogador"]].map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={view.role === id} onClick={() => set({ role: id })} className={chip(view.role === id)}>{label}</button>
                  ))}
                </div>
                <div role="group" aria-label="Situação" className="flex items-center rounded-lg border">
                  {[["all", "Todos"], ["live", "Ao vivo"], ["idle", "Fechados"]].map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={view.status === id} onClick={() => set({ status: id })} className={chip(view.status === id)}>{label}</button>
                  ))}
                </div>
              </>
            )}
            <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={view.byMesa} onChange={(e) => set({ byMesa: e.target.checked })} className="size-4 accent-[var(--primary)]" />
              Separar por mesa
            </label>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : base.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed px-6 py-14 text-center">
          {view.tab === "ended" ? <History className="size-10 text-muted-foreground/50" /> : <Swords className="size-10 text-muted-foreground/50" />}
          <p className="font-semibold">{view.tab === "ended" ? "Nenhum combate encerrado" : "Nenhum combate ainda"}</p>
          <p className="max-w-md text-sm text-muted-foreground">
            {view.tab === "ended"
              ? "Os combates das suas mesas que você viu abertos aparecem aqui quando o mestre encerra. O histórico fica só neste aparelho."
              : canCreate
              ? "Toque em Criar encontro para montar o primeiro. Os combates abertos nas mesas em que você joga também aparecem aqui."
              : "Quando o mestre de uma das suas mesas abrir um combate, ele aparece aqui."}
          </p>
        </div>
      ) : !shown.length ? (
        <p className="rounded-2xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">Nenhum combate com esses filtros.</p>
      ) : (
        <div className="flex flex-col gap-5">
          {sections.map((sec) => (
            <section key={sec.id} aria-label={sec.title || "Combates"} className="flex flex-col gap-2">
              {sec.title && (
                <h2 className="m-0 flex items-center gap-2 px-1 text-sm font-semibold">
                  {sec.id === "none" ? <Swords className="size-4 text-muted-foreground" /> : <UsersRound className="size-4 text-muted-foreground" />}
                  {sec.title} <span className="text-xs font-normal tabular-nums text-muted-foreground">{sec.list.length}</span>
                </h2>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence initial={false} mode="popLayout">
                  {sec.list.map((x, i) => (
                    <motion.div key={x.key} layout layoutDependency={i} exit={{ opacity: 0, scale: 0.97 }} transition={{ ...SPRING }}>
                      {tileOf(x, i)}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </section>
          ))}
        </div>
      )}

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      {canCreate && <NewEncounterDialog open={creating} onClose={() => setCreating(false)} onCreate={handleSaveEncounter} />}
    </div>
  );
};

// Filtros e organização da lista, guardados neste aparelho (e na conta, pelo prefsSync).
const PREFS_KEY = "aniq.combatList";
const PREFS_DEFAULT = { tab: "active", mesa: "all", role: "all", status: "all", byMesa: true };
function useListPrefs() {
  const [v, setV] = useState(() => {
    try {
      return { ...PREFS_DEFAULT, ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") };
    } catch {
      return PREFS_DEFAULT;
    }
  });
  const save = (next) => {
    setV(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      /* sem armazenamento */
    }
  };
  return [v, save];
}

const ago = (iso) => {
  if (!iso) return "";
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 30 * 86400) return `há ${Math.floor(s / 86400)} d`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
};

/** Cartão de encontro: rodada, NPCs (vivos/derrotados), relógios, notas e ações. */
function EncounterTile({ enc, index, npcsById, onOpen, menu, live, mesa }) {
  const list = Array.isArray(enc.selectedNPCs) ? enc.selectedNPCs : [];
  const npcs = list.map((n) => ({ ...n, data: npcsById[n.id] }));
  const down = npcs.filter((n) => typeof n.combatStats?.currentHp === "number" && n.combatStats.currentHp <= 0).length;
  const clocks = Array.isArray(enc.clocks) ? enc.clocks.length : 0;
  const notes = Array.isArray(enc.notes) ? enc.notes.length : 0;
  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14, delay: Math.min(index, 10) * 0.021 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground transition-shadow hover:shadow-[0_8px_30px_-16px_rgb(0_0_0/0.35)]"
    >
      <button type="button" onClick={onOpen} className="absolute inset-0 z-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Abrir ${enc.name}`} />
      <header data-slot="encounter-head" className="pointer-events-none flex items-start gap-2 border-b bg-primary/10 px-3 py-2.5">
        <TileIcon look={enc.look} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{enc.name || "Sem nome"}</h3>
          <p className="truncate text-xs text-muted-foreground">Atualizado {ago(enc.updatedAt || enc.lastAutoSaved || enc.createdAt)}{mesa ? ` · ${mesa}` : ""}</p>
          <RoleBadges role="master" live={live} />
        </div>
        <span className="shrink-0 rounded-lg bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground tabular-nums">Rodada {enc.round || 1}</span>
        <div className="pointer-events-auto relative z-10 -mr-1">
          {menu}
        </div>
      </header>
      <div className="pointer-events-none flex flex-1 flex-col gap-3 p-3">
        {npcs.length ? (
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {npcs.slice(0, 6).map((n, i) => {
                const dead = typeof n.combatStats?.currentHp === "number" && n.combatStats.currentHp <= 0;
                return (
                  <span
                    key={n.combatId || `${n.id}-${i}`}
                    title={`${n.data?.name || "NPC"}${dead ? " (derrotado)" : ""}`}
                    className={cn(
                      "relative grid size-8 place-items-center overflow-hidden rounded-full border-2 border-card bg-muted text-[0.625rem] font-bold",
                      dead && "grayscale opacity-60"
                    )}
                  >
                    {n.data?.imgurl ? (
                      <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${n.data.imgurl}")` }} />
                    ) : (
                      (n.data?.name || "?").slice(0, 2).toUpperCase()
                    )}
                  </span>
                );
              })}
              {npcs.length > 6 && (
                <span className="grid size-8 place-items-center rounded-full border-2 border-card bg-muted text-[0.625rem] font-bold">+{npcs.length - 6}</span>
              )}
            </div>
            <span className="text-xs text-muted-foreground">
              {npcs.length} NPC{npcs.length === 1 ? "" : "s"}
              {down ? ` · ${down} derrotado${down === 1 ? "" : "s"}` : ""}
            </span>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Sem NPCs ainda.</p>
        )}
        {npcs.length > 0 && (
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" title="NPCs derrotados">
            <div className="h-full rounded-full bg-rose-500/80" style={{ width: `${(down / npcs.length) * 100}%` }} />
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock3 className="size-3.5" /> {clocks} relógio{clocks === 1 ? "" : "s"}
          </span>
          <span className="inline-flex items-center gap-1">
            <NotebookPen className="size-3.5" /> {notes} nota{notes === 1 ? "" : "s"}
          </span>
          {down > 0 && down === npcs.length && (
            <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
              <Skull className="size-3.5" /> Encerrado
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}

/** Imagem do combate (a que o mestre pôs na aparência) ou o ícone; sem nenhum, as espadas. */
function TileIcon({ look }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-background/70 text-primary">
      <CombatIcon look={look} className={look?.img ? "" : "size-5"} />
    </span>
  );
}

function RoleBadges({ role, live }) {
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {role === "master" ? (
        <span className="inline-flex items-center gap-1 rounded-md bg-primary/15 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-primary"><Crown className="size-3" /> Mestre</span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-sky-700 dark:text-sky-300"><Dices className="size-3" /> Você joga</span>
      )}
      {live && <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-emerald-700 dark:text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-500" /> Ao vivo</span>}
    </div>
  );
}

/** Combate de outra pessoa em que a pessoa joga (aberto agora, ou já encerrado no histórico). */
export function PlayerTile({ item, index, mesa, onOpen, onForget }) {
  const ended = item.kind === "ended";
  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14, delay: Math.min(index, 10) * 0.021 }}
      className={cn("group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground transition-shadow", onOpen && "hover:shadow-[0_8px_30px_-16px_rgb(0_0_0/0.35)]", ended && "opacity-90")}
    >
      {onOpen && <button type="button" onClick={onOpen} className="absolute inset-0 z-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Entrar em ${item.name}`} />}
      <header className={cn("pointer-events-none flex items-start gap-2 border-b px-3 py-2.5", ended ? "bg-muted/60" : "bg-sky-500/10")}>
        <TileIcon look={{ img: item.img, icon: item.icon }} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{item.name}</h3>
          <p className="truncate text-xs text-muted-foreground">{mesa}</p>
          <RoleBadges role={item.master ? "master" : "player"} live={!ended} />
        </div>
        <span className="shrink-0 rounded-lg bg-muted px-2 py-0.5 text-xs font-bold tabular-nums">Rodada {item.round}</span>
      </header>
      <div className="pointer-events-none flex flex-1 items-end justify-between gap-2 p-3 text-xs text-muted-foreground">
        <span>{ended ? `Encerrado ${ago(new Date(item.at).toISOString())}` : "O mestre abriu este combate para a mesa."}</span>
        {onOpen && !ended && <span className="font-semibold text-sky-700 dark:text-sky-300">Entrar</span>}
        {onForget && (
          <UIButton size="sm" variant="ghost" className="pointer-events-auto relative z-10 -mb-1 -mr-1" onClick={onForget} aria-label={`Apagar ${item.name} do histórico`}>
            <Trash2 /> Apagar
          </UIButton>
        )}
      </div>
    </motion.article>
  );
}
