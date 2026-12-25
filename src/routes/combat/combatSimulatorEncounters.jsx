import React, { useState, useEffect } from "react";
import { removeDocs } from "@/lib/undoRemove";
import { closeCharTab } from "../../libs/charTabs";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/Layout";
import SettingsDialog from "../../components/combatSim/SettingsDialog";
import { t } from "../../translation/translate";
import { globalConfirm } from "../../utility/globalConfirm";
import PageHeader from "@/components/shell/PageHeader";
import { toast } from "@/components/shell/toast";
import { Button as UIButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiquidButton } from "@/components/ui/liquid-button";
import { CardContext, CardMenu } from "@/components/shell/CardMenu";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import { Clock3, Copy, NotebookPen, Play, Plus, Search, Settings2, Skull, Swords, Trash2 } from "lucide-react";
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
import { useGroups } from "@local-db/groups";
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
  const [encounterName, setEncounterName] = useState("");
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

  const handleEncounterNameChange = (event) => {
    setEncounterName(event.target.value);
  };

  const handleSaveEncounter = async () => {
    if (!encounterName.trim() || encounters.length >= MAX_ENCOUNTERS) return;

    const newEncounter = {
      name: encounterName.trim(),
      round: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      clocks: [],
      notes: [],
      uid: user.uid,
      private: true,
    };

    // Add doc to firebase
    const docRef = collection(firestore, "encounters");
    try {
      await addDoc(docRef, newEncounter);
      toast.success(t("combat_sim_encounter_created"));
    } catch (e) {
      console.error("Error saving encounter:", e);
      toast.error(t("combat_sim_error_creating_encounter"));
    }

    setEncounterName("");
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

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && encounterName.trim()) {
      handleSaveEncounter();
    }
  };

  const sorted = [...encounters]
    .filter((e) => !search.trim() || (e.name || "").toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) =>
      sortBy === "name"
        ? (a.name || "").localeCompare(b.name || "", "pt-BR")
        : sortBy === "round"
        ? (b.round || 0) - (a.round || 0)
        : new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
    );
  const full = encounters.length >= MAX_ENCOUNTERS;

  const duplicate = async (enc) => {
    if (full) return;
    const copy = { ...enc };
    delete copy.id;
    for (const k of ["live", "init", "turn", "first", "tally"]) delete copy[k]; // a cópia começa do zero para a mesa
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

  return (
    <div className="tw mx-auto max-w-6xl px-1 py-2">
      <PageHeader
        title="Combate"
        description={`Encontros salvos: ${encounters.length} de ${MAX_ENCOUNTERS}. Abra um para controlar rodadas, PV e turnos dos NPCs.`}
        actions={
          <UIButton variant="outline" onClick={() => setSettingsOpen(true)}>
            <Settings2 /> Configurações
          </UIButton>
        }
      />

      <TableBattles />

      {/* Novo encontro */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSaveEncounter();
        }}
        className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Swords className="size-4" />
        </span>
        <Input
          value={encounterName}
          onChange={handleEncounterNameChange}
          maxLength={200}
          placeholder={full ? `Limite de ${MAX_ENCOUNTERS} encontros atingido` : "Nome do novo encontro (ex.: Emboscada na ponte)"}
          disabled={full}
          className="min-w-[220px] flex-1"
        />
        <LiquidButton type="submit" disabled={!encounterName.trim() || full}>
          <Plus /> Criar encontro
        </LiquidButton>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" title={`${encounters.length}/${MAX_ENCOUNTERS}`}>
          <div
            className={cn("h-full w-full origin-left rounded-full transition-[transform,background-color] duration-300 ease-[var(--aq-ease-out)]", full ? "bg-rose-500" : encounters.length > MAX_ENCOUNTERS * 0.8 ? "bg-amber-500" : "bg-primary")}
            style={{ transform: `scaleX(${Math.min(1, encounters.length / MAX_ENCOUNTERS)})` }}
          />
        </div>
      </form>

      {encounters.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar encontro" className="pl-8" />
          </div>
          <div className="flex items-center rounded-lg border">
            {[
              ["recent", "Recentes"],
              ["name", "Nome"],
              ["round", "Rodada"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSortBy(id)}
                className={cn(
                  "h-9 px-3 text-sm first:rounded-l-lg last:rounded-r-lg",
                  sortBy === id ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : encounters.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed px-6 py-14 text-center">
          <Swords className="size-10 text-muted-foreground/50" />
          <p className="font-semibold">Nenhum encontro ainda</p>
          <p className="text-sm text-muted-foreground">Dê um nome acima e crie o primeiro. Depois é só adicionar os NPCs.</p>
        </div>
      ) : !sorted.length ? (
        <p className="rounded-2xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">Nenhum encontro com esse nome.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {sorted.map((enc, i) => (
              <motion.div key={enc.id} layout layoutDependency={i} exit={{ opacity: 0, scale: 0.97 }} transition={{ ...SPRING }}>
                <CardContext items={menuOf(enc)}>
                  <EncounterTile enc={enc} index={i} npcsById={npcsById} onOpen={() => handleNavigateToEncounter(enc.id)} menu={<CardMenu items={menuOf(enc)} />} />
                </CardContext>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};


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
function EncounterTile({ enc, index, npcsById, onOpen, menu }) {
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
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{enc.name || "Sem nome"}</h3>
          <p className="text-xs text-muted-foreground">Atualizado {ago(enc.updatedAt || enc.lastAutoSaved || enc.createdAt)}</p>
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

/** Combates abertos nas mesas em que a pessoa joga (de outro mestre): o mesmo endereço, sem as funções de mestre. */
function TableBattles() {
  const navigate = useNavigate();
  const live = useLiveBattles().filter((b) => !b.own && b.encounterId);
  const { groups } = useGroups();
  if (!live.length) return null;
  return (
    <section aria-label="Combates das suas mesas" className="mb-4 flex flex-col gap-2">
      <h2 className="m-0 px-1 text-sm font-semibold">Combates das suas mesas</h2>
      <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {live.map((b) => (
          <li key={`${b.groupId}~${b.encounterId}`}>
            <button type="button" onClick={() => navigate(`/combat-sim/${b.encounterId}`)} className="flex w-full items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-3 text-left outline-none hover:bg-emerald-500/10 focus-visible:ring-2 focus-visible:ring-ring">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white"><Swords className="size-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{b.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{groups.find((g) => g.id === b.groupId)?.name || "Mesa"}{b.round ? ` · rodada ${b.round}` : ""}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-emerald-700 dark:text-emerald-300">Entrar</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
