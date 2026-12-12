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
} from "@mui/icons-material";
import { useTranslate } from "../../translation/translate";

import { getLocalUser, setLocalUserName } from "@local-db/auth";
import {
  exportDatabase,
  importDatabase,
  mergeDatabase,
  flush,
} from "@local-db/engine";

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
  const userEmail = "";
  const userUUID = getLocalUser().uid;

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

  // Baixa o banco inteiro (.sqlite) para guardar ou mandar ao grupo.
  const handleExport = async () => {
    handleClose();
    try {
      await flush();
      const bytes = await exportDatabase();
      const blob = new Blob([bytes], { type: "application/x-sqlite3" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const date = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `aniquimator-backup-${date}.sqlite`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify("Backup exportado");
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
        await importDatabase(bytes);
        notify("Backup restaurado");
      } else {
        const count = await mergeDatabase(bytes);
        notify(`${count} registro(s) mesclado(s)`);
      }
    } catch (e) {
      notify(`Erro ao importar: ${(e as Error).message}`);
    }
  };

  const handleRename = () => {
    handleClose();
    const name = window.prompt(
      "Seu nome (aparece nas rolagens de dados):",
      getLocalUser().displayName || ""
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
        <MenuItem onClick={handleExport}>
          <ListItemIcon>
            <Download />
          </ListItemIcon>
          <ListItemText
            primary="Exportar backup"
            secondary="Arquivo .sqlite com todas as fichas"
          />
        </MenuItem>
        <MenuItem onClick={() => pickFile("merge")}>
          <ListItemIcon>
            <MergeType />
          </ListItemIcon>
          <ListItemText
            primary="Mesclar backup"
            secondary="Junta fichas de outra pessoa às suas"
          />
        </MenuItem>
        <MenuItem onClick={() => pickFile("replace")}>
          <ListItemIcon>
            <Upload />
          </ListItemIcon>
          <ListItemText
            primary="Restaurar backup"
            secondary="Substitui todos os seus dados"
          />
        </MenuItem>
        <MenuItem onClick={handleRename}>
          <ListItemIcon>
            <Badge />
          </ListItemIcon>
          <ListItemText primary="Meu nome" secondary={getLocalUser().displayName} />
        </MenuItem>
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
