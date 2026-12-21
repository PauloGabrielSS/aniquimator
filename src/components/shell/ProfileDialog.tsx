import * as React from "react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { Check, LoaderCircle } from "lucide-react";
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
  const [until, setUntil] = React.useState(0); // quando o código vence (ms)
  const [left, setLeft] = React.useState(0); // segundos que faltam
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

  // Contagem regressiva do código (15 min).
  React.useEffect(() => {
    if (!code) return;
    const tick = () => setLeft(Math.max(0, Math.round((until - Date.now()) / 1000)));
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [code, until]);
  const newCode = () =>
    createDiscordAccountCode()
      .then((r: any) => {
        setCode(r.code);
        setUntil(Date.now() + (Number(r.expiresIn) || 900) * 1000);
      })
      .catch((err: Error) => toast.error(err.message));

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
              <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
                <Step n={1} title="Abra o Discord">
                  Num servidor onde o bot <b>DRolling</b> está (o da sua mesa, por exemplo). Se ele não estiver lá, peça ao mestre ou ao dono do servidor para adicioná-lo.
                </Step>
                <Step n={2} title="Mande este comando">
                  <span className="block">Em qualquer canal em que o DRolling responda. O código é só seu: não mande para outras pessoas.</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-2">
                    <code className="rounded-lg border bg-muted px-2.5 py-1.5 font-mono text-[13px]">{command}</code>
                    <Button type="button" variant="outline" size="sm" onClick={copyCommand}>
                      {copied ? <><Check /> Copiado</> : "Copiar"}
                    </Button>
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {left > 0 ? <>Vale por mais {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}.</> : <>Este código venceu. <button type="button" className="font-semibold text-primary underline-offset-2 hover:underline" onClick={newCode}>Gerar outro</button></>}
                  </span>
                </Step>
                <Step n={3} title="Pronto">
                  <span className="flex items-center gap-1.5 text-muted-foreground"><LoaderCircle className="size-3.5 animate-spin" /> Esperando o Discord… esta janela confirma sozinha.</span>
                  <span className="mt-1 block text-xs text-muted-foreground">Depois disso, as rolagens das suas fichas no canal da mesa saem com você marcado e com o seu personagem de rolagem do DRolling (nome, cor e imagem).</span>
                </Step>
                <li>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setCode(null)}>Vincular depois</Button>
                </li>
              </ol>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Vincule sua conta do Discord para que as rolagens das suas fichas apareçam com o personagem, a cor e a imagem que você configurou no DRolling.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={newCode}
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

/** Um passo numerado do guia de vínculo com o Discord. */
function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">{n}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-xs leading-relaxed text-muted-foreground">{children}</span>
      </span>
    </li>
  );
}
