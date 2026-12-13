import React, { useState } from "react";
import {
  Box,
  Button,
  ButtonGroup,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  ListItemText,
  Menu,
  MenuItem,
  ListSubheader,
  TextField,
  Tooltip,
  Typography,
  Chip,
} from "@mui/material";
import { Add, Close, InfoOutlined, RestartAlt } from "@mui/icons-material";
import StatValueInput from "./StatValueInput";
import {
  classResources,
  clampCounter,
  playerCounters,
} from "../../../libs/classResources";

/**
 * Contadores especiais (Pontos de Comércio, Túmulo, Alma…) ao lado de PV/PM/PI.
 * Os da ficha aparecem sozinhos; outros podem ser adicionados à mão.
 */
export default function SpecialCounters({ player, setPlayer, isEditMode = true }) {
  const counters = playerCounters(player);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customMax, setCustomMax] = useState("");

  const setValue = (key, value, max) =>
    setPlayer((prev) => ({
      ...prev,
      counters: { ...(prev.counters || {}), [key]: clampCounter(value, max) },
    }));

  const addCatalog = (key) => {
    setMenuAnchor(null);
    setPlayer((prev) => ({
      ...prev,
      counterKeys: Array.from(new Set([...(prev.counterKeys || []), key])),
    }));
  };

  const remove = (c) =>
    setPlayer((prev) => {
      const counters = { ...(prev.counters || {}) };
      delete counters[c.key];
      return {
        ...prev,
        counters,
        counterKeys: (prev.counterKeys || []).filter((k) => k !== c.key),
        customCounters: (prev.customCounters || []).filter((x) => x.id !== c.key),
      };
    });

  const addCustom = () => {
    const name = customName.trim().slice(0, 40);
    if (!name) return;
    const max = customMax === "" ? null : Math.max(1, Math.min(999, Number(customMax) || 1));
    const id = "c" + Date.now().toString(36);
    setPlayer((prev) => ({
      ...prev,
      customCounters: [...(prev.customCounters || []), { id, name, max }],
    }));
    setCustomOpen(false);
    setCustomName("");
    setCustomMax("");
  };

  const shown = new Set(counters.map((c) => c.key));
  const available = classResources.filter((r) => !shown.has(r.key));

  if (!counters.length && !isEditMode) return null;

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
        <Typography variant="h2" sx={{ fontSize: "1.1rem" }}>
          Pontos especiais
        </Typography>
        {isEditMode && (
          <Button size="small" startIcon={<Add />} onClick={(e) => setMenuAnchor(e.currentTarget)}>
            Adicionar
          </Button>
        )}
      </Box>

      {!counters.length && (
        <Typography variant="body2" color="text.secondary">
          Nenhum por enquanto. Eles aparecem sozinhos quando o personagem tem um poder que os usa
          (ex.: Mercador com Ventos do Comércio, Necromante, Forjador de Almas, poderes heroicos
          como Maré Crescente e algumas peculiaridades).
        </Typography>
      )}

      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
        {counters.map((c) => (
          <Box
            key={c.key}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              border: "1px solid",
              borderColor: "divider",
              borderRadius: "12px",
              px: 1.5,
              py: 1,
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <Typography sx={{ fontWeight: 600, fontSize: "0.95rem" }} noWrap>
                  {c.name}
                </Typography>
                {c.resource && (
                  <Tooltip
                    title={
                      <>
                        <b>{c.resource.sourceLabel}</b>
                        <br />
                        {c.resource.hint}
                        <br />
                        <i>{c.resource.book}</i>
                      </>
                    }
                  >
                    <InfoOutlined sx={{ fontSize: 16, color: "text.secondary" }} />
                  </Tooltip>
                )}
              </Box>
              <Typography variant="caption" color="text.secondary" noWrap component="div">
                {c.auto ? (c.resource.maxLabel ? `Máx. ${c.resource.maxLabel}` : "Da ficha") : c.custom ? "Personalizado" : "Adicionado"}
                {c.resource?.resetOnScene ? " · zera no fim da cena" : ""}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              {isEditMode ? (
                <StatValueInput
                  value={c.current}
                  max={c.max}
                  width={48}
                  ariaLabel={c.name}
                  onCommit={(v) => setValue(c.key, v, c.max)}
                />
              ) : (
                <Typography sx={{ fontWeight: 700 }}>{c.current}</Typography>
              )}
              {c.max !== null && (
                <Typography color="text.secondary" sx={{ fontWeight: 600 }}>
                  /{c.max}
                </Typography>
              )}
            </Box>
            {isEditMode && (
              <>
                <ButtonGroup size="small" variant="outlined">
                  <Button onClick={() => setValue(c.key, c.current - 1, c.max)} aria-label={`Diminuir ${c.name}`}>
                    −1
                  </Button>
                  <Button onClick={() => setValue(c.key, c.current + 1, c.max)} aria-label={`Aumentar ${c.name}`}>
                    +1
                  </Button>
                </ButtonGroup>
                <Tooltip title="Zerar">
                  <IconButton size="small" onClick={() => setValue(c.key, 0, c.max)}>
                    <RestartAlt fontSize="small" />
                  </IconButton>
                </Tooltip>
                {!c.auto && (
                  <Tooltip title="Remover contador">
                    <IconButton size="small" onClick={() => remove(c)}>
                      <Close fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </>
            )}
          </Box>
        ))}
      </Box>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        <ListSubheader>Dos livros</ListSubheader>
        {available.map((r) => (
          <MenuItem key={r.key} onClick={() => addCatalog(r.key)}>
            <ListItemText primary={r.name} secondary={r.sourceLabel} />
          </MenuItem>
        ))}
        <ListSubheader>Outro</ListSubheader>
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            setCustomOpen(true);
          }}
        >
          <ListItemText primary="Criar contador personalizado" secondary="Para regras da casa ou itens" />
        </MenuItem>
      </Menu>

      <Dialog open={customOpen} onClose={() => setCustomOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Novo contador</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label="Nome"
            value={customName}
            inputProps={{ maxLength: 40 }}
            onChange={(e) => setCustomName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustom()}
          />
          <TextField
            fullWidth
            margin="dense"
            label="Máximo (opcional)"
            value={customMax}
            inputProps={{ inputMode: "numeric" }}
            onChange={(e) => setCustomMax(e.target.value.replace(/\D/g, "").slice(0, 3))}
          />
          <Box sx={{ mt: 1, display: "flex", gap: 0.5, flexWrap: "wrap" }}>
            {["Cargas", "Munição", "Pontos de Sorte"].map((s) => (
              <Chip key={s} size="small" label={s} onClick={() => setCustomName(s)} />
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCustomOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={addCustom} disabled={!customName.trim()}>
            Criar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
