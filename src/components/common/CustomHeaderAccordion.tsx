import {
    AccordionSummary,
    Typography,
    IconButton,
    Icon,
    Box,
  } from "@mui/material";
  import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
  import { useCustomTheme } from "../../hooks/useCustomTheme";
  
  const CustomHeaderAccordion = ({
    isExpanded = true,
    //handleAccordionChange,
    headerText = "",
    showIconButton = false,
    icon = null,
  }) => {
    const theme = useCustomTheme();
    const dark = theme.mode === "dark";
    const accent = dark ? theme.secondary : theme.primary;
    return (
      <AccordionSummary
        expandIcon={<ArrowDownwardIcon sx={{ color: accent }} />}
        aria-controls="panel1-content"
        id="panel1-header"
        sx={{
          backgroundColor: theme.ternary,
          borderRadius: isExpanded ? "12px 12px 0 0" : "12px",
          borderLeft: `3px solid ${accent}`,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {icon && (
            <Icon
              sx={{
                color: accent,
                display: "flex",
                alignItems: "center",
                fontSize: "1.5em",
              }}
            >
              {icon}
            </Icon>
          )}
          <Typography
            variant="h2"
            component="legend"
            sx={{
              color: dark ? theme.text.primary : theme.primary,
              fontFamily: "Inter, system-ui, sans-serif",
              fontWeight: 600,
              fontSize: "1.125rem",
            }}
          >
            {headerText}
          </Typography>
        </Box>
        {showIconButton && (
          <IconButton aria-label="icon button" sx={{ color: accent }}>
            <ArrowDownwardIcon />
          </IconButton>
        )}
      </AccordionSummary>
    );
  };
  
  export default CustomHeaderAccordion;
  