import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

/** Criar ou renomear uma categoria de feitiços. `check(nome)` devolve o erro ou "". */
export default function CategoryDialog({ open, onOpenChange, value = "", check, onSave }) {
  const [name, setName] = useState(value);
  const [error, setError] = useState("");
  useEffect(() => {
    if (open) {
      setName(value);
      setError("");
    }
  }, [open, value]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-sm">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const why = check(name);
            if (why) return setError(why);
            onSave(name.trim());
            onOpenChange(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>{value ? "Renomear categoria" : "Nova categoria de feitiços"}</DialogTitle>
            <DialogDescription>
              {value ? "Os feitiços dela continuam os mesmos." : "Um grupo seu, que não depende de classe. Depois é só criar os feitiços dentro dele."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Input
              value={name}
              maxLength={60}
              aria-label="Nome da categoria"
              aria-invalid={!!error}
              placeholder="Ex.: Magia proibida"
              autoFocus
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
            />
            {error && <p role="alert" className="m-0 text-xs text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="submit">{value ? "Salvar" : "Criar categoria"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
