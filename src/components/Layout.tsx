import { IS_EMBED } from "@/lib/desktopNotify";
import React, { useEffect } from "react";
import { Container } from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import CharacterTabs from "./shell/CharacterTabs";
import { tabFromPath } from "@/libs/charTabs";
import TopBar from "./shell/TopBar";
import { heroNavigate } from "@/lib/heroNav";
import ChatDock from "./shell/ChatDock";
import NpcBarExtras from "./shell/NpcBarExtras";
import { globalConfirm } from "../utility/globalConfirm";
import { useTranslate } from "../translation/translate";

interface LayoutProps {
  children: React.ReactNode;
  fullWidth?: boolean;
  unsavedChanges?: boolean;
  loading?: boolean;
}

// Define a custom type for our navigation state
interface NavigationState {
  from?: string;
  search?: string;
}

const Layout: React.FC<LayoutProps> = ({
  children,
  fullWidth,
  unsavedChanges,
  loading,
}) => {
  const { t } = useTranslate();
  const location = useLocation();
  const navigate = useNavigate();

  // Extract navigation state if it exists
  const navState = location.state as NavigationState | null;

  // Track navigation path for complex routing scenarios
  useEffect(() => {
    // Store previous route when navigating to specific detail pages
    const currentPath = location.pathname;
    const state = location.state as NavigationState | undefined;

    // We only want to update the state when navigating directly to the page
    // and not when this effect runs on initial load with a state already set
    if (state?.from) return;

    if (
      currentPath.match(/\/npc-gallery\/[^/]+$/) ||
      currentPath.match(/\/pc-gallery\/[^/]+$/) ||
      currentPath.match(/\/character-sheet\/[^/]+$/)
    ) {
      // Store current path before navigating to the detail page
      sessionStorage.setItem("previousPath", currentPath);
    }
  }, [location.pathname, location.state]);

  const handleNavigation = async () => {
    if (unsavedChanges) {
      const message = t(
        "You have unsaved changes. Are you sure you want to leave?"
      );
      const confirmation = await globalConfirm(message);
      if (!confirmation) return;
    }

    const currentPath = location.pathname;

    // Extract any potential IDs from the current path
    const npcIdMatch = currentPath.match(/\/npc-gallery\/([^/]+)$/);
    const playerIdMatch =
      currentPath.match(/\/pc-gallery\/([^/]+)$/) ||
      currentPath.match(/\/character-sheet\/([^/]+)$/);
    const combatIdMatch = currentPath.match(/\/combat-sim\/([^/]+)$/);

    // Handle navigation based on current route and state
    if (npcIdMatch) {
      // We're in /npc-gallery/:npcId
      if (navState?.from?.startsWith("/combat-sim/")) {
        // If we came from a combat simulator, go back there (From NPC edit button in combat sim)
        navigate(navState.from);
      } else if (navState?.from?.startsWith("/pc-gallery/")) {
        // If we came from a player gallery, go back there (From companion edit button)
        navigate(navState.from);
      } else {
        // Otherwise go back to npc gallery with preserved search params
        const params = location.search || navState?.search || "";
        navigate(`/npc-gallery${params}`);
      }
    } else if (playerIdMatch) {
      // We're in /pc-gallery/:playerId or /character-sheet/:playerId
      if (navState?.from) {
        // If we have a stored "from" path, navigate there
        const from = navState.from;
        heroNavigate(playerIdMatch[1], () => navigate(from));
      } else {
        // Default to pc-gallery
        heroNavigate(playerIdMatch[1], () => navigate("/pc-gallery"));
      }
    } else if (currentPath === "/npc-gallery") {
      // From NPC Gallery, always go home
      navigate("/");
    } else if (currentPath === "/combat-sim") {
      // From Combat Sim list, always go home
      navigate("/");
    } else if (currentPath === "/pc-gallery") {
      // From PC Gallery, always go home
      navigate("/");
    } else if (combatIdMatch) {
      // From specific combat sim, go to combat sim list
      navigate("/combat-sim");
    } else if (/^\/groups\/[^/]+$/.test(currentPath)) {
      // Trocar de aba enche o histórico: do grupo, volta para a lista
      navigate(navState?.from || "/groups");
    } else if (currentPath === "/") {
      // We're already home, do nothing or navigate to a default
      return;
    } else {
      // For any other page, use default back behavior
      navigate(-1);
    }
  };

  const npcRoutes = ["/npc-gallery/:npcId"];
  const isNpcEdit = npcRoutes.some((route) =>
    new RegExp(route.replace(/:\w+/, "[^/]+")).test(location.pathname)
  );

  const pcRoutes = ["/pc-gallery/:playerId", "/character-sheet/:playerId"];
  const isPcEdit = pcRoutes.some((route) =>
    new RegExp(route.replace(/:\w+/, "[^/]+")).test(location.pathname)
  );

  // Ficha aberta: mostra as abas de personagens na barra do topo.
  const openTab = tabFromPath(location.pathname);

  // Determine if the current path is the homepage
  const isHomepage = location.pathname === "/";

  // Dentro da tela de combate (ficha completa ao lado): só o conteúdo, com a largura do painel.
  if (IS_EMBED) return <div style={{ padding: "8px 12px 48px" }}>{children}</div>;

  return (
    <>
      <TopBar
        showBack={!isHomepage}
        onBack={handleNavigation}
        compact={!!openTab || (!loading && (isNpcEdit || isPcEdit))}
        extra={
          openTab ? (
            <>
              <CharacterTabs activeKey={openTab.key} />
              {!loading && isNpcEdit && (
                <div className="flex shrink-0 items-center gap-1">
                  <NpcBarExtras />
                </div>
              )}
            </>
          ) : !loading && isNpcEdit ? (
            <NpcBarExtras />
          ) : null
        }
      />
      {fullWidth ? (
        <div style={{ paddingTop: 64 }}>{children}</div>
      ) : (
        <Container maxWidth="lg" style={{ paddingTop: 80, paddingBottom: 48 }}>
          {children}
        </Container>
      )}
      <ChatDock />
    </>
  );
};

export default Layout;
