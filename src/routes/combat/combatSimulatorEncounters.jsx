import React, { useState, useEffect, useCallback } from "react";
import { closeCharTab } from "../../libs/charTabs";
import {
  Button,
  TextField,
  Grid,
  Box,
  Typography,
  IconButton,
  Paper,
  Tooltip,
  Snackbar,
  Alert,
  Fade,
  CircularProgress,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import SettingsIcon from "@mui/icons-material/Settings";
import Layout from "../../components/Layout";
import { useTheme } from "@mui/material/styles";
import CustomHeaderAlt from "../../components/common/CustomHeaderAlt";
import SettingsDialog from "../../components/combatSim/SettingsDialog";
import { SportsMartialArts } from "@mui/icons-material";
import { t } from "../../translation/translate";
import { globalConfirm } from "../../utility/globalConfirm";
import PageHeader from "@/components/shell/PageHeader";
import { Button as UIButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiquidButton } from "@/components/ui/liquid-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { Clock3, Copy, MoreHorizontal, NotebookPen, Play, Plus, Search, Settings2, Skull, Swords, Trash2 } from "lucide-react";
import { useCombatSimSettingsStore } from "../../stores/combatSimSettingsStore";
import { useAuthState } from "@local-db/hooks-auth";
import { auth, firestore } from "../../firebase";
import { SignIn } from "../../components/auth";
import {
  collection,
  query,
  where,
  addDoc,
  deleteDoc,
  doc,
} from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";

// Quantos encontros cada pessoa pode guardar.
const MAX_ENCOUNTERS = 50;

export default function CombatSimulatorEncounters() {
  const [user, loading, error] = useAuthState(auth);
  console.debug("user, loading, error", user, loading, error);

  return (
    <Layout fullWidth={user}>
      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
          <CircularProgress />
        </Box>
      )}
      {!loading && !user && (
        <>
          <Typography sx={{ my: 1 }}>
            {t("You must be logged in to use this feature")}
          </Typography>
          <SignIn />
        </>
      )}
      {user && <CombatSimEncounters user={user} />}
    </Layout>
  );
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
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === "dark";

  const settingsStore = useCombatSimSettingsStore();
  const [localSettings, setLocalSettings] = useState({});

  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Handler to update individual settings
  const handleSettingChange = useCallback((name, value) => {
    setLocalSettings((prev) => ({
      ...prev,
      [name]: value,
    }));
  }, []);

  useEffect(() => {
    if (!loading && encountersList) {
      const sortedEncounters = [...encountersList].sort(
        (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
      );
      setEncounters(sortedEncounters);
    }
  }, [encountersList, loading]);

  // Initialize settings
  useEffect(() => {
    // Check if settings exist in localStorage with getSettings
    let persistedSettings = settingsStore.getSettings();
    if (persistedSettings && Object.keys(persistedSettings).length > 0) {
      setLocalSettings(persistedSettings);
    } else if (!settingsStore.isInitialized) {
      // Only initialize settings if not already initialized
      settingsStore.initializeSettings();
      setLocalSettings(settingsStore.getSettings());
    }
  }, [settingsStore]);

  // Save settings to the persisted store
  const handleSaveSettings = useCallback(() => {
    // Save local settings to the persisted store
    settingsStore.updateSettings(localSettings);

    setSettingsOpen(false);
    showNotification(t("combat_sim_settings_saved_successfully"));
  }, [localSettings, settingsStore, setSettingsOpen]);

  // Close settings dialog without saving changes
  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);

    // Reset local settings to match store when the user cancels
    setLocalSettings(settingsStore.settings);
  }, [settingsStore.settings]);

  // Show notification helper
  const showNotification = (message, severity = "success") => {
    setNotification({ open: true, message, severity });
  };

  // Handle notification close
  const handleNotificationClose = () => {
    setNotification((prev) => ({ ...prev, open: false }));
  };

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
      const res = await addDoc(docRef, newEncounter);
      console.debug(res);
      showNotification(t("combat_sim_encounter_created"));
    } catch (e) {
      console.error("Error saving encounter:", e);
      showNotification(t("combat_sim_error_creating_encounter"), "error");
      console.debug(e);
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
      await deleteDoc(docRef);
      closeCharTab(`combat:${id}`);
      showNotification(t("combat_sim_encounter_deleted"));
    } catch (e) {
      console.error("Error deleting encounter:", e);
      showNotification(t("combat_sim_error_deleting_encounter"), "error");
      console.debug(e);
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
    const now = new Date().toISOString();
    try {
      await addDoc(collection(firestore, "encounters"), {
        ...copy,
        name: `${enc.name || "Encontro"} (cópia)`,
        createdAt: now,
        updatedAt: now,
        uid: user.uid,
      });
      showNotification("Encontro duplicado");
    } catch (e) {
      console.error(e);
      showNotification(t("combat_sim_error_creating_encounter"), "error");
    }
  };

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
            className={cn("h-full rounded-full transition-all", full ? "bg-rose-500" : encounters.length > MAX_ENCOUNTERS * 0.8 ? "bg-amber-500" : "bg-primary")}
            style={{ width: `${(encounters.length / MAX_ENCOUNTERS) * 100}%` }}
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((enc, i) => (
            <EncounterTile
              key={enc.id}
              enc={enc}
              index={i}
              npcsById={npcsById}
              onOpen={() => handleNavigateToEncounter(enc.id)}
              onDelete={() => handleDeleteEncounter(enc.id)}
              onDuplicate={full ? null : () => duplicate(enc)}
            />
          ))}
        </div>
      )}

      {/* Settings Dialog */}
      <SettingsDialog
        open={settingsOpen}
        onClose={handleCloseSettings}
        onSave={handleSaveSettings}
        settings={localSettings}
        onSettingChange={handleSettingChange}
        storeSettings={settingsStore.settings}
        resetToDefaults={settingsStore.resetToDefaults}
      />

      {/* Notifications */}
      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={handleNotificationClose}
        TransitionComponent={Fade}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={handleNotificationClose}
          severity={notification.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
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
function EncounterTile({ enc, index, npcsById, onOpen, onDelete, onDuplicate }) {
  const list = Array.isArray(enc.selectedNPCs) ? enc.selectedNPCs : [];
  const npcs = list.map((n) => ({ ...n, data: npcsById[n.id] }));
  const down = npcs.filter((n) => typeof n.combatStats?.currentHp === "number" && n.combatStats.currentHp <= 0).length;
  const clocks = Array.isArray(enc.clocks) ? enc.clocks.length : 0;
  const notes = Array.isArray(enc.notes) ? enc.notes.length : 0;
  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index, 10) * 0.03 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground transition-shadow hover:shadow-[0_8px_30px_-16px_rgb(0_0_0/0.35)]"
    >
      <button type="button" onClick={onOpen} className="absolute inset-0 z-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Abrir ${enc.name}`} />
      <header data-slot="encounter-head" className="pointer-events-none flex items-start gap-2 border-b bg-primary/10 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{enc.name || "Sem nome"}</h3>
          <p className="text-xs text-muted-foreground">Atualizado {ago(enc.updatedAt || enc.lastAutoSaved || enc.createdAt)}</p>
        </div>
        <span className="shrink-0 rounded-lg bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground tabular-nums">Rodada {enc.round || 1}</span>
        <div className="pointer-events-auto relative z-10 -mr-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <UIButton variant="ghost" size="icon-sm" aria-label="Mais ações">
                <MoreHorizontal />
              </UIButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onSelect={onOpen}>
                <Play /> Abrir
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onDuplicate?.()} disabled={!onDuplicate}>
                <Copy /> Duplicar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                <Trash2 /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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
                      "relative grid size-8 place-items-center overflow-hidden rounded-full border-2 border-card bg-muted text-[10px] font-bold",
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
                <span className="grid size-8 place-items-center rounded-full border-2 border-card bg-muted text-[10px] font-bold">+{npcs.length - 6}</span>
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
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <Skull className="size-3.5" /> Encerrado
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
