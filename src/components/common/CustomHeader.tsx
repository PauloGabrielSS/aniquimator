import React from "react";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import SearchIcon from "@mui/icons-material/Search";
import HistoryEduIcon from "@mui/icons-material/HistoryEdu";
import { useMediaQuery } from "@mui/material";
import { Grid, Tooltip, Box } from "@mui/material";
import { SvgIconComponent } from "@mui/icons-material";
import { useCustomTheme } from "../../hooks/useCustomTheme";

interface CustomHeaderProps {
  addItem: () => void;
  openCompendium: () => void;
  headerText: string;
  type: "top" | "middle";
  icon?: SvgIconComponent;
  showIconButton?: boolean;
  disableIconButton?: boolean;
  customTooltip?: string;
}

/**
 * Cabeçalho de seção da ficha. Visual minimalista: faixa suave com uma barra
 * de destaque na cor do tema, título em peso semibold e ações discretas.
 */
const CustomHeader: React.FC<CustomHeaderProps> = ({
  addItem,
  openCompendium,
  headerText,
  type,
  icon: Icon = HistoryEduIcon,
  showIconButton = true,
  disableIconButton = false,
  customTooltip = "",
}) => {
  const theme = useCustomTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isTop = type === "top";
  const dark = theme.mode === "dark";
  const accent = dark ? theme.secondary : theme.primary;

  const actionSx = {
    color: accent,
    borderRadius: "8px",
    "&:hover": { backgroundColor: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)" },
  } as const;

  return (
    <Grid item xs={12} sx={{ width: "100%", margin: "15px" }}>
      <Typography
        variant="h2"
        component="legend"
        sx={{
          position: "relative",
          color: dark ? theme.text.primary : theme.primary,
          background: theme.ternary,
          fontFamily: "Inter, system-ui, sans-serif",
          fontWeight: 600,
          letterSpacing: "-0.01em",
          textTransform: "none",
          padding: "0 6px 0 0",
          borderRadius: isTop ? "12px 12px 0 0" : 0,
          margin: isTop ? "-30px 0 0 -30px" : "0 0 0 -30px",
          fontSize: isMobile ? "1rem" : "1.125rem",
          lineHeight: 1.3,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          minHeight: "48px",
          borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
          borderTop: isTop ? "none" : `1px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
          "&::before": {
            content: '""',
            position: "absolute",
            left: 0,
            top: 12,
            bottom: 12,
            width: 3,
            borderRadius: 3,
            background: accent,
          },
        }}
      >
        <div style={{ marginLeft: "18px" }}>{headerText}</div>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
          {openCompendium && (
            <Tooltip title={(!isTop && customTooltip) || "Abrir compêndio"}>
              <IconButton size="small" sx={actionSx} onClick={openCompendium} aria-label="Abrir compêndio">
                <SearchIcon />
              </IconButton>
            </Tooltip>
          )}
          {showIconButton ? (
            disableIconButton ? (
              <Icon sx={{ mx: 1, color: accent, opacity: 0.8 }} />
            ) : (
              <Tooltip title={customTooltip || `Adicionar ${headerText}`}>
                <IconButton size="small" sx={actionSx} onClick={addItem} aria-label={`Adicionar ${headerText}`}>
                  <Icon />
                </IconButton>
              </Tooltip>
            )
          ) : (
            <span style={{ minWidth: "15px", display: "inline-block" }}></span>
          )}
        </Box>
      </Typography>
    </Grid>
  );
};

export default CustomHeader;
