// Mostra no canto da tela se as alterações já foram gravadas no banco local.
import React, { useEffect, useState } from "react";
import { Chip, Tooltip } from "@mui/material";
import { CloudDone, Sync, ErrorOutline } from "@mui/icons-material";
import { getSaveStatus, subscribeSaveStatus } from "@local-db/engine";

function formatTime(ms) {
  if (!ms) return "";
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function AutoSaveIndicator() {
  const [status, setStatus] = useState(getSaveStatus());
  const [visible, setVisible] = useState(false);

  useEffect(() => subscribeSaveStatus(setStatus), []);

  // Aparece ao salvar e some alguns segundos depois (erros ficam visíveis).
  useEffect(() => {
    if (status.state === "idle") return undefined;
    setVisible(true);
    if (status.state !== "saved") return undefined;
    const t = setTimeout(() => setVisible(false), 2500);
    return () => clearTimeout(t);
  }, [status]);

  if (!visible) return null;

  const config = {
    saving: { label: "Salvando…", icon: <Sync fontSize="small" />, color: "default" },
    saved: { label: "Salvo", icon: <CloudDone fontSize="small" />, color: "success" },
    error: { label: "Erro ao salvar", icon: <ErrorOutline fontSize="small" />, color: "error" },
  }[status.state];

  if (!config) return null;

  const tip =
    status.state === "error"
      ? `Não foi possível gravar no navegador: ${status.error}. Exporte um backup pelo menu.`
      : status.savedAt
      ? `Gravado neste navegador às ${formatTime(status.savedAt)}`
      : "Gravando neste navegador";

  return (
    <Tooltip title={tip} placement="top">
      <Chip
        icon={config.icon}
        label={config.label}
        color={config.color}
        size="small"
        variant="filled"
        sx={{
          position: "fixed",
          left: 12,
          bottom: 12,
          zIndex: 1300,
          boxShadow: 2,
          opacity: 0.92,
        }}
      />
    </Tooltip>
  );
}
