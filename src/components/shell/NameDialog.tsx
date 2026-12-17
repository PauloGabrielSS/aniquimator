import * as React from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

/** Trocar o nome de quem usa sem conta. */
export default function NameDialog({ open, onOpenChange, value, onSave }: { open: boolean; onOpenChange: (v: boolean) => void; value: string; onSave: (name: string) => void }) {
  const [name, setName] = React.useState(value);
  React.useEffect(() => {
    if (open) setName(value);
  }, [open, value]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-sm">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave(name);
            onOpenChange(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>Seu nome</DialogTitle>
            <DialogDescription>Aparece nas rolagens de dados.</DialogDescription>
          </DialogHeader>
          <Input value={name} maxLength={50} aria-label="Seu nome" autoFocus onChange={(e) => setName(e.target.value)} />
          <DialogFooter>
            <Button type="submit">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
