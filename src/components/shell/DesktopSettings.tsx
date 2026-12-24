import * as React from "react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { AppWindow, Bell, Cpu, Copy, FlaskConical, FolderOpen, HardDriveDownload, Keyboard, MonitorUp, PanelBottom, PictureInPicture2, Power, RefreshCw, Video, Zap } from "lucide-react";
import { toast } from "@/components/shell/toast";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { BETA_DOWNLOAD, BETA_PAGE, desktop } from "@/lib/desktop";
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

const KEY_LABEL = (k: string) => k.replace("CommandOrControl", "Ctrl").replace(/\+/g, " + ");
const Heading = ({ children }: { children: React.ReactNode }) => <p className="m-0 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</p>;

/** Opções da versão 1.0.6: bandeja, abrir com o Windows, atalho, backup, OBS e beta. */
function WindowsOptions({ s, set, setState }: { s: NonNullable<ReturnType<typeof useDesktopState>[0]>; set: (patch: any) => void; setState: (n: any) => void }) {
  const keys = s.shortcut?.keys || [];
  const last = s.backup?.last ? new Date(s.backup.last).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "";
  return (
    <>
      <Heading>Windows</Heading>
      {s.titleBar && (() => {
        const want = s.settings.frame || "integrated";
        return (
          <div className="flex flex-col gap-2 rounded-xl border p-3">
            <span className="flex items-start gap-3">
              <AppWindow className="mt-0.5 size-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">Barra de título</span>
                <span className="block text-xs text-muted-foreground">Integrada: os botões da janela ficam no topo do site, na cor do tema, e o topo arrasta a janela. Do Windows: a barra cinza de sempre.</span>
              </span>
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Barra de título">
              {([["integrated", "Integrada"], ["native", "Do Windows"]] as const).map(([k, label]) => (
                <button key={k} type="button" aria-pressed={want === k} onClick={() => set({ frame: k })} className={"min-h-8 rounded-md px-2 text-xs font-medium " + (want === k ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                  {label}
                </button>
              ))}
            </div>
            {want !== s.titleBar.now && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground" role="status">
                <span className="flex-1">Vale quando o app abrir de novo.</span>
                <Button size="sm" variant="outline" onClick={() => desktop?.relaunch?.()}><RefreshCw /> Reiniciar agora</Button>
              </div>
            )}
          </div>
        );
      })()}
      <Row icon={<PanelBottom className="mt-0.5 size-5" />} title="Fechar deixa o app perto do relógio" hint="O X esconde a janela e os avisos continuam chegando. Clique no ícone para voltar; para sair, botão direito no ícone e Sair." checked={!!s.settings.tray} onChange={(v) => set({ tray: v })} />
      <Row icon={<Power className="mt-0.5 size-5" />} title="Abrir junto com o Windows" hint={s.settings.tray ? "Abre escondido, já perto do relógio." : "Abre minimizado. Ligue a opção acima para abrir escondido."} checked={!!s.startup} onChange={(v) => desktop?.setStartup?.(v).then((n) => n && setState(n))} />
      <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
        <Keyboard className="size-5 shrink-0" />
        <span className="min-w-40 flex-1">
          <span className="block text-sm font-semibold">Atalho para os dados rápidos</span>
          <span className="block text-xs text-muted-foreground">
            Funciona mesmo com outro programa na frente: abre a mini-janela na aba Dados.
            {s.settings.rollKey && s.shortcut && !s.shortcut.ok && <b className="block text-destructive">Outro programa já usa este atalho. Escolha outro.</b>}
          </span>
        </span>
        <select aria-label="Atalho para os dados rápidos" value={s.settings.rollKey || ""} onChange={(e) => set({ rollKey: e.target.value })} className="h-8 rounded-lg border bg-background px-2 text-sm">
          <option value="">Desligado</option>
          {keys.map((k) => <option key={k} value={k}>{KEY_LABEL(k)}</option>)}
        </select>
      </div>

      <Heading>Arquivos</Heading>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
        <HardDriveDownload className="size-5 shrink-0" />
        <span className="min-w-40 flex-1">
          <span className="block text-sm font-semibold">Backup numa pasta do computador</span>
          <span className="block break-all text-xs text-muted-foreground">
            {s.backup?.dir ? <>Uma vez por dia, em <b>{s.backup.dir}</b>. Guarda os 14 mais novos.{last && ` Último: ${last}.`}</> : "Desligado. Uma cópia de todas as suas fichas por dia, numa pasta que você escolhe."}
          </span>
        </span>
        <span className="flex gap-1.5">
          <Button size="sm" variant="outline" onClick={() => desktop?.pickBackupDir?.().then((n) => n && setState(n))}>{s.backup?.dir ? "Trocar pasta" : "Escolher pasta"}</Button>
          {s.backup?.dir && (
            <>
              <Button size="icon-sm" variant="ghost" aria-label="Abrir a pasta" title="Abrir a pasta" onClick={() => desktop?.openBackupDir?.()}><FolderOpen /></Button>
              <Button size="sm" variant="ghost" onClick={() => desktop?.backupOff?.().then((n) => n && setState(n))}>Desligar</Button>
            </>
          )}
        </span>
      </div>
      <p className="m-0 px-1 text-xs text-muted-foreground">Fichas e NPCs exportados pelo app saem como <b>.aniq</b>: dois cliques no arquivo abrem o app e importam. Também dá para arrastar um .aniq ou .json para a janela.</p>

      <Heading>Transmissão e outras janelas</Heading>
      <Row icon={<Video className="mt-0.5 size-5" />} title="Fonte para o OBS" hint="Suas últimas rolagens e o combate aberto, num endereço deste computador para a fonte de navegador do OBS (fundo transparente)." checked={!!s.settings.obs} onChange={(v) => set({ obs: v })} />
      {s.settings.obs && s.obs && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted p-3 text-xs">
          {s.obs.error ? (
            <b className="text-destructive">A porta 47474 está ocupada por outro programa. Feche-o e ligue de novo.</b>
          ) : (
            <>
              <code className="min-w-0 flex-1 break-all">{s.obs.url}</code>
              <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(s.obs!.url).then(() => toast.success("Endereço copiado"))}><Copy /> Copiar</Button>
              <span className="w-full text-muted-foreground">Só rolagens: {s.obs.url}?so=dados · só combate: {s.obs.url}?so=combate</span>
            </>
          )}
        </div>
      )}
      <p className="m-0 flex gap-2 px-1 text-xs text-muted-foreground"><MonitorUp className="size-4 shrink-0" />Botão direito num link ou na tela: “Abrir em outra janela”. Quem mestra tem “Tela da mesa” na página da mesa e no combate aberto{(s.displays || 1) > 1 ? ", que vai em tela cheia para o outro monitor" : ""}.</p>

      <Heading>Atualizações</Heading>
      <Row icon={<FlaskConical className="mt-0.5 size-5" />} title="Receber versões de teste (beta)" hint="Chegam antes das outras e podem ter problemas. Desligar não volta para a versão anterior: você fica nesta até sair uma versão normal mais nova." checked={!!s.settings.beta} onChange={(v) => set({ beta: v })} />
    </>
  );
}

/** Configurações que só existem no app de computador (também dentro de Configurações, na seção Aplicativo). */
export function DesktopSettingsBody() {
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
      <>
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
            {desktop?.takeFile && <WindowsOptions s={s} set={set} setState={setState} />}
            {s.engine !== "tauri" && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed p-3">
                <Cpu className="size-5 shrink-0" />
                <span className="min-w-40 flex-1">
                  <span className="block text-sm font-semibold">Experimentar a versão nova do app (beta)</span>
                  <span className="block text-xs text-muted-foreground">
                    Refeita em Rust, com o navegador que já vem no Windows: o instalador tem cerca de 2 MB, contra 113 MB deste. Instala ao lado deste, com a mesma conta. Ainda não tem bandeja, atalho, backup em pasta e fonte do OBS. Se gostar, desinstale este nas configurações do Windows (Aplicativos); suas fichas continuam na conta.{" "}
                    <a href={BETA_PAGE} target="_blank" rel="noreferrer" className="underline underline-offset-2">Ver no GitHub</a>
                  </span>
                </span>
                <Button size="sm" variant="outline" asChild><a href={BETA_DOWNLOAD} target="_blank" rel="noreferrer">Baixar o beta</a></Button>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
              <span className="min-w-40 flex-1" role="status">
                <span className="block text-sm font-semibold">Versão {s.version}{s.engine === "tauri" ? " · beta" : ""}</span>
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
      </>
  );
}

export default function DesktopSettings({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configurações do aplicativo</DialogTitle>
          <DialogDescription>Valem só neste computador.</DialogDescription>
        </DialogHeader>
        <DesktopSettingsBody />
      </DialogContent>
    </Dialog>
  );
}
