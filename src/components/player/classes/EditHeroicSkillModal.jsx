import React, { useMemo, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  IconButton,
  Autocomplete,
  FormControlLabel,
  Switch,
  Box,
  Typography,
  Chip,
} from "@mui/material";
import { useTranslate } from "../../../translation/translate";
import { useBooks } from "../../../libs/tableBooks";
import CustomTextarea from "../../common/CustomTextarea";
import { Close } from "@mui/icons-material";
import heroicSkills, {
  heroicBooks,
  heroicFullDescription,
  heroicRequirementText,
  isHeroicForClass,
  needsClass,
} from "../../../libs/heroicSkills";

/**
 * Editar o poder heroico de uma classe dominada. O catálogo traz todos os
 * poderes heroicos dos livros; escolher um preenche nome e descrição.
 *
 * classKey: classe deste cartão; masteredClasses: todas as classes dominadas
 * pelo personagem (qualquer uma delas pode liberar o poder).
 */
export default function EditHeroicSkillModal({
  open,
  onClose,
  onSave,
  heroic,
  setHeroic,
  classKey,
  masteredClasses = [],
  playtest = false,
  tableClasses = [],
}) {
  const { t } = useTranslate();
  const [onlyAvailable, setOnlyAvailable] = useState(true);

  const mastered = useMemo(
    () => Array.from(new Set([classKey, ...masteredClasses].filter(Boolean))),
    [classKey, masteredClasses]
  );

  // Playtest desligado ou livro fora da mesa: some da lista, menos o que a ficha já tem.
  const allowed = useBooks();
  const catalog = useMemo(() => [...tableClasses.flatMap((c) => c.heroics.map((h) => ({ ...h, own: true, book: "table", classes: [c.name] }))), ...heroicSkills.filter((s) => s.name === heroic.name || ((playtest || s.book !== "playtest") && allowed(s.book)))], [tableClasses, playtest, heroic.name, allowed]);

  const options = useMemo(() => {
    const available = (s) => mastered.some((c) => isHeroicForClass(s, c)) || !s.classes.length;
    const list = onlyAvailable && mastered.length ? catalog.filter(available) : catalog;
    // Primeiro os desta classe, depois os gerais, depois o resto (por livro).
    const rank = (s) => (needsClass(s, classKey) ? 0 : !s.classes.length ? 1 : 2);
    return [...list].sort(
      (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "pt-BR")
    );
  }, [catalog, onlyAvailable, mastered, classKey]);

  const group = (s) =>
    needsClass(s, classKey)
      ? `Desta classe (${t(classKey)})`
      : !s.classes.length
      ? "Para qualquer personagem"
      : mastered.some((c) => needsClass(s, c))
      ? "De outras classes que você domina"
      : s.own ? "Desta mesa" : heroicBooks[s.book];

  const selected = catalog.find((s) => s.name === heroic.name) || null;

  const pick = (skill) => {
    if (!skill) return;
    setHeroic({
      ...heroic,
      name: skill.name,
      description: skill.own ? skill.description : heroicFullDescription(skill, (c) => t(c)),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: "80%", maxWidth: "md" } }}
    >
      <DialogTitle sx={{ fontWeight: 600, fontSize: "1.25rem" }}>
        {t("Edit Heroic Skill")}
      </DialogTitle>
      <IconButton
        aria-label="close"
        onClick={onClose}
        sx={{ position: "absolute", right: 8, top: 8, color: (theme) => theme.palette.grey[500] }}
      >
        <Close />
      </IconButton>
      <DialogContent>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, mt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            {catalog.length} poderes heroicos dos livros{playtest ? " e do material de teste" : ""}. Escolha um para preencher a ficha.
          </Typography>
          <FormControlLabel
            control={<Switch size="small" checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} />}
            label={<Typography variant="body2">Só os que posso pegar</Typography>}
          />
        </Box>
        <Autocomplete
          sx={{ mt: 1 }}
          options={options}
          value={selected}
          groupBy={group}
          getOptionLabel={(o) => o.name}
          isOptionEqualToValue={(a, b) => a.name === b.name}
          onChange={(_e, value) => pick(value)}
          renderOption={(props, o) => (
            <li {...props} key={o.name}>
              <Box sx={{ py: 0.25 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {o.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" component="div">
                  {o.own ? `Criado pelo mestre para ${o.classes[0]}` : <>{heroicRequirementText(o, (c) => t(c))} · {heroicBooks[o.book]}, p. {o.page}</>}
                </Typography>
              </Box>
            </li>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Poder heroico dos livros"
              helperText="Os requisitos extras (como ter um poder específico) aparecem na descrição. Você ainda pode editar tudo."
            />
          )}
        />
        {selected && (
          <Box sx={{ mt: 1, display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Chip size="small" label={selected.own ? "Desta mesa" : `${heroicBooks[selected.book]}, p. ${selected.page}`} />
            {selected.classes.length > 0 &&
              !mastered.some((c) => needsClass(selected, c)) && (
                <Chip size="small" color="warning" label="Requisito de classe não cumprido" />
              )}
          </Box>
        )}
        <TextField
          label={t("Heroic Name")}
          value={heroic.name}
          onChange={(e) => setHeroic({ ...heroic, name: e.target.value })}
          fullWidth
          margin="normal"
          inputProps={{ maxLength: 50 }}
        />
        <CustomTextarea
          label={t("Description")}
          fullWidth
          value={heroic.description}
          onChange={(e) => setHeroic({ ...heroic, description: e.target.value })}
          maxLength={1500}
          maxRows={12}
        />
      </DialogContent>
      <DialogActions>
        <Button variant="contained" color="secondary" onClick={() => onSave(heroic)}>
          {t("Save Changes")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
