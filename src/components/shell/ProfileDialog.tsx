import * as React from "react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ImagePicker from "./ImagePicker";
import { updateProfile } from "@local-db/profile";
import { toast } from "./toast";

/** Editar nome e foto da conta (aparecem nos grupos e nas rolagens do Discord). */
export default function ProfileDialog({
  open,
  onOpenChange,
  user,
  onOpenAccounts,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onOpenAccounts?: () => void;
  user: { displayName?: string; photoURL?: string | null } | null;
}) {
  const [name, setName] = React.useState("");
  const [picture, setPicture] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => {
    if (open) {
      setName(user?.displayName || "");
      setPicture(user?.photoURL || "");
    }
  }, [open, user?.displayName, user?.photoURL]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name: name.trim() || null, picture: picture || null });
      toast.success("Perfil atualizado");
      onOpenChange(false);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-md">
        <form onSubmit={save} className="space-y-5">
          <DialogHeader>
            <DialogTitle>Meu perfil</DialogTitle>
            <DialogDescription>Seu nome e foto aparecem nas suas mesas e nas rolagens.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="profile-name">Nome</Label>
            <Input id="profile-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Como a mesa te chama" />
            <p className="text-xs text-muted-foreground">Vazio volta ao nome da sua conta.</p>
          </div>
          <div className="space-y-2">
            <Label>Foto de perfil</Label>
            <ImagePicker preset="avatar" compact value={picture} onChange={(v: string) => setPicture(v || "")} />
          </div>
          {onOpenAccounts && (
            <button type="button" onClick={onOpenAccounts} className="flex w-full items-center gap-2 rounded-xl border p-3 text-left text-sm hover:bg-muted">
              <DiscordIcon className="size-5" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Discord e DRolling</span>
                <span className="block text-xs text-muted-foreground">Vincular, escolher o personagem de rolagem e o que aparece: em Contas conectadas.</span>
              </span>
            </button>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <LoaderCircle className="animate-spin" />} Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

