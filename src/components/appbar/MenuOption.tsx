import React, { useRef, useState } from "react";
import {
  Menu,
  MenuItem,
  IconButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Snackbar,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Help,
  Download,
  Upload,
  MergeType,
  Badge,
  Logout,
} from "@mui/icons-material";
import { useTranslate } from "../../translation/translate";

import { getCurrentUser, setLocalUserName, signOut } from "@local-db/auth";
import { exportBackup, importBackup, restoreBackup } from "@local-db/backup";
import { CLOUD } from "@local-db/config";

import DarkModeToggle, { DarkModeToggleProps } from "./DarkModeToggle";
import ThemeSwitcher, { ThemeSwitcherProps } from "./ThemeSwitcher";
import LanguageMenu from "./LanguageMenu";
import HelpFeedbackDialog from "./HelpFeedbackDialog"; // Import the dialog component

interface MenuOptionProps extends ThemeSwitcherProps, DarkModeToggleProps {}

const MenuOption: React.FC<MenuOptionProps> = ({
  selectedTheme,
  onSelectTheme,
  isDarkMode,
  onToggleDarkMode,
}) => {
  const { t } = useTranslate();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSnackbarOpen, setIsSnackbarOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false); // State for dialog visibility
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importModeRef = useRef<"replace" | "merge">("merge");
  const currentUser = getCurrentUser();
  const userEmail = currentUser?.email || "";
  const userUUID = currentUser?.uid || "";

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleDialogOpen = () => {
    setIsDialogOpen(true);
    handleClose();
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
  };

  const handleSnackbarClose = () => {
    setIsSnackbarOpen(false);
  };

  const notify = (text: string) => {
    setMessage(text);
    setIsSnackbarOpen(true);
  };

  // Baixa um arquivo .sqlite (no modo nuvem, só com as suas fichas).
  const handleExport = async () => {
    handleClose();
    try {
      notify("Preparando backup…");
      const count = await exportBackup();
      notify(count === null ? "Backup exportado" : `Backup exportado (${count} ficha(s))`);
    } catch (e) {
      notify(`Erro ao exportar: ${(e as Error).message}`);
    }
  };

  const pickFile = (mode: "replace" | "merge") => {
    handleClose();
    importModeRef.current = mode;
    fileInputRef.current?.click();
  };

  const handleFileChosen = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (importModeRef.current === "replace") {
        const ok = window.confirm(
          "Substituir TODOS os seus dados por este backup? O que não estiver no arquivo será perdido. Se tiver dúvida, exporte um backup antes."
        );
        if (!ok) return;
        await restoreBackup(bytes);
        notify("Backup restaurado");
      } else {
        notify("Importando…");
        notify(await importBackup(bytes));
      }
    } catch (e) {
      notify(`Erro ao importar: ${(e as Error).message}`);
    }
  };

  const handleSignOut = async () => {
    handleClose();
    if (window.confirm("Sair da sua conta neste aparelho?")) await signOut();
  };

  const handleRename = () => {
    handleClose();
    const name = window.prompt(
      "Seu nome (aparece nas rolagens de dados):",
      getCurrentUser()?.displayName || ""
    );
    if (name !== null) {
      setLocalUserName(name);
      notify("Nome atualizado");
    }
  };

  return (
    <>
      <IconButton size="medium" color="inherit" onClick={handleClick}>
        <MenuIcon />
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        {CLOUD && currentUser && (
          <MenuItem disabled sx={{ opacity: "1 !important" }}>
            <ListItemText primary={currentUser.displayName} secondary={currentUser.email} />
          </MenuItem>
        )}
        <MenuItem onClick={handleExport}>
          <ListItemIcon>
            <Download />
          </ListItemIcon>
          <ListItemText
            primary="Exportar backup"
            secondary={CLOUD ? "Arquivo .sqlite com as suas fichas" : "Arquivo .sqlite com todas as fichas"}
          />
        </MenuItem>
        <MenuItem onClick={() => pickFile("merge")}>
          <ListItemIcon>
            <MergeType />
          </ListItemIcon>
          <ListItemText
            primary={CLOUD ? "Importar backup" : "Mesclar backup"}
            secondary={CLOUD ? "Envia fichas de um .sqlite para a nuvem" : "Junta fichas de outra pessoa às suas"}
          />
        </MenuItem>
        {!CLOUD && (
          <MenuItem onClick={() => pickFile("replace")}>
            <ListItemIcon>
              <Upload />
            </ListItemIcon>
            <ListItemText primary="Restaurar backup" secondary="Substitui todos os seus dados" />
          </MenuItem>
        )}
        {!CLOUD && (
          <MenuItem onClick={handleRename}>
            <ListItemIcon>
              <Badge />
            </ListItemIcon>
            <ListItemText primary="Meu nome" secondary={currentUser?.displayName} />
          </MenuItem>
        )}
        {CLOUD && (
          <MenuItem onClick={handleSignOut}>
            <ListItemIcon>
              <Logout />
            </ListItemIcon>
            <ListItemText primary="Sair" />
          </MenuItem>
        )}
        <Divider key="backup-divider" />

        <MenuItem>
          <DarkModeToggle
            isDarkMode={isDarkMode}
            onToggleDarkMode={onToggleDarkMode}
          />
        </MenuItem>
        <Divider key="darkmode-switcher-divider" />

        <ThemeSwitcher
          key="theme-switcher"
          selectedTheme={selectedTheme}
          onSelectTheme={onSelectTheme}
        />
        <Divider key="theme-switcher-divider" />

        <LanguageMenu key="language-menu" />
        <Divider key="language-menu-divider" />

        <MenuItem onClick={handleDialogOpen}> {/* Open the dialog */}
          <ListItemIcon>
            <Help />
          </ListItemIcon>
          <ListItemText primary={t("Help & Feedback")} />
        </MenuItem>
      </Menu>

      <Snackbar
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        open={isSnackbarOpen}
        autoHideDuration={2000}
        onClose={handleSnackbarClose}
        message={message}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".sqlite,.db,.sqlite3,application/x-sqlite3,application/octet-stream"
        style={{ display: "none" }}
        onChange={handleFileChosen}
      />

      <HelpFeedbackDialog 
        open={isDialogOpen} 
        onClose={handleDialogClose} 
        userEmail={userEmail}
        userUUID={userUUID}
        title={"Help & Feedback"}
        placeholder={t("How can we help you today? Please leave a message in english!")}
        onSuccess={() => console.log("Successfully submitted feedback")}
        webhookUrl={import.meta.env.VITE_DISCORD_FEEDBACK_WEBHOOK_URL || ""}
      /> {/* Render the dialog */}
    </>
  );
};

export default MenuOption;
