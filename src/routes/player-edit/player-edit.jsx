import { passives } from "../../libs/passives";
import { cn } from "@/lib/utils";
import { isSessionCopy, sessionExpired, sessionLeft } from "../../libs/sessionCopy";
import InfoTimelineCard, { useTimeline } from "../../components/player/playerSheet/InfoTimelineCard";
import GlossaryButton from "../../components/shell/GlossaryButton";
import ShareSheetButton from "../../components/player/playerSheet/ShareSheetButton";
import { activeArcanum } from "@/libs/arcanaLook";
import React, { useEffect, useRef, useState } from "react";
import { dismissScope, toast } from "@/components/shell/toast";
import { setSimulating } from "@local-db/simulation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import DiscordRolls from "../../components/player/playerSheet/DiscordRolls";
import SimulationBar, { SimulationOverlay } from "../../components/player/playerSheet/SimulationBar";
import { useParams, useSearchParams } from "react-router-dom";
import { useMyBattle, battlePath } from "@local-db/battles";
import { ritualDisciplines } from "@/libs/ritualDisciplines";
import { firestore, auth } from "../../firebase";
import { useDocumentData } from "@local-db/hooks-firestore";
import { doc, setDoc } from "@local-db/firestore";
import { cloneValue } from "@local-db/serialize";
import { useAuthState } from "@local-db/hooks-auth";
import Layout from "../../components/Layout";
import { TableBooks } from "../../libs/tableBooks";
import PageSkeleton from "../../components/shell/PageSkeleton";
import { EmptyState } from "../../components/shell/PageHeader";
import EditPlayerBasics from "../../components/player/informations/EditPlayerBasics";
import EditPlayerTraits from "../../components/player/informations/EditPlayerTraits";
import EditPlayerNotes from "../../components/player/informations/EditPlayerNotes";
import EditPlayerBonds from "../../components/player/informations/EditPlayerBonds";
import RuleGate from "../../components/player/RuleGate";
import EditPlayerQuirk from "../../components/player/informations/EditPlayerQuirk";
import { openSpotify, SpotifyIcon, useSpotify, YoutubeIcon } from "@/components/shell/SpotifyPlayer";
import { ThemeChip } from "@/components/npc/NpcTheme";
import { npcTheme } from "../../libs/npcTheme";
import EditPlayerMusic from "../../components/player/informations/EditPlayerMusic";
import EditPlayerClasses from "../../components/player/classes/EditPlayerClasses";
import PlayerControls, { RestButton } from "../../components/player/playerSheet/PlayerControls";
import SheetHome from "../../components/player/playerSheet/SheetHome";
import SheetVitals from "../../components/player/playerSheet/SheetVitals";
import SpecialCounters from "../../components/player/playerSheet/SpecialCounters";
import CharacterOverview from "../../components/player/playerSheet/CharacterOverview";
import EditPlayerSpells from "../../components/player/spells/EditPlayerSpells";
import EditPlayerEquipment from "../../components/player/equipment/EditPlayerEquipment";
import { startBarFlight } from "@/lib/barFlight";
import { useMedia } from "@/hooks/useMedia";
import SheetModeStack from "../../components/player/playerSheet/SheetModeStack";
import { GiUpgrade } from "react-icons/gi";
import { UNLOCKED, hasPlainSpells, unlockedTabs } from "@/libs/unlockedTabs";
import { SheetPage, SheetPlaces, SheetTabPanels, SheetTabs, SheetNav, STICK_TOP, PLACES, useSwipeTabs } from "../../components/player/playerSheet/SheetTabs";
import { useSheetVisual } from "@/lib/sheetVisual";
import SheetSearch from "../../components/player/playerSheet/SheetSearch";
import QuickActions from "../../components/player/playerSheet/QuickActions";
import ClassDetailDialog from "../../components/player/playerSheet/ClassDetailDialog";
import CharacterMiniStatus from "../../components/player/playerSheet/CharacterMiniStatus";
import { useAutoOffers } from "../../components/player/equipment/Transfers";
import { useLook } from "@/lib/look";
import StatusIsland from "../../components/player/playerSheet/StatusIsland";
import ReceivedEffects from "../../components/player/playerSheet/ReceivedEffects";
import { useGroups, isMasterOf, effectsOn } from "@local-db/groups";
import { useCharacterTheme } from "../../ThemeContext";
import { getCharTabSection, openCharTab, setCharTabSection } from "../../libs/charTabs";
import { InfoBondsCard, InfoClassesCard, InfoNotesCard, InfoProfileCard, InfoQuirkCard, InfoWhoCard } from "../../components/player/playerSheet/InfoSheetCards";
import StatsTab from "../../components/player/stats/StatsTab";
import SheetLayoutButton from "../../components/player/playerSheet/SheetLayoutDialog";
import { arrange, useSheetLayout } from "../../lib/sheetLayout";
import useScrolledPast from "../../hooks/useScrolledPast";
import EquipmentPanel from "../../components/player/playerSheet/EquipmentPanel";
import PlayerSpells from "../../components/player/playerSheet/PlayerSpells";
import PlayerArcana from "../../components/player/playerSheet/PlayerArcana";
import PassivesCard from "../../components/player/playerSheet/PassivesCard";
import PlayerSkills from "../../components/player/playerSheet/PlayerSkills";
import { playSfx } from "@/lib/sfx";
import PlayerCompanion from "../../components/player/playerSheet/PlayerCompanion";
import { useTranslate } from "../../translation/translate";
import { usePrompt } from "../../hooks/usePrompt";
import { useAutoSave } from "../../hooks/useAutoSave";
import deepEqual from "deep-equal";
import useDownload from "../../hooks/useDownload";
import PlayerRituals from "../../components/player/playerSheet/PlayerRituals";
import PlayerGadgets from "../../components/player/playerSheet/PlayerGadgets";
import PlayerMagichant from "../../components/player/playerSheet/PlayerMagichant";
import PlayerGift from "../../components/player/playerSheet/PlayerGift";
import PlayerTherioforms from "../../components/player/playerSheet/PlayerTherioforms";
import CompanionPanel from "../../components/battle/CompanionPanel";
import useCompanionSync from "../../hooks/useCompanionSync";
import PlayerCockpit from "../../components/player/playerSheet/PlayerCockpit";
import PlayerInvoker from "../../components/player/playerSheet/PlayerInvoker";
import PlayerGourmet from "../../components/player/playerSheet/PlayerGourmet";
import CreationGuide from "../../components/player/CreationGuide";
import MomentBar, { MOMENT_BUTTONS, useGroupMoments } from "../../components/player/playerSheet/MomentBar";
import { MOMENTS } from "../../libs/moments";
import SheetHistory from "../../components/player/playerSheet/SheetHistory";
import SheetSettings from "../../components/player/playerSheet/SheetSettings";
import MasterMode from "../../components/player/playerSheet/MasterMode";
import SheetViewers from "../../components/player/playerSheet/SheetViewers";
import { useSheetViewers } from "@local-db/views";
import PlayerDeck from "../../components/player/playerSheet/PlayerDeck.jsx";
import {
  CharacterSheetIcon,
  StatsIcon,
  ClassesIcon,
  SpellsIcon,
  EquipmentIcon,
  NotesIcon2 as NotesIcon,
} from "../../components/icons";

import PlayerSymbol from "../../components/player/playerSheet/PlayerSymbol";
import PlayerMagiseed from "../../components/player/playerSheet/PlayerMagiseed";
import PlayerDance from "../../components/player/playerSheet/PlayerDance";
import CompactSheet from "../../components/player/playerSheet/CompactSheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ArrowLeft, ArrowRight, BookOpen, Swords, ChevronLeft, ChevronRight, FlaskConical, Handshake, History, Hourglass, Maximize2, Minimize2, MoreHorizontal, Pin, SearchX, Settings2, Share2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { accessoryMax, withMaxStats } from "../../libs/playerDerived";
import { withClassPowers } from "../../libs/classPowers";
import { spellSlots } from "../../libs/spellSlots";
import SpellSlots from "../../components/player/playerSheet/SpellSlots";
import PlayerMagicForms from "../../components/player/playerSheet/PlayerMagicForms";
import PlayerConstellations from "../../components/player/playerSheet/PlayerConstellations";
import PlayerZeroPower, { EditZeroPower } from "../../components/player/playerSheet/ZeroPower";
import PlayerCamp, { EditCamp } from "../../components/player/playerSheet/Camp";
import Projects from "../../components/player/equipment/Projects";
import Technospheres, { PlayerTechspheres } from "../../components/player/equipment/Technospheres";
import { Button as UiButton } from "@/components/ui/button";
import { fixVerticalLabels } from "../../utility/screenshotFix";

export default function PlayerEdit() {
  const { t } = useTranslate();

  let params = useParams(); // URL parameters hook
  const ref = doc(firestore, "player-personal", params.playerId); // Firestore document reference

  const [user] = useAuthState(auth); // Authentication state hook

  /*
  let canAccessTest = false;

  if (user && (testUsers.includes(user.uid) || moderators.includes(user.uid))) {
    canAccessTest = true;
  }
  */

  const [player, loadingPlayer] = useDocumentData(ref, { idField: "id" }); // Firestore document data hook

  const [showScrollTop, setShowScrollTop] = useState(true);
  const [playerTemp, setPlayerTemp] = useState(player);
  useCharacterTheme(playerTemp);
  const playing = useSpotify();
  const [openTab, setOpenTab] = useState(() => getCharTabSection(`pc:${params.playerId}`));
  // Cada ficha aberta vira uma aba no topo e lembra a seção em que estava.
  useEffect(() => {
    if (player?.id) openCharTab({ type: "pc", id: player.id, name: player.name, img: player.info?.imgurl || "" });
  }, [player?.id, player?.name, player?.info?.imgurl]);
  useEffect(() => {
    setCharTabSection(`pc:${params.playerId}`, openTab);
  }, [params.playerId, openTab]);
  // Ao sair, o "Desfazer" desta ficha não vale mais.
  useEffect(() => () => dismissScope("sheet"), []);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [battleMode, setBattleMode] = useState(false);
  // Visual "Abas" (em teste, escolhido em Configurações > Ficha). No clássico não há cadeado.
  const [sheetLayout] = useSheetVisual();
  const tabsLayout = sheetLayout === "tabs";
  const [lockedState, setLocked] = useState(true);
  const locked = tabsLayout && lockedState;
  // Aba do visual em abas: vai no endereço (?aba=feiticos), para o Voltar funcionar e dar para
  // mandar o link direto, e fica guardada por ficha para reabrir onde a pessoa estava.
  const [search, setSearch] = useSearchParams();
  const tabStoreKey = `aniq.sheetTab.${params.playerId}`;
  const ALL_PLACES = [...PLACES, ...UNLOCKED];
  const fromSlug = (v) => ALL_PLACES.find((o) => o.slug === v)?.key;
  const storedPlace = () => {
    try {
      return localStorage.getItem(tabStoreKey);
    } catch {
      return null;
    }
  };
  const place = fromSlug(search.get("aba")) || ALL_PLACES.find((o) => o.key === storedPlace())?.key || "main";
  const setPlace = (k) => {
    try {
      localStorage.setItem(tabStoreKey, k);
    } catch {
      /* só nesta página */
    }
    const next = new URLSearchParams(search);
    next.set("aba", ALL_PLACES.find((o) => o.key === k)?.slug || "principal");
    setSearch(next);
  };
  const [openClass, setOpenClass] = useState(null);
  // Configurações da ficha → termos do glossário sem sublinhado (o CSS lê o atributo no <html>,
  // para valer também nas janelas que abrem fora da ficha).
  const plainTerms = !!playerTemp?.sheetPrefs?.plainTerms;
  useEffect(() => {
    const root = document.documentElement;
    if (plainTerms) root.dataset.plainTerms = "";
    else delete root.dataset.plainTerms;
    return () => void delete root.dataset.plainTerms;
  }, [plainTerms]);
  // Menu "⋯": momentos (chamados no MomentBar) e janelas de ferramentas abertas por ele.
  const moments = useRef(null);
  const [tool, setTool] = useState(null); // "settings" | "history" | "glossary" | "share"
  // Ficha completa ou compacta: lembrada neste aparelho.
  const [compactView, setCompactViewState] = useState(() => {
    try {
      return localStorage.getItem("aniq.compactSheet") === "1";
    } catch {
      return false;
    }
  });
  const setCompactView = (v) => {
    setCompactViewState(v);
    try {
      localStorage.setItem("aniq.compactSheet", v ? "1" : "0");
    } catch {
      /* sem armazenamento: só não lembra */
    }
  };
  // Na aba Ficha, a barra rápida (PV/PM/PI/status) aparece depois que o
  // primeiro card sai da tela. Um marcador logo abaixo dele avisa quando.
  const [firstCardEnd, setFirstCardEnd] = useState(null); // ref por callback: o painel monta depois da animação
  const pastFirstCard = useScrolledPast(firstCardEnd, 140); // altura do topo + barra de seções
  // Troca Personagem | Combate pela faixa de abas. Cada modo volta à altura em que
  // parou; da primeira vez, vai para o começo das cartas daquele modo.
  const [modeToggleEnd, setModeToggleEnd] = useState(null);
  const modeScroll = useRef({});
  const scrollAfterSwap = useRef(null);
  // `fromStart`: vai para o começo das cartas do outro modo (botão no fim da página).
  const swapInstant = React.useRef(false);
  const switchMode = (e, next, fromStart = false) => {
    if (openTab !== 0) {
      handleTabChange(e, 0);
      setBattleMode(next);
      return;
    }
    if (next === battleMode) return;
    playSfx("tap");
    modeScroll.current[battleMode] = window.scrollY;
    // Abaixo da faixa ainda flutua a barra rápida (PV/PM/PI): uns 48 px a mais.
    const barEnd = document.querySelector('nav[aria-label="Seções da ficha"]')?.getBoundingClientRect().bottom ?? 120;
    const start = modeToggleEnd ? Math.max(0, modeToggleEnd.getBoundingClientRect().top + window.scrollY - barEnd - 56) : 0;
    // Quem ainda está acima das cartas fica onde está.
    scrollAfterSwap.current = fromStart ? start : window.scrollY < start ? null : modeScroll.current[next] ?? start;
    // Pelo teclado (setas, Enter: clique sem ponteiro, detail 0) a troca é imediata, sem cascata nem voo.
    swapInstant.current = !e || e.type === "keydown" || e.detail === 0;
    // No Combate enxuto, PV/PM/PI saem do topo e pousam nos Controles (e voltam).
    if (!swapInstant.current && canEdit && !hideStats && !battleLayout.hidden.has("controls")) startBarFlight(next ? "controls" : "hero");
    setBattleMode(next);
  };
  const onModeSwapped = () => {
    const y = scrollAfterSwap.current;
    scrollAfterSwap.current = null;
    // Dois quadros: a ficha nova precisa estar na página para ter altura.
    if (y != null) requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "instant" })));
  };

  const [ritualClockSections, setRitualClockSections] = useState(4);
  const [ritualClockState, setRitualClockState] = useState(
    new Array(4).fill(false)
  );

  const [download, snackbar] = useDownload();
  const [imagesLoaded, setImagesLoaded] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 100); // adjust threshold as needed
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (playerTemp) {
      const images = document.querySelectorAll("img");
      const promises = [];

      images.forEach((image) => {
        if (!image.complete) {
          promises.push(
            new Promise((resolve) => {
              image.onload = resolve;
            })
          );
        }
      });

      Promise.all(promises).then(() => {
        setImagesLoaded(true);
      });

      // Clean up
      return () => {
        images.forEach((image) => {
          image.onload = null;
        });
      };
    }
  }, [playerTemp]);

  // Auto-save: cada alteração na ficha é gravada no banco local na hora.
  const isOwner = user?.uid === player?.uid;
  const { groups: myGroups } = useGroups();
  // O mestre abre a ficha do jogador só para ver e liga a edição quando quiser.
  const isMaster = !!player && !isOwner && isMasterOf(myGroups, player);
  const [masterEdit, setMasterEdit] = useState(false);
  useEffect(() => setMasterEdit(false), [params.playerId]);
  // Modo simulação: a tela se solta do banco e tudo volta ao que está salvo ao sair.
  const [simulation, setSimulation] = useState(false);
  const reduceMotion = useReducedMotion();
  const [simRun, setSimRun] = useState(0); // cada entrada, recomeço e saída remonta os painéis
  const realEdit = isOwner || (isMaster && masterEdit);
  const canEdit = realEdit || (isMaster && simulation);
  const hideStats = !!player && !isOwner && !isMaster;
  const viewers = useSheetViewers(params.playerId, !!player?.groups?.length, isMaster && masterEdit && !simulation);
  const receivedEffects = player ? effectsOn(myGroups, params.playerId) : [];
  // Arcano fundido: os cards da ficha ganham o Shine Border na cor dele (tailwind.css, .aq-shine).
  const arcanumColor = activeArcanum(playerTemp)?.color || "";
  useEffect(() => {
    const html = document.documentElement;
    if (!arcanumColor) return;
    html.dataset.arcanumShine = "";
    html.style.setProperty("--arcanum-shine", `${arcanumColor}, color-mix(in oklab, ${arcanumColor} 45%, white), ${arcanumColor}`);
    return () => {
      delete html.dataset.arcanumShine;
      html.style.removeProperty("--arcanum-shine");
    };
  }, [arcanumColor]);
  const autoSave = useAutoSave(ref, player, playerTemp, setPlayerTemp, realEdit, simulation);
  const isUpdated = canEdit && autoSave.isUpdated;
  const clocksBefore = useRef(null);
  const changeSimulation = (on) => {
    dismissScope("sheet"); // um "Desfazer" não pode atravessar de um modo para o outro
    if (on) clocksBefore.current = [ritualClockSections, ritualClockState];
    else if (clocksBefore.current) {
      setRitualClockSections(clocksBefore.current[0]);
      setRitualClockState(clocksBefore.current[1]);
    }
    setSimulating(on);
    setSimulation(on);
    setSimRun((n) => n + 1);
    toast(on ? "Modo simulação ligado: experimente à vontade" : "De volta à ficha de verdade");
  };
  const resetSimulation = () => {
    dismissScope("sheet");
    setPlayerTemp(cloneValue(player));
    setSimRun((n) => n + 1);
  };
  useEffect(() => () => setSimulating(false), []);
  const changeMasterEdit = (on) => {
    // Começa do que está salvo: só ver a ficha pode ter recalculado algo na tela.
    if (on) setPlayerTemp(cloneValue(player));
    setMasterEdit(on);
  };
  // Zênites recebidos e itens recusados voltam sozinhos para a ficha.
  useCompanionSync(playerTemp, setPlayerTemp, isOwner && !simulation && !!playerTemp);
  useGroupMoments(playerTemp, setPlayerTemp, isOwner && !simulation && !!playerTemp, myGroups);
  useAutoOffers(playerTemp?.id ? playerTemp : player, setPlayerTemp, isOwner && !simulation && !!playerTemp);
  useTimeline(playerTemp, setPlayerTemp, isOwner && !simulation && !!playerTemp?.id && !isSessionCopy(playerTemp));

  // Warn user when leaving the page with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (isUpdated) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isUpdated]);

  usePrompt(
    "You have unsaved changes. Are you sure you want to leave?",
    isUpdated
  );

  const toggleDrawer = (open) => () => {
    setDrawerOpen(open);
  };

  const handleTabChange = (event, newTab) => {
    if (newTab !== openTab) playSfx("tap");
    if (newTab !== openTab && window.scrollY > 90) window.scrollTo({ top: 0, behavior: "smooth" });
    setOpenTab(newTab);
    updateMaxStats();
    checkEquipment();
    setDrawerOpen(false);
  };

  const updateMaxStats = () => setPlayerTemp((p) => (p ? withMaxStats(p) : p));

  // O que a classe já escolhida traz (baralho, danças, invocações…) entra sozinho na ficha.
  useEffect(() => {
    if (realEdit && !simulation && playerTemp && withClassPowers(playerTemp) !== playerTemp) setPlayerTemp((p) => (p ? withClassPowers(p) : p));
  }, [realEdit, simulation, playerTemp]);

  // Equipar, trocar ou editar um acessório que dá PV, PM ou PI muda os máximos na hora.
  const gearMax = playerTemp ? [...Object.values(accessoryMax(playerTemp)), JSON.stringify(passives(playerTemp).max)].join() : null;
  const lastGearMax = useRef(null);
  useEffect(() => {
    if (gearMax === null) return;
    const changed = lastGearMax.current !== null && lastGearMax.current !== gearMax;
    lastGearMax.current = gearMax;
    if (changed && canEdit) updateMaxStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gearMax, canEdit]);

  const checkEquipment = () => {
    if (playerTemp) {
      const hasDualShieldBearer = playerTemp.classes.some((playerClass) =>
        playerClass.skills.some(
          (skill) =>
            skill.specialSkill === "Dual Shieldbearer" && skill.currentLvl === 1
        )
      );
      const equippedShields =
        playerTemp.shields?.filter((shield) => shield.isEquipped) || [];

      if (!hasDualShieldBearer && equippedShields.length > 1) {
        // Unequip all shields but the first one
        setPlayerTemp((prevPlayer) => {
          const newShields = prevPlayer.shields.map((shield, index) => ({
            ...shield,
            isEquipped:
              index === prevPlayer.shields.findIndex((s) => s.isEquipped),
          }));

          return {
            ...prevPlayer,
            shields: newShields,
          };
        });
      }
    }
  };


  // Ordem e cards escondidos da ficha (Organizar), nos dois modos.
  const battleLayout = useSheetLayout("battle");
  // Celular: no Combate os Controles sobem para dentro do topo da ficha, sem rolar por Condições e Afinidades.
  const narrow = useMedia("(max-width: 639px)");
  // Visual em abas no PC: a barra do alto tem os números, e a Principal é o SheetHome.
  const desk = useMedia("(min-width: 1024px)") && tabsLayout;
  const infoLayout = useSheetLayout("info");
  // Visual em abas (ganchos antes do retorno de carregamento, para a ordem não mudar).
  // Feitiços só aparece quando há algo nele (ou com o cadeado aberto, para adicionar).
  const toLearn = spellSlots(playerTemp).length > 0; // vaga de feitiço aberta: a aba aparece mesmo vazia
  const hasSpellsTab =
    !locked ||
    toLearn ||
    (playerTemp?.classes || []).some((c) => (c.spells || []).some(Boolean)) ||
    (!!playerTemp && ritualDisciplines(playerTemp).length > 0);
  // No PC o perfil fica sempre à vista, acima das abas; a Principal vira Estatísticas, só na edição.
  // As liberadas (Rituais, Jardim, Cartas…) só existem no PC; nas telas menores ficam dentro de Feitiços.
  const unlocked = desk ? unlockedTabs(playerTemp) : [];
  const spellsPlace = desk ? !locked || toLearn || hasPlainSpells(playerTemp) : hasSpellsTab;
  const places = [
    ...PLACES.filter((o) => (o.key !== "spells" || spellsPlace) && (o.key !== "main" || !desk || (canEdit && !locked))).map((o) => (desk && o.key === "main" ? { ...o, label: "Estatísticas", icon: GiUpgrade } : o)),
    ...unlocked,
  ];
  const shownPlace = places.some((o) => o.key === place) ? place : desk ? "skills" : "main";
  const [searching, setSearching] = useState(false); // busca da ficha (PC)
  const placesRef = useRef(null);
  const deskContent = useRef(null);
  const goPlace = (k) => {
    setPlace(k);
    if (!desk) return window.scrollTo({ top: 0 });
    // Só volta ao começo da aba quando as abas já estão grudadas no alto; com o perfil à vista, nada pula.
    const nav = placesRef.current?.getBoundingClientRect();
    const box = deskContent.current?.getBoundingClientRect();
    if (nav && box && box.top < nav.bottom - 2) window.scrollBy({ top: box.top - nav.bottom });
  };
  // Lateral do PC recolhida: só os ícones. Na edição ela fica recolhida, para os formulários terem largura.
  const [railMini, setRailMini] = useState(() => {
    try {
      return localStorage.getItem("aniq.rail") === "mini";
    } catch {
      return false;
    }
  });
  const toggleRail = () =>
    setRailMini((v) => {
      try {
        localStorage.setItem("aniq.rail", v ? "open" : "mini");
      } catch {
        /* só nesta página */
      }
      return !v;
    });
  const swipe = useSwipeTabs(places, shownPlace, goPlace);
  useLook(playerTemp?.sheetPrefs?.luxo ? "luxo" : "");
  // Vez do personagem no combate da mesa (visual em abas).
  const myBattle = useMyBattle(tabsLayout ? playerTemp?.id : null, playerTemp?.groups);
  const turn = myBattle?.battle?.turn;
  const myTurn = !!myBattle && !myBattle.battle?.init && turn?.pc === playerTemp?.id;
  const playersPhase = !!myBattle && !myBattle.battle?.init && !turn?.pc && !turn?.npc && myBattle.battle?.side === "pc";
  if (!playerTemp) {
    return (
      <Layout loading>
        {player || loadingPlayer ? (
          <PageSkeleton kind="sheet" />
        ) : (
          <div className="tw py-8">
            <EmptyState icon={SearchX} title="Ficha não encontrada" description="Ela pode ter sido excluída, ou você não tem acesso a ela." />
          </div>
        )}
      </Layout>
    );
  }

  // Cards que aparecem nos dois modos da Ficha (Personagem e Combate).
  const skillsCard = <PlayerSkills key="skills" showcase={desk} onOpenClass={setOpenClass} onClassAdded={() => updateMaxStats()} player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />;
  const ritualsCard = (
    <PlayerRituals
      key="rituals"
      player={playerTemp}
      setPlayer={setPlayerTemp}
      isEditMode={canEdit}
      clockSections={ritualClockSections}
      setClockSections={setRitualClockSections}
      clockState={ritualClockState}
      setClockState={setRitualClockState}
    />
  );

  // Painéis próprios de cada classe (somem sozinhos quando não se aplicam).
  // Música do personagem: selo debaixo do nome (e item no menu "⋯").
  const theme = npcTheme(playerTemp);
  const themeOn = !!theme && playing?.id === theme.id;
  const musicChip = theme ? <ThemeChip npc={playerTemp} /> : null;

  // Menu "⋯" na faixa de abas: ferramentas e os momentos (pouco usados, por isso escondidos aqui).
  const canMoments = canEdit && !simulation;
  const sheetMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <UiButton type="button" variant="ghost" size="icon-sm" aria-label="Mais opções da ficha" title="Mais opções" className="relative h-full min-h-8">
          <MoreHorizontal />
          {simulation && <span className="absolute right-1 top-1 size-2 rounded-full bg-amber-500" aria-hidden="true" />}
        </UiButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="tw w-56">
        {canEdit && !simulation && (
          <>
            <DropdownMenuItem onSelect={() => setTool("settings")}>
              <Settings2 /> Configurações da ficha
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {canMoments && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Hourglass /> Momentos
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="tw w-64">
              {MOMENT_BUTTONS.map(([kind, Icon, hint]) => (
                <DropdownMenuItem key={kind} onSelect={() => moments.current?.run(kind)} className="items-start">
                  <Icon className="mt-0.5" />
                  <span className="min-w-0">
                    <span className="block">{MOMENTS[kind]}</span>
                    <span className="block text-[0.6875rem] leading-snug text-muted-foreground">{hint}</span>
                  </span>
                </DropdownMenuItem>
              ))}
              {(playerTemp?.groups || []).length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => moments.current?.groupCheck?.()}>
                    <Handshake /> Teste em grupo
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        {theme && (
          <DropdownMenuItem onSelect={() => openSpotify(themeOn ? null : theme)}>
            {theme.provider === "youtube" ? <YoutubeIcon /> : <SpotifyIcon />} {themeOn ? "Fechar a música" : "Música do personagem"}
          </DropdownMenuItem>
        )}
        {isOwner && !simulation && (
          <DropdownMenuItem onSelect={() => setTool("history")}>
            <History /> Histórico
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => setTool("glossary")}>
          <BookOpen /> Glossário
        </DropdownMenuItem>
        {isOwner && !simulation && !isSessionCopy(playerTemp) && (
          <DropdownMenuItem onSelect={() => setTool("share")}>
            <Share2 /> Compartilhar
          </DropdownMenuItem>
        )}
        {(canEdit || isMaster) && (
          <DropdownMenuItem onSelect={() => changeSimulation(!simulation)}>
            <FlaskConical /> {simulation ? "Sair da simulação" : "Modo simulação"}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setCompactView(!compactView)}>
          {compactView ? <Maximize2 /> : <Minimize2 />} {compactView ? "Ficha completa" : "Ficha compacta"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const companionPanel = <CompanionPanel key="companion" player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} className="mt-3" />;
  const classPanels = [PlayerZeroPower, PlayerMagicForms, PlayerConstellations, PlayerTechspheres, PlayerArcana, PlayerGadgets, PlayerMagichant, PlayerMagiseed, PlayerSymbol, PlayerDance, PlayerGift, PlayerTherioforms, PlayerGourmet, PlayerInvoker, PlayerDeck, PassivesCard].map((Panel, i) => (
    <Panel key={`class-panel-${i}`} player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
  ));

  const PROTO = tabsLayout;
  const mini = desk && (railMini || !locked);
  const gap = <div style={{ height: 12 }} />;
  const quick = <QuickActions player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} onMore={hasSpellsTab ? () => goPlace("spells") : undefined} highlight={myTurn} desk={desk} mini={mini} onMini={locked ? toggleRail : undefined} />;
  const effectsCard = (compact) => <ReceivedEffects effects={receivedEffects} uid={user?.uid} player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} compact={compact} />;
  const pinnedNotes = <InfoNotesCard pinnedOnly player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} onEdit={() => goPlace("notes")} />;
  const pinnedCount = (playerTemp?.notes || []).filter((n) => n?.pinned).length;
  // Aviso da vez e teste dos momentos: na Principal (celular) ou acima do perfil (PC).
  const notices = (
      <>
        {/* A ilha de situação já avisa a vez; este aviso fica para quem a desligou. */}
        {playerTemp?.sheetPrefs?.noBattleIsland && (myTurn || playersPhase) && (
          <a href={`#${battlePath(myBattle.groupId)}`} className={cn("tw mb-3 flex items-center gap-3 rounded-2xl border px-4 py-3 no-underline", myTurn ? "aq-pulse border-primary bg-primary text-primary-foreground" : "border-primary/40 bg-primary/10 text-foreground")}>
            <Swords className="size-5 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{myTurn ? "Sua vez!" : "Vez dos jogadores"}</span>
              <span className={cn("block text-xs", myTurn ? "text-primary-foreground/85" : "text-muted-foreground")}>{myTurn ? "Use as ações rápidas ou abra o combate." : "Escolha quem age no combate da mesa."}</span>
            </span>
            <span className="shrink-0 text-xs font-semibold underline underline-offset-2">Abrir combate</span>
          </a>
        )}
        {(canEdit || isMaster) && playerTemp && (
          <div className="tw mb-2 flex justify-end empty:hidden">
            <MomentBar ref={moments} hideButtons player={playerTemp} setPlayer={setPlayerTemp} effects={receivedEffects} simulation={simulation} onSimulation={changeSimulation} onlySimulation={!canEdit} />
          </div>
        )}
      </>
  );
  // Abas liberadas: o painel de cada uma.
  const own = (Panel) => () => <Panel player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />;
  const OWN_PANEL = {
    rituals: () => ritualsCard,
    arcana: own(PlayerArcana),
    gadgets: own(PlayerGadgets),
    projects: () => <Projects player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />,
    garden: own(PlayerMagiseed),
    deck: own(PlayerDeck),
    symbols: own(PlayerSymbol),
    dances: own(PlayerDance),
    chant: own(PlayerMagichant),
    cooking: own(PlayerGourmet),
    invocations: own(PlayerInvoker),
    gifts: own(PlayerGift),
    therio: own(PlayerTherioforms),
    stars: own(PlayerConstellations),
    vehicle: own(PlayerCockpit),
  };
  // O que não tem aba própria: em Feitiços ou, sem ela, em Habilidades.
  const loosePanels = <>{own(PlayerMagicForms)()}{own(PlayerTechspheres)()}</>;
  const passivesPanel = own(PassivesCard)();
  const protoContent = () => {
    if (shownPlace === "main" && desk) return (
      <div className="tw flex flex-col gap-4">
        <div className="rounded-2xl border bg-card p-5"><SpecialCounters player={playerTemp} setPlayer={setPlayerTemp} /></div>
        <StatsTab player={playerTemp} setPlayer={setPlayerTemp} isEditMode updateMaxStats={updateMaxStats} />
      </div>
    );
    if (shownPlace === "main") return (
      <>
        {notices}
        <div className="tw min-w-0">
          <CharacterOverview player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} hideStats={hideStats} effects={receivedEffects} uid={user?.uid} nameExtra={musicChip} editing={!locked} onMaxChange={updateMaxStats} foldState />
          {/* Efeitos ativos, ações rápidas e notas fixadas logo depois do retrato. */}
          {effectsCard(true)}
          <div className="mt-3">{quick}</div>
          <div className="mt-3 empty:hidden">{pinnedNotes}</div>
          {canEdit && <div className="mt-3"><PlayerControls player={playerTemp} setPlayer={setPlayerTemp} foldKey="aniq.fold.controls" /></div>}
          {canEdit && !locked && <div className="mt-3"><StatsTab player={playerTemp} setPlayer={setPlayerTemp} isEditMode updateMaxStats={updateMaxStats} /></div>}
        </div>
      </>
    );
    // Habilidades: resumo das classes (clicável), habilidades, Poder Zero e companheiro.
    // No computador o cadeado não vale aqui: classe se abre segurando o cartão (ou em detalhes) e entra pelo "+".
    // No celular, que ainda não tem esses caminhos, a edição continua como antes.
    if (shownPlace === "skills") return canEdit && !locked && !desk ? (
      <EditPlayerClasses player={playerTemp} setPlayer={setPlayerTemp} updateMaxStats={updateMaxStats} isEditMode={canEdit} />
    ) : (
      <div className="tw flex flex-col gap-3">
        {/* No PC, a vitrine das classes já vem nas habilidades. */}
        {!desk && <InfoClassesCard onOpen={setOpenClass} player={playerTemp} isEditMode={false} />}
        {skillsCard}
        <PlayerZeroPower player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
        {companionPanel}
        {desk && !spellsPlace && loosePanels}
        {desk && passivesPanel}
      </div>
    );
    // Feitiços: feitiços, rituais e os painéis de classe que vêm da lista de feitiços (Gourmet, Piloto…).
    if (shownPlace === "spells") return canEdit && !locked ? (
      <>
        <EditPlayerSpells player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
        <PlayerMagicForms player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
      </>
    ) : (
      <div className="tw flex flex-col gap-3">
        {canEdit && <SpellSlots player={playerTemp} setPlayer={setPlayerTemp} />}
        <PlayerSpells book={desk} player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
        {desk ? loosePanels : (
          <>
            {ritualsCard}
            {classPanels.slice(1)}
            <PlayerCockpit player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
          </>
        )}
      </div>
    );
    if (OWN_PANEL[shownPlace]) return <div className="tw flex flex-col gap-3">{OWN_PANEL[shownPlace]()}</div>;
    // Equipamentos: o que está equipado (com Rolar) e a mochila. Cadeado fechado: sem criar, editar ou remover.
    if (shownPlace === "gear") return (
      <>
        <EquipmentPanel player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} slots title="Equipado" hint="O que está em cada lugar e o que está livre. Role ataques daqui." />
        {gap}
        <EditPlayerEquipment player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} bag locked={locked} />
        {!desk && <Projects player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />}
        <Technospheres player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
      </>
    );
    // Informações: a história do personagem.
    if (shownPlace === "info") return locked ? (
      <div className="tw flex flex-col gap-3">
        <InfoWhoCard player={playerTemp} setPlayer={canEdit ? setPlayerTemp : undefined} />
        <InfoProfileCard physical={desk} player={playerTemp} isEditMode={false} onEdit={() => setLocked(false)} />
        <InfoBondsCard player={playerTemp} setPlayer={setPlayerTemp} isEditMode={false} onEdit={() => setLocked(false)} />
        <InfoQuirkCard player={playerTemp} isEditMode={false} onEdit={() => setLocked(false)} />
        <PlayerCamp player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
        <PlayerCompanion player={playerTemp} isEditMode={false} />
        <InfoTimelineCard player={playerTemp} setPlayer={setPlayerTemp} isEditMode={realEdit && !simulation} />
      </div>
    ) : (
      <>
        <EditPlayerBasics player={playerTemp} setPlayer={setPlayerTemp} updateMaxStats={updateMaxStats} isEditMode={canEdit} />
        {gap}
        <EditPlayerTraits player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
        {gap}
        <EditPlayerBonds player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
        {gap}
        <RuleGate rule="quirks" player={playerTemp} inUse={!!(playerTemp.quirk?.name || playerTemp.quirk?.description || playerTemp.quirk?.effect)}><EditPlayerQuirk player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} /></RuleGate>
        <RuleGate rule="camp" player={playerTemp} inUse={!!playerTemp.camp?.picks}><EditCamp player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} /></RuleGate>
        {canEdit && <EditPlayerMusic player={playerTemp} setPlayer={setPlayerTemp} />}
      </>
    );
    return <EditPlayerNotes player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />;
  };

  return (
    <TableBooks groupIds={playerTemp?.groups}>
    <Layout unsavedChanges={isUpdated}>
      {tabsLayout ? (
        <>
      <SheetNav
        place={shownPlace}
        onPlace={goPlace}
        places={places}
        menu={playerTemp ? sheetMenu : null}
        locked={locked}
        onLock={() => setLocked((v) => !v)}
        canLock={canEdit}
        desk={desk && !hideStats}
        tabsBelow={desk}
        header={hideStats || !playerTemp ? null : desk ? <SheetVitals player={playerTemp} setPlayer={canEdit ? setPlayerTemp : undefined} /> : <CharacterMiniStatus points player={playerTemp} setPlayer={canEdit ? setPlayerTemp : undefined} effects={receivedEffects} uid={user?.uid} />}
        badge={viewers.length ? <SheetViewers viewers={viewers} groups={myGroups} /> : null}
      />
      <SimulationBar show={simulation} onReset={resetSimulation} onExit={() => changeSimulation(false)} />
        </>
      ) : (
      <SheetTabs
        value={openTab}
        onChange={handleTabChange}
        mode={battleMode}
        onMode={compactView ? undefined : switchMode}
        menu={playerTemp ? sheetMenu : null}
        badge={viewers.length ? <SheetViewers viewers={viewers} groups={myGroups} /> : null}
        below={
          <>
          <SimulationBar show={simulation} onReset={resetSimulation} onExit={() => changeSimulation(false)} />
          {openTab !== 0 ? (
            hideStats ? null :
            <CharacterMiniStatus player={playerTemp} setPlayer={canEdit ? setPlayerTemp : undefined} effects={receivedEffects} uid={user?.uid} />
          ) : (
            // Na Ficha a barra flutua por cima do conteúdo, para nada pular de lugar.
            <div className="relative h-0">
              <AnimatePresence>
                {pastFirstCard && !playerTemp?.sheetPrefs?.noQuickBar && (
                  <motion.div
                    key="floating-status"
                    className="absolute inset-x-0 top-0"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.98 }}
                    animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.98 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {!hideStats && <CharacterMiniStatus player={playerTemp} setPlayer={canEdit ? setPlayerTemp : undefined} effects={receivedEffects} uid={user?.uid} />}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
          </>
        }
      />
      )}
      <StatusIsland player={playerTemp} battle={myBattle} showCrisis={!hideStats && !playerTemp?.sheetPrefs?.noCrisisFx} showBattle={!playerTemp?.sheetPrefs?.noBattleIsland} />
      {/* Janelas abertas pelo menu "⋯" (valem em qualquer aba). */}
      {isOwner && !simulation && playerTemp && <SheetHistory trigger={false} open={tool === "history"} onOpenChange={(v) => setTool(v ? "history" : null)} player={playerTemp} setPlayer={setPlayerTemp} onRestored={updateMaxStats} />}
      {canEdit && playerTemp && <SheetSettings open={tool === "settings"} onOpenChange={(v) => setTool(v ? "settings" : null)} player={playerTemp} setPlayer={setPlayerTemp} />}
        <GlossaryButton trigger={false} open={tool === "glossary"} onOpenChange={(v) => setTool(v ? "glossary" : null)} />
      {isOwner && !simulation && !isSessionCopy(playerTemp) && <ShareSheetButton trigger={false} open={tool === "share"} onOpenChange={(v) => setTool(v ? "share" : null)} charId={playerTemp.id} name={playerTemp.name} />}

      {simulation && <SimulationOverlay />}
      {canEdit && <DiscordRolls floating player={playerTemp} setPlayer={setPlayerTemp} />}
        
        {isMaster && !simulation && (
          <MasterMode
            editing={masterEdit}
            onChange={changeMasterEdit}
            owner={myGroups.flatMap((g) => g.members || []).find((m) => m.uid === player.uid)?.name}
          />
        )}
        {canEdit && playerTemp.guide && <CreationGuide player={playerTemp} setPlayer={setPlayerTemp} tab={openTab} onGo={(v) => handleTabChange(null, v)} />}
        {PROTO && desk ? (
          <>
            {notices}
            <div className={cn("tw grid items-start gap-4", mini ? "grid-cols-[minmax(0,1fr)_56px]" : "grid-cols-[minmax(0,1fr)_320px]")}>
              <div className="flex min-w-0 flex-col gap-4">
                <SheetHome onOpenClass={setOpenClass} player={playerTemp} setPlayer={canEdit ? setPlayerTemp : undefined} isEditMode={canEdit} effects={receivedEffects} uid={user?.uid} music={musicChip} editing={!locked} onMaxChange={updateMaxStats} />
                <SheetPlaces ref={placesRef} sheetId={params.playerId} place={shownPlace} onPlace={goPlace} places={places} onSearch={() => setSearching(true)} />
                {/* A altura mínima é da área, não da folha: trocar para uma aba curta não faz a página pular, e a folha acaba com o conteúdo. */}
                <div className="min-h-[calc(100dvh-16rem)]">
                  <SheetPage ref={deskContent} tab={places.find((o) => o.key === shownPlace)} pools={playerTemp.stats}>
                    <SheetTabPanels key={`proto-${simRun}`} value={ALL_PLACES.findIndex((o) => o.key === shownPlace)}>
                      {protoContent()}
                    </SheetTabPanels>
                  </SheetPage>
                </div>
              </div>
              <div className={cn("sticky flex flex-col gap-4", STICK_TOP)}>
                {quick}
                {mini ? pinnedCount > 0 && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <UiButton type="button" variant="outline" size="icon" aria-label={`Notas fixadas: ${pinnedCount}`} title="Notas fixadas" className="size-11 self-center rounded-2xl bg-card"><Pin /></UiButton>
                    </PopoverTrigger>
                    <PopoverContent side="left" align="start" sideOffset={10} className="tw max-h-[80dvh] w-80 overflow-y-auto border-0 bg-transparent p-0 shadow-none">{pinnedNotes}</PopoverContent>
                  </Popover>
                ) : <div className="empty:hidden">{pinnedNotes}</div>}
                {canEdit && <RestButton mini={mini} player={playerTemp} setPlayer={setPlayerTemp} className={mini ? "size-11 self-center rounded-2xl bg-card" : "h-10 w-full bg-card"} />}
              </div>
            </div>
            {/* Fora da coluna: nada pode ficar entre as abas e a página, que são coladas. */}
            <SheetSearch open={searching} onOpenChange={setSearching} player={playerTemp} setPlayer={setPlayerTemp} places={places} onPlace={goPlace} can={canEdit} locked={locked} />
          </>
        ) : PROTO ? (
        <div onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
        <SheetTabPanels key={`proto-${simRun}`} value={PLACES.findIndex((o) => o.key === shownPlace)}>
          {protoContent()}
        </SheetTabPanels>
        </div>
        ) : (
        <SheetTabPanels key={`run-${simRun}`} value={openTab}>
        {openTab === 0 && (
        <>
        {isSessionCopy(playerTemp) && (
          <div role="status" className="tw mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
            <Hourglass className="size-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <span className="min-w-0 flex-1">
              <b>Cópia de sessão</b> · {sessionExpired(playerTemp) ? "venceu e será apagada" : sessionLeft(playerTemp)}. A ficha original não muda.
            </span>
            {isOwner && !sessionExpired(playerTemp) && (
              <UiButton size="sm" variant="outline" onClick={() => setPlayerTemp(({ tempUntil: _t, tempOf: _o, ...p }) => p)} title="A cópia passa a ser uma ficha comum, que não some">
                Manter como ficha
              </UiButton>
            )}
          </div>
        )}
        {/* Resumo do último momento (fim da cena, descanso…), com Desfazer. Os botões ficam no "⋯". */}
        {(canEdit || isMaster) && playerTemp && (
          <div className="tw mb-2 flex justify-end empty:hidden">
            <MomentBar ref={moments} hideButtons player={playerTemp} setPlayer={setPlayerTemp} effects={receivedEffects} simulation={simulation} onSimulation={changeSimulation} onlySimulation={!canEdit} />
          </div>
        )}

          {compactView ? (
            <CompactSheet
              player={playerTemp}
              setPlayer={setPlayerTemp}
              isEditMode={canEdit}
              hideStats={hideStats}
              effects={receivedEffects}
              headEnd={setFirstCardEnd}
              uid={user?.uid}
            >
              <ReceivedEffects effects={receivedEffects} uid={user?.uid} player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
              <PlayerCockpit player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
              {companionPanel}
              {classPanels}
              <PlayerRituals
                player={playerTemp}
                setPlayer={setPlayerTemp}
                isEditMode={canEdit}
                clockSections={ritualClockSections}
                setClockSections={setRitualClockSections}
                clockState={ritualClockState}
                setClockState={setRitualClockState}
              />
              <PlayerCamp player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
              <PlayerCompanion player={playerTemp} isEditMode={canEdit} />
            </CompactSheet>
          ) : (
            <div id="character-sheet">
              <CharacterOverview
                player={playerTemp}
                setPlayer={setPlayerTemp}
                isEditMode={canEdit}
                hideStats={hideStats}
                effects={receivedEffects}
                uid={user?.uid}
                lean={battleMode && canEdit && !battleLayout.hidden.has("controls")}
                afterHero={battleMode && canEdit && narrow && !battleLayout.hidden.has("controls") ? <PlayerControls bare player={playerTemp} setPlayer={setPlayerTemp} /> : null}
                nameExtra={musicChip}
              />
              <div ref={setFirstCardEnd} aria-hidden="true" style={{ height: 1 }} />
              <ReceivedEffects effects={receivedEffects} uid={user?.uid} player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
              <div style={{ paddingTop: 8 }}>
                <div className="tw mt-1 flex justify-end">
                  <SheetLayoutButton mode={battleMode ? "battle" : "info"} />
                </div>
              </div>
              <div ref={setModeToggleEnd} aria-hidden="true" style={{ height: 1 }} />
              <SheetModeStack mode={battleMode ? "battle" : "info"} onSwapped={onModeSwapped} instant={swapInstant.current}>
              {!battleMode &&
                arrange(infoLayout, {
                  profile: <InfoProfileCard key="profile" player={playerTemp} isEditMode={canEdit && !locked} onEdit={() => handleTabChange(null, 1)} />,
                  classes: <InfoClassesCard onOpen={setOpenClass} key="classes" player={playerTemp} isEditMode={canEdit && !locked} onEdit={() => handleTabChange(null, 3)} />,
                  bonds: <InfoBondsCard key="bonds" player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} onEdit={() => handleTabChange(null, 1)} />,
                  quirk: <InfoQuirkCard key="quirk" player={playerTemp} isEditMode={canEdit && !locked} onEdit={() => handleTabChange(null, 1)} />,
                  rituals: ritualsCard,
                  skills: skillsCard,
                  camp: <PlayerCamp key="camp" player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />,
                  companion: <PlayerCompanion key="companion" player={playerTemp} isEditMode={canEdit} />,
                  notes: <InfoNotesCard key="notes" player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit && !locked} onEdit={() => handleTabChange(null, 6)} />,
                  timeline: <InfoTimelineCard key="timeline" player={playerTemp} setPlayer={setPlayerTemp} isEditMode={realEdit && !simulation} />,
                })}
              {battleMode &&
                arrange(battleLayout, {
                  controls: canEdit && !narrow ? <PlayerControls key="controls" player={playerTemp} setPlayer={setPlayerTemp} /> : null,
                  equipment: (
                    <div key="equipment" style={{ marginTop: 12 }}>
                      <EquipmentPanel player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
                    </div>
                  ),
                  camp: <PlayerCamp key="camp" player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />,
                  cockpit: <PlayerCockpit key="cockpit" player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />,
                  skills: skillsCard,
                  spells: <PlayerSpells key="spells" player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />,
                  rituals: ritualsCard,
                  companion: companionPanel,
                  classes: <React.Fragment key="classes">{classPanels}</React.Fragment>,
                })}
              </SheetModeStack>
              {/* Seta encostada na ficha, no meio da tela: Combate à direita, Personagem à esquerda.
                  Ao passar o mouse, o nome do destino desliza para fora. Só aparece quando sobra
                  margem ao lado da ficha (o conteúdo tem 1200 px e 24 px de respiro; a seta fica ~28 px fora da ficha). */}
              <button
                type="button"
                onClick={(e) => switchMode(e, !battleMode)}
                aria-label={battleMode ? "Voltar para Personagem" : "Ir para Combate"}
                aria-keyshortcuts={battleMode ? "ArrowLeft" : "ArrowRight"}
                className="tw group/side fixed top-1/2 z-[900] hidden -translate-y-1/2 rounded-md p-1 text-primary outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring min-[1320px]:block"
                style={battleMode ? { left: "calc((100vw - 1200px) / 2 - 52px)" } : { right: "calc((100vw - 1200px) / 2 - 52px)" }}
              >
                {battleMode ? (
                  <ChevronLeft strokeWidth={3.5} className="size-8 drop-shadow transition-transform duration-200 group-hover/side:-translate-x-1" />
                ) : (
                  <ChevronRight strokeWidth={3.5} className="size-8 drop-shadow transition-transform duration-200 group-hover/side:translate-x-1" />
                )}
                <span
                  className={cn(
                    "pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border bg-popover px-3 py-1 text-xs font-semibold text-popover-foreground opacity-0 shadow-md transition-all duration-200 group-hover/side:opacity-100 group-focus-visible/side:opacity-100",
                    battleMode
                      ? "right-full mr-1 translate-x-2 group-hover/side:translate-x-0 group-focus-visible/side:translate-x-0"
                      : "left-full ml-1 -translate-x-2 group-hover/side:translate-x-0 group-focus-visible/side:translate-x-0"
                  )}
                >
                  {battleMode ? "Voltar para Personagem" : "Ir para Combate"}
                </span>
              </button>
              {/* Fim da página: passa para o outro modo, já no começo das cartas dele. */}
              <div className="tw mt-8 flex flex-col items-center gap-1.5">
                <UiButton variant="outline" onClick={(e) => switchMode(e, !battleMode, true)}>
                  {battleMode ? (
                    <>
                      <ArrowLeft /> Voltar para Personagem
                    </>
                  ) : (
                    <>
                      Ir para Combate <ArrowRight />
                    </>
                  )}
                </UiButton>
                <span className="hidden text-xs text-muted-foreground sm:block">ou use as setas ← → do teclado</span>
              </div>
            </div>
          )}
        </>
        )}
        {openTab === 1 && (
        <>
          <EditPlayerBasics
            player={playerTemp}
            setPlayer={setPlayerTemp}
            updateMaxStats={updateMaxStats}
            isEditMode={canEdit}
          />
          <div style={{ height: 12 }} />
          <EditPlayerTraits
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={canEdit}
          />
          <div style={{ height: 12 }} />
          <EditPlayerBonds
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={canEdit}
          />
          <div style={{ height: 12 }} />
          <RuleGate rule="quirks" player={playerTemp} inUse={!!(playerTemp.quirk?.name || playerTemp.quirk?.description || playerTemp.quirk?.effect)}><EditPlayerQuirk
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={canEdit}
          /></RuleGate>
          <div style={{ height: 12 }} />
          <RuleGate rule="zeroPower" player={playerTemp} inUse={!!playerTemp.zeroPower}><EditZeroPower player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} /></RuleGate>
          <RuleGate rule="camp" player={playerTemp} inUse={!!playerTemp.camp?.picks}><EditCamp player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} /></RuleGate>
          {canEdit && (
            <>
              <EditPlayerMusic player={playerTemp} setPlayer={setPlayerTemp} />
              <div style={{ height: 12 }} />
            </>
          )}
          {/* Aparência e configurações da ficha ficam no menu "⋯" → Configurações da ficha. */}
        </>
        )}
        {openTab === 2 && (
          <StatsTab
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={canEdit}
            updateMaxStats={updateMaxStats}
          />
        )}
        {openTab === 3 && (
        <>
          <EditPlayerClasses
            player={playerTemp}
            setPlayer={setPlayerTemp}
            updateMaxStats={updateMaxStats}
            isEditMode={canEdit}
          />
        </>
        )}
        {openTab === 4 && (
        <>
          <EditPlayerSpells
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={canEdit}
          />
          <PlayerMagicForms player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
        </>
        )}
        {openTab === 5 && (
        <>
          <EditPlayerEquipment
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={canEdit}
          />
          <Projects player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
          <Technospheres player={playerTemp} setPlayer={setPlayerTemp} isEditMode={canEdit} />
        </>
        )}
        {openTab === 6 && (
        <>
          <EditPlayerNotes
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={canEdit}
          />
        </>
        )}
        </SheetTabPanels>
        )}
        <div className={tabsLayout ? "h-[15vh] max-md:h-[calc(15vh+64px)]" : "h-[15vh]"} aria-hidden />
      {playerTemp && <ClassDetailDialog index={openClass} onClose={() => setOpenClass(null)} player={playerTemp} setPlayer={setPlayerTemp} updateMaxStats={updateMaxStats} isEditMode={canEdit} />}
      {snackbar}
    </Layout>
    </TableBooks>
  );
}
