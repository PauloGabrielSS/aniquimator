import { createPortal } from "react-dom";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Eye, FlaskConical, X, Settings2, UsersRound, Sparkles, Zap, ChevronLeft, ChevronRight, Clock, Flag, FlagOff, Inbox, NotebookPen, Hourglass, GripVertical, RotateCcw, ScrollText, Skull, Target, LayoutDashboard, Lock, Map as MapIcon, MonitorPlay, MousePointerClick, Radio, SearchX, SkipForward, Swords, Trash2, Tv, Undo2, Users, Timer } from "lucide-react";
import { openTableTv } from "@/lib/tableTv";
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData, useDocumentData } from "@local-db/hooks-firestore";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shell/PageHeader";
import { dismissScope, toast } from "@/components/shell/toast";
import { answerAction, battleKey, cancelHit, closeBattle, liveBattlesReady, publishBattle, useBattle, useOpenBattles } from "@local-db/battles";
import PlayerCombat from "../battle/PlayerCombat";
import { CLOUD } from "@local-db/config";
import Layout from "../../components/Layout";
import { SignIn } from "../../components/auth";
import ActionInbox from "../../components/combatSim/ActionInbox";
import RoundTimeline from "../../components/battle/RoundTimeline";
import { MomentBanner } from "../../components/battle/HitFx";
import PageSkeleton from "../../components/shell/PageSkeleton";
import BattleHeader from "../../components/combatSim/BattleHeader";
import BattleSummaryDialog from "../../components/combatSim/BattleSummaryDialog";
import CombatHelp from "../../components/combatSim/CombatHelp";
import CombatLog from "../../components/combatSim/CombatLog";
import { ClocksBody, MAX as MAX_CLOCKS, newId as newClockId } from "../../components/combatSim/CombatSimClocks";
import CombatDock, { useCombatDock } from "../../components/combatSim/CombatDock";
import PartyPickList from "../../components/combatSim/order/PartyPickList";
import DamageHealDialog from "../../components/combatSim/DamageHealDialog";
import { NotesBody } from "../../components/combatSim/GeneralNotesDialog";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { since, useNow } from "../../components/battle/RoundPanel";
import HitPlayersDialog from "../../components/combatSim/HitPlayersDialog";
import InitiativeBar from "../../components/combatSim/InitiativeBar";
import LiveBattleDialog from "../../components/combatSim/LiveBattleDialog";
import NPCDetail from "../../components/combatSim/NPCDetail";
import { NpcPickList } from "../../components/combatSim/NpcSelector";
import SelectedNpcs from "../../components/combatSim/SelectedNpcs";
import { auth, firestore } from "../../firebase";
import useDownloadImage from "../../hooks/useDownloadImage";
import { useMedia } from "../../hooks/useMedia";
import { openCharTab } from "../../libs/charTabs";
import { superiorityGain, superiorityOf, STUDY_GIVES, advanceTurn, backTurn, npcLabel, roundMemory, roundState, trackTurns, turnCount, nextChoices, groupName, groupOf, groupIds, clockAuto, clockSections, fillClockBy, isAutoClock, statusName, attrShort } from "../../libs/combat";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { appConfirm, appPrompt } from "@/components/shell/appDialog";
import { showToTable } from "@/local-db/flashes";
import { rollCard } from "@/libs/tableFlash";
import CombatLookDialog from "@/components/combatSim/CombatLookDialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import GroupsDialog, { GroupLookEditor } from "../../components/combatSim/GroupsDialog";
import BattleHud from "../../components/battle/BattleHud";
import { roundState as tableRound } from "../../components/battle/RoundPanel";
import { masterBattle } from "../../libs/masterHud";
import CombatPanelSettings from "../../components/combatSim/CombatPanelSettings";
import { hudWanted, useCombatView } from "@/lib/combatView";
import { MasterTokenMenu } from "../../components/combatSim/TokenMenu";
import SceneBar from "../../components/combatSim/SceneBar";
import StartFightDialog from "../../components/combatSim/StartFightDialog";
import { EndFightDialog, SceneDock } from "../../components/combatSim/FightDialogs";
import { applyStep, diffList, emptyHistory, historyKey, pushStep, walk } from "../../libs/listHistory";
import { focusId, mapOn, moveOnFocus, movePin, placeAll, switchScene } from "../../libs/scenes";
import { showPortrait } from "@/components/table/PortraitCard";
import { groupStyle } from "../../components/combatSim/groupStyle";
import { ruleOn } from "../../libs/tableRules";
import NpcDrag from "../../components/combatSim/NpcDrag";
import SuperiorityBar from "../../components/battle/SuperiorityBar";
import { SKIP_TITLE, battleSnapshot, fieldMode, healthOf } from "../../libs/liveBattle";
import { ZonesView } from "../../components/combatSim/ZoneMap";
import BoardPanel from "../../components/combatSim/BoardPanel";
import { calcHP, calcInit, calcMP } from "../../libs/npcs";
import { newMoveClock, ownedBy, roundClocks } from "../../libs/npcClocks";
import { MAX_NPCS } from "../../libs/encounters";
import { fixNpc } from "../../libs/npcShape";
import { clampPhase, freshStats, hasNextPhase, phaseNpc, phaseStats } from "../../libs/npcPhases";
import { useGroups } from "@local-db/groups";
import { useCombatSettings, useCombatSimSettingsStore } from "../../stores/combatSimSettingsStore";
import { t } from "../../translation/translate";
import { globalConfirm } from "../../utility/globalConfirm";
import { guard } from "@/components/shell/ConfirmHost";
import ArrangeRows from "@/components/combatSim/ArrangeRows";
import PcDetail from "@/components/combatSim/PcDetail";
import { PRESETS, applyPreset, orientOf, resetCombatLayout, setCombatLayout, useCombatLayout } from "@/lib/combatLayout";
import CombatPanel, { OrientTools } from "@/components/combatSim/CombatPanel";
import TurnFocus from "@/components/combatSim/TurnFocus";
import RoundPanel from "@/components/battle/RoundPanel";
import { cn } from "@/lib/utils";

const MAX_LOGS = 50;
const MAX_UNDO = 30;
const sceneId = (board) => board?.id || "cena-1";
/** Só as fichas do mapa mudaram: a mesma cena, imagem e opções. */
const onlyPins = (a, b) => {
  const rest = ({ pins: _p, ...x } = {}) => JSON.stringify(Object.entries(x).sort(([m], [n]) => (m < n ? -1 : 1)));
  return !!b && (!a || rest(a) === rest(b));
};

export default function CombatSimulator() {
  const [user, loading] = useAuthState(auth);
  const { id } = useParams();
  const [isDirty, setIsDirty] = useState(false);
  return (
    <Layout fullWidth={user} unsavedChanges={isDirty}>
      {loading ? <Loading /> : user ? <CombatSim key={id} id={id} user={user} onDirty={setIsDirty} /> : <SignIn />}
    </Layout>
  );
}

const Loading = () => (
  <PageSkeleton kind="sim" />
);

/** Junta o NPC da galeria com o estado dele neste combate. */
function mergeNpc(ref, data) {
  const stats = ref.combatStats || {};
  if (!data) return { id: undefined, combatId: ref.combatId, combatStats: stats };
  data = phaseNpc(data, stats.phase);
  // Afinidades mudadas só neste combate (vazio = sem afinidade naquele tipo).
  if (stats.affinities && Object.keys(stats.affinities).length) {
    const aff = { ...(data.affinities || {}), ...stats.affinities };
    data = { ...data, affinities: Object.fromEntries(Object.entries(aff).filter(([, v]) => v)) };
  }
  const maxHp = calcHP(data);
  const maxMp = calcMP(data);
  return {
    ...data,
    id: ref.id,
    combatId: ref.combatId,
    combatStats: {
      ...stats,
      currentHp: Math.min(stats.currentHp ?? maxHp, maxHp),
      currentMp: Math.min(stats.currentMp ?? maxMp, maxMp),
      // Patente trocada com o NPC já na luta: os turnos acompanham, sem perder os já feitos.
      turns: Array.from({ length: turnCount(data.rank) }, (_, i) => !!stats.turns?.[i]),
      statusEffects: stats.statusEffects || [],
    },
  };
}

function CombatSim({ id, user, onDirty }) {
  const navigate = useNavigate();
  const isMobile = useMedia("(max-width: 899.95px)");
  const s = useCombatSettings();

  const ref = useMemo(() => doc(firestore, "encounters", id), [id]);
  const [saved, loadingSaved] = useDocumentData(ref, { idField: "id" });
  const [myNpcs, loadingNpcs] = useCollectionData(query(collection(firestore, "npc-personal"), where("uid", "==", user.uid)), { idField: "id" });

  const [enc, setEnc] = useState(null); // o encontro em edição, no mesmo formato do documento
  const [dirty, setDirtyState] = useState(false);
  const dirtyRef = useRef(false);
  const [savedAt, setSavedAt] = useState(null);
  const setDirty = useCallback(
    (v) => {
      dirtyRef.current = v;
      setDirtyState(v);
      onDirty(v);
    },
    [onDirty]
  );
  // Traz o que está guardado, sem passar por cima do que ainda não foi salvo.
  useEffect(() => {
    if (saved && !dirtyRef.current) setEnc(saved);
  }, [saved]);

  const readOnly = !!enc && enc.uid !== user.uid;

  /* ---------- Salvar ---------- */
  // O encontro mais novo, mesmo antes do próximo render (uma ação faz várias mudanças).
  const latest = useRef(null);
  latest.current = enc;
  const step = useRef(null); // ação em andamento que poderá ser desfeita
  const [undo, setUndo] = useState([]);
  // Movimentos no mapa têm história própria, por token e por cena: desfazer não volta quem outra pessoa moveu depois.
  const [mapHistory, setMapHistory] = useState(emptyHistory);
  const change = (fn) => {
    if (readOnly || !latest.current) return;
    const e = latest.current;
    const patch = fn(e);
    // O registro de turnos acompanha qualquer mudança de quem já agiu.
    if ((patch.party || patch.selectedNPCs) && !("turnLog" in patch)) patch.turnLog = trackTurns(e, patch);
    if (step.current) for (const k of Object.keys(patch)) if (!(k in step.current.before)) step.current.before[k] = e[k];
    latest.current = { ...e, ...patch };
    setEnc(latest.current);
    setDirty(true);
  };
  /** Faz uma ação que o botão Desfazer sabe voltar por inteiro. */
  const act = (label, fn) => {
    if (step.current || readOnly) return fn();
    step.current = { label, before: {}, logs: [] };
    try {
      return fn();
    } finally {
      const done = step.current;
      step.current = null;
      done.at = Date.now();
      const keys = Object.keys(done.before);
      const board = latest.current?.board;
      if (!done.cleared && keys.length === 1 && keys[0] === "board" && onlyPins(done.before.board, board)) {
        const changes = diffList(done.before.board?.pins, board?.pins, "k");
        if (changes.length) setMapHistory((h) => pushStep(h, { scene: sceneId(board), changes, at: done.at }));
      } else if (keys.some((k) => k !== "logs") || done.cleared) setUndo((u) => [...u, done].slice(-MAX_UNDO));
    }
  };
  const undoLast = () => {
    const last = undo.at(-1);
    if (!last || readOnly) return;
    setUndo(undo.slice(0, -1));
    change((e) => {
      const { logs, ...back } = last.before;
      if (back.selectedNPCs) {
        // Notas, apelido e o olho de esconder não fazem parte da ação: ficam como estão.
        const cur = new Map((e.selectedNPCs || []).map((r) => [r.combatId, r.combatStats]));
        back.selectedNPCs = back.selectedNPCs.map((r) => {
          const c = cur.get(r.combatId);
          return c ? { ...r, combatStats: { ...r.combatStats, notes: c.notes, combatNotes: c.combatNotes, hidden: c.hidden } } : r;
        });
      }
      if (back.clocks) back.clocks = back.clocks.map((c) => ({ ...c, public: (e.clocks || []).find((x) => (c.id ? x.id === c.id : x.name === c.name))?.public ?? c.public }));
      const mine = new Set(last.logs.map((l) => `${l.timestamp}|${l.text}`));
      // O mestre pode ter aberto outra cena depois: o mapa de antes volta para a cena dele, não para a que está na tela.
      if (back.board && !back.scenes && sceneId(back.board) !== sceneId(e.board)) {
        const old = back.board;
        delete back.board;
        back.scenes = (e.scenes || []).map((x) => (x.id === sceneId(old) ? { ...x, ...old } : x));
      }
      return { ...back, logs: last.cleared ? logs : (e.logs || []).filter((l) => !mine.has(`${l.timestamp}|${l.text}`)) };
    });
    toast(`Desfeito: ${last.label}`);
  };
  /** Desfaz (ou refaz) o último movimento no mapa, na cena em que ele foi feito. */
  const walkMap = (back) => {
    const e = latest.current;
    if (readOnly || !e) return;
    const r = walk(mapHistory, back, ({ scene, changes }) => {
      if (sceneId(e.board) === scene) {
        const pins = applyStep(e.board?.pins, changes, back, "k");
        return pins && { board: { ...e.board, pins } };
      }
      const other = (e.scenes || []).find((x) => x.id === scene);
      const pins = other && applyStep(other.pins, changes, back, "k");
      return pins ? { scenes: e.scenes.map((x) => (x === other ? { ...x, pins } : x)), name: other.name } : null;
    });
    setMapHistory(r.history);
    if (!r.result) return;
    const { name, ...patch } = r.result;
    change(() => patch);
    if (name) toast(`${back ? "Desfeito" : "Refeito"} na cena ${name}`);
  };
  const mapTools = { canUndo: mapHistory.past.length > 0, canRedo: mapHistory.future.length > 0, undo: () => walkMap(true), redo: () => walkMap(false) };
  const save = (e) => {
    const now = new Date();
    setDirty(false);
    setSavedAt(now);
    return Promise.resolve(
      setDoc(ref, { ...e, round: e.round || 1, private: e.private !== false, updatedAt: now.toISOString(), lastAutoSaved: now.toISOString() })
    ).then(
      () => s.showSaveSnackbar && toast.success("Encontro salvo"),
      (err) => {
        console.error("Falha ao salvar o combate:", err);
        setDirty(true);
        toast.error("Não foi possível salvar o combate");
      }
    );
  };
  // Só o que a tela tem agora, para os salvamentos que acontecem fora do render.
  const now = useRef({});
  now.current = { enc, dirty, auto: s.autosaveEnabled, save };
  useEffect(() => {
    if (!dirty || !s.autosaveEnabled) return undefined;
    const timer = setTimeout(() => now.current.save(now.current.enc), 1000 * (s.autosaveInterval ?? 1));
    return () => clearTimeout(timer);
  }, [dirty, enc, s.autosaveEnabled, s.autosaveInterval]);
  // Ao trocar de aba ou fechar a página, grava na hora o que estava esperando.
  useEffect(() => {
    const unload = (e) => {
      const c = now.current;
      if (!c.dirty) return;
      if (c.auto) c.save(c.enc);
      else {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("beforeunload", unload);
      if (now.current.dirty && now.current.auto) now.current.save(now.current.enc);
    };
  }, []);

  /* ---------- NPCs ---------- */
  // Quem abre o encontro de outra pessoa precisa buscar os NPCs do dono.
  const [ownerNpcs, setOwnerNpcs] = useState(null);
  useEffect(() => {
    if (!readOnly) return;
    getDocs(query(collection(firestore, "npc-personal"), where("uid", "==", enc.uid))).then(
      (snap) => setOwnerNpcs(snap.docs.map((d) => ({ ...d.data(), id: d.id }))),
      () => setOwnerNpcs([])
    );
  }, [readOnly, enc?.uid]);
  const rawNpcs = readOnly ? ownerNpcs : myNpcs;
  const source = useMemo(() => rawNpcs?.map(fixNpc), [rawNpcs]);
  const npcs = useMemo(() => {
    const byId = new Map((source || []).map((n) => [n.id, n]));
    return (enc?.selectedNPCs || []).map((r) => mergeNpc(r, byId.get(r.id)));
  }, [enc?.selectedNPCs, source]);
  const [selectedId, setSelectedId] = useState(null);
  const [pcView, setPcView] = useState(null); // jogador aberto no lugar da ficha do NPC (mestre)
  const selected = npcs.find((n) => n.combatId === selectedId && n.id) || null;

  /* ---------- Registro ---------- */
  const addLog = (text, value1 = null, value2 = null, value3 = null, value4 = null, value5 = null) => {
    if (s.hideLogs) return;
    const entry = { text, timestamp: Date.now(), value1, value2, value3, value4, value5 };
    step.current?.logs.push(entry);
    change((e) => ({ logs: [...(e.logs || []), entry].slice(-MAX_LOGS) }));
  };

  /** `patch` pode ser uma função do estado mais novo (várias mudanças seguidas no mesmo NPC). */
  const patchNpc = (combatId, patch) =>
    change((e) => ({ selectedNPCs: e.selectedNPCs.map((r) => (r.combatId === combatId ? { ...r, combatStats: { ...r.combatStats, ...(typeof patch === "function" ? patch(r.combatStats || {}) : patch) } } : r)) }));
  const statsNow = (combatId) => (latest.current?.selectedNPCs || []).find((r) => r.combatId === combatId)?.combatStats || {};
  /** Efeito tirado: a duração marcada nele vai junto, para não valer se ele voltar. */
  const dropTimer = (tkey) => (latest.current?.timers || []).some((t) => t.key === tkey) && change((e) => ({ timers: e.timers.filter((t) => t.key !== tkey) }));

  /** groupOf com alguém num grupo (sem entrada quando é o grupo de sempre dele). */
  const placed = (e, key, group, def) => {
    const next = { ...(e.groupOf || {}) };
    if (!group || group === def) delete next[key];
    else next[key] = group;
    return next;
  };
  /** A cena aberta com `k` em `pos`. */
  const pinned = (e, k, pos) => ({ ...(e.board || { bg: e.look?.bg ? "combat" : "none" }), pins: movePin(e.board?.pins, k, pos) });
  const addNpc = (npcId, at, group, pos) => {
    const npc = (source || []).find((n) => n.id === npcId);
    if (!npc) return;
    if (npcs.length >= MAX_NPCS) {
      toast.error(`O encontro aceita até ${MAX_NPCS} NPCs`);
      return;
    }
    // Com a mesa olhando, o NPC entra escondido: o mestre mostra quando quiser.
    const combatStats = { ...freshStats(npc), ...(enc.live && { hidden: true }) };
    act(`${npc.name} entrou`, () => {
      change((e) => {
        const list = [...(e.selectedNPCs || [])];
        const combatId = `${npcId}-${Date.now()}`;
        list.splice(at ?? list.length, 0, { id: npcId, combatId, combatStats });
        return { selectedNPCs: list, ...(pos && { board: pinned(e, combatId, pos) }), ...(group === "pc" && { groupOf: placed(e, combatId, group, "npc") }) };
      });
      if (s.logNpcAdded) addLog("combat_sim_log_npc_added", npc.name);
    });
  };
  const removeNpc = async (combatId, auto = false) => {
    if (s.askBeforeRemoveNpc && !auto && !(await globalConfirm(t("combat_sim_remove_npc_confirm")))) return;
    const npc = npcs.find((n) => n.combatId === combatId);
    act(`${npc?.name || "NPC"} saiu`, () => {
      change((e) => ({
        selectedNPCs: e.selectedNPCs.filter((r) => r.combatId !== combatId),
        ...(e.turn?.npc === combatId && { turn: null }),
        // Os relógios dos feitiços e ações dele vão junto.
        ...((e.clocks || []).some((c) => ownedBy(c, combatId)) && { clocks: e.clocks.filter((c) => !ownedBy(c, combatId)) }),
      }));
      if (npc?.id && s.logNpcRemoved) addLog("combat_sim_log_npc_removed", npcLabel(npc));
    });
    setSelectedId((v) => (v === combatId ? null : v));
  };
  const sortNpcs = (list) =>
    act("ordem dos NPCs", () =>
      change((e) => {
        const byId = new Map(e.selectedNPCs.map((r) => [r.combatId, r]));
        return { selectedNPCs: list.map((n) => byId.get(n.combatId)).filter(Boolean) };
      })
    );

  /* ---------- Rodadas e turnos ---------- */
  const setTurns = (combatId, turns) => {
    const npc = npcs.find((n) => n.combatId === combatId);
    if (!npc) return;
    const count = (l) => l.filter(Boolean).length;
    act(`turno de ${npc.name}`, () => {
      patchNpc(combatId, { turns });
      if (enc.turn?.npc === combatId && count(turns) > count(npc.combatStats.turns)) change(() => ({ turn: null }));
      if (s.logTurnChecked && count(turns) > count(npc.combatStats.turns)) addLog("combat_sim_log_turn_checked", npcLabel(npc), count(turns));
    });
  };
  const markTurn = (combatId) => {
    const turns = npcs.find((n) => n.combatId === combatId)?.combatStats.turns || [];
    const i = turns.findIndex((x) => !x);
    if (i >= 0) setTurns(combatId, turns.map((x, j) => x || j === i));
  };
  // Nova rodada: todo mundo volta a poder agir.
  const goToRound = (by, log, freshTurns = false) => act("rodada", () => {
    const round = Math.max(1, (enc.round || 1) + by);
    // Efeitos com duração: os que iam "até o fim da rodada N" acabam ao começar a N+1.
    if (by === 1 && (enc.timers || []).length) {
      const ends = (enc.timers || []).filter((t) => t.until < round);
      ends.forEach((t) => {
        const owner = effectList.find((x) => t.key.startsWith(`${x.key}|`));
        const it = owner?.items.find((i) => i.tkey === t.key);
        if (!it) return;
        Promise.resolve(it.remove()).catch(() => {});
        addLog(`${it.label} acabou em ${owner.name}`);
        toast(`${it.label} acabou em ${owner.name}`, "info", 6000);
      });
      if (ends.length) change((e) => ({ timers: (e.timers || []).filter((t) => t.until >= round) }));
    }
    // O relógio de um feitiço ou ação para quando o NPC dele cai.
    const down = npcs.filter((n) => (n.combatStats?.currentHp ?? 1) <= 0);
    const perRound = (c) => (down.some((n) => ownedBy(c, n.combatId)) ? 0 : clockAuto(c).round);
    const born = by === 1 ? roundClocks(npcs, latest.current?.clocks || [], MAX_CLOCKS, newClockId) : [];
    if (by === 1)
      [...(latest.current?.clocks || []), ...born].forEach((c) => {
        const n = perRound(c);
        const now = (c.state || []).filter(Boolean).length;
        if (n && now < c.sections) addLog(`Relógio ${c.name}: +${Math.min(n, c.sections - now)} pela nova rodada (${Math.min(c.sections, now + n)}/${c.sections})`);
        // O de um feitiço ou ação tem aviso próprio, que leva à ação.
        if (!c.npcMove && n && now < c.sections && now + n >= c.sections) (setClockPing(true), toast(`Relógio completo: ${c.name} encheu com a nova rodada.`, "success", 9000, { action: { label: "Ver", run: () => toggleDock("clocks", true) } }));
      });
    change((e) => ({
      round,
      roundAt: Date.now(),
      ...(e.turn && { turn: null }),
      ...(e.party?.some((m) => m.acted) && { party: e.party.map((m) => ({ ...m, acted: !!m.out })) }),
      ...(by === 1 && { lastRound: roundMemory(e) }),
      ...(by === 1 && e.surprise && { surprise: null, first: null }),
      // Relógios com avanço automático por rodada enchem ao virar a rodada.
      ...(by === 1 && (born.length > 0 || (e.clocks || []).some(perRound)) && { clocks: [...(e.clocks || []), ...born].map((c) => (perRound(c) ? { ...c, state: fillClockBy(c, perRound(c)) } : c)) }),
      ...(freshTurns && { turnLog: [], selectedNPCs: (e.selectedNPCs || []).map((r) => ({ ...r, combatStats: { ...r.combatStats, turns: (r.combatStats?.turns || []).map(() => false) } })) }),
    }));
    if (log) addLog(log, round);
  });
  // Jogadores e vez gravam na hora, mesmo com o salvamento automático desligado.
  const saveNow = (patch) => {
    if (readOnly) return;
    if (patch.party && !("turnLog" in patch)) patch = { ...patch, turnLog: trackTurns(latest.current, patch) };
    latest.current = { ...latest.current, ...patch };
    setEnc(latest.current);
    updateDoc(ref, patch).catch((e) => console.error(e));
  };
  const updateParty = (party) => {
    const on = latest.current.turn?.pc;
    saveNow({ party, ...(on && !party.some((m) => m.id === on && !m.acted) && { turn: null }) });
  };
  /** Personagem da aba Jogadores entra na luta (no grupo em que foi solto); se já está, só muda de grupo. */
  const addPc = (pc, group) => {
    const e = latest.current;
    const has = (e.party || []).some((m) => m.id === pc.id);
    saveNow({ ...(!has && { party: [...(e.party || []), { id: pc.id, groupId: pc.groupId, acted: false }] }), groupOf: placed(e, `pc:${pc.id}`, group || (has ? groupOf(e, { pc: pc.id }) : "pc"), "pc") });
  };
  const mapDrop = useRef(null); // traduz o ponto da tela para % do mapa (BattleBoard)
  /** Solto da lateral ou da bandeja: no mapa, entra no combate e fica no ponto em que foi solto. */
  const dropItem = (item, group, point) => {
    const pos = point && mapDrop.current?.(point.x, point.y);
    if (item.npc) return addNpc(item.npc.id, undefined, group, pos);
    if (item.pc && (!pos || !(latest.current.party || []).some((m) => m.id === item.pc.id))) addPc(item.pc, group);
    const key = item.token?.key || `pc:${item.pc.id}`;
    if (pos) act("Pôr no mapa", () => change((e) => ({ board: pinned(e, key, pos) })));
  };
  const setBase = (pcId, base) => saveNow({ party: (latest.current.party || []).map((m) => (m.id === pcId ? { ...m, base } : m)) });
  /** Recomeça a contagem do resumo a partir de agora. */
  const resetTally = () => saveNow({ tally: {}, party: (latest.current.party || []).map(({ base: _b, ...m }) => m) });
  /** Avisa de quem é a vez; tocar de novo em quem já está tira o aviso. */
  const giveTurn = (turn) => saveNow({ turn: JSON.stringify(turn) === JSON.stringify(latest.current.turn) ? null : turn });

  /* ---------- Avançar, voltar e pular o turno ---------- */
  const whoIs = (turn) => (turn?.pc ? names[turn.pc] || "Personagem" : npcs.some((n) => n.combatId === turn?.npc) ? npcLabel(npcs.find((n) => n.combatId === turn.npc)) : "");
  /** Grava a mudança na hora e deixa o Desfazer voltar. */
  const applyTurn = (label, patch, log) =>
    act(label, () => {
      change(() => patch);
      if (log) addLog(log);
      updateDoc(ref, { ...patch, logs: latest.current.logs || [] }).catch((e) => console.error(e));
    });
  /** O que volta ao começo quando um combate acaba ou começa. PV, PM e condições ficam. */
  const cleanFight = (e) => ({
    turn: null, first: null, init: null, surprise: null, round: 1, roundAt: null, fightAt: null, lastRound: null, turnLog: [], timers: [],
    party: (e.party || []).map(({ out: _o, ...m }) => ({ ...m, acted: false })),
    selectedNPCs: (e.selectedNPCs || []).map((r) => ({ ...r, combatStats: { ...r.combatStats, turns: (r.combatStats?.turns || []).map(() => false) } })),
  });
  /** Encerra o combate. `stay`: o mapa continua aberto como cena; `clear`: os adversários caídos saem do mapa. */
  const endFight = async ({ stay, clear }) => {
    const e = latest.current;
    const gone = new Set(clear ? npcs.filter((n) => n.id && healthOf(n.combatStats.currentHp ?? calcHP(n), calcHP(n)) === "down").map((n) => n.combatId) : []);
    const without = (b) => ({ ...b, pins: (b.pins || []).filter((p) => !gone.has(p.k)) });
    applyTurn("Encerrar o combate", { ...cleanFight(e), calm: !!stay, ...(gone.size && e.board && { board: without(e.board), scenes: (e.scenes || []).map(without) }), ...(gone.size && e.scenario && { selectedNPCs: cleanFight(e).selectedNPCs.filter((r) => !gone.has(r.combatId)) }) }, "Combate encerrado");
    if (!stay && e.live) await endLive();
    else toast.success(stay ? "Combate encerrado. O cenário continua aberto." : "Combate encerrado");
  };
  /** Começa com o que foi escolhido na janela (StartFightDialog), num passo só do Desfazer. */
  const startFight = ({ add, drop, veiled, out, first, surprise, place, showHp, showConds }) => {
    const e0 = latest.current;
    const e = { ...e0, ...switchScene(e0, focusId(e0)) }; // a luta é na cena que a mesa vê
    const clean = cleanFight(e);
    const stamp = Date.now();
    const fresh = Object.entries(add).flatMap(([id, n]) => {
      const npc = (source || []).find((x) => x.id === id);
      return npc ? Array.from({ length: n }, (_, i) => ({ id, combatId: `${id}-${stamp}-${i}`, combatStats: { ...freshStats(npc), hidden: !!e.live && veiled.includes(id) } })) : [];
    });
    const selectedNPCs = [...clean.selectedNPCs.filter((x) => !drop.includes(x.combatId)).map((x) => ({ ...x, combatStats: { ...x.combatStats, hidden: !!e.live && veiled.includes(x.combatId) } })), ...fresh];
    const party = clean.party.map((m) => (out.includes(m.id) ? { ...m, out: true, acted: true } : m));
    const placeNow = place && mapOn(e) && [...party.filter((m) => !m.out).map((m) => ({ key: `pc:${m.id}`, side: "pc" })), ...selectedNPCs.map((x) => ({ key: x.combatId, side: "npc" }))];
    const now = Date.now();
    applyTurn(
      "Iniciar o confronto",
      {
        ...clean, calm: false, roundAt: now, fightAt: now, selectedNPCs, party, focus: focusId(e0), scenes: e.scenes || [],
        ...(e.board && { board: placeNow ? { ...e.board, pins: placeAll(e.board.pins, placeNow) } : e.board }),
        ...(first !== "test" && { first, surprise: surprise ? first : null }),
        ...(e.live && { live: { ...e.live, showHp: !!showHp, showConds: !!showConds } }),
      },
      "Confronto iniciado"
    );
    if (first === "test") setFirstOpen(true);
  };
  const goForward = (skip = false) => {
    const e = latest.current;
    if (!e.turn && (turns.side === "end" || !(turns.pcLeft.length + turns.npcLeft.length))) {
      // Todos agiram: vira a rodada e já chama o primeiro.
      act("nova rodada", () => {
        goToRound(1, s.logNewRound && "combat_sim_log_new_round", true);
        const { turn } = advanceTurn(ruled(latest.current), npcs.map((n) => ({ ...n, combatStats: { ...n.combatStats, turns: (n.combatStats?.turns || []).map(() => false) } })), downPcs);
        // Depois de uma rodada surpresa, a Iniciativa ainda vai ser decidida.
        change(() => ({ turn: e.surprise ? null : turn }));
        const { round, party, selectedNPCs, turnLog, lastRound, logs } = latest.current;
        updateDoc(ref, { round, turn: latest.current.turn, ...(e.surprise && { surprise: null, first: null }), turnLog, lastRound, logs: logs || [], ...(party && { party }), ...(selectedNPCs && { selectedNPCs }) }).catch((err) => console.error(err));
      });
      return;
    }
    const name = whoIs(e.turn);
    applyTurn(skip ? `${name} pulou o turno` : "avançar o turno", advanceTurn(ruled(e), npcs, downPcs, { skip }), skip ? `${name} pulou o turno` : null);
  };
  /** O que o Avançar faria agora e quem pode ficar com a vez depois (para a lista de escolha). */
  const planNext = () => {
    const e = latest.current;
    const patch = advanceTurn(ruled(e), npcs, downPcs);
    return { patch, choices: nextChoices(ruled({ ...e, ...patch }), npcs, downPcs) };
  };
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [panelSettings, setPanelSettings] = useState(false);
  const [effectsOpen, setEffectsOpen] = useState(false);
  const [addTo, setAddTo] = useState("pc"); // grupo em que entra quem é adicionado pela aba Jogadores
  const [pcConds, setPcConds] = useState({}); // condições de cada personagem, lidas da ficha pela linha dele
  const onPcConds = useCallback((id, list) => setPcConds((m) => (String(m[id] || "") === String(list) ? m : { ...m, [id]: list })), []);
  /** Nomes dos grupos e quem está em cada um (o combate grava sozinho). */
  const setGroups = (patch) => change(() => patch);
  const switchGroup = (ref, to) => {
    const key = ref.pc ? `pc:${ref.pc}` : ref.npc;
    const next = { ...(latest.current.groupOf || {}) };
    if (to === (ref.pc ? "pc" : "npc")) delete next[key];
    else next[key] = to;
    act("mudar de grupo", () => change(() => ({ groupOf: next })));
  };
  const chooseNext = (patch, turn) => applyTurn("avançar o turno", { ...patch, turn }, null);
  const back = enc && !readOnly ? backTurn(enc, npcs) : null;
  const goBack = () => back && applyTurn("voltar o turno", back);

  /* ---------- PV, PM, condições e Ultima ---------- */
  const [stat, setStat] = useState(null);
  const openStat = (type, npc) => !readOnly && setStat({ npc, stat: type });
  const applyStat = (hits) => act(hits.length > 1 ? `${hits[0].stat === "HP" ? "PV" : "PM"} de ${hits.length} NPCs` : `${hits[0].stat === "HP" ? "PV" : "PM"} de ${hits[0].npc.name}`, () => hits.forEach(changeStat));
  // Tipo do último dano de cada NPC, só para a cor do número que sobe.
  const hitTypes = useRef({});
  const changeStat = ({ npc, stat: type, delta, type: damage }) => {
    const hp = type === "HP";
    if (hp) hitTypes.current[npc.combatId] = damage || "";
    // O valor de agora, e não o de quando a janela abriu: um pedido aceito no meio pode ter mudado.
    const top = hp ? calcHP(npc) : calcMP(npc);
    const before = Math.min(top, statsNow(npc.combatId)[hp ? "currentHp" : "currentMp"] ?? top);
    const after = Math.max(0, Math.min(top, before + delta));
    patchNpc(npc.combatId, hp ? { currentHp: after } : { currentMp: after });
    const name = npcLabel(npc);
    const n = Math.abs(delta);
    if (delta > 0 && s.logNpcHeal) addLog("combat_sim_log_npc_heal", name, n, type);
    if (delta < 0 && !hp && s.logNpcUsedMp) addLog("combat_sim_log_npc_used_mp", name, n);
    if (delta < 0 && hp && damage && s.logNpcDamage) addLog("combat_sim_log_npc_damage", name, n, damage);
    if (delta < 0 && hp && !damage && s.logNpcDamageNoType) addLog("combat_sim_log_npc_damage_no_type", name, n);
    if (hp && after === 0 && before > 0 && hasNextPhase(npc)) {
      // Só é derrotado na última fase: aqui ele se transforma.
      const to = (npc.phaseAt || 0) + 1;
      addLog(`${name} chegou a 0 PV na fase ${to}`);
      toast(`${npc.name} chegou a 0 PV`, "info", 12000, { scope: `phase:${npc.combatId}`, action: { label: `Ir para a fase ${to + 1}`, run: () => phaseRef.current(npc.combatId, to) } });
    } else if (hp && after === 0 && before > 0) {
      if (s.logNpcFainted) addLog("combat_sim_log_npc_fainted", name);
      if (s.autoRemoveNPCFaint) removeNpc(npc.combatId, true);
    }
  };
  /** Transforma o NPC: a ficha passa a ser a da fase escolhida, com PV e PM cheios. */
  const goToPhase = (combatId, to) => {
    const npc = npcs.find((n) => n.combatId === combatId);
    const base = (source || []).find((n) => n.id === npc?.id);
    if (!base || readOnly || clampPhase(base, to) === (npc.phaseAt || 0)) return;
    dismissScope(`phase:${combatId}`);
    act(`fase de ${npc.name}`, () => {
      patchNpc(combatId, phaseStats(base, to, npc.combatStats.turns));
      const next = phaseNpc(base, to).name || "Sem nome";
      addLog(`${npcLabel(npc)} ${next === npc.name ? "mudou" : `virou ${next}`}: fase ${to + 1}`);
    });
  };
  const phaseRef = useRef(null); // o aviso pode ser tocado depois de outras mudanças
  phaseRef.current = goToPhase;
  const toggleStatus = (npc, status) => act(`condição de ${npc.name}`, () => {
    const list = statsNow(npc.combatId).statusEffects || [];
    const on = list.includes(status);
    if (on) dropTimer(`${npc.combatId}|${statusName(status)}`);
    patchNpc(npc.combatId, { statusEffects: on ? list.filter((x) => x !== status) : [...list, status] });
    if (on ? s.logStatusEffectRemoved : s.logStatusEffectAdded) addLog(on ? "combat_sim_log_status_effect_removed" : "combat_sim_log_status_effect_added", npcLabel(npc), null, status);
  });
  const changeUltima = (by) => act("Pontos Ultima", () => {
    patchNpc(selected.combatId, { ultima: Math.max(0, Math.min(30, (selected.combatStats.ultima || 0) + by)) });
    // Hora de cada ponto gasto: o fim da sessão soma na EXP da mesa.
    change((e) => ({ ultimaLog: by < 0 ? [...(e.ultimaLog || []), Date.now()].slice(-80) : (e.ultimaLog || []).slice(0, -1) }));
    if (by < 0 && s.logUsedUltimaPoint) addLog("combat_sim_log_used_ultima_point", npcLabel(selected));
  });

  /* ---------- Relógios e anotações ---------- */
  const clocks = enc?.clocks || [];
  const logClock = (key, clock, state = clock.state) =>
    addLog(key, "--isClock--", { name: clock.name, current: (state || []).filter(Boolean).length, max: clock.sections });
  const setClock = (i, state) => change((e) => ({ clocks: e.clocks.map((c, j) => (j === i ? { ...c, state } : c)) }));
  const addClock = (clock) => {
    act(`relógio ${clock.name}`, () => {
      change((e) => ({ clocks: [...(e.clocks || []), clock] }));
      if (s.logClockAdded) logClock("combat_sim_log_clock_added", clock);
    });
  };
  const fillClock = (i, state) => {
    act(`relógio ${clocks[i].name}`, () => {
      setClock(i, state);
      if (s.logClockUpdate) logClock("combat_sim_log_clock_updated", clocks[i], state);
    });
  };
  const resetClock = (i) => {
    const state = Array(clocks[i].sections).fill(false);
    act(`relógio ${clocks[i].name}`, () => {
      setClock(i, state);
      if (s.logClockReset) logClock("combat_sim_log_clock_reset", clocks[i], state);
    });
  };
  /** Nome e seções de um relógio; mudar as seções guarda o que já estava cheio. */
  const editClock = (i, patch) =>
    change((e) => ({
      clocks: e.clocks.map((c, j) => {
        if (j !== i) return c;
        const next = { ...c, ...patch };
        return patch.sections && !patch.state ? { ...next, state: fillClockBy({ ...next, state: [] }, Math.min(patch.sections, (c.state || []).filter(Boolean).length)) } : next;
      }),
    }));
  // Relógios dos feitiços e ações dos NPCs (`npcMove`): avançar, voltar e esvaziar ao usar.
  const moveClocks = {
    clocks,
    // O relógio só entra no combate na primeira seção.
    fill: (npc, key, it, n) => {
      const list = latest.current?.clocks || [];
      const i = list.findIndex((c) => c.npcMove === key);
      if (i >= 0) return fillClock(i, fillClockBy(list[i], n));
      if (n <= 0) return undefined;
      if (list.length >= MAX_CLOCKS) return toast(`O combate já tem ${MAX_CLOCKS} relógios. Exclua um para usar este.`, "info", 6000);
      const fresh = newMoveClock(npc, key, it, newClockId());
      return addClock({ ...fresh, state: fillClockBy(fresh, n) });
    },
    reset: (key) => {
      const i = (latest.current?.clocks || []).findIndex((c) => c.npcMove === key);
      if (i >= 0) resetClock(i);
    },
  };
  const setClockAuto = (i, auto) => change((e) => ({ clocks: e.clocks.map((c, j) => (j === i ? { ...c, auto: { ...clockAuto(c), ...auto } } : c)) }));
  const removeClock = async (i) => {
    if (s.askBeforeRemoveClock && !(await globalConfirm(t("combat_sim_remove_clock_confirm")))) return;
    act(`relógio ${clocks[i].name}`, () => {
      change((e) => ({ clocks: e.clocks.filter((_, j) => j !== i) }));
      if (s.logClockRemoved) logClock("combat_sim_log_clock_removed", clocks[i]);
    });
  };

  /* ---------- Aberto para a mesa ---------- */
  const [liveOpen, setLiveOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [liveBusy, setLiveBusy] = useState(false);
  const saveLive = (live) => saveNow({ live });
  const live = !readOnly && source ? enc?.live : null;
  // Este combate na mesa (uma mesa pode ter vários abertos): "<mesa>~<encontro>".
  const liveKey = live ? battleKey(live.groupId, id) : null;
  const { battle: tableView } = useBattle(liveKey);
  const { groups } = useGroups();
  const states = Object.fromEntries((tableView?.party || []).map((m) => [m.id, m.state]));
  const downPcs = Object.keys(states).filter((k) => states[k]?.v?.hp?.[0] === 0);
  const names = Object.fromEntries(groups.flatMap((g) => g.characters || []).map((c) => [c.id, c.name]));
  // Regras opcionais: as do grupo na mesa ou, sem mesa aberta, as do grupo dos personagens.
  const ruleGroup = groups.find((g) => g.id === (live?.groupId || enc?.party?.[0]?.groupId));
  const rule = (key) => ruleOn(ruleGroup, key);
  const ruled = (e) => ({ ...e, byInit: rule("enemyInit") });
  const onTable = (l) => ({ ...l, superiority: rule("superiority") });
  const turns = enc ? roundState(ruled(enc), npcs, downPcs) : { side: null, pcLeft: [], npcLeft: [], taken: { pc: 0, npc: 0 }, left: { pc: 0, npc: 0 }, leftRefs: { pc: [], npc: [] } };
  const gIds = groupIds(enc);
  const gNames = Object.fromEntries(gIds.map((g) => [g, groupName(enc, g)]));
  const gStyles = Object.fromEntries(gIds.map((g) => [g, groupStyle(enc, g)]));
  /** Efeitos ativos de cada um (condições e aumentos de dado), com como tirar cada um. */
  const allChars = new Map(groups.flatMap((g) => g.characters || []).map((c) => [c.id, c]));
  const effectList = !enc
    ? []
    : [
        ...(enc.party || []).map((m) => ({
          key: `pc:${m.id}`,
          name: names[m.id] || "Personagem",
          img: allChars.get(m.id)?.info?.imgurl,
          ring: gStyles[groupOf(enc, { pc: m.id })].ring,
          items: (pcConds[m.id] || []).map((k) => ({ label: statusName(k), remove: () => updateDoc(doc(firestore, "player-personal", m.id), { [`statuses.${k}`]: false }) })),
        })),
        ...npcs
          .filter((n) => n.id && (n.combatStats.currentHp ?? 1) > 0)
          .map((n) => ({
            key: n.combatId,
            name: npcLabel(n),
            img: n.imgurl,
            ring: gStyles[groupOf(enc, { npc: n.combatId })].ring,
            items: [
              ...(n.combatStats.statusEffects || []).filter(Boolean).map((st) => ({ label: statusName(st), remove: () => (dropTimer(`${n.combatId}|${statusName(st)}`), patchNpc(n.combatId, (now) => ({ statusEffects: (now.statusEffects || []).filter((x) => x !== st) }))) })),
              ...Object.entries(n.combatStats.dice || {}).filter(([, v]) => v).map(([k, v]) => ({ label: `${attrShort(k)} ${v > 0 ? "+" : "−"}${Math.abs(v)}`, remove: () => patchNpc(n.combatId, (now) => ({ dice: { ...(now.dice || {}), [k]: 0 } })) })),
            ],
          })),
      ]
        // Duração: um efeito pode acabar no fim desta rodada ou da próxima (enc.timers, por chave).
        .map((x) => ({ ...x, items: x.items.map((i) => ({ ...i, tkey: `${x.key}|${i.label}`, until: (enc.timers || []).find((t) => t.key === `${x.key}|${i.label}`)?.until })) }))
        .map((x) => ({ ...x, list: x.items.map((i) => i.label) }))
        .filter((x) => x.items.length);
  const setTimer = (tkey, until) =>
    change((e) => ({ timers: [...(e.timers || []).filter((t) => t.key !== tkey), ...(until ? [{ key: tkey, until }] : [])] }));
  const snapshot = live ? JSON.stringify(battleSnapshot(enc, npcs, onTable(live), turns.side)) : "";
  const sent = useRef(""); // último retrato que chegou ao servidor
  const pushing = useRef(null);
  const push = useRef(null);
  push.current = async () => {
    if (pushing.current || !live || sent.current === snapshot) return;
    const body = snapshot;
    pushing.current = publishBattle(live.groupId, id, JSON.parse(body));
    try {
      await pushing.current;
      sent.current = body;
    } catch (e) {
      if (e.status === 409 || e.status === 403 || e.status === 404) {
        saveLive(null);
        toast("O combate não está mais aberto para a mesa.");
        return;
      }
      await new Promise((ok) => setTimeout(ok, 4000)); // sem conexão: tenta de novo
    } finally {
      pushing.current = null;
    }
    push.current?.(); // mudou enquanto enviava
  };
  useEffect(() => {
    if (!snapshot) return undefined;
    const timer = setTimeout(() => push.current?.(), 400);
    return () => clearTimeout(timer);
  }, [snapshot]);
  // Saiu da tela logo depois de mexer: manda o que faltava.
  useEffect(
    () => () => {
      const last = push.current;
      push.current = null;
      Promise.resolve(pushing.current).catch(() => {}).then(() => last?.());
    },
    []
  );
  const openLive = async (next) => {
    setLiveBusy(true);
    try {
      const snap = battleSnapshot(enc, npcs, onTable(next), turns.side);
      await publishBattle(next.groupId, id, snap, true);
      sent.current = JSON.stringify(snap);
      saveLive(next);
      toast.success("Combate aberto para a mesa");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLiveBusy(false);
    }
  };
  const endLive = async () => {
    setLiveBusy(true);
    try {
      const { groupId } = enc.live;
      await pushing.current?.catch?.(() => {});
      await closeBattle(groupId, id);
      sent.current = "";
      saveLive(null);
      setLiveOpen(false);
      toast.success("Combate encerrado para a mesa");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLiveBusy(false);
    }
  };
  /* ---------- Pedidos dos jogadores ---------- */
  const requests = live && tableView?.encounterId === id ? tableView.actions : [];
  const [hitTarget, setHitTarget] = useState(null); // { id?, preset? }
  // Fim de turno, pedir a vez e Iniciativa não precisam de confirmação. A resposta
  // sai depois de publicar, para o "já agiu" não piscar na tela dos jogadores.
  const handled = useRef(new Set());
  useEffect(() => {
    requests
      .filter((a) => ["turn", "claim", "init", "move"].includes(a.kind) && !handled.current.has(a.id + a.at))
      .forEach((a) => {
        const tag = a.id + a.at;
        handled.current.add(tag);
        let status = "done";
        let note = "";
        if (a.kind === "move") {
          // O dono mexeu na própria ficha no mapa: o servidor já mostrou à mesa, aqui o encontro guarda a posição.
          if (!latest.current.board || !a.pos || !a.charId || fieldMode(latest.current) !== "board") status = "declined";
          else saveNow(moveOnFocus(latest.current, `pc:${a.charId}`, a.pos));
        } else if (a.kind === "turn") {
          const skip = a.title === SKIP_TITLE;
          const was = (latest.current.party || []).some((m) => m.id === a.charId && m.acted);
          updateParty((latest.current.party || []).map((m) => (m.id === a.charId ? { ...m, acted: true } : m)));
          if (skip && !was) {
            saveNow({ turnLog: (latest.current.turnLog || []).map((x, i, l) => (i === l.length - 1 && x.pc === a.charId ? { ...x, skip: true } : x)) });
            addLog(`${a.name} pulou o turno`);
          }
          toast(`${a.name} ${skip ? "pulou" : "encerrou"} o turno`);
          // Espera o "agiu" chegar ao estado antes de montar a lista de quem age agora.
          if (!latest.current.turn || latest.current.turn.pc === a.charId) setTimeout(() => setAskNext(Date.now()), 300);
        } else if (a.kind === "claim") {
          if (latest.current.turn) status = "declined";
          else {
            saveNow({ turn: { pc: a.charId } });
            toast(`${a.name} vai agir`);
          }
        } else {
          const init = latest.current.init;
          if (!init) status = "declined";
          else saveNow({ init: { ...init, rolls: { ...init.rolls, [a.charId]: { total: a.total ?? 0, crit: !!a.crit, fumble: !!a.fumble, bond: a.bond || 0 } } } });
          note = status === "done" ? `Resultado ${a.total}` : "";
        }
        setTimeout(() => answerAction(liveKey, a.id, status, undefined, note).catch(() => handled.current.delete(tag)), 1500);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requests]);
  // Gatilhos: um NPC com fases entrando em Crise e um relógio que enche com reforços marcados
  // viram um aviso com o botão para agir (o mestre decide; nada acontece sozinho).
  const seenCrisis = useRef(null);
  useEffect(() => {
    if (readOnly || !enc) return;
    const now = new Map(npcs.filter((n) => n.id).map((n) => [n.combatId, (n.combatStats.currentHp ?? 1) > 0 && (n.combatStats.currentHp ?? 99999) <= Math.floor((calcHP(n) || 0) / 2)]));
    const before = seenCrisis.current;
    seenCrisis.current = now;
    if (!before) return;
    npcs.forEach((n) => {
      const phase = n.phaseAt || 0;
      if (now.get(n.combatId) && before.get(n.combatId) === false && hasNextPhase(n))
        toast(`${npcLabel(n)} entrou em Crise`, "info", 12000, { action: { label: `Ir para a fase ${phase + 2}`, run: () => goToPhase(n.combatId, phase + 1) } });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [npcs]);
  const seenFull = useRef(null);
  useEffect(() => {
    if (readOnly || !enc) return;
    const full = new Set(clocks.filter((c) => (c.state || []).filter(Boolean).length >= c.sections).map((c) => c.id || c.name));
    const before = seenFull.current;
    seenFull.current = full;
    if (!before) return;
    clocks.forEach((c) => {
      const k = c.id || c.name;
      if (!full.has(k) || before.has(k)) return;
      const owner = c.npcMove && npcs.find((n) => ownedBy(c, n.combatId));
      if (owner) {
        toast(`Pronto para usar: ${c.name}`, "success", 9000, { action: { label: "Ver a ação", run: () => { setPcView(null); setSelectedId(owner.combatId); setNpcTab({ tab: "rolls", move: c.npcMove }); } } });
        return;
      }
      const list = npcs.filter((n) => (c.onFull || []).includes(n.combatId) && n.combatStats?.hidden);
      if (list.length) toast(`${c.name} encheu: ${list.length === 1 ? npcLabel(list[0]) : `${list.length} reforços`} prontos`, "info", 15000, { action: { label: "Revelar", run: () => revealAll(list) } });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clocks]);
  // Votos dos jogadores em quem age: quando todos votaram e um personagem tem mais votos, ele recebe a vez.
  const voted = useRef("");
  useEffect(() => {
    const v = tableView?.votes;
    if (readOnly || !v || !v.voters || v.cast < v.voters || latest.current?.turn) return;
    const best = Object.entries(v.count || {}).sort((a, b) => b[1] - a[1]);
    if (!best.length || (best[1] && best[1][1] === best[0][1])) return; // empate: o mestre decide
    const tag = `${enc?.round}:${best[0][0]}:${v.cast}`;
    if (voted.current === tag) return;
    voted.current = tag;
    giveTurn({ pc: best[0][0] });
    toast(`${names[best[0][0]] || "Um personagem"} foi o mais votado e vai agir`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableView?.votes]);
  const answer = async (a, status, results, note) => {
    try {
      await answerAction(liveKey, a.id, status, results, note);
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    }
  };
  const gainSuperiority = (n) => n && rule("superiority") && change((e) => ({ superiority: superiorityGain(e.superiority, "pc", n) }));
  // Primeiro o servidor: se o pedido já foi respondido em outro aparelho, nada muda aqui.
  const applyRequest = async (a, rows, type) => {
    const ok = await answer(a, "done", Object.fromEntries(rows.map((r) => [r.npc.combatId, r.hit ? "hit" : "miss"])));
    if (!ok) return;
    act(`${a.title} de ${a.name}`, () => {
      addLog(`${a.name}: ${a.title}${a.total != null ? ` (${a.total})` : ""}`);
      rows.forEach((r) => {
        if (r.dealt) changeStat({ npc: r.npc, stat: "HP", delta: -r.dealt, type });
        if (r.mploss) changeStat({ npc: r.npc, stat: "MP", delta: -r.mploss });
        // No NPC as condições são guardadas com a inicial maiúscula ("Slow").
        const conds = (r.conds || []).map((c) => c[0].toUpperCase() + c.slice(1)).filter((c) => !(statsNow(r.npc.combatId)?.statusEffects || []).includes(c));
        if (conds.length && statsNow(r.npc.combatId)) patchNpc(r.npc.combatId, (now) => ({ statusEffects: [...(now.statusEffects || []), ...conds] }));
      });
      // Conta o que realmente saiu do alvo, sem o excesso de um golpe que derruba.
      const dealt = rows.reduce((t, r) => t + Math.max(0, Math.min(r.dealt, r.npc.combatStats.currentHp)), 0);
      gainSuperiority(superiorityOf({ ...a, type, targets: rows }));
      if (dealt) change((e) => ({ tally: { ...e.tally, [a.charId]: (e.tally?.[a.charId] || 0) + dealt } }));
    });
  };

  // Cópias do mesmo NPC, na mesma fase, têm o mesmo perfil: o que se descobre vale para todas.
  // PV e PM vistos no Estudo ficam guardados só neste NPC: os jogadores veem esse valor, não o de agora.
  const seenNow = (npc) => ({ hp: npc.combatStats.currentHp ?? calcHP(npc), mp: npc.combatStats.currentMp ?? calcMP(npc), round: enc.round || 1 });
  const setKnown = (npc, known, exact) =>
    act(`Estudo de ${npc.name}`, () =>
      change((e) => ({
        selectedNPCs: e.selectedNPCs.map((r) => {
          if (r.combatId === npc.combatId) return { ...r, combatStats: { ...r.combatStats, known: exact ? known : Math.max(known, r.combatStats?.known || 0), ...(known ? { seen: seenNow(npc) } : { seen: null }) } };
          return r.id === npc.id && (r.combatStats?.phase || 0) === (npc.phaseAt || 0) ? { ...r, combatStats: { ...r.combatStats, known: exact ? known : Math.max(known, r.combatStats?.known || 0) } } : r;
        }),
      }))
    );
  const applyStudy = async (a, npc, level) => {
    if (!(await answer(a, "done", {}, level ? `Descobriu: ${STUDY_GIVES[level].toLowerCase()}` : "Não descobriu nada de novo"))) return;
    // Um novo Estudo bem-sucedido atualiza os PV e PM vistos, mesmo sem descobrir mais.
    if (level) setKnown(npc, level);
    gainSuperiority(superiorityOf(a));
    addLog(`${a.name} estudou ${npcLabel(npc)} (${a.total})`);
  };
  const applyObjective = async (a, i, n) => {
    const text = n ? `${a.erase ? "Apagou" : "Preencheu"} ${n} ${n === 1 ? "seção" : "seções"}` : "O teste falhou";
    if (!(await answer(a, "done", {}, text))) return;
    if (!n) return gainSuperiority(superiorityOf(a));
    const c = latest.current.clocks[i];
    const filled = Math.max(0, Math.min(c.sections, (c.state || []).filter(Boolean).length + (a.erase ? -n : n)));
    const state = Array.from({ length: c.sections }, (_, j) => j < filled);
    act(`relógio ${c.name}`, () => {
      setClock(i, state);
      gainSuperiority(superiorityOf(a));
      if (s.logClockUpdate) logClock("combat_sim_log_clock_updated", c, state);
    });
  };
  // Relógios com "pelos testes": o pedido de Objetivo se resolve sozinho, pela dificuldade escolhida no relógio.
  const autoDone = useRef(new Set());
  // Relógio que encheu sozinho (avanço automático): ping na aba Relógios até o mestre abri-la.
  const [clockPing, setClockPing] = useState(false);
  useEffect(() => {
    if (readOnly) return;
    requests.forEach((a) => {
      if (a.kind !== "objective" || (a.status && a.status !== "pending") || autoDone.current.has(a.id)) return;
      const list = latest.current?.clocks || [];
      const i = list[a.clock?.i]?.name === a.clock?.name ? a.clock.i : list.findIndex((c) => c.name === a.clock?.name);
      const c = list[i];
      if (!c || !clockAuto(c).checks) return;
      autoDone.current.add(a.id);
      const n = clockSections(a, clockAuto(c).dl);
      applyObjective(a, i, n);
      const had = (c.state || []).filter(Boolean).length;
      if (had < c.sections && had + n >= c.sections) {
        setClockPing(true);
        toast(`Relógio completo: ${c.name} encheu com o teste de ${names[a.charId] || "um jogador"}.`, "success", 9000, { action: { label: "Ver", run: () => toggleDock("clocks", true) } });
      }
      if (a.crit) toast(`Crítico de ${names[a.charId] || "um jogador"} no relógio ${c.name}: a oportunidade (até 2 seções a mais) fica com você.`);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requests]);
  const setFirst = (first, total, surprise = false) => {
    saveNow({ first, init: null, turn: null, surprise: surprise ? first : null, ...(first && !latest.current.fightAt && { fightAt: Date.now(), roundAt: latest.current.roundAt || Date.now() }) });
    if (surprise) addLog(`Rodada surpresa: só ${first === "pc" ? "os jogadores agem" : "os adversários agem"}`);
    else if (first) addLog(`Iniciativa${total != null ? ` ${total}` : ""}: ${first === "pc" ? "os jogadores" : "os adversários"} começam`);
  };

  // Mostrar um NPC escondido pede confirmação: a mesa passa a vê-lo na hora. Esconder de novo não pergunta.
  // Lembrete curto no cartão do NPC (só o mestre vê; não vai no retrato da mesa).
  // Nome escondido dos jogadores: eles veem um apelido ("???" por padrão) até o mestre mostrar.
  const tableName = (n) => n.combatStats?.anon || n.name || npcLabel(n);
  const setAnon = async (npc) => {
    if (npc.combatStats?.anon) {
      patchNpc(npc.combatId, { anon: "" });
      addLog(`Nome de ${npcLabel(npc)} mostrado aos jogadores`);
      return;
    }
    const alias = await appPrompt({ title: `Esconder o nome de ${npcLabel(npc)}`, text: "Como os jogadores vão ver este NPC até você mostrar o nome.", ok: "Esconder o nome" }, "???", "Ex.: Figura encapuzada");
    if (alias == null) return;
    patchNpc(npc.combatId, { anon: alias.trim().slice(0, 40) || "???" });
  };
  const editMemo = async (npc, clear) => {
    if (clear) return patchNpc(npc.combatId, { memo: "" });
    const text = await appPrompt({ title: `Lembrete para ${npcLabel(npc)}`, text: "Uma linha só sua, no cartão.", ok: "Salvar" }, npc.combatStats?.memo || "", "Ex.: usa o ultimato na rodada 3");
    if (text == null) return;
    patchNpc(npc.combatId, { memo: text.trim().slice(0, 120) });
  };
  // Reforços preparados: revela todos os escondidos de um grupo de uma vez.
  const revealAll = async (list) => {
    if (!list.length) return;
    const how = await appConfirm({
      title: `Revelar ${list.length} NPCs?`,
      text: `${list.map(npcLabel).join(", ")}.\nRevelar: aparecem na tela da mesa e na de cada jogador.\nRevelar e mostrar: além disso, cada jogador recebe um aviso para ver quem chegou.`,
      ok: "Revelar",
      alt: "Revelar e mostrar",
    });
    if (!how) return;
    act("revelar escondidos", () => change((e) => ({ selectedNPCs: (e.selectedNPCs || []).map((r) => (list.some((n) => n.combatId === r.combatId) ? { ...r, combatStats: { ...r.combatStats, hidden: false } } : r)) })));
    addLog(`Revelados: ${list.map(npcLabel).join(", ")}`);
    if (how === "alt" && live?.groupId) {
      const first = list.find((n) => n.imgurl) || list[0];
      showToTable(live.groupId, { kind: "reveal", name: list.length > 1 ? `${tableName(first)} e mais ${list.length - 1}` : tableName(first), sub: list.map(tableName).join(", ").slice(0, 60), img: first.imgurl || "" })
        .then(() => toast(`${list.length} NPCs revelados e mostrados aos jogadores.`, "success"))
        .catch((e) => toast(e.message || "Revelados, mas não deu para mostrar agora.", "error"));
    }
  };
  const toggleHidden = async (npc) => {
    if (npc.combatStats.hidden && enc.live) {
      const how = await appConfirm({
        title: `Revelar ${npcLabel(npc)}?`,
        text: "Revelar: ele aparece na tela da mesa e na de cada jogador.\nRevelar e mostrar: além disso, cada jogador recebe um aviso e pode abrir o retrato dele no meio da tela.",
        ok: "Revelar",
        alt: "Revelar e mostrar",
      });
      if (!how) return;
      patchNpc(npc.combatId, { hidden: false });
      if (how === "alt" && live?.groupId)
        showToTable(live.groupId, { kind: "reveal", name: tableName(npc), sub: npc.combatStats?.anon ? "" : npc.combatStats?.combatNotes || "", img: npc.imgurl || "" })
          .then(() => toast(`${npc.name || "O NPC"} foi revelado e mostrado aos jogadores.`, "success"))
          .catch((e) => toast(e.message || "Revelado, mas não deu para mostrar o retrato agora.", "error"));
      return;
    }
    patchNpc(npc.combatId, { hidden: !npc.combatStats.hidden });
  };
  const toggleClock = (i) => change((e) => ({ clocks: e.clocks.map((c, j) => (j === i ? { ...c, public: !c.public } : c)) }));
  // Pela aba Relógios: mostrar aos jogadores pede confirmação; esconder, não.
  const publicClock = async (i) => {
    const c = clocks[i];
    if (!c) return;
    if (c.public) return change((e) => ({ clocks: e.clocks.map((x, j) => (j === i ? { ...x, public: false } : x)) }));
    const how = await appConfirm({
      title: `Mostrar ${c.name} aos jogadores?`,
      text: `${enc.live ? "Ele aparece na tela de combate de cada jogador e na Tela da mesa assim que você confirmar." : "Ele aparece para os jogadores quando você abrir o combate para a mesa."}\nCom as seções: veem o nome, quantas seções tem e quantas já encheram.\nSem as seções: veem só que existe um relógio, sem o nome e sem o progresso.`,
      ok: "Com as seções",
      alt: "Sem as seções",
    });
    if (!how) return;
    change((e) => ({ clocks: e.clocks.map((x, j) => (j === i ? { ...x, public: how === "alt" ? "vague" : true } : x)) }));
  };

  // Ctrl+Z desfaz o mais recente, no combate ou no mapa; Ctrl+Shift+Z e Ctrl+Y refazem no mapa. Menos dentro de campos de texto e com janela aberta.
  const undoRef = useRef(null);
  undoRef.current = (what) => {
    if (what === "redo") return walkMap(false);
    return (mapHistory.past.at(-1)?.at || 0) > (undo.at(-1)?.at || 0) ? walkMap(true) : undoLast();
  };
  useEffect(() => {
    const key = (e) => {
      const what = historyKey(e);
      if (!what || document.querySelector("[role=dialog]")) return;
      e.preventDefault();
      undoRef.current(what);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  /* ---------- Tela ---------- */
  const [draft, setDraft] = useState(null); // nome em edição
  const finishName = () => {
    const name = draft?.trim();
    setDraft(null);
    if (!name || name === enc.name) return;
    change(() => ({ name }));
    if (s.logEncounterNameUpdated) addLog("combat_sim_log_encounter_name_updated");
  };
  const [width, setWidth] = useState(32);
  const clampWidth = (w) => Math.max(20, Math.min(50, w));
  const layout = useCombatLayout();
  // Modelos que dependem do campo (Foco no mapa) ligam o modo Mapa junto.
  const pickPreset = (pid) => {
    const p = applyPreset(pid);
    if (p?.field && fieldMode(enc) !== p.field) act("Campo", () => change(() => ({ fieldMode: p.field })));
  };
  const [dock, toggleDock] = useCombatDock();
  const [lookOpen, setLookOpen] = useState(false);
  const [npcTab, setNpcTab] = useState(null);
  const [askNext, setAskNext] = useState(0); // jogador encerrou o turno: abre "Quem age agora?" // abre a ficha do NPC numa aba (ex.: ações na vez dele)
  useEffect(() => {
    if (dock === "clocks") setClockPing(false);
  }, [dock]);
  const view = useCombatView();
  const [arranging, setArranging] = useState(false);
  const [hudFull, setHudFull] = useState(false); // HUD no mapa em tela cheia
  const [mapOnly, setMapOnly] = useState(false); // só o mapa, sem a HUD
  const [ending, setEnding] = useState(false); // janela de encerrar o combate
  const [starting, setStarting] = useState(false); // janela de iniciar o confronto
  const [firstOpen, setFirstOpen] = useState(false); // janela de quem começa (na HUD, sem a faixa dos blocos)
  const detailRow = layout.rows.find((r) => r.includes("detail") && r.includes("order")) || [];
  const detailFirst = detailRow.indexOf("detail") < detailRow.indexOf("order");
  const startResize = (e) => {
    const x0 = e.clientX;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    // Com a ficha do NPC à esquerda da ordem (Organizar), arrastar para a direita alarga.
    const dir = detailFirst ? -1 : 1;
    const move = (m) => setWidth(clampWidth(width - dir * ((m.clientX - x0) / window.innerWidth) * 100));
    const stop = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", stop);
      el.removeEventListener("pointercancel", stop);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  };
  const sheetRef = useRef(null);
  const [downloadImage] = useDownloadImage(selected?.name || "npc", sheetRef);

  useEffect(() => {
    if (enc?.uid) openCharTab({ type: "combat", id, name: enc.name || "Combate" });
  }, [id, enc?.uid, enc?.name]);
  // O mesmo endereço para todos: quem não é o dono do encontro, mas está na mesa em que ele
  // está aberto, vê a tela do jogador (sem as funções de mestre).
  const asPlayer = useOpenBattles().find((b) => b.encounterId === id && !b.own);
  // O mestre pode ver a própria luta pela tela dos jogadores.
  const [playerView, setPlayerView] = useState(false);

  if (!enc && !loadingSaved && asPlayer) return <PlayerCombat groupId={asPlayer.groupId} encounterId={id} bare />;
  if (!enc && !loadingSaved && CLOUD && !liveBattlesReady()) return <Loading />;
  if (!enc) return loadingSaved || saved ? <Loading /> : <div className="tw py-8"><EmptyState icon={SearchX} title="Encontro não encontrado" description="Ele pode ter sido excluído. Volte à lista para abrir outro." /></div>;
  if (readOnly && enc.private !== false) return <div className="tw py-8"><EmptyState icon={Lock} title="Este encontro é particular" description="Só quem criou pode abrir." /></div>;
  if (!source) return <Loading />;

  const party = enc.party || [];
  const chars = new Map(groups.flatMap((g) => g.characters || []).map((c) => [c.id, c]));
  const pcLevels = party.map((m) => Number(chars.get(m.id)?.lvl) || 5);
  const livePcs = live ? party.filter((m) => m.groupId === live.groupId) : [];
  const offset = (isMobile ? 195 : 157) + (!readOnly && npcs.some((n) => n.id) ? (party.length && enc.first ? 92 : 60) : 0) + (!readOnly && rule("superiority") ? 52 : 0);
  const edit = async () => {
    if (dirty) {
      if (s.autosaveEnabled) await save(enc);
      else if (!(await globalConfirm("Há alterações não salvas. Sair mesmo assim?"))) return;
    }
    navigate(`/npc-gallery/${selected.id}`, { state: { from: `/combat-sim/${id}`, phase: selected.phaseAt || 0 } });
  };

  const previewOpts = live ? onTable(live) : { groupId: party[0]?.groupId, showHp: false, showConds: true, superiority: rule("superiority") };
  const snap = battleSnapshot(enc, npcs, previewOpts, turns.side);
  const imgOf = new Map(npcs.map((n) => [n.combatId, n.imgurl]));
  const preview = { ...snap, roundAt: tableView?.roundAt, openedAt: tableView?.openedAt, npcs: snap.npcs.map((n) => ({ ...n, img: imgOf.get(n.key) })), party: snap.party.map((m) => ({ ...m, state: states[m.id] })) };
  if (playerView && !readOnly)
    return <PlayerCombat groupId={live?.groupId || party.find((m) => m.groupId)?.groupId} encounterId={id} bare masterView={{ battle: live ? null : preview, onBack: () => setPlayerView(false) }} />;
  // Quem pode ser alvo de um NPC: personagens em pé (e o companheiro do Andarilho, com a mesa aberta).
  const hitTargets = party.flatMap((m) => {
    const pet = states[m.id]?.p;
    return [...(downPcs.includes(m.id) ? [] : [{ id: m.id, name: names[m.id] || "Personagem" }]), ...(pet && pet.hp?.[0] !== 0 ? [{ id: `${m.id}:pet`, name: pet.n }] : [])];
  });
  // Com o painel "Turno atual" na tela, os pedidos de quem está na vez aparecem nele, não na lista geral.
  const turnShown = layout.rows.some((r) => r.includes("turn"));
  const openRequests = requests.filter((a) => !["turn", "claim", "init", "move"].includes(a.kind));
  const turnPc = turnShown && enc.turn?.pc;
  // Pedir para entrar: o personagem da mesa vai para o grupo escolhido.
  const applyJoin = async (a, g) => {
    if (!(await answer(a, "done", {}, "Entrou no combate"))) return;
    addPc({ id: a.charId, groupId: live?.groupId }, g);
    addLog(`${a.name} entrou no combate`);
  };
  // Ponto de Fabula pedido por um jogador: confirmar tira um da ficha dele.
  const applyFabula = async (a) => {
    const ref = doc(firestore, "player-personal", a.charId);
    const have = Number((await getDoc(ref).catch(() => null))?.data?.()?.info?.fabulapoints) || 0;
    if (have < 1) return toast.error(`${a.name} não tem Pontos de Fabula`), answer(a, "declined", {}, "Sem Pontos de Fabula");
    if (!(await answer(a, "done", {}, "Ponto de Fabula usado"))) return;
    await updateDoc(ref, { "info.fabulapoints": have - 1 }).catch((e) => toast.error(e.message));
    addLog(`${a.name} usou um Ponto de Fabula${a.title && a.title !== "Usar um Ponto de Fabula" ? `: ${a.title}` : ""}`);
  };
  const inboxProps = { onFabula: applyFabula, npcs, clocks, dls: s.studyValues === "playtest" ? [7, 10, 13] : [10, 13, 16], onApply: applyRequest, onStudy: applyStudy, onObjective: applyObjective, onDecline: (a) => answer(a, "declined"), onJoin: applyJoin, groups: gIds.map((g) => [g, gNames[g]]) };
  const mine = turnPc ? openRequests.filter((a) => a.charId === turnPc) : [];
  const patchNpcAct = (cid, patch) => {
    const n = npcs.find((x) => x.combatId === cid);
    return "currentMp" in patch || "dice" in patch ? act(`${"dice" in patch ? "Dados" : "PM"} de ${n?.name || "NPC"}`, () => patchNpc(cid, patch)) : patchNpc(cid, patch);
  };

  const tokens = masterTokens(enc, names, npcs, (pid) => allChars.get(pid)?.info?.imgurl);
  const openRef = (ref) => (setHudFull(false), setPcView(ref.pc || null), setSelectedId(ref.npc || null));
  const npcOf = (key) => npcs.find((n) => n.combatId === key);
  const refOf = (key) => (key.startsWith("pc:") ? { pc: key.slice(3) } : { npc: key });
  const setBoard = (patch) => act("Mapa", () => change((e) => ({ board: { ...(e.board || { bg: e.look?.bg ? "combat" : "none" }), ...patch } })));
  const openActions = (key) => (openRef({ npc: key }), setNpcTab({ tab: "rolls", at: Date.now() }));
  /** Itens do menu de um token do mapa. */
  const tokenMenu = (key, everything) => {
    const x = tokens.find((y) => y.key === key);
    if (!x) return null;
    const pins = enc.board?.pins || [];
    const pin = pins.find((p) => p.k === key);
    return (
      <MasterTokenMenu
        t={x}
        pin={pin}
        all={everything}
        calm={!!enc.calm}
        on={{
          open: () => openRef(refOf(key)),
          stat: () => openStat("HP", npcOf(key)),
          actions: () => openActions(key),
          hit: live && livePcs.some((m) => `pc:${m.id}` === key) ? () => setHitTarget({ id: key.slice(3) }) : null,
          turn: () => giveTurn(refOf(key)),
          hide: () => toggleHidden(npcOf(key)),
          portrait: () => showPortrait({ name: x.name, img: x.img, sub: "" }),
          size: (_k, size) => setBoard({ pins: pin ? pins.map((p) => (p.k === key ? { ...p, s: size } : p)) : [...pins, { k: key, x: 50, y: 50, s: size }] }),
          takeOff: pin ? () => setBoard({ pins: pins.filter((p) => p.k !== key) }) : null,
        }}
      />
    );
  };
  // Com mapa, a HUD entra sozinha no lugar dos blocos (Configurações do painel > HUD), com a ficha aberta ao lado.
  const hasStage = mapOn(enc) || !!enc.calm; // no cenário, sempre o mapa
  const hudOn = !readOnly && !arranging && hudWanted(view, hasStage) && (hasStage || npcs.some((n) => n.id));
  const changeScene = (label, fn) => (label ? act(label, () => change(fn)) : change(fn)); // só abrir uma cena não entra no Desfazer
  const scenes = <SceneBar enc={enc} compact onChange={(label, fn) => changeScene(label, (e) => ({ ...fn(e), fieldMode: "board" }))} onManage={() => (setHudFull(false), toggleDock("zones", true))} />;
  const fighting = !enc.calm && !!(enc.first || enc.turn || enc.init || enc.fightAt || (enc.round || 1) > 1 || live);
  const needFirst = !enc.calm && party.length > 0 && npcs.some((n) => n.id) && (!enc.first || !!enc.init);
  const initiative = (props) => (
    <InitiativeBar
      bare
      enc={enc}
      npcs={npcs}
      names={names}
      round={turns}
      highest={Math.max(0, ...npcs.filter((n) => n.id).map((n) => calcInit(n)))}
      canAsk={livePcs.length > 0}
      onFirst={setFirst}
      canSurprise={rule("surprise")}
      onInit={(init) => saveNow({ init })}
      onTurn={giveTurn}
      onNewRound={() => goToRound(1, s.logNewRound && "combat_sim_log_new_round", true)}
      onNext={() => {}}
      current={whoIs(enc.turn)}
      noButtons
      groupNames={gNames}
      groupOrder={gIds}
      {...props}
    />
  );
  const table = live?.groupId || party.find((m) => m.groupId)?.groupId || enc.liveDefaults?.groupId;
  const leave = () => navigate(table && !enc.simulation ? `/groups/${table}` : "/combat-sim");
  const sceneTools = (
    <>
      {scenes}
      {!enc.calm && <button type="button" onClick={() => setEnding(true)} className="pointer-events-auto inline-flex min-h-8 items-center gap-1.5 rounded-lg border bg-background/90 px-2.5 text-xs font-semibold shadow-lg outline-none backdrop-blur-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"><FlagOff className="size-4" /> Encerrar combate</button>}
    </>
  );
  const hud = () => {
    const b = masterBattle(enc, npcs, states, turns.side);
    const hidden = new Set(b.npcs.filter((n) => n.hidden).map((n) => n.key));
    const { allies, enemies } = tableRound(b, allChars);
    const mark = (list) => list.map((w) => ({ ...w, hidden: hidden.has(w.key) }));
    const board = enc.board || { bg: enc.look?.bg ? "combat" : "none" };
    return (
      <BattleHud
        battle={b}
        chars={allChars}
        data={new Map([...b.party.map((m) => [`pc:${m.id}`, m]), ...b.npcs.map((n) => [n.key, n])])}
        allies={mark(allies)}
        enemies={mark(enemies)}
        mine={[]}
        view={view}
        onOpen={openRef}
        bare={mapOnly}
        onBare={setMapOnly}
        menu={tokenMenu}
        full={hudFull}
        onFull={setHudFull}
        onLeave={leave}
        master={{
          board,
          auto: !hasStage,
          dropAt: mapDrop,
          tokens,
          scenes: sceneTools,
          bg: board.bg === "combat" ? enc.look?.bg : board.bg === "url" ? board.url : undefined,
          onPins: (pins) => setBoard({ pins }),
          history: mapTools,
          onStat: (key) => openStat("HP", npcOf(key)),
          onActions: openActions,
          selected: selectedId,
        }}
      />
    );
  };

  return (
    <div
      className={cn("tw flex flex-col gap-2 sm:px-2", isMobile && !readOnly && "pb-20", enc.look?.bg && "combat-bg")}
      style={enc.look?.bg ? { "--combat-bg": `url("${String(enc.look.bg).replace(/"/g, "%22")}")` } : undefined}
    >
      <MomentBanner calm={!!enc.calm} round={enc.round || 1} />
      <BattleHeader
        encounterName={draft ?? enc.name ?? ""}
        isEditing={draft !== null}
        handleEditClick={() => setDraft(enc.name || "")}
        handleEncounterNameChange={(e) => setDraft(e.target.value)}
        handleBlur={finishName}
        handleKeyPress={(e) => e.key === "Enter" && e.currentTarget.blur()}
        handleSaveState={() => save(enc)}
        round={enc.round || 1}
        calm={enc.calm}
        handleIncreaseRound={() => goToRound(1, s.logRoundIncrease && "combat_sim_log_round_increase")}
        handleDecreaseRound={() => goToRound(-1, s.logRoundDecrease && "combat_sim_log_round_decrease")}
        isMobile={isMobile}
        isDifferentUser={readOnly}
        clocks={clocksOf(clocks)}
        look={enc.look}
        onLook={readOnly ? undefined : () => setLookOpen(true)}
        onClocks={() => toggleDock("clocks", true)}
        isAutoSaveEnabled={s.autosaveEnabled}
        lastAutoSaved={savedAt}
        isDirty={dirty}
        actions={
          !readOnly && (
            <>
              <Button variant="outline" size="icon" disabled={!undo.length} onClick={undoLast} aria-label="Desfazer" title={undo.length ? `Desfazer: ${undo.at(-1).label}` : "Nada para desfazer"}>
                <Undo2 />
              </Button>
              <Button variant="outline" size="icon" onClick={() => setSummaryOpen(true)} aria-label="Resumo e recompensas" title="Resumo e recompensas">
                <Flag />
              </Button>
              {fighting && !hudOn && <Button variant="outline" onClick={() => setEnding(true)}><FlagOff /> Encerrar</Button>}
              <Button variant="outline" onClick={() => setGroupsOpen(true)} title="Nome, cor, ícone e quem está em cada grupo">
                <UsersRound /> Grupos
              </Button>
              {live && <Watchers uids={tableView?.watchers || []} members={groups.find((g) => g.id === live.groupId)?.members || []} />}
              <Button variant="outline" size="icon" disabled={!party.length} onClick={() => setPlayerView(true)} aria-label="Ver como jogador" title={party.length ? "Ver como jogador: a tela do combate como a mesa vê" : "Coloque personagens na luta para ver como os jogadores veem"}>
                <Eye />
              </Button>
              {enc.simulation ? <span title="Este combate é só seu: não abre para uma mesa" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed px-3 text-sm font-medium text-muted-foreground"><FlaskConical className="size-4" /> Simulação</span> : <Button variant="outline" onClick={() => setLiveOpen(true)} className={enc.live ? "border-emerald-500/50 text-emerald-700 dark:text-emerald-300" : ""}>
                {enc.live ? <span className="size-2 rounded-full bg-emerald-500" /> : <Radio />} {enc.live ? "Na mesa" : "Abrir para a mesa"}
              </Button>}
              {live && view.tableTv && (
                <Button variant="outline" size="icon" onClick={() => openTableTv(live.groupId)} aria-label="Tela da mesa" title="Tela da mesa: o combate como os jogadores veem, para um segundo monitor ou a TV">
                  <Tv />
                </Button>
              )}
              {!s.hideLogs && (
                <Button variant={dock === "log" ? "secondary" : "outline"} size="icon" onClick={() => toggleDock("log")} aria-pressed={dock === "log"} aria-label="Histórico do combate" title="Histórico do combate">
                  <ScrollText />
                </Button>
              )}
              {!hudOn && <LayoutMenu arranging={arranging} onArrange={() => setArranging((v) => !v)} layout={layout} onPreset={pickPreset} />}
              {isMobile && <Button variant="outline" size="icon" onClick={() => setPanelSettings(true)} aria-label="Configurações do painel" title="Configurações do painel"><Settings2 /></Button>}
              <CombatHelp />
            </>
          )
        }
      />
      {(() => {
        const blocks = {};
        [

          {
            id: "preview",
            label: "Tela dos jogadores",
            icon: MonitorPlay,
            node: npcs.some((n) => n.id) && !readOnly && party.length > 0 && (
              <CombatPanel
                id="preview"
                icon={MonitorPlay}
                title="Tela dos jogadores"
                className="h-full"
                bodyClassName="flex flex-col gap-3 overflow-y-auto"
                actions={live ? <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"><span className="size-2 rounded-full bg-emerald-500" /> Ao vivo</span> : null}
              >
                <p className="m-0 text-xs text-muted-foreground">{live ? "É isto que a mesa vê agora: sem NPCs escondidos, PM, anotações nem afinidades." : "Prévia: assim a mesa vai ver quando você abrir o combate."}</p>
                <RoundPanel battle={preview} chars={chars} bare orient={orientOf(layout, "preview")} />
                <PreviewFoes npcs={preview.npcs} />
              </CombatPanel>
            ),
          },
          {
            id: "map",
            label: "Mapa do combate",
            icon: MapIcon,
            node: !readOnly && npcs.some((n) => n.id) && (
              <CombatPanel id="map" icon={MapIcon} title="Mapa do combate" className="h-full" bodyClassName="overflow-y-auto">
                {fieldMode(enc) === "board" ? (
                  <BoardPanel board={enc.board} tokens={tokens} combatBg={enc.look?.bg} groupId={live?.groupId} menu={tokenMenu} history={mapTools} hideBoard={hudOn} scenes={<SceneBar enc={enc} onChange={changeScene} />} onChange={(board) => act("Mapa", () => change(() => ({ board })))} />
                ) : (
                  <div className="flex flex-col items-start gap-2 text-sm">
                    <p className="m-0 text-muted-foreground">Este combate usa as Zonas. Troque para o mapa para ver e mexer nele aqui.</p>
                    <Button size="sm" onClick={() => act("Campo", () => change(() => ({ fieldMode: "board" })))}>Usar o mapa</Button>
                  </div>
                )}
              </CombatPanel>
            ),
          },
          { id: "superiority", label: "Superioridade", node: rule("superiority") && !readOnly && <SuperiorityBar value={enc.superiority || 0} onChange={(superiority) => act("Superioridade", () => change(() => ({ superiority })))} /> },
          {
            id: "turn",
            label: "Turno atual",
            icon: Target,
            node: npcs.some((n) => n.id) && !readOnly && (
              <CombatPanel id="turn" icon={Target} title="Turno atual" className="h-full" bodyClassName="overflow-y-auto">
                <TurnFocus
                  moves={readOnly ? null : moveClocks}
                  enc={enc}
                  npcs={npcs}
                  party={party}
                  names={names}
                  chars={chars}
                  states={states}
                  side={turns.side}
                  settings={s}
                  isMobile={isMobile}
                  downPcs={downPcs}
                  targets={hitTargets}
                  onGive={giveTurn}
                  onNewRound={() => goToRound(1, s.logNewRound && "combat_sim_log_new_round", true)}
                  onStat={openStat}
                  onHit={live && livePcs.length ? (t) => setHitTarget(t) : null}
                  onPatchNpc={patchNpcAct}
                  onTurnMark={markTurn}
                  addLog={addLog}
                  openLogs={() => toggleDock("log", true)}
                  onOpenNpc={(cid) => {
                    setPcView(null);
                    setSelectedId(cid);
                  }}
                  onOpenPc={(pid) => {
                    setSelectedId(null);
                    setPcView(pid);
                  }}
                  inbox={mine.length ? <ActionInbox actions={mine} {...inboxProps} /> : null}
                />
              </CombatPanel>
            ),
          },

          {
            id: "order",
            label: "Ordem do combate",
            className: "flex min-w-0 flex-1",
            node: (
              <section aria-label="Ordem do combate" data-npc-drop={readOnly ? undefined : ""} className="flex h-full min-w-0 flex-1 flex-col rounded-2xl border bg-card p-3 text-card-foreground">
                <SelectedNpcs
                  npcs={npcs}
                  selectedId={selectedId}
                  isMobile={isMobile}
                  useDragAndDrop={s.npcReorderingMethod === "dragAndDrop"}
                  onOpen={(cid) => {
                    setSelectedId(cid);
                    setPcView(null);
                  }}
                  onSort={sortNpcs}
                  onRemove={removeNpc}
                  onTurns={setTurns}
                  onStat={openStat}
                  onNewRound={() => goToRound(1, s.logNewRound && "combat_sim_log_new_round", true)}
                  onClocks={() => toggleDock("clocks", true)}
                  onNotes={() => toggleDock("notes", true)}
                  live={!!enc.live}
                  onToggleHidden={readOnly ? null : toggleHidden}
                  onRevealAll={readOnly || !enc.live ? null : revealAll}
                  onMemo={readOnly ? null : editMemo}
                  onAnon={readOnly ? null : setAnon}
                  onPhase={readOnly ? null : goToPhase}
                  turn={enc.turn}
                  party={party}
                  first={enc.first}
                  skipped={(enc.turnLog || []).filter((x) => x.skip).map((x) => x.pc || x.npc)}
                  round={turns}
                  readOnly={readOnly}
                  pcLive={live ? { groupId: live.groupId, hits: tableView?.hits || [], votes: tableView?.votes, states, onHit: (pcId) => setHitTarget({ id: pcId }), onCancel: (h) => cancelHit(liveKey, h).catch((e) => toast.error(e.message)) } : null}
                  onHidePc={readOnly ? null : (pcId, hide) => updateDoc(doc(firestore, "player-personal", pcId), { groupHidden: hide }).then(() => toast(hide ? `${whoIs({ pc: pcId }) || "Personagem"} está escondido: só o dono e você veem` : `${whoIs({ pc: pcId }) || "Personagem"} aparece para a mesa`, "info"), (e) => toast.error(e.message))}
                  onParty={updateParty}
                  onBase={setBase}
                  onPcTurn={(pc) => giveTurn({ pc })}
                  onOpenSheet={(pc) => navigate(`/pc-gallery/${pc}`, { state: { from: `/combat-sim/${id}` } })}
                  pickedPc={pcView}
                  onPickPc={readOnly ? null : (pc) => {
                    setPcView((v) => (v === pc ? null : pc));
                    setSelectedId(null);
                  }}
                  pcs={pcLevels}
                  hitTypes={hitTypes}
                  onTurnOf={readOnly ? null : (npc) => giveTurn({ npc })}
                  orient={orientOf(layout, "order")}
                  tools={readOnly ? null : <OrientTools id="order" />}
                  onAddParty={readOnly ? null : (g) => { setAddTo(g); toggleDock("players", true); }}
                  downPcs={downPcs}
                  groupOf={(ref) => groupOf(enc, ref)}
                  groupNames={gNames}
                  groupStyles={gStyles}
                  groupList={gIds}
                  onConds={onPcConds}
                  onSwitchGroup={readOnly ? null : switchGroup}
                  groupEditor={readOnly ? null : (g) => <GroupLookEditor enc={enc} g={g} onChange={setGroups} autoFocus />}
                  pcNames={names}
                  pcImgs={Object.fromEntries(party.map((m) => [m.id, chars.get(m.id)?.info?.imgurl]))}
                  info={<RoundInfo roundAt={tableView?.roundAt || enc.roundAt} fightAt={tableView?.openedAt || enc.fightAt} left={enc.first || !party.length ? Object.values(turns.leftRefs).reduce((t, l) => t + l.length, 0) : null} />}
                  top={
                    // Quem começa vale para o combate todo: a faixa só fica na primeira rodada (ou enquanto ninguém escolheu).
                    !readOnly && party.length > 0 && npcs.some((n) => n.id) && (!enc.first || enc.init || (enc.round || 1) === 1) && (
                      <div className={cn("border-b py-2", enc.init && "rounded-xl")}>
                        {initiative({ compact: !!enc.first && !enc.init })}
                      </div>
                    )
                  }
                  timeline={
                    view.timeline !== false && (
                      <RoundTimeline
                        className="py-1"
                        items={(enc.turnLog || []).flatMap((x) => {
                          const n = x.npc && npcs.find((y) => y.combatId === x.npc);
                          if (x.pc) return [{ key: `pc:${x.pc}`, name: names[x.pc] || "Personagem", img: chars.get(x.pc)?.info?.imgurl, skip: !!x.skip, side: groupOf(enc, x) }];
                          return n ? [{ key: x.npc, name: npcLabel(n), img: n.imgurl, skip: !!x.skip, side: groupOf(enc, x) }] : [];
                        })}
                      />
                    )
                  }
                />
              </section>
            ),
          },
          {
            id: "detail",
            label: "Ficha do NPC",
            className: "flex shrink-0",
            // Só no Organizar: sem NPC aberto, o bloco ganha largura para a etiqueta caber.
            style: (selected || pcView) && !isMobile ? { width: `${width}%` } : { minWidth: 150 },
            // Fechada, a ficha não ocupa lugar: os outros painéis ficam com o espaço (no Organizar, aparece para ter lugar).
            node: selected || pcView ? true : null,
            render: (alone) => (
              <>
                {detailFirst || alone ? null : (selected || pcView) && !isMobile && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Largura do painel do NPC"
            aria-valuenow={Math.round(width)}
            aria-valuemin={20}
            aria-valuemax={50}
            tabIndex={0}
            onPointerDown={startResize}
            onKeyDown={(e) => {
              const step = { ArrowLeft: 2, ArrowRight: -2 }[e.key];
              if (step) setWidth((w) => clampWidth(w + step));
            }}
            className="-mx-2.5 grid w-3 shrink-0 cursor-ew-resize touch-none place-items-center rounded-full text-muted-foreground/60 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <GripVertical className="size-3.5" />
          </div>
        )}
                {!selected && !pcView && !isMobile ? (
                  <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-card/40 p-6 text-center">
                    <MousePointerClick className="size-6 text-muted-foreground" />
                    <p className="m-0 text-sm font-semibold">Ficha do NPC</p>
                    <p className="m-0 max-w-56 text-xs text-muted-foreground">Toque num NPC ou no retrato de um jogador na ordem do combate para ver a ficha aqui.</p>
                  </div>
                ) : pcView && !selected ? (
                  <PcDetail id={pcView} isMobile={isMobile} width={isMobile ? `${width}%` : "100%"} onClose={() => setPcView(null)} onOpenFull={() => navigate(`/pc-gallery/${pcView}`, { state: { from: `/combat-sim/${id}` } })} />
                ) : (
                <NPCDetail
                  moves={readOnly ? { clocks } : moveClocks}
                  onShowRoll={live?.groupId ? (r) => showToTable(live.groupId, rollCard(r, selected?.combatStats?.hidden ? "O mestre" : tableName(selected))).then(() => toast("Rolagem mostrada à mesa", "success")).catch((e) => toast.error(e.message)) : null}
                  openTab={npcTab}
                  npc={selected}
                  settings={s}
                  isMobile={isMobile}
                  width={isMobile ? `${width}%` : "100%"}
                  readOnly={readOnly}
                  onClose={() => setSelectedId(null)}
                  onPatch={(patch) => patchNpcAct(selected.combatId, patch)}
                  onStat={openStat}
                  onStatus={toggleStatus}
                  onPhase={readOnly ? null : (to) => goToPhase(selected.combatId, to)}
                  onUltima={changeUltima}
                  targets={hitTargets}
                  partySize={party.length}
                  onSetting={useCombatSimSettingsStore.getState().updateSetting}
                  onEdit={edit}
                  onTurn={markTurn}
                  addLog={addLog}
                  openLogs={() => toggleDock("log", true)}
                  sheetRef={sheetRef}
                  onDownload={downloadImage}
                  onKnown={live ? (level) => setKnown(selected, level, true) : null}
                  onHitPlayers={live && livePcs.length ? (preset) => setHitTarget({ preset }) : null}
                />
                )}
                {detailFirst && !alone ? (selected || pcView) && !isMobile && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Largura do painel do NPC"
            aria-valuenow={Math.round(width)}
            aria-valuemin={20}
            aria-valuemax={50}
            tabIndex={0}
            onPointerDown={startResize}
            onKeyDown={(e) => {
              const step = { ArrowLeft: 2, ArrowRight: -2 }[e.key];
              if (step) setWidth((w) => clampWidth(w + step));
            }}
            className="-mx-2.5 grid w-3 shrink-0 cursor-ew-resize touch-none place-items-center rounded-full text-muted-foreground/60 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <GripVertical className="size-3.5" />
          </div>
        ) : null}
              </>
            ),
          },
        ].forEach((b) => (blocks[b.id] = b));
        const clearLog = () => act("limpar o registro", () => { change(() => ({ logs: [] })); if (step.current) step.current.cleared = true; });
        const mastered = (groups || []).filter((g) => g.isOwner);
        const inboxList = turnPc ? openRequests.filter((a) => a.charId !== turnPc) : openRequests;
        const dockTabs = [
          !readOnly && {
            id: "inbox",
            label: "Pedidos",
            title: "Pedidos dos jogadores",
            icon: Inbox,
            count: live ? inboxList.length : null,
            ping: live && inboxList.length > 0,
            divider: true,
            body: live ? (
              inboxList.length ? <ActionInbox actions={inboxList} {...inboxProps} /> : <p className="m-0 text-sm text-muted-foreground">Nenhum pedido agora. Quando um jogador pedir um teste, um ataque ou um feitiço, ele chega aqui e a aba pisca.</p>
            ) : (
              <p className="m-0 text-sm text-muted-foreground">Os pedidos dos jogadores chegam aqui quando o combate está aberto para a mesa (botão "Abrir para a mesa").</p>
            ),
          },
          !readOnly && {
            id: "npcs",
            label: "NPCs",
            title: "Adicionar NPCs",
            icon: Skull,
            noScroll: true,
            body: (
              <>
                <p className="m-0 -mt-1 text-[0.6875rem] text-muted-foreground">{hudOn ? "Arraste para o ponto do mapa em que ele entra (pode repetir)." : "Clique num NPC ou arraste até um grupo da luta (pode repetir)."}</p>
                <NpcPickList npcList={myNpcs || []} loading={loadingNpcs} onPick={(npcId) => addNpc(npcId)} />
              </>
            ),
          },
          !readOnly && {
            id: "zones",
            label: "Campo",
            title: "Campo do combate: zonas ou mapa",
            icon: MapIcon,
            count: (fieldMode(enc) === "board" ? enc.board?.pins : enc.zones || [])?.length || undefined,
            width: fieldMode(enc) === "board" && !hudOn ? "34rem" : "26rem",
            body: (
              <div className="flex flex-col gap-3">
                <div role="radiogroup" aria-label="Como mostrar o campo" className="inline-flex self-start rounded-lg bg-muted p-0.5 text-xs font-medium">
                  {[["zones", "Zonas"], ["board", "Mapa"]].map(([v, label]) => (
                    <button key={v} type="button" role="radio" aria-checked={fieldMode(enc) === v} onClick={() => fieldMode(enc) !== v && act("Campo", () => change(() => ({ fieldMode: v })))} className={`min-h-8 rounded-md px-3 ${fieldMode(enc) === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{label}</button>
                  ))}
                </div>
                {fieldMode(enc) === "board" ? (
                  <BoardPanel board={enc.board} tokens={tokens} combatBg={enc.look?.bg} groupId={live?.groupId} menu={tokenMenu} history={mapTools} hideBoard={hudOn} scenes={<SceneBar enc={enc} onChange={changeScene} />} onChange={(board) => act("Mapa", () => change(() => ({ board })))} />
                ) : (
                  <ZonesPanel enc={enc} names={names} npcs={npcs} imgOf={(id) => allChars.get(id)?.info?.imgurl} onChange={(zones) => act("Zonas", () => change(() => ({ zones })))} />
                )}
                <p className="m-0 text-[0.6875rem] text-muted-foreground">Os jogadores veem só o que você escolher aqui: zonas ou mapa. Trocar não apaga o outro.</p>
              </div>
            ),
          },
          !readOnly && {
            id: "players",
            label: "Jogadores",
            title: "Adicionar jogadores",
            icon: Users,
            count: party.length,
            noScroll: true,
            body: (
              <>
                {mastered.length > 0 && (
                  <>
                    <p className="m-0 -mt-1 text-[0.6875rem] text-muted-foreground">{hudOn ? "Arraste para o ponto do mapa em que ele entra." : "Clique num personagem ou arraste até um grupo da luta."}</p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground">Entram em</span>
                      <span role="radiogroup" aria-label="Grupo em que entram" className="inline-flex min-w-0 flex-wrap rounded-lg bg-muted p-0.5">
                        {gIds.map((g) => {
                          const G = gStyles[g];
                          return (
                            <button key={g} type="button" role="radio" aria-checked={addTo === g} onClick={() => setAddTo(g)} className={cn("inline-flex min-h-7 min-w-0 items-center gap-1 rounded-md px-2 font-semibold", addTo === g ? cn("bg-background shadow-sm", G.text) : "text-muted-foreground hover:text-foreground")}>
                              <G.Icon className="size-3.5 shrink-0" /> <span className="truncate">{gNames[g]}</span>
                            </button>
                          );
                        })}
                      </span>
                    </div>
                  </>
                )}
                <PartyPickList
                  party={party}
                  mastered={mastered}
                  onAdd={(pc) => addPc(pc, addTo)}
                  onRemove={(pid) => updateParty(party.filter((m) => m.id !== pid))}
                  onAddAll={(g) => {
                    const fresh = (g.characters || []).filter((c) => !party.some((m) => m.id === c.id));
                    const e = latest.current;
                    saveNow({ party: [...party, ...fresh.map((c) => ({ id: c.id, groupId: g.id, acted: false }))], groupOf: fresh.reduce((o, c) => placed({ groupOf: o }, `pc:${c.id}`, addTo, "pc"), e.groupOf || {}) });
                  }}
                />
              </>
            ),
          },
          !readOnly && {
            id: "clocks",
            label: "Relógios",
            icon: Clock,
            ping: clockPing,
            pingLabel: "Relógios: um relógio completou sozinho",
            count: clocks.length,
            body: <ClocksBody narrow clocks={clocks} onSave={addClock} onUpdate={fillClock} onRemove={removeClock} onReset={resetClock} onAuto={setClockAuto} onEdit={editClock} onDiscard={(i) => change((e) => ({ clocks: e.clocks.filter((_, j) => j !== i) }))} onMove={(next) => change(() => ({ clocks: next }))} onPublic={readOnly ? undefined : publicClock} hidden={npcs.filter((n) => n.id && n.combatStats?.hidden).map((n) => ({ id: n.combatId, name: npcLabel(n) }))} onLog={s.hideLogs ? null : (i) => logClock("combat_sim_log_clock_current_state", clocks[i])} />,
          },
          {
            id: "notes",
            label: "Anotações",
            title: "Anotações do encontro",
            icon: NotebookPen,
            count: (enc.notes || []).length,
            body: (
              <>
                <p className="m-0 -mt-1 text-[0.6875rem] text-muted-foreground">Só você vê. Salvam sozinhas.</p>
                <NotesBody onSave={(notes) => change(() => ({ notes }))} notes={enc.notes || []} useDragAndDrop={s.noteReorderingMethod === "dragAndDrop"} maxNotesCount={5} maxNoteLength={500} readOnly={readOnly} />
              </>
            ),
          },
          !s.hideLogs && {
            id: "log",
            label: "Histórico",
            title: "Histórico do combate",
            icon: ScrollText,
            count: (enc.logs || []).length,
            flush: true,
            actions: !readOnly && (enc.logs || []).length > 0 && (
              <Button size="icon-sm" variant="ghost" aria-label="Limpar o histórico" title="Limpar o histórico" onClick={clearLog}><Trash2 /></Button>
            ),
            body: <CombatLog bare logs={enc.logs || []} open readOnly={readOnly} />,
          },
        ];
        return (
          <NpcDrag onDrop={dropItem}>
            <div className={cn("flex gap-2", isMobile ? "flex-col" : "items-stretch")}>
              <CombatDock
                tabs={dockTabs}
                open={dock}
                onToggle={toggleDock}
                isMobile={isMobile}
                bottomGap={64}
                autoHide={view.dockMode === "hover"}
                menu={
                  <button type="button" aria-label="Configurações do painel" title="Configurações do painel" onClick={() => setPanelSettings(true)} className="grid h-8 place-items-center rounded-xl text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                    <Settings2 className="size-4" />
                  </button>
                }
              />
              <div className="min-w-0 flex-1">
                {hudOn ? (
                  <div className="flex min-w-0 items-stretch gap-2">
                    <div className="min-w-0 flex-1">{hud()}</div>
                    {blocks.detail.node && <div className={blocks.detail.className} style={isMobile ? undefined : { ...blocks.detail.style, minWidth: 300, height: `calc(100vh - ${offset}px)` }}>{blocks.detail.render(true)}</div>}
                  </div>
                ) : <ArrangeRows
                  rows={layout.rows}
                  hidden={layout.hidden}
                  sizes={layout.sizes}
                  custom={layout.custom}
                  onReset={resetCombatLayout}
                  onDone={() => setArranging(false)}
                  heights={layout.heights}
                  collapsed={layout.collapsed}
                  presets={PRESETS}
                  onPreset={pickPreset}
                  blocks={blocks}
                  arranging={arranging}
                  onChange={setCombatLayout}
                  rowStyle={(last) => ({ height: last ? `calc(100vh - ${offset}px)` : "min(80vh, 880px)", minHeight: 460 })}
                  fit={!isMobile}
                  bottomGap={64}
                />}
              </div>
            </div>
          </NpcDrag>
        );
      })()}
      {!readOnly && !arranging && !(hudOn && mapOnly) && enc.calm && createPortalIf(hudOn && hudFull, <SceneDock full={hudOn && hudFull} onStart={() => setStarting(true)} onLeave={leave} />)}
      {!readOnly && !arranging && !(hudOn && mapOnly) && !enc.calm && npcs.some((n) => n.id) && (
        <TurnDock
          onFirst={hudOn ? () => setFirstOpen(true) : null}
          full={hudOn && hudFull}
          round={hudOn && hudFull ? enc.round || 1 : null}
          ask={askNext}
          onNpcActions={!readOnly && enc.turn?.npc ? () => (setSelectedId(enc.turn.npc), setPcView(null), setNpcTab({ tab: "rolls", at: Date.now() })) : null}
          onOpenTurn={enc.turn ? () => (enc.turn.pc ? (setPcView(enc.turn.pc), setSelectedId(null)) : (setSelectedId(enc.turn.npc), setPcView(null))) : null}
          effects={effectList}
          onEffects={() => setEffectsOpen(true)}
          openClocks={openClocksOf(clocks)}
          notes={(enc.notes || []).filter((n) => (n.title || "").trim() || (n.body || "").trim())}
          onClocks={() => toggleDock("clocks", true)}
          onNotes={() => toggleDock("notes", true)}
          waiting={party.length > 0 && (!enc.first || !!enc.init)}
          current={whoIs(enc.turn)}
          img={enc.turn?.pc ? chars.get(enc.turn.pc)?.info?.imgurl : enc.turn?.npc ? npcs.find((n) => n.combatId === enc.turn.npc)?.imgurl : null}
          ring={enc.turn ? gStyles[groupOf(enc, enc.turn)].ring : null}
          plan={planNext}
          onChoose={chooseNext}
          who={(t) => ({ name: whoIs(t), img: t.pc ? chars.get(t.pc)?.info?.imgurl : npcs.find((n) => n.combatId === t.npc)?.imgurl, ring: gStyles[groupOf(enc, t)].ring })}
          side={turns.side}
          onBack={back ? goBack : null}
          onSkip={enc.turn ? () => guard({ title: `${whoIs(enc.turn)} pula o turno?`, ok: "Pular" }, () => goForward(true)) : null}
          onNext={() => guard({ title: enc.turn ? `Encerrar o turno de ${whoIs(enc.turn)}?` : "Chamar o próximo a agir?", ok: "Avançar" }, () => goForward())}
          onNewRound={() => goToRound(1, s.logNewRound && "combat_sim_log_new_round", true)}
        />
      )}
      <CombatPanelSettings open={panelSettings} onClose={() => setPanelSettings(false)} look={enc.look} onLook={readOnly ? undefined : (look) => act("Aparência", () => change(() => ({ look })))} />
      <EffectsDialog open={effectsOpen} onClose={() => setEffectsOpen(false)} effects={effectList} readOnly={readOnly} round={enc.round || 1} onTimer={setTimer} />
      {!readOnly && <CombatLookDialog open={lookOpen} onClose={() => setLookOpen(false)} look={enc.look || {}} onChange={(look) => act("Aparência", () => change(() => ({ look })))} />}
      {!readOnly && <GroupsDialog allowMore={view.moreGroups} open={groupsOpen} onClose={() => setGroupsOpen(false)} enc={enc} npcs={npcs} names={names} imgs={Object.fromEntries(party.map((m) => [m.id, chars.get(m.id)?.info?.imgurl]))} onChange={setGroups} />}
      {live && <HitPlayersDialog target={hitTarget} onClose={() => setHitTarget(null)} party={livePcs} groupId={liveKey} states={states} />}
      <DamageHealDialog
        npcs={npcs}
        target={stat}
        onClose={() => setStat(null)}
        onApply={applyStat}
        areasOf={(n) => {
          const zone = (enc.zones || []).find((z) => z.tokens.includes(n.combatId));
          const g = groupOf(enc, { npc: n.combatId });
          return [
            ...(zone ? [{ label: `Zona ${zone.name}`, ids: zone.tokens.filter((k) => !k.startsWith("pc:")) }] : []),
            { label: `Grupo ${groupName(enc, g)}`, ids: npcs.filter((x) => groupOf(enc, { npc: x.combatId }) === g).map((x) => x.combatId) },
          ];
        }}
      />
      {!readOnly && <LiveBattleDialog open={liveOpen} onClose={() => setLiveOpen(false)} enc={enc} npcs={npcs} busy={liveBusy} onOpen={openLive} onChange={saveLive} onEnd={() => (endLive(), toast("Combate encerrado para a mesa. Continua salvo para você; as fichas só mudam quando você marcar o fim da cena, no resumo da luta.", "info", 7000))} onToggleNpc={toggleHidden} onToggleClock={toggleClock} />}
      {!readOnly && (
        <StartFightDialog
          open={starting}
          onClose={() => setStarting(false)}
          foes={npcs.filter((n) => n.id)}
          library={source || []}
          party={party.map((m) => ({ id: m.id, name: names[m.id] || "Personagem", img: allChars.get(m.id)?.info?.imgurl }))}
          live={live}
          map={mapOn(enc)}
          canTest={livePcs.length > 0}
          canSurprise={rule("surprise")}
          max={MAX_NPCS}
          sides={{ pc: gNames.pc, npc: gNames.npc }}
          onStart={startFight}
        />
      )}
      {!readOnly && (
        <EndFightDialog
          open={ending}
          onClose={() => setEnding(false)}
          scene={hudOn || !!enc.scenario}
          live={!!live}
          down={npcs.filter((n) => n.id && (enc.scenario || (enc.board?.pins || []).some((p) => p.k === n.combatId)) && healthOf(n.combatStats.currentHp ?? calcHP(n), calcHP(n)) === "down").length}
          onEnd={endFight}
          onSummary={() => setSummaryOpen(true)}
        />
      )}
      {!readOnly && (
        <Dialog open={firstOpen && needFirst} onOpenChange={(v) => !v && setFirstOpen(false)}>
          <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-xl">
            <DialogTitle>Quem começa?</DialogTitle>
            <DialogDescription className="sr-only">Escolha o lado que age primeiro ou peça o teste de Iniciativa.</DialogDescription>
            {initiative()}
          </DialogContent>
        </Dialog>
      )}
      {!readOnly && (
        <BattleSummaryDialog
          open={summaryOpen}
          onClose={() => setSummaryOpen(false)}
          enc={enc}
          npcs={npcs}
          states={states}
          onReset={resetTally}
          blitz={rule("blitz")}
          onBlitz={(n) => {
            const ids = (latest.current.party || []).map((m) => m.id);
            // Concluir a mesma luta duas vezes em seguida não soma de novo.
            const old = (latest.current.blitzLog || []).filter((x) => Date.now() - x.at > 10 * 60 * 1000);
            saveNow({ blitzLog: [...old, { at: Date.now(), n, ids }].slice(-20) });
          }}
          onEndLive={live ? endLive : null}
        />
      )}
    </div>
  );
}

/** Em tela cheia a barra sai da página e vai para o corpo do documento, como a HUD. */
const createPortalIf = (on, node) => (on ? createPortal(node, document.body) : node);

/** Adversários como a mesa vê: estado de saúde (e PV, se liberados) e condições. */
function PreviewFoes({ npcs }) {
  if (!npcs.length) return <p className="m-0 text-xs text-muted-foreground">Nenhum adversário à vista da mesa.</p>;
  const TONE = { ok: "text-emerald-700 dark:text-emerald-300", hurt: "text-amber-700 dark:text-amber-300", crisis: "text-rose-700 dark:text-rose-300", down: "text-muted-foreground" };
  const LABEL = { ok: "Ileso", hurt: "Ferido", crisis: "Em crise", down: "Caído" };
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(11rem,100%),1fr))] gap-1.5 p-0">
      {npcs.map((n) => (
        <li key={n.key} className={cn("flex min-w-0 items-center gap-2 rounded-xl border bg-background/60 px-2 py-1.5", n.state === "down" && "opacity-60")}>
          <span className="size-7 shrink-0 rounded-full bg-muted bg-cover bg-center" style={n.img ? { backgroundImage: `url("${n.img}")` } : undefined} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold" title={n.name}>{n.name}</span>
            <span className={cn("block text-[0.6875rem] font-medium", TONE[n.state])}>
              {LABEL[n.state]}
              {n.hp && <span className="ml-1 tabular-nums text-muted-foreground">{n.hp[0]}/{n.hp[1]}</span>}
              {n.conds?.length > 0 && <span className="ml-1 text-muted-foreground">· {n.conds.length} {n.conds.length === 1 ? "condição" : "condições"}</span>}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Fichas do combate para as zonas e o mapa: personagens e NPCs (o escondido leva a marca). */
function masterTokens(enc, names, npcs, imgOf) {
  return [
    ...(enc.party || []).map((m) => ({ key: `pc:${m.id}`, name: names[m.id] || "Personagem", img: imgOf?.(m.id), side: "pc", active: enc.turn?.pc === m.id })),
    ...npcs.filter((n) => n.id).map((n) => ({ key: n.combatId, name: npcLabel(n), img: n.imgurl, side: "npc", hidden: !!n.combatStats.hidden, down: healthOf(n.combatStats.currentHp ?? calcHP(n), calcHP(n)) === "down", active: enc.turn?.npc === n.combatId })),
  ];
}

/** Zonas no combate do mestre, na lateral. */
function ZonesPanel({ enc, names, npcs, onChange, imgOf }) {
  const zones = enc.zones || [];
  const tokens = masterTokens(enc, names, npcs, imgOf);
  return (
    <>
      <p className="m-0 -mt-1 text-[0.6875rem] text-muted-foreground">{zones.length ? "Arraste cada um para a zona onde está, ou toque nele e depois na zona." : "Com o combate aberto para a mesa, os jogadores também veem as zonas."}</p>
      <ZonesView zones={zones} tokens={tokens} editable onChange={onChange} />
    </>
  );
}

/** Tempo da rodada e do combate, e quantos faltam agir (no topo da ordem do combate). */
function RoundInfo({ roundAt, fightAt, left: leftIn }) {
  const view = useCombatView();
  const now = useNow();
  if (!view.roundTime) roundAt = null;
  if (!view.fightTime) fightAt = null;
  const left = view.left ? leftIn : null;
  const r = since(roundAt, now);
  const f = since(fightAt, now);
  if (!r && !f && left == null) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.6875rem] text-muted-foreground">
      {r && <span className="inline-flex items-center gap-1" title="Quando a rodada começou"><Clock className="size-3" /> rodada {r}</span>}
      {f && f !== r && <span className="inline-flex items-center gap-1" title="Quando o combate começou"><Hourglass className="size-3" /> combate {f}</span>}
      {left != null && <span className="font-medium tabular-nums">{left ? (left === 1 ? "falta 1 agir" : `faltam ${left} agir`) : "todos agiram"}</span>}
    </span>
  );
}

const DockFace = ({ img, name, ring, className }) => (
  <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full bg-muted bg-cover bg-center text-[0.625rem] font-bold text-muted-foreground ring-2", ring || "ring-transparent", className)} style={img ? { backgroundImage: `url("${img}")` } : undefined} aria-hidden="true">
    {!img && (name || "?").slice(0, 2).toUpperCase()}
  </span>
);

/**
 * Barra de baixo, no meio: quem está na vez (com o retrato), voltar, pular e avançar.
 * Avançar com mais de um que pode agir em seguida abre a lista para escolher quem fica com a vez.
 */

/** Todos os relógios no formato das prévias (os em aberto primeiro, depois os completos). */
const clocksOf = (clocks = []) => {
  const all = clocks.map((c) => {
    const filled = (c.state || []).filter(Boolean).length;
    return { name: c.name, filled, sections: c.sections, auto: isAutoClock(c), done: filled >= c.sections };
  });
  return [...all.filter((c) => !c.done), ...all.filter((c) => c.done)];
};
/** Relógios ainda não completos, no formato das prévias. */
const openClocksOf = (clocks = []) =>
  clocks.filter((c) => (c.state || []).filter(Boolean).length < c.sections).map((c) => ({ name: c.name, filled: (c.state || []).filter(Boolean).length, sections: c.sections, auto: isAutoClock(c) }));

function TurnDock({ onFirst, full, round, ask, onNpcActions, onOpenTurn, onEffects, effects = [], openClocks = [], notes = [], onClocks, onNotes, current, img, ring, side, onBack, onSkip, onNext, onNewRound, waiting, plan, onChoose, who }) {
  const end = !waiting && side === "end" && !current;
  const [pick, setPick] = useState(null); // { patch, choices }
  const advance = () => {
    const p = plan();
    if (p.choices.length > 1) return setPick(p);
    if (p.choices.length === 1) return onChoose(p.patch, p.choices[0]);
    onNext();
  };
  // Um jogador encerrou o turno: se quem pode agir agora é só do lado dos NPCs (nenhum jogador
  // esperando a vez), a lista "Quem age agora?" já abre para o mestre, mesmo com uma opção só.
  useEffect(() => {
    if (!ask || waiting) return;
    const p = plan();
    if (p.choices.length && p.choices.every((c) => !c.pc)) setPick(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask]);
  const bar = (
    <div role="toolbar" aria-label="Turnos" className={cn("tw fixed inset-x-0 bottom-3 flex justify-center px-3 pointer-events-none", full ? "z-[1120]" : "z-40")}>
      <div className="pointer-events-auto flex max-w-full items-center gap-1.5 rounded-2xl border bg-background/95 p-1.5 shadow-lg backdrop-blur">
        {round && <span className="shrink-0 pl-2 text-xs max-sm:hidden font-medium tabular-nums text-muted-foreground">Rodada {round}</span>}
        {current && onOpenTurn ? (
          // Tocar no retrato (ou no nome) de quem está na vez abre a ficha dele ao lado.
          <button type="button" onClick={onOpenTurn} title={`Abrir a ficha de ${current}`} className="hidden min-w-0 max-w-64 items-center gap-2 rounded-xl py-0.5 pl-1 pr-2 text-left text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:flex">
            <DockFace img={img} name={current} ring={ring} className="size-8" />
            <span className="min-w-0 truncate">Vez de <b>{current}</b></span>
          </button>
        ) : (
          <></>
        )}
        {current && onOpenTurn ? (
          // Na vez de um NPC: as ações prontas dele (ataques e magias com alvo e rolagem).
          onNpcActions && <Button size="sm" variant="outline" onClick={onNpcActions} title="Ataques e magias deste NPC, com alvo e rolagem"><Swords /> Ações</Button>
        ) : (
          <span className="hidden min-w-0 max-w-64 items-center gap-2 pl-1 pr-2 text-sm font-medium sm:flex" title={current || undefined}>
            {current && <DockFace img={img} name={current} ring={ring} className="size-8" />}
            <span className="min-w-0 truncate">{waiting ? "Escolha quem começa" : end ? "Todos agiram" : current ? <>Vez de <b>{current}</b></> : "Ninguém na vez"}</span>
          </span>
        )}
        {(openClocks.length > 0 || notes.length > 0 || effects.length > 0) && (
          <span className="flex items-center gap-1 border-r pr-1.5 max-sm:hidden">
            {effects.length > 0 && (
              <Peek trigger={<Button variant="ghost" size="sm" onClick={onEffects} aria-label={`Efeitos ativos em ${effects.length} ${effects.length === 1 ? "personagem" : "personagens"}`}><Sparkles /> <span className="tabular-nums">{effects.reduce((t, x) => t + x.list.length, 0)}</span></Button>}>
                <p className="m-0 mb-1.5 text-xs font-semibold text-muted-foreground">Efeitos ativos</p>
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                  {effects.map((x, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <DockFace img={x.img} name={x.name} ring={x.ring} className="mt-0.5 size-6" />
                      <span className="min-w-0 flex-1">
                        <b className="block truncate text-xs">{x.name}</b>
                        <span className="text-xs text-amber-700 dark:text-amber-400">{x.list.join(", ")}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Peek>
            )}
            {openClocks.length > 0 && (
              <Peek
                label={`Relógios em aberto: ${openClocks.length}`}
                trigger={<Button variant="ghost" size="sm" onClick={onClocks} aria-label={`Relógios em aberto: ${openClocks.length}`}><Clock /> <span className="tabular-nums">{openClocks.length}</span></Button>}
              >
                <p className="m-0 mb-1.5 text-xs font-semibold text-muted-foreground">Relógios em aberto</p>
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                  {openClocks.map((c, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <span className="size-5 shrink-0 rounded-full border" style={{ background: `conic-gradient(var(--primary) ${(c.filled / c.sections) * 360}deg, transparent 0)` }} aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      {c.auto && <Zap className="size-3 shrink-0 text-amber-500" aria-label="Avanço automático" />}
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{c.filled}/{c.sections}</span>
                    </li>
                  ))}
                </ul>
              </Peek>
            )}
            {notes.length > 0 && (
              <Peek
                label={`Anotações: ${notes.length}`}
                trigger={<Button variant="ghost" size="sm" onClick={onNotes} aria-label={`Anotações: ${notes.length}`}><NotebookPen /> <span className="tabular-nums">{notes.length}</span></Button>}
              >
                <p className="m-0 mb-1.5 text-xs font-semibold text-muted-foreground">Anotações</p>
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {notes.map((n, i) => (
                    <li key={n.id || i} className="min-w-0 text-sm">
                      {(n.title || "").trim() && <b className="block truncate">{n.title}</b>}
                      {(n.body || "").trim() && <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span>}
                    </li>
                  ))}
                </ul>
              </Peek>
            )}
          </span>
        )}
        <Button variant="outline" disabled={waiting || !onBack} onClick={onBack || undefined} data-shortcut="b" aria-keyshortcuts="B" title="Voltar ao turno anterior (B)"><ChevronLeft /> Voltar</Button>
        <Button data-ripple variant="ghost" disabled={waiting || !onSkip} onClick={onSkip || undefined} title={current ? `${current} não age neste turno` : "Ninguém na vez para pular"}><SkipForward /> Pular</Button>
        {waiting && onFirst ? (
          <Button onClick={onFirst}><Swords /> Quem começa?</Button>
        ) : end ? (
          <Button onClick={onNewRound}><RotateCcw /> Nova rodada</Button>
        ) : (
          <Popover open={!!pick} onOpenChange={(v) => !v && setPick(null)}>
            <PopoverAnchor asChild>
              <Button data-ripple disabled={waiting} onClick={advance} data-shortcut="n" aria-keyshortcuts="N" aria-haspopup="dialog" aria-expanded={!!pick} title={current ? `Encerrar o turno de ${current} e escolher o próximo (N)` : "Escolher quem age (N)"}>Avançar <ChevronRight /></Button>
            </PopoverAnchor>
            <PopoverContent side="top" align="end" sideOffset={10} className="tw w-72 p-1.5">
              <p className="m-0 px-2 pb-1.5 pt-1 text-xs font-semibold text-muted-foreground">{current ? `${current} termina. Quem age agora?` : "Quem age agora?"}</p>
              <ul className="m-0 flex max-h-72 list-none flex-col gap-0.5 overflow-y-auto p-0">
                {(pick?.choices || []).map((t, i) => {
                  const w = who(t);
                  return (
                    <li key={t.pc || t.npc}>
                      <button
                        type="button"
                        autoFocus={i === 0}
                        onClick={() => {
                          onChoose(pick.patch, t);
                          setPick(null);
                        }}
                        className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <DockFace img={w.img} name={w.name} ring={w.ring} className="size-8" />
                        <span className="min-w-0 flex-1 truncate font-medium">{w.name}</span>
                        {i === 0 && <span className="shrink-0 text-[0.6875rem] text-muted-foreground">próximo da lista</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  );
  // A HUD em tela cheia fica no corpo do documento: a barra vai junto, por cima.
  return full ? createPortal(bar, document.body) : bar;
}

/** Prévia ao passar o mouse (ou focar) num botão da barra de baixo; clicar continua abrindo a aba. */
function Peek({ trigger, children }) {
  return (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>{trigger}</TooltipTrigger>
      <TooltipContent side="top" sideOffset={10} className="w-64 rounded-xl border bg-popover p-3 text-left text-popover-foreground shadow-lg [&>span]:hidden">
        <div>{children}</div>
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Botão do layout: tocar liga o Organizar (arrastar os blocos); passar o mouse (ou focar)
 * já mostra os modelos para trocar com um toque.
 */
function LayoutMenu({ arranging, onArrange, layout, onPreset }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const show = (v, wait) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(v), wait);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const keys = (o) => JSON.stringify(Object.entries(o || {}).filter(([, v]) => v != null).sort());
  // "Em uso": linhas, escondidos e larguras iguais às do modelo (mexer depois deixa de marcar).
  const same = (p) => JSON.stringify(p.rows) === JSON.stringify(layout.rows) && [...(p.hidden || [])].sort().join() === [...layout.hidden].sort().join() && keys(p.sizes) === keys(layout.sizes);
  const hover = { onMouseEnter: () => show(true, 120), onMouseLeave: () => show(false, 200) };
  // O padrão é o Clássico (o mesmo de "voltar ao padrão"): fora dele, um ponto no botão avisa.
  const off = !same(PRESETS[1]);
  return (
    <Popover open={open && !arranging} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <Button {...hover} variant={arranging ? "default" : "outline"} size="icon" onClick={() => { setOpen(false); onArrange(); }} aria-pressed={arranging} aria-label={off ? "Organizar o layout (fora do padrão)" : "Organizar o layout"} aria-haspopup="menu" title={arranging ? "Terminar de organizar" : undefined} className="relative">
          <LayoutDashboard />
          {off && !arranging && <span aria-hidden="true" className="absolute right-1 top-1 size-2 rounded-full bg-amber-500 ring-2 ring-card" />}
        </Button>
      </PopoverAnchor>
      <PopoverContent {...hover} align="end" sideOffset={6} onOpenAutoFocus={(e) => e.preventDefault()} className="tw w-72 p-1.5">
        <p className="m-0 px-2 pb-1 pt-1.5 text-xs font-semibold text-muted-foreground">Modelos</p>
        <ul role="menu" className="m-0 flex list-none flex-col gap-0.5 p-0">
          {PRESETS.map((p) => (
            <li key={p.id}>
              <button type="button" role="menuitemradio" aria-checked={same(p)} onClick={() => { onPreset(p.id); setOpen(false); }} className={cn("flex w-full flex-col rounded-lg px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:bg-muted", same(p) && "bg-primary/10")}>
                <span className="text-sm font-medium">{p.label}{p === PRESETS[1] && <span className="ml-1.5 text-[0.6875rem] font-normal text-muted-foreground">padrão</span>}{same(p) && <span className="ml-1.5 text-[0.6875rem] font-normal text-primary">em uso</span>}</span>
                <span className="text-[0.6875rem] text-muted-foreground">{p.hint}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="my-1 h-px bg-border" />
        <button type="button" onClick={() => { setOpen(false); onArrange(); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:bg-muted">
          <GripVertical className="size-4 text-muted-foreground" /> Organizar à mão (arrastar os blocos)
        </button>
      </PopoverContent>
    </Popover>
  );
}

/** Todos os efeitos ativos (pelo ✨ da barra de baixo); o mestre tira cada um, com confirmação. */
function EffectsDialog({ open, onClose, effects, readOnly, round = 1, onTimer }) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Efeitos ativos</DialogTitle>
          <DialogDescription>Condições e aumentos de dado de quem está na luta.{!readOnly && " O relógio de cada efeito marca quando ele acaba sozinho; o × tira agora."}</DialogDescription>
        </DialogHeader>
        {effects.length ? (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {effects.map((x) => (
              <li key={x.key} className="flex items-start gap-2.5 rounded-xl border p-2.5">
                <DockFace img={x.img} name={x.name} ring={x.ring} className="size-8" />
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-sm font-semibold">{x.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {x.items.map((it) => (
                      <span key={it.label} className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 py-0.5 pl-2 pr-1 text-xs font-medium text-amber-800 dark:text-amber-300">
                        {it.label}
                        {it.until && <span className="rounded-full bg-amber-500/15 px-1 text-[0.625rem] tabular-nums">{it.until === round ? "acaba nesta rodada" : `até a rodada ${it.until}`}</span>}
                        {!readOnly && onTimer && <EffectTimer label={it.label} name={x.name} until={it.until} round={round} onPick={(u) => onTimer(it.tkey, u)} />}
                        {!readOnly && (
                          <button
                            type="button"
                            aria-label={`Tirar ${it.label} de ${x.name}`}
                            onClick={async () => {
                              if (!(await appConfirm({ title: `Tirar ${it.label} de ${x.name}?`, text: "O efeito sai do personagem agora.", ok: "Tirar" }))) return;
                              try {
                                await it.remove();
                              } catch (e) {
                                toast.error(e?.message || "Não foi possível tirar o efeito");
                              }
                            }}
                            className="grid size-5 place-items-center rounded-full outline-none hover:bg-amber-500/20 focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <X className="size-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-sm text-muted-foreground">Nenhum efeito ativo.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Quando um efeito acaba sozinho: fim desta rodada, da próxima, ou sem prazo (fim da cena). */
function EffectTimer({ label, name, until, round, onPick }) {
  const opts = [
    [round, "Até o fim desta rodada"],
    [round + 1, "Até o fim da próxima rodada"],
    [0, "Sem prazo (até o fim da cena)"],
  ];
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Duração de ${label} em ${name}`} title="Quando acaba" className={cn("grid size-5 place-items-center rounded-full outline-none hover:bg-amber-500/20 focus-visible:ring-2 focus-visible:ring-ring", until && "text-amber-900 dark:text-amber-200")}>
          <Timer className="size-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw w-60 p-1.5">
        <p className="m-0 px-2 py-1 text-[0.6875rem] font-semibold text-muted-foreground">{label} em {name}</p>
        {opts.map(([u, text]) => (
          <button key={text} type="button" aria-pressed={(until || 0) === u} onClick={() => onPick(u)} className={cn("flex w-full items-center rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent", (until || 0) === u && "font-semibold text-primary")}>
            {text}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** Quem está com o combate aberto agora (jogadores da mesa), ao lado de "Na mesa". */
function Watchers({ uids, members }) {
  const list = uids.map((uid) => members.find((m) => m.uid === uid) || { uid, name: "Alguém" });
  const label = list.length ? `Assistindo: ${list.map((m) => m.name || "Alguém").join(", ")}` : "Ninguém da mesa está com o combate aberto agora";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} aria-label={label} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-1.5 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {list.length ? (
            // Até 3 rostos sobrepostos; o resto vira um círculo "+N" do mesmo tamanho.
            <span className="flex -space-x-2.5">
              {list.slice(0, list.length > 4 ? 3 : 4).map((m) => (
                <span key={m.uid} className="grid size-8 place-items-center overflow-hidden rounded-full bg-muted bg-cover bg-center text-[0.625rem] font-bold text-foreground ring-2 ring-background" style={m.picture ? { backgroundImage: `url("${m.picture}")` } : undefined}>
                  {!m.picture && (m.name || "?").slice(0, 2).toUpperCase()}
                </span>
              ))}
              {list.length > 4 && <span className="grid size-8 place-items-center rounded-full bg-muted text-xs font-semibold tabular-nums text-foreground ring-2 ring-background">+{list.length - 3}</span>}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1"><Eye className="size-4" /> 0</span>
          )}
        </span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
