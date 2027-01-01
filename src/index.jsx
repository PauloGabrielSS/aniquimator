import { CombatHistoryRecorder } from "@/lib/combatHistory";
import { installRipple } from "@/lib/buttonFx";
installRipple();
import React, { Suspense } from "react";
import ReactDOM from "react-dom/client";
import { HashRouter, Navigate, Routes, Route, useParams } from "react-router-dom";
import { upgradeLegacyUrl } from "./lib/appUrl";
import "./lib/textSize"; // aplica o tamanho do texto escolhido antes de desenhar
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { muiTheme } from "./theme/build";
import { MotionConfig } from "motion/react";
import { AnimateUIProvider } from "@animate-ui/react/provider";
import { useReducedMotion } from "./lib/motionPref";
import "./styles/tailwind.css";
import "./styles/luxo.css";
import { startAutoBackup } from "./lib/googleDrive";

import Home from "./routes/Home";
//import Generator from "./routes/generator/generator";
//import NpcGallery from "./routes/npc-gallery/npc-gallery";
//import NpcCompedium from "./routes/npc-compedium/npc-compedium";
//import NpcEdit from "./routes/npc-edit/npc-edit";
//import CombatSimulator from "./routes/combat/combatSimulator";
//import CombatSimulatorEncounters from "./routes/combat/combatSimulatorEncounters";
//import PlayerGallery from "./routes/player-gallery/player-gallery";
//import PlayerEdit from "./routes/player-edit/player-edit";
//import Roller from "./routes/roller/roller";
//import RollerScoped from "./routes/roller/roller-scoped";
//import CharacterSheet from "./routes/character-sheet/character-sheet";

import {
  ThemeProvider as AppThemeProvider,
  useThemeContext,
} from "./ThemeContext";
import BattleInbox from "./components/battle/BattleInbox";
import Alerts from "./components/shell/Alerts";
import MomentAsk from "./components/shell/MomentAsk";
import CommandPalette from "./components/shell/CommandPalette";
import ThemeScene from "./components/shell/ThemeScene";
import MainMenu from "./components/shell/MainMenu";
import SkillFlashHost from "./components/table/SkillFlash";
import PortraitHost from "./components/table/PortraitCard";
import LiveBattleNotice from "./components/shell/LiveBattleNotice";
import TableLive from "./components/table/TableLive";
import ErrorBoundary from "./ErrorBoundary";
import LoginGate from "./components/auth/LoginGate";
import LoadingPage from "./components/common/LoadingPage";
import { TooltipProvider } from "./components/ui/tooltip";
import { Toaster } from "./components/shell/toast";
import ConfirmHost from "./components/shell/ConfirmHost";
import AppDialogHost from "./components/shell/appDialog";
import Shortcuts from "./components/shell/Shortcuts";
import "./lib/a11y";
import "./lib/layoutPrefs";
import { startPrefsSync } from "./local-db/prefsSync";
import { CLOUD } from "./local-db/config";

startPrefsSync();
import { LocalUploadPrompt } from "./components/shell/AccountMode";
import { desktop } from "./lib/desktop";
import { IS_AUX, IS_PANEL } from "./lib/desktopNotify";
import { setupTitleBar } from "./lib/titleBar";
import { startDialogStack } from "./lib/dialogStack";

setupTitleBar();
startDialogStack();
import DesktopActivity from "./components/shell/DesktopActivity";
import { reloadForNewBuild } from "./pwa/staleBuild";
import { startOffline } from "./pwa/offline";
import { watchVersion } from "./pwa/version";
import OfflineNotice from "./components/shell/OfflineNotice";
import SpotifyPlayer from "./components/shell/SpotifyPlayer";

window.addEventListener("vite:preloadError", (event) => {
  if (reloadForNewBuild()) event.preventDefault();
});

const ModernNotice = React.lazy(() => import("./components/shell/ModernNotice"));
const GroupCheck = React.lazy(() => import("./components/battle/GroupCheck"));
const NpcGallery = React.lazy(() => import("./routes/npc-gallery/npc-gallery"));
const NpcEdit = React.lazy(() => import("./routes/npc-edit/npc-edit"));
const NpcCompedium = React.lazy(() =>
  import("./routes/npc-compedium/npc-compedium")
);
const PlayerEdit = React.lazy(() => import("./routes/player-edit/player-edit"));
// Trocar de aba de personagem remonta a ficha (nada da anterior vaza para a nova).
function PlayerEditKeyed() {
  const { playerId } = useParams();
  return <PlayerEdit key={playerId} />;
}
function NpcEditKeyed() {
  const { npcId } = useParams();
  return <NpcEdit key={npcId} />;
}
/** Endereço antigo do combate do jogador: o combate agora é o mesmo endereço do mestre. */
function OldBattleRoute() {
  const { encounterId } = useParams();
  return encounterId ? <Navigate to={`/combat-sim/${encodeURIComponent(encounterId)}`} replace /> : <PlayerCombat />;
}

function CombatSimulatorKeyed() {
  const { id } = useParams();
  return <CombatSimulator key={id} />;
}
const BooksPage = React.lazy(() => import("./routes/books/BooksPage"));
const GmTools = React.lazy(() => import("./routes/gm/gm"));
const PlayerGallery = React.lazy(() =>
  import("./routes/player-gallery/player-gallery")
);
function OldSheetRedirect() {
  const { playerId } = useParams();
  return <Navigate to={`/pc-gallery/${playerId}`} replace />;
}
const CombatSimulator = React.lazy(() =>
  import("./routes/combat/combatSimulator")
);
const CombatSimulatorEncounters = React.lazy(() =>
  import("./routes/combat/combatSimulatorEncounters")
);
const Generator = React.lazy(() => import("./routes/generator/generator"));
const Roller = React.lazy(() => import("./routes/roller/roller"));
const Groups = React.lazy(() => import("./routes/groups/Groups"));
const GroupPage = React.lazy(() => import("./routes/groups/GroupPage"));
const JournalEntryPage = React.lazy(() => import("./routes/groups/JournalEntryPage"));
const JoinGroup = React.lazy(() => import("./routes/groups/JoinGroup"));
const PlayerCombat = React.lazy(() => import("./routes/battle/PlayerCombat"));
const DesktopLogin = React.lazy(() => import("./routes/desktop/DesktopLogin"));
const DownloadPage = React.lazy(() => import("./routes/desktop/Download"));
const RollerScoped = React.lazy(() => import("./routes/roller/roller-scoped"));
const Mini = React.lazy(() => import("./routes/desktop/Mini"));
const DesktopExtras = React.lazy(() => import("./components/shell/DesktopExtras"));
const TableTv = React.lazy(() => import("./routes/desktop/TableTv"));
const BoardWindow = React.lazy(() => import("./routes/desktop/BoardWindow"));
const PublicSheet = React.lazy(() => import("./routes/public/PublicSheet"));
const WatchTable = React.lazy(() => import("./routes/public/WatchTable"));
// Link público da ficha e link de espectador da mesa: abrem sem login.
const IS_PUBLIC = typeof window !== "undefined" && /^#\/(ficha|assistir)\/[A-Za-z0-9_-]+/.test(window.location.hash);


const App = () => {
  const { activePalette, isDarkMode, isBlack, customColor } = useThemeContext();
  const currentTheme = React.useMemo(
    () => muiTheme(activePalette, isDarkMode, isBlack),
    // customColor entra nas dependências porque muda a cor da paleta "custom"
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activePalette, isDarkMode, isBlack, customColor]
  );

  const calm = useReducedMotion();

  return (
    <React.StrictMode>
      <MotionConfig reducedMotion={calm ? "always" : "never"}>
      {/* Ritmo dos componentes Animate UI: 30% mais curtos que o padrão. */}
      <AnimateUIProvider tempo={0.7}>
      <ThemeProvider theme={currentTheme}>
        <CssBaseline />
        <ThemeScene />
        <TooltipProvider delayDuration={300}>
        {IS_PUBLIC ? (
          <HashRouter>
            <Suspense fallback={null}>
              <Routes>
                <Route path="/ficha/:token" element={<PublicSheet />} />
                <Route path="/assistir/:token" element={<WatchTable />} />
              </Routes>
            </Suspense>
          </HashRouter>
        ) : (
        <LoginGate>
        {IS_PANEL ? (
          // Mini-janela do app e tela para os jogadores: só o painel, sem avisos nem Discord (a janela principal cuida deles).
          <HashRouter>
            <Suspense fallback={null}>
              <Routes>
                <Route path="/mini" element={<Mini />} />
                <Route path="/tv/:groupId" element={<TableTv />} />
                <Route path="/mapa/:groupId" element={<BoardWindow />} />
              </Routes>
            </Suspense>
          </HashRouter>
        ) : (
        <HashRouter>
          {/* Em outra janela do app, quem avisa e acompanha a mesa é a janela principal. */}
          {!IS_AUX && (
            <>
              <LocalUploadPrompt />
              {desktop && <DesktopActivity />}
              {desktop && <Suspense fallback={null}><DesktopExtras /></Suspense>}
              <LiveBattleNotice />
              <CombatHistoryRecorder />
              <TableLive />
              <Suspense fallback={null}><GroupCheck /></Suspense>
              {CLOUD && <SkillFlashHost />}
              <PortraitHost />
              <BattleInbox />
              <Alerts />
              <MomentAsk />
              <Suspense fallback={null}><ModernNotice /></Suspense>
            </>
          )}
          <CommandPalette />
          <MainMenu />
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route
                path="/desktop-login"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <DesktopLogin />
                  </Suspense>
                }
              />
              <Route
                path="/books"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <BooksPage />
                  </Suspense>
                }
              />
              <Route
                path="/download"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <DownloadPage />
                  </Suspense>
                }
              />
              <Route
                path="/groups"
                element={
                  <Suspense fallback={<LoadingPage kind="gallery" />}>
                    <Groups />
                  </Suspense>
                }
              />
              <Route
                path="/groups/:groupId"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <GroupPage />
                  </Suspense>
                }
              />
              <Route
                path="/groups/:groupId/diario/:entryId"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <JournalEntryPage />
                  </Suspense>
                }
              />
              <Route
                path="/battle/:groupId/:encounterId?"
                element={
                  <Suspense fallback={<LoadingPage kind="battle" />}>
                    <OldBattleRoute />
                  </Suspense>
                }
              />
              <Route
                path="/join/:code"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <JoinGroup />
                  </Suspense>
                }
              />
              <Route
                path="/pc-gallery/:playerId"
                element={
                  <Suspense fallback={<LoadingPage kind="sheet" />}>
                    <PlayerEditKeyed />
                  </Suspense>
                }
              />
              <Route
                path="/pc-gallery"
                element={
                  <Suspense fallback={<LoadingPage kind="gallery" />}>
                    <PlayerGallery />
                  </Suspense>
                }
              />
              <Route
                path="/npc-gallery/:npcId"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <NpcEditKeyed />
                  </Suspense>
                }
              />
              <Route
                path="/npc-gallery"
                element={
                  <Suspense fallback={<LoadingPage kind="gallery" />}>
                    <NpcGallery />
                  </Suspense>
                }
              />
              <Route
                path="/npc-compedium"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <NpcCompedium />
                  </Suspense>
                }
              />
              <Route
                path="/gm"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <GmTools />
                  </Suspense>
                }
              />
              <Route
                path="/generate"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <Generator />
                  </Suspense>
                }
              />
              <Route
                path="/roller"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <Roller />
                  </Suspense>
                }
              />
              <Route
                path="/roller/:scope"
                element={
                  <Suspense fallback={<LoadingPage />}>
                    <RollerScoped />
                  </Suspense>
                }
              />
              <Route
                path="/combat-sim"
                element={
                  <Suspense fallback={<LoadingPage kind="gallery" />}>
                    <CombatSimulatorEncounters />
                  </Suspense>
                }
              />
              <Route
                path="/combat-sim/:id"
                element={
                  <Suspense fallback={<LoadingPage kind="sim" />}>
                    <CombatSimulatorKeyed />
                  </Suspense>
                }
              />
              {/* A ficha antiga (compacta, em MUI) saiu: o endereço velho leva à ficha atual. */}
              <Route path="/character-sheet/:playerId" element={<OldSheetRedirect />} />
            </Routes>
          </ErrorBoundary>
        </HashRouter>
        )}
        </LoginGate>
        )}
        {!IS_PANEL && !IS_PUBLIC && <OfflineNotice />}
        {!IS_PANEL && !IS_AUX && !IS_PUBLIC && <SpotifyPlayer />}
        <Toaster />
        <ConfirmHost />
        <AppDialogHost />
        <Shortcuts />
        </TooltipProvider>
      </ThemeProvider>
      </AnimateUIProvider>
      </MotionConfig>
    </React.StrictMode>
  );
};

const Root = () => (
  <AppThemeProvider>
    <App />
  </AppThemeProvider>
);

upgradeLegacyUrl();
if (!IS_PANEL && !IS_AUX && !IS_PUBLIC) startAutoBackup();
startOffline();
watchVersion();
const root = document.getElementById("root");
const rootElement = ReactDOM.createRoot(root);
rootElement.render(<Root />);
