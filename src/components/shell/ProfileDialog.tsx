import * as React from "react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ImagePicker from "./ImagePicker";
import { updateProfile, syncProfile, createDiscordAccountCode, unlinkDiscordAccount } from "@local-db/profile";
import { toast } from "./toast";

/** Editar nome e foto da conta (aparecem nos grupos e nas rolagens do Discord). */
export default function ProfileDialog({
  open,
  onOpenChange,
  user,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  user: { displayName?: string; photoURL?: string | null } | null;
}) {
  const [name, setName] = React.useState("");
  const [picture, setPicture] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [discord, setDiscord] = React.useState<{ id: string; name?: string | null } | null>(null);
  const [code, setCode] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setCode(null);
    syncProfile()
      .then((p: any) => setDiscord(p?.discord || null))
      .catch(() => {});
  }, [open]);

  // Enquanto o código está na tela, confere se o vínculo já foi feito no Discord.
  React.useEffect(() => {
    if (!open || !code) return;
    const t = window.setInterval(() => {
      syncProfile()
        .then((p: any) => {
          if (p?.discord) {
            setDiscord(p.discord);
            setCode(null);
            toast.success("Discord vinculado!");
          }
        })
        .catch(() => {});
    }, 5000);
    return () => window.clearInterval(t);
  }, [open, code]);

  const command = code ? `/aniquimator conta codigo:${code}` : "";
  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copie:", command);
    }
  };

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
            <DialogDescription>Seu nome e foto aparecem para a mesa nos grupos e nas rolagens.</DialogDescription>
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
          <div className="space-y-2 rounded-xl border p-3">
            <p className="flex items-center gap-2 text-sm font-medium"><DiscordIcon className="size-5" /> Discord (DRolling)</p>
            {discord ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                  Vinculado a <span className="font-semibold">{discord.name || "sua conta"}</span>
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    unlinkDiscordAccount()
                      .then(() => {
                        setDiscord(null);
                        toast.success("Discord desvinculado");
                      })
                      .catch((err: Error) => toast.error(err.message))
                  }
                >
                  Desvincular
                </Button>
              </div>
            ) : code ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">Use este comando em qualquer canal com o DRolling (vale por 15 minutos):</p>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded-lg border bg-muted px-2.5 py-1.5 font-mono text-sm">{command}</code>
                  <Button type="button" variant="outline" size="sm" onClick={copyCommand}>
                    {copied ? "Copiado" : "Copiar"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Vincule sua conta do Discord para que as rolagens das suas fichas apareçam com o personagem, a cor e a imagem que você configurou no DRolling.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    createDiscordAccountCode()
                      .then((r: any) => setCode(r.code))
                      .catch((err: Error) => toast.error(err.message))
                  }
                >
                  <DiscordIcon /> Vincular Discord
                </Button>
              </div>
            )}
          </div>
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
