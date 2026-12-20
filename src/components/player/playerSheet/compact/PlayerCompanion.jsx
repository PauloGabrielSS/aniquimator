import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Paper
} from "@mui/material";
import { styled } from "@mui/system";
import { useTranslate } from "../../../../translation/translate";
import { useCustomTheme } from "../../../../hooks/useCustomTheme";
import NpcSheet from "../../../npc/NpcSheet";
import { companionOf } from "../../../../libs/companion";

const StyledTableCellHeader = styled(TableCell)({ padding: 0, color: "#fff" });

export default function PlayerCompanion({ player }) {
  const { t } = useTranslate();
  const theme = useCustomTheme();

  const companion = companionOf(player);
  if (!companion) return null;

  return (
    <TableContainer component={Paper} sx={{ mb: 1 }}>
      <Table size="small">
        <TableHead>
          <TableRow sx={{ background: theme.primary }}>
            <StyledTableCellHeader sx={{ px: 1, py: 0.5 }}>
              <Typography variant="h4" sx={{ fontSize: "0.85rem", textTransform: "uppercase" }}>
                {t("Faithful Companion")} (SL: {companion.level})
              </Typography>
            </StyledTableCellHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell sx={{ p: 0.5 }}>
              <NpcSheet npc={companion.npc} maxHp={companion.maxHp} />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
}
