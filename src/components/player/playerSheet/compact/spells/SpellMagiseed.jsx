import React from "react";
import {
  Typography,
  Table,
  TableBody,
  TableRow,
  TableCell,
  Box,
  LinearProgress,
  IconButton,
} from "@mui/material";
import { Add, Remove, RestartAlt } from "@mui/icons-material";
import { styled } from "@mui/system";
import { useTranslate } from "../../../../../translation/translate";
import { useCustomTheme } from "../../../../../hooks/useCustomTheme";
import ReactMarkdown from "react-markdown";
import { magiseeds } from "../../../../../libs/floralistMagiseedData";
import { toast } from "@/components/shell/toast";
import { advanceGermination, germination } from "../../../../../libs/germination";
import { seedEffects, seedName } from "../../../spells/floralistParts";

const StyledTableCell = styled(TableCell)({ 
  padding: "2px 4px",
  fontSize: "0.8rem",
  borderBottom: "1px solid rgba(224, 224, 224, 1)"
});

export default function SpellMagiseed({ spell, setPlayer }) {
  const { t } = useTranslate();
  const theme = useCustomTheme();
  const isDarkMode = theme.mode === "dark";
  const gradientColor = isDarkMode ? '#1f1f1f' : '#fff';

  const growthClock = germination(spell);
  const currentMagiseed = spell.currentMagiseed;

  const getClockProgress = (clock) => (clock / 4) * 100;

  const getSeedEffect = (seed, clock) => {
    const effect = seedEffects(seed)[clock];
    return effect ? t(effect) : null;
  };

  const update = (patch) => {
    if (!setPlayer) return;
    setPlayer((prevPlayer) => {
      const newClasses = prevPlayer.classes.map((cls) => {
        if (cls.name === spell.className) {
          const newSpells = cls.spells.map((s) => {
            if (s.spellType === "magiseed") {
              return { ...s, ...patch };
            }
            return s;
          });
          return { ...cls, spells: newSpells };
        }
        return cls;
      });
      return { ...prevPlayer, classes: newClasses };
    });
  };
  const advance = () => {
    const { patch, left } = advanceGermination(spell);
    update(patch);
    if (left) toast(`A 4ª seção foi preenchida: ${seedName(left, t)} saiu do jardim e o relógio zerou.${seedEffects(left)[4] ? " Aplique o efeito T4." : ""}`);
  };

  return (
    <Table size="small" sx={{ border: `1px solid ${theme.primary}40` }}>
      <TableBody>
        {/* Clock Row */}
        <TableRow sx={{ backgroundImage: `linear-gradient(to right, ${theme.ternary}, ${gradientColor})` }}>
          <StyledTableCell colSpan={2}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5 }}>
              <Typography variant="caption" fontWeight="bold">
                {t("magiseed_growth_clock")}: {growthClock}/4
              </Typography>
              <Box sx={{ flexGrow: 1 }}>
                <LinearProgress
                  variant="determinate"
                  value={getClockProgress(growthClock)}
                  sx={{ height: 6, borderRadius: 3 }}
                />
              </Box>
              <Box sx={{ display: 'flex' }}>
                <IconButton 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); update({ growthClock: 0 }); }}
                  disabled={growthClock === 0 || !setPlayer}
                  sx={{ p: 0 }}
                >
                  <RestartAlt fontSize="small" />
                </IconButton>
                <IconButton 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); update({ growthClock: growthClock - 1 }); }}
                  disabled={growthClock <= 0 || !setPlayer}
                  sx={{ p: 0 }}
                >
                  <Remove fontSize="small" />
                </IconButton>
                <IconButton 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); advance(); }}
                  disabled={!setPlayer}
                  aria-label="Avançar uma seção"
                  sx={{ p: 0 }}
                >
                  <Add fontSize="small" />
                </IconButton>
              </Box>
            </Box>
          </StyledTableCell>
        </TableRow>

        {/* Current Seed Row */}
        <TableRow>
          <StyledTableCell colSpan={2}>
            <Typography variant="caption" fontWeight="bold">
              Magissemente atual: {currentMagiseed ? (currentMagiseed.customName || t(currentMagiseed.name)) : t("magiseed_no_magiseed")}
            </Typography>
            {currentMagiseed && getSeedEffect(currentMagiseed, growthClock) && (
              <Box sx={{ mt: 0.5, p: 0.5, bgcolor: theme.ternary + "20", borderLeft: `3px solid ${theme.primary}` }}>
                <Typography variant="caption" display="block">
                  <strong>Efeito atual (T={growthClock}):</strong>
                </Typography>
                <Typography variant="caption">
                  <ReactMarkdown components={{ p: props => <span {...props} /> }}>
                    {getSeedEffect(currentMagiseed, growthClock)}
                  </ReactMarkdown>
                </Typography>
              </Box>
            )}
          </StyledTableCell>
        </TableRow>

        {/* Available Seeds Header */}
        <TableRow sx={{ backgroundColor: theme.secondary }}>
          <StyledTableCell colSpan={2} sx={{ color: "white", fontWeight: "bold", fontSize: "0.75rem", py: 0 }}>
            {t("magiseed_available_magiseeds")}
          </StyledTableCell>
        </TableRow>

        {/* Seeds List */}
        {spell.magiseeds?.filter(seed => {
          const magiseedTemplate = magiseeds.find((m) => m.name === seed.name);
          return seed.description || magiseedTemplate?.description;
        }).map((seed, index) => (
          <TableRow key={index}>
            <StyledTableCell sx={{ width: "30%", fontWeight: "bold" }}>
              {seed.customName || t(seed.name)}
            </StyledTableCell>
            <StyledTableCell sx={{ width: "70%", fontSize: "0.75rem" }}>
              <Box>
                {[0, 1, 2, 3, 4].map(clockVal => {
                  const effect = getSeedEffect(seed, clockVal);
                  if (!effect) return null;
                  return (
                    <Box key={clockVal} sx={{ display: 'flex', gap: 0.5, mb: 0.25 }}>
                      <Typography variant="caption" sx={{ fontWeight: 'bold', color: theme.primary, minWidth: '25px' }}>
                        T={clockVal}:
                      </Typography>
                      <Typography variant="caption">
                        <ReactMarkdown components={{ p: props => <span {...props} /> }}>
                          {effect}
                        </ReactMarkdown>
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </StyledTableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
