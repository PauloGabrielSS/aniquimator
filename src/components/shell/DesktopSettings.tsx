import * as React from "react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { Bell, PictureInPicture2, RefreshCw, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { desktop } from "@/lib/desktop";
import { useDesktopState } from "@/lib/useDesktopState";

const DISCORD: Record<string, string> = {
  off: "Desligado. Nada é enviado ao Discord.",
  unconfigured: "Ainda não disponível: falta configurar o Aniquimator no Discord.",
  waiting: "Procurando o Discord neste computador. Deixe o aplicativo dele aberto.",
  refused: "O Discord recusou a conexão. O app tenta de novo sozinho.",
  connected: "Conectado. Seus amigos veem o Aniquimator no seu perfil.",
};

function Row({ icon, title, hint, checked, disabled, onChange }: { icon?: React.ReactNode; title: string; hint: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-3 rounded-xl border p-3">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <Switch className="mt-0.5" checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={title} />
    </label>
  );
}

/** Configurações que só existem no app de computador. */
export default function DesktopSettings({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [s, setState] = useDesktopState();
  const set = (patch: Partial<NonNullable<typeof s>["settings"]>) => desktop?.setSettings(patch).then((n) => n && setState(n));
  const u = s?.update;
  const updateText =
    u?.status === "ready" ? `A versão ${u.version} está pronta e entra quando você fechar o app.`
    : u?.status === "downloading" ? `Baixando a versão ${u.version}: ${u.percent}%`
    : u?.status === "checking" ? "Procurando atualização…"
    : u?.status === "latest" ? "Você está com a versão mais nova."
    : u?.status === "error" ? "Não deu para procurar atualização agora. O app tenta de novo mais tarde."
    : "O app procura atualização sozinho ao abrir.";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configurações do aplicativo</DialogTitle>
          <DialogDescription>Valem só neste computador.</DialogDescription>
        </DialogHeader>
        {s && (
          <div className="space-y-2">
            <Row icon={<DiscordIcon className="mt-0.5 size-5" />} title="Mostrar no Discord" hint={DISCORD[s.discord] || DISCORD.waiting} checked={s.settings.discord} onChange={(v) => set({ discord: v })} />
            <Row title="Mostrar o nome e a foto do personagem" hint="Ex.: “Na ficha de Kaito”, com o retrato dele. NPCs nunca aparecem." checked={s.settings.discordName} disabled={!s.settings.discord} onChange={(v) => set({ discordName: v })} />
            {desktop?.notify ? (
              <>
                <Row title="Botão para pedir entrada na mesa" hint="Quando você mestra uma mesa com senha ou com a sua autorização, o seu perfil no Discord ganha um botão para pedir para entrar. A senha ou a sua aprovação continuam valendo." checked={!!s.settings.discordInvite} disabled={!s.settings.discord} onChange={(v) => set({ discordInvite: v })} />
                <Row icon={<Bell className="mt-0.5 size-5" />} title="Notificações do Windows" hint="Sua vez no combate, mensagens, testes pedidos e outros avisos da mesa, quando o app está atrás de outras janelas ou minimizado." checked={s.settings.notify !== false} onChange={(v) => set({ notify: v })} />
                <Row icon={<Zap className="mt-0.5 size-5" />} title="Piscar o ícone na barra de tarefas" hint="Na sua vez, quando o mestre pede um teste ou manda algo para você aceitar." checked={s.settings.flash !== false} onChange={(v) => set({ flash: v })} />
                <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
                  <PictureInPicture2 className="size-5 shrink-0" />
                  <span className="min-w-40 flex-1">
                    <span className="block text-sm font-semibold">Mini-janela</span>
                    <span className="block text-xs text-muted-foreground">PV, PM, PI, condições e a ordem do combate numa janela pequena que fica por cima das outras.</span>
                  </span>
                  <Button size="sm" variant="outline" onClick={() => desktop?.openMini?.()}>Abrir</Button>
                </div>
              </>
            ) : (
              <p className="m-0 rounded-xl border border-dashed p-3 text-xs text-muted-foreground">Notificações do Windows, ícone piscando e mini-janela chegam com a próxima versão do app.</p>
            )}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
              <span className="min-w-40 flex-1" role="status">
                <span className="block text-sm font-semibold">Versão {s.version}</span>
                <span className="block text-xs text-muted-foreground">{updateText}</span>
              </span>
              {u?.status === "ready" ? (
                <Button size="sm" onClick={() => desktop?.installUpdate()}>Reiniciar agora</Button>
              ) : (
                <Button size="sm" variant="outline" disabled={["checking", "downloading", "dev"].includes(u?.status || "")} onClick={() => desktop?.checkUpdate()}><RefreshCw /> Procurar</Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
