import React, { useState } from "react";
import {
  Grid,
  Typography,
  Paper,
  IconButton,
  Button,
  Tooltip,
  Divider,
  Dialog,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useTranslate } from "../../../translation/translate";
import { Info } from "@mui/icons-material";
import ReactMarkdown from "react-markdown";
import { useCustomTheme } from "../../../hooks/useCustomTheme";

export default function PlayerDance({ player }) {
  const { t } = useTranslate();
  const theme = useTheme();
  const custom = useCustomTheme();
  const primary = theme.palette.primary.main;
  const secondary = theme.palette.secondary.main;
  const ternary = theme.palette.ternary.main;

  const [selectedDance, setSelectedDance] = useState(null);
  const [selectedDanceSpell, setSelectedDanceSpell] = useState(null);
  const [openModal, setOpenModal] = useState(false);

  const handleOpenModal = (danceSpell, dance) => {
    setSelectedDance(dance);
    setSelectedDanceSpell(danceSpell);
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setSelectedDance(null);
    setSelectedDanceSpell(null);
  };

  /* All dance spells from all classes */
  const danceSpells = player.classes
    .flatMap((c) => c.spells.map((spell) => ({ ...spell, className: c.name })))
    .filter(
      (spell) =>
        spell !== undefined &&
        spell.spellType === "dance" &&
        (spell.showInPlayerSheet || spell.showInPlayerSheet === undefined)
    )
    .sort((a, b) => a.className.localeCompare(b.className));

  return (
    <>
      {danceSpells.length > 0 && (
        <>
          <Divider sx={{ my: 1 }} />
          <Paper
            elevation={3}
            sx={{
              borderRadius: "14px",
              border: "1px solid",
              borderColor: "divider",
              display: "flex",
            }}
          >
            <Typography
              variant="h1"
              sx={{
                writingMode: "vertical-lr",
                textTransform: "uppercase",
                marginLeft: "-1px",
                marginRight: "10px",
                marginTop: "-1px",
                marginBottom: "-1px",
                paddingY: "10px",
                backgroundColor: primary,
                color: custom.white,
                borderRadius: "0 8px 8px 0",
                transform: "rotate(180deg)",
                fontSize: "2em",
              }}
              align="center"
            >
              {t("dance_dance")}
            </Typography>
            <Grid container spacing={1} sx={{ padding: "1em" }}>
              {danceSpells.map((danceSpell, dsIndex) => (
                <React.Fragment key={dsIndex}>
                  {danceSpell.dances && danceSpell.dances.map((dance, dIndex) => (
                    <Grid
                      item
                      container
                      xs={12}
                      md={6}
                      key={`${dsIndex}-${dIndex}`}
                      sx={{ display: "flex", alignItems: "stretch" }}
                    >
                      <Grid item xs={10} sx={{ display: "flex" }}>
                        <Typography
                          id="spell-left-name"
                          variant="h2"
                          sx={{
                            fontWeight: "bold",
                            textTransform: "uppercase",
                            backgroundColor: primary,
                            padding: "5px",
                            paddingLeft: "10px",
                            color: "#fff",
                            borderRadius: "8px 0 0 8px",
                            display: "flex",
                            alignItems: "center",
                            width: "100%",
                          }}
                        >
                          {dance.name === "dance_custom_name" ? dance.customName : t(dance.name)}
                        </Typography>
                      </Grid>
                      <Grid
                        item
                        xs={2}
                        sx={{ display: "flex", alignItems: "stretch" }}
                      >
                        <div
                          id="spell-right-controls"
                          style={{
                            padding: "10px",
                            backgroundColor: ternary,
                            borderRadius: "0 8px 8px 0",
                            marginRight: "15px",
                            display: "flex",
                            alignItems: "center",
                            flexDirection: "row",
                          }}
                          className="spell-right-controls"
                        >
                          <Tooltip title={t("Info")}>
                            <IconButton
                              sx={{ padding: "0px" }}
                              onClick={() => handleOpenModal(danceSpell, dance)}
                            >
                              <Info />
                            </IconButton>
                          </Tooltip>
                        </div>
                      </Grid>
                    </Grid>
                  ))}
                </React.Fragment>
              ))}
            </Grid>
            <Dialog
              open={openModal}
              onClose={handleCloseModal}
              PaperProps={{ sx: { width: { xs: "90%", md: "80%" } } }}
            >
              <DialogContent>
                {selectedDance && (
                  <>
                    <Typography variant="h4" sx={{ fontWeight: "bold", textTransform: "uppercase", mb: 1 }}>
                      {selectedDance.name === "dance_custom_name" ? selectedDance.customName : t(selectedDance.name)}
                      {" - "}
                      {selectedDanceSpell && t(selectedDanceSpell.className)}
                    </Typography>

                    {selectedDance.duration && (
                      <Typography variant="h5" sx={{ fontWeight: "bold", mt: 1, display: "flex", gap: 1 }}>
                        {t("dance_duration")}:{" "}
                        <ReactMarkdown components={{ p: "span" }}>
                          {selectedDance.name === "dance_custom_name"
                            ? selectedDance.duration
                            : t(selectedDance.duration)}
                        </ReactMarkdown>
                      </Typography>
                    )}

                    <Divider sx={{ my: 2 }} />

                    <ReactMarkdown>
                      {selectedDance.name === "dance_custom_name" ? selectedDance.effect : t(selectedDance.effect)}
                    </ReactMarkdown>
                  </>
                )}
              </DialogContent>
              <DialogActions>
                <Button variant="contained" color="primary" onClick={handleCloseModal}>
                  OK
                </Button>
              </DialogActions>
            </Dialog>
          </Paper>
        </>
      )}
    </>
  );
}
