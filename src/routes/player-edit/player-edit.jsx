import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { firestore, auth } from "../../firebase";
import { useDocumentData } from "@local-db/hooks-firestore";
import { doc, setDoc } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useTheme, useMediaQuery } from "@mui/material";
import {
  Divider,
  Button,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Box,
  Grid,
  Fade,
  Tooltip,
  Typography,
  Fab,
  Stack,
} from "@mui/material";
import { Tabs } from "@mui/base/Tabs";
import { TabsList as BaseTabsList } from "@mui/base/TabsList";
import { TabPanel as BaseTabPanel } from "@mui/base/TabPanel";
import { Tab as BaseTab, tabClasses } from "@mui/base/Tab";
import Layout from "../../components/Layout";
import PlayerCard from "../../components/player/playerSheet/PlayerCard";
import EditPlayerBasics from "../../components/player/informations/EditPlayerBasics";
import EditPlayerTraits from "../../components/player/informations/EditPlayerTraits";
import EditPlayerNotes from "../../components/player/informations/EditPlayerNotes";
import EditPlayerBonds from "../../components/player/informations/EditPlayerBonds";
import EditPlayerQuirk from "../../components/player/informations/EditPlayerQuirk";
import EditPlayerAppearance from "../../components/player/informations/EditPlayerAppearance";
import EditPlayerAffinities from "../../components/player/stats/EditPlayerAffinities";
import EditPlayerAttributes from "../../components/player/stats/EditPlayerAttributes";
import EditPlayerStats from "../../components/player/stats/EditPlayerStats";
import EditPlayerStatuses from "../../components/player/stats/EditPlayerStatuses";
import EditPlayerImmunities from "../../components/player/stats/EditPlayerImmunities";
import EditManualStats from "../../components/player/stats/EditManualStats";
import EditPlayerClasses from "../../components/player/classes/EditPlayerClasses";
import PlayerControls from "../../components/player/playerSheet/PlayerControls";
import CharacterOverview from "../../components/player/playerSheet/CharacterOverview";
import EditPlayerSpells from "../../components/player/spells/EditPlayerSpells";
import EditPlayerEquipment from "../../components/player/equipment/EditPlayerEquipment";
import PlayerTraits from "../../components/player/playerSheet/PlayerTraits";
import PlayerBonds from "../../components/player/playerSheet/PlayerBonds";
import PlayerNumbers from "../../components/player/playerSheet/PlayerNumbers";
import SheetModeStack from "../../components/player/playerSheet/SheetModeStack";
import { SheetTabPanels, SheetTabs } from "../../components/player/playerSheet/SheetTabs";
import CharacterMiniStatus from "../../components/player/playerSheet/CharacterMiniStatus";
import { useAutoOffers } from "../../components/player/equipment/Transfers";
import CrisisOverlay from "../../components/player/playerSheet/CrisisOverlay";
import ReceivedEffects from "../../components/player/playerSheet/ReceivedEffects";
import { useGroups, isMasterOf, effectsOn } from "@local-db/groups";
import { useCharacterTheme } from "../../ThemeContext";
import { getCharTabSection, openCharTab, setCharTabSection } from "../../libs/charTabs";
import { InfoBondsCard, InfoClassesCard, InfoProfileCard, InfoQuirkCard } from "../../components/player/playerSheet/InfoSheetCards";
import StatsTab from "../../components/player/stats/StatsTab";
import BattleModeToggle from "../../components/player/playerSheet/BattleModeToggle";
import EquipmentPanel from "../../components/player/playerSheet/EquipmentPanel";
import PlayerSpells from "../../components/player/playerSheet/PlayerSpells";
import PlayerArcana from "../../components/player/playerSheet/PlayerArcana";
import PlayerSkills from "../../components/player/playerSheet/PlayerSkills";
import PlayerNotes from "../../components/player/playerSheet/PlayerNotes";
import PlayerCompanion from "../../components/player/playerSheet/PlayerCompanion";
import { useTranslate } from "../../translation/translate";
import { styled } from "@mui/system";
import { Save, Info, KeyboardArrowUp, FullscreenTwoTone, FullscreenExitTwoTone, Download } from "@mui/icons-material";
import { usePrompt } from "../../hooks/usePrompt";
import { useAutoSave } from "../../hooks/useAutoSave";
import deepEqual from "deep-equal";
import html2canvas from "html2canvas";
import useDownload from "../../hooks/useDownload";
import PlayerRituals from "../../components/player/playerSheet/PlayerRituals";
import PlayerQuirk from "../../components/player/playerSheet/PlayerQuirk";
import PlayerGadgets from "../../components/player/playerSheet/PlayerGadgets";
import PlayerMagichant from "../../components/player/playerSheet/PlayerMagichant";
import PlayerGift from "../../components/player/playerSheet/PlayerGift";
import PlayerTherioforms from "../../components/player/playerSheet/PlayerTherioforms";
import PlayerVehicle from "../../components/player/playerSheet/PlayerVehicle";
import PlayerInvoker from "../../components/player/playerSheet/PlayerInvoker";
import PlayerGourmet from "../../components/player/playerSheet/PlayerGourmet";
import PlayerDeck from "../../components/player/playerSheet/PlayerDeck.jsx";
import MenuBookIcon from "@mui/icons-material/MenuBook";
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
import PlayerCardSheet from "../../components/player/playerSheet/compact/PlayerSheetCompact";
import { fixVerticalLabels } from "../../utility/screenshotFix";

export default function PlayerEdit() {
  const { t } = useTranslate();
  const theme = useTheme();
  const secondary = theme.palette.secondary.main;
  const ternary = theme.palette.ternary.main;
  const isSmallScreen = useMediaQuery("(max-width: 899px)");

  let params = useParams(); // URL parameters hook
  const ref = doc(firestore, "player-personal", params.playerId); // Firestore document reference

  const [user] = useAuthState(auth); // Authentication state hook

  /*
  let canAccessTest = false;

  if (user && (testUsers.includes(user.uid) || moderators.includes(user.uid))) {
    canAccessTest = true;
  }
  */

  const [player] = useDocumentData(ref, { idField: "id" }); // Firestore document data hook

  const [showScrollTop, setShowScrollTop] = useState(true);
  const [playerTemp, setPlayerTemp] = useState(player);
  useCharacterTheme(playerTemp?.palette);
  const [openTab, setOpenTab] = useState(() => getCharTabSection(`pc:${params.playerId}`));
  // Cada ficha aberta vira uma aba no topo e lembra a seção em que estava.
  useEffect(() => {
    if (player?.id) openCharTab({ type: "pc", id: player.id, name: player.name, img: player.info?.imgurl || "" });
  }, [player?.id, player?.name, player?.info?.imgurl]);
  useEffect(() => {
    setCharTabSection(`pc:${params.playerId}`, openTab);
  }, [params.playerId, openTab]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [battleMode, setBattleMode] = useState(false);
  const [compactView, setCompactView] = useState(false);
  // Na aba Ficha, a barra rápida (PV/PM/PI/status) aparece depois que o
  // primeiro card sai da tela. Um marcador logo abaixo dele avisa quando.
  const [firstCardEnd, setFirstCardEnd] = useState(null); // ref por callback: o painel monta depois da animação
  const [pastFirstCard, setPastFirstCard] = useState(false);
  useEffect(() => {
    const el = firstCardEnd;
    setPastFirstCard(false);
    if (openTab !== 0 || !el || typeof IntersectionObserver === "undefined") return;
    const TOP = 140; // altura do topo + barra de seções
    const io = new IntersectionObserver(
      ([e]) => setPastFirstCard(!e.isIntersecting && e.boundingClientRect.top < TOP),
      { rootMargin: `-${TOP}px 0px 0px 0px` }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [openTab, firstCardEnd]);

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

  const takeScreenshot = async () => {
    if (!imagesLoaded) return;

    const element = document.getElementById(
      compactView ? "character-sheet-short" : "character-sheet"
    );

    if (!element) return;

    // Save original styles
    const originalWidth = element.style.width;
    const originalMaxHeight = element.style.maxHeight;
    const originalOverflow = element.style.overflow;

    // 1400px for full sheet (2 columns), 600px for short sheet (1 column)
    const captureWidth = compactView ? "600px" : "1400px";

    try {
      // Temporarily apply capture styles
      element.style.width = captureWidth;
      element.style.maxHeight = "none";
      element.style.overflow = "visible";

      const canvas = await html2canvas(element, {
        useCORS: true,
        allowTaint: true,
        logging: false,
        scale: 2,
        backgroundColor: theme.palette.mode === "dark" ? theme.palette.background.default : "#ffffff",
        windowWidth: compactView ? 600 : 1400,
        onclone: (clonedDoc) => {
          clonedDoc
            .querySelectorAll('[data-slot="character-overview"]')
            .forEach((el) => (el.style.display = "none"));
          clonedDoc
            .querySelectorAll("[data-export-only]")
            .forEach((el) => el.setAttribute("style", "position:static;width:auto;visibility:visible"));
          fixVerticalLabels(element, clonedDoc);
        }
      });

      const imgData = canvas.toDataURL("image/png");

      // Restore original styles
      element.style.width = originalWidth;
      element.style.maxHeight = originalMaxHeight;
      element.style.overflow = originalOverflow;

      await download(imgData, playerTemp.name + "_sheet.png");
    } catch (error) {
      console.error("Error capturing screenshot:", error);
      // Restore original styles even if there's an error
      element.style.width = originalWidth;
      element.style.maxHeight = originalMaxHeight;
      element.style.overflow = originalOverflow;
    }
  };

  // Auto-save: cada alteração na ficha é gravada no banco local na hora.
  const isOwner = user?.uid === player?.uid;
  const { groups: myGroups } = useGroups();
  const hideStats = !!player && !isOwner && !isMasterOf(myGroups, player);
  const receivedEffects = player ? effectsOn(myGroups, params.playerId) : [];
  const { isUpdated } = useAutoSave(ref, player, playerTemp, setPlayerTemp, isOwner);
  // Zênites recebidos e itens recusados voltam sozinhos para a ficha.
  useAutoOffers(playerTemp?.id ? playerTemp : player, setPlayerTemp, isOwner && !!playerTemp);

  // Warn user when leaving the page with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (isUpdated) {
        console.log(3);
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
    if (newTab !== openTab && window.scrollY > 90) window.scrollTo({ top: 0, behavior: "smooth" });
    setOpenTab(newTab);
    updateMaxStats();
    checkEquipment();
    setDrawerOpen(false);
  };

  const updateMaxStats = () => {
    if (playerTemp) {
      setPlayerTemp((prevPlayer) => {
        const baseMaxHP =
          prevPlayer.lvl + (prevPlayer.attributes?.might || 0) * 5;
        const baseMaxMP =
          prevPlayer.lvl + (prevPlayer.attributes?.willpower || 0) * 5;

        let hpBonus = 0;
        let mpBonus = 0;
        let ipBonus = 0;

        (prevPlayer.classes || []).forEach((cls) => {
          // Ensure playerTemp.classes exists and is an array
          if (cls.benefits) {
            hpBonus += cls.benefits.hpplus || 0;
            mpBonus += cls.benefits.mpplus || 0;
            ipBonus += cls.benefits.ipplus || 0;
          }
        });

        if (prevPlayer.modifiers) {
          hpBonus += prevPlayer.modifiers.hp || 0;
          mpBonus += prevPlayer.modifiers.mp || 0;
          ipBonus += prevPlayer.modifiers.ip || 0;
        }

        // Guardian - Fortress Skill Bonus
        const fortressBonus = prevPlayer.classes
          .map((cls) => cls.skills)
          .flat()
          .filter((skill) => skill.specialSkill === "Fortress")
          .map((skill) => skill.currentLvl * 3)
          .reduce((a, b) => a + b, 0);
        hpBonus += fortressBonus;

        // Loremaster - Focused Skill Bonus
        const focusedBonus = prevPlayer.classes
          .map((cls) => cls.skills)
          .flat()
          .filter((skill) => skill.specialSkill === "Focused")
          .map((skill) => skill.currentLvl * 3)
          .reduce((a, b) => a + b, 0);
        mpBonus += focusedBonus;

        const maxHP = baseMaxHP + hpBonus;
        const maxMP = baseMaxMP + mpBonus;
        const maxIP = 6 + ipBonus;

        return {
          ...prevPlayer,
          stats: {
            hp: {
              ...prevPlayer.stats.hp,
              max: maxHP,
              current: Math.min(prevPlayer.stats.hp.current, maxHP),
            },
            mp: {
              ...prevPlayer.stats.mp,
              max: maxMP,
              current: Math.min(prevPlayer.stats.mp.current, maxMP),
            },
            ip: {
              ...prevPlayer.stats.ip,
              max: maxIP,
              current: Math.min(prevPlayer.stats.ip.current, maxIP),
            },
          },
        };
      });
    }
  };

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


  if (!playerTemp) {
    return null;
  }

  return (
    <Layout unsavedChanges={isUpdated}>
      <SheetTabs
        value={openTab}
        onChange={handleTabChange}
        below={
          hideStats ? null : openTab !== 0 ? (
            <CharacterMiniStatus player={playerTemp} effects={receivedEffects} />
          ) : pastFirstCard ? (
            // Na Ficha a barra flutua por cima do conteúdo, para nada pular de lugar.
            <div className="relative h-0">
              <div className="absolute inset-x-0 top-0">
                <CharacterMiniStatus player={playerTemp} effects={receivedEffects} />
              </div>
            </div>
          ) : null
        }
      />
      {!hideStats && <CrisisOverlay player={playerTemp} />}
        
        <SheetTabPanels value={openTab}>
        {openTab === 0 && (
        <>
        {/* Compact View Toggle - only show when on Player Sheet tab */}
        {true && (
          <Grid container spacing={1} sx={{ mb: 2, paddingX: 1 }}>
            <Grid item xs={12} sx={{ display: "flex", justifyContent: "flex-end" }}>
              <Button
                variant="outlined"
                color="primary"
                onClick={() => setCompactView(!compactView)}
                size="small"
                sx={{ display: isSmallScreen ? "none" : "flex" }}
              >
                {compactView
                  ? t("Normal View")
                  : t("Compact View")}
              </Button>
              
              {/* Mobile icon version */}
              {isSmallScreen && (
                <IconButton
                  onClick={() => setCompactView(!compactView)}
                  color="primary"
                  sx={{ display: "flex" }}
                >
                  {compactView ? (
                    <FullscreenTwoTone />
                  ) : (
                    <FullscreenExitTwoTone />
                  )}
                </IconButton>
              )}
            </Grid>
          </Grid>
        )}
        

          {compactView ? (
            <Grid
              container
              sx={{ padding: 1 }}
              justifyContent={"center"}
            >
              <div ref={setFirstCardEnd} aria-hidden="true" style={{ height: 1, width: "100%" }} />
              <Grid container item xs={12}>
                <PlayerCardSheet
                  player={playerTemp}
                  setPlayer={setPlayerTemp}
                  isEditMode={isOwner}
                  isCharacterSheet={true}
                  characterImage={playerTemp.info.imgurl}
                  id="character-sheet-short"
                />
              </Grid>
            </Grid>
          ) : (
            <div id="character-sheet">
              <CharacterOverview
                player={playerTemp}
                setPlayer={setPlayerTemp}
                isEditMode={isOwner}
                hideStats={hideStats}
                effects={receivedEffects}
              />
              <div ref={setFirstCardEnd} aria-hidden="true" style={{ height: 1 }} />
              <ReceivedEffects effects={receivedEffects} uid={user?.uid} player={playerTemp} setPlayer={setPlayerTemp} isEditMode={isOwner} />
              <div style={{ paddingTop: 8 }}>
                <BattleModeToggle
                  battleMode={battleMode}
                  setBattleMode={setBattleMode}
                />
              </div>
              <SheetModeStack mode={battleMode ? "battle" : "info"}>
              {!battleMode && (
                <>
                  <InfoProfileCard player={playerTemp} isEditMode={isOwner} onEdit={() => handleTabChange(null, 1)} />
                  <InfoClassesCard player={playerTemp} isEditMode={isOwner} onEdit={() => handleTabChange(null, 3)} />
                  <InfoBondsCard player={playerTemp} isEditMode={isOwner} onEdit={() => handleTabChange(null, 1)} />
                  <InfoQuirkCard player={playerTemp} isEditMode={isOwner} onEdit={() => handleTabChange(null, 1)} />
                  <PlayerRituals
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                    clockSections={ritualClockSections}
                    setClockSections={setRitualClockSections}
                    clockState={ritualClockState}
                    setClockState={setRitualClockState}
                  />
                  <PlayerCompanion player={playerTemp} isEditMode={isOwner} />
                  <PlayerNotes
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                </>
              )}
              {isOwner && battleMode ? (
                <PlayerControls key="controls" player={playerTemp} setPlayer={setPlayerTemp} />
              ) : null}
              {battleMode && (
                <>
                  <div style={{ marginTop: 12 }}>
                    <EquipmentPanel
                      player={playerTemp}
                      setPlayer={setPlayerTemp}
                      isEditMode={isOwner}
                    />
                  </div>
                  <PlayerVehicle
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerSkills
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerSpells
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerArcana
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerGadgets
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerMagichant
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerMagiseed
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerSymbol
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerDance
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerGift
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerTherioforms
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerGourmet
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerInvoker
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                  <PlayerDeck
                    player={playerTemp}
                    setPlayer={setPlayerTemp}
                    isEditMode={isOwner}
                  />
                </>
              )}
              </SheetModeStack>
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
            isEditMode={isOwner}
          />
          <div style={{ height: 12 }} />
          <EditPlayerTraits
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={isOwner}
          />
          <div style={{ height: 12 }} />
          <EditPlayerBonds
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={isOwner}
          />
          <div style={{ height: 12 }} />
          <EditPlayerQuirk
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={isOwner}
          />
          <div style={{ height: 12 }} />
          <EditPlayerAppearance
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={isOwner}
          />
        </>
        )}
        {openTab === 2 && (
          <StatsTab
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={isOwner}
            updateMaxStats={updateMaxStats}
          />
        )}
        {openTab === 3 && (
        <>
          <EditPlayerClasses
            player={playerTemp}
            setPlayer={setPlayerTemp}
            updateMaxStats={updateMaxStats}
            isEditMode={isOwner}
          />
        </>
        )}
        {openTab === 4 && (
        <>
          <EditPlayerSpells
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={isOwner}
          />
        </>
        )}
        {openTab === 5 && (
        <>
          <EditPlayerEquipment
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={isOwner}
          />
        </>
        )}
        {openTab === 6 && (
        <>
          <EditPlayerNotes
            player={playerTemp}
            setPlayer={setPlayerTemp}
            isEditMode={isOwner}
          />
        </>
        )}
        </SheetTabPanels>
        <Box sx={{ height: "15vh" }} />
      {snackbar}
    </Layout>
  );
}

const Tab = styled(BaseTab)(({ theme }) => ({
  fontFamily: "IBM Plex Sans, sans-serif",
  color: theme.palette.text.primary,
  cursor: "pointer",
  fontSize: "0.875rem",
  fontWeight: "bold",
  backgroundColor: "transparent",
  width: "100%",
  lineHeight: 1.5,
  padding: "8px 12px",
  margin: "6px",
  border: "none",
  borderRadius: "8px",
  display: "flex",
  justifyContent: "center",
  "&:hover": {
    backgroundColor: theme.palette.action.hover,
  },
  "&:focus": {
    color: theme.palette.text.primary,
    outline: `3px solid ${theme.palette.primary.light}`,
  },
  [`&.${tabClasses.selected}`]: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
  },
  [`&.${tabClasses.disabled}`]: {
    opacity: 0.5,
    cursor: "not-allowed",
  },
}));

const TabPanel = styled(BaseTabPanel)(({ theme }) => ({
  width: "100%",
  fontFamily: "IBM Plex Sans, sans-serif",
  fontSize: "0.875rem",
}));

const TabsList = styled(BaseTabsList)(
  ({ primary, secondary, ternary }) => `
    min-width: 400px;
    background-color: ${primary};
    border-radius: 12px;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    align-content: space-between;
    box-shadow: 0px 4px 6px rgba(0, 0, 0, 0.2);
  `
);
