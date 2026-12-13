import React from "react";
import { Typography, Button } from "@mui/material";
import { useCustomTheme } from '../../hooks/useCustomTheme';

interface CustomHeaderProps {
  headerText: string;
  buttonText?: string; // Optional button text
  onButtonClick?: () => void; // Optional button click handler
  isEditMode?: boolean;
}

const CustomHeader2: React.FC<CustomHeaderProps> = ({ headerText, buttonText, onButtonClick, isEditMode }) => {
  const theme = useCustomTheme();
  const isDarkMode = theme.mode === "dark";

  // Visual minimalista: rótulo pequeno em caixa alta com uma linha abaixo.
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "8px",
        padding: "4px 2px 6px",
        marginBottom: "10px",
        borderBottom: "1px solid var(--border)",
        color: isDarkMode ? "rgba(255,255,255,0.72)" : "rgba(0,0,0,0.62)",
        textAlign: "left",
      }}
    >
      <Typography
        variant="h2"
        sx={{
          fontSize: "0.72rem",
          fontFamily: "inherit",
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: "inherit",
        }}
      >
        {headerText}
      </Typography>
      {isEditMode && buttonText && onButtonClick && (
        <Button variant="text" size="small" onClick={onButtonClick} sx={{ height: "28px", fontSize: "0.8em", textTransform: "none" }}>
          {buttonText}
        </Button>
      )}
    </div>
  );
};

export default CustomHeader2;
