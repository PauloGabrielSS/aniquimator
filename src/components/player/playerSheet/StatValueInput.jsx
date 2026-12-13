import React, { useEffect, useState } from "react";
import { InputBase } from "@mui/material";

/**
 * Número editável no lugar (PV/PM/PI atuais, contadores). Aceita digitar o
 * valor ou uma conta simples como "-12" / "+5" (relativa ao valor atual).
 * Confirma ao sair do campo ou com Enter; Esc desfaz.
 */
export default function StatValueInput({ value, max, onCommit, ariaLabel, width = 56, sx }) {
  const [draft, setDraft] = useState(String(value ?? 0));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(String(value ?? 0));
  }, [value, editing]);

  const commit = () => {
    setEditing(false);
    const text = draft.trim().replace(",", ".");
    if (!text) return setDraft(String(value ?? 0));
    let next;
    if (/^[+-]\d+$/.test(text)) next = (Number(value) || 0) + Number(text);
    else if (/^\d+$/.test(text)) next = Number(text);
    else return setDraft(String(value ?? 0));
    const top = Number.isFinite(max) && max !== null ? max : 9999;
    next = Math.max(0, Math.min(top, Math.round(next)));
    setDraft(String(next));
    if (next !== value) onCommit(next);
  };

  return (
    <InputBase
      value={draft}
      onFocus={(e) => {
        setEditing(true);
        e.target.select();
      }}
      onChange={(e) => setDraft(e.target.value.replace(/[^\d+-]/g, "").slice(0, 6))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(String(value ?? 0));
          setEditing(false);
          e.currentTarget.blur();
        }
      }}
      inputProps={{
        inputMode: "numeric",
        "aria-label": ariaLabel,
        title: "Digite o valor, ou -10 / +5 para somar",
        style: { textAlign: "center", padding: "4px 2px" },
      }}
      sx={{
        width,
        fontWeight: 700,
        fontSize: "1.05rem",
        borderRadius: "8px",
        border: "1px solid",
        borderColor: "divider",
        backgroundColor: "background.paper",
        "&.Mui-focused": { borderColor: "primary.main" },
        ...sx,
      }}
    />
  );
}
