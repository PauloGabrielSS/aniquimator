import * as React from "react";
import { appCopy } from "@/components/shell/appDialog";
import { Check, LoaderCircle, RefreshCw, Unplug } from "lucide-react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { createDiscordAccountCode, syncProfile, unlinkDiscordAccount, updateDiscordPrefs } from "@local-db/profile";
import { toast } from "./toast";

interface Prefs {
  connected: boolean;
  character: string | null;
  picture: boolean;
  mention: boolean;
  dice: boolean;
  text: boolean;
}
interface DrChar {
  id: string;
  name: string;
  color?: string | null;
  image?: string | null;
}

const SHOW: { key: keyof Prefs; label: string; hint: string }[] = [
  { key: "picture", label: "Foto e nome do personagem", hint: "A rolagem sai com o personagem do DRolling (ou o da ficha). Desligado, sai só com o seu nome." },
  { key: "mention", label: "Marcar você (@)", hint: "O Discord avisa você em cada rolagem." },
  { key: "dice", label: "Detalhe dos dados", hint: "Cada dado rolado, não só o total." },
  { key: "text", label: "Texto da ação", hint: "O efeito do feitiço, do ataque ou do teste." },
];

/** Contas ligadas ao Aniquimator. Por enquanto, o Discord (com o bot DRolling). */
export default function ConnectedAccountsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [profile, setProfile] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);
  const refresh = React.useCallback(() => {
    setLoading(true);
    return syncProfile()
      .then((p: any) => setProfile(p))
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);
  React.useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);

  const discord = profile?.discord as { id: string; name?: string | null } | null;
  const prefs: Prefs = profile?.discordPrefs || { connected: true, character: null, picture: true, mention: true, dice: true, text: true };
  const chars: DrChar[] = profile?.drolling || [];
  const save = (patch: Partial<Prefs>) => {
    const next = { ...prefs, ...patch };
    setProfile((p: any) => ({ ...p, discordPrefs: next }));
    updateDiscordPrefs(next).catch((e: Error) => {
      toast.error(e.message);
      refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Contas conectadas</DialogTitle>
          <DialogDescription>Serviços ligados à sua conta do Aniquimator.</DialogDescription>
        </DialogHeader>

        <section aria-label="Discord" className="space-y-3 rounded-xl border p-3">
          <div className="flex items-center gap-2">
            <DiscordIcon className="size-6" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Discord e DRolling</span>
              <span className="block text-xs text-muted-foreground">{discord ? <>Conta vinculada: <b className="text-foreground">{discord.name || "sua conta"}</b></> : "As rolagens das fichas no canal da mesa, com o seu personagem do DRolling."}</span>
            </span>
            {loading && <LoaderCircle className="size-4 animate-spin text-muted-foreground" />}
          </div>

          {!profile ? null : !discord ? (
            <DiscordLinkGuide onLinked={(p) => setProfile(p)} />
          ) : (
            <>
              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg bg-muted/50 p-3">
                <span className="min-w-0">
                  <span className="block text-sm font-medium">Conexão com o DRolling</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{prefs.connected ? "O DRolling sabe quem rola e usa o personagem escolhido abaixo." : "Pausada: as rolagens vão ao canal só com o nome da ficha, sem a sua conta nem o personagem do DRolling."}</span>
                </span>
                <Switch checked={prefs.connected} onCheckedChange={(v) => save({ connected: v })} aria-label="Conexão com o DRolling" />
              </label>

              <div className={cn("space-y-2", !prefs.connected && "pointer-events-none opacity-50")}>
                <div className="flex items-center justify-between gap-2">
                  <p className="m-0 text-sm font-medium">Personagem de rolagem</p>
                  <Button type="button" size="sm" variant="ghost" onClick={refresh} title="Buscar de novo a lista do DRolling"><RefreshCw /> Atualizar</Button>
                </div>
                <div className="grid gap-1.5 sm:grid-cols-2" role="radiogroup" aria-label="Personagem do DRolling">
                  <CharOption on={!prefs.character} onPick={() => save({ character: null })} name="O ativo no DRolling" hint="O que estiver selecionado no bot" />
                  {chars.map((c) => (
                    <CharOption key={c.id} on={prefs.character === c.id} onPick={() => save({ character: c.id })} name={c.name} image={c.image} color={c.color} />
                  ))}
                </div>
                {chars.length === 0 && (
                  <p className="m-0 text-xs text-muted-foreground">
                    Nenhum personagem do DRolling chegou ainda. Crie ou edite um personagem no bot (ou use <code className="rounded bg-muted px-1">/aniquimator personagens</code> no Discord) e toque em Atualizar.
                  </p>
                )}
              </div>

              <div className={cn("space-y-1.5", !prefs.connected && "opacity-60")}>
                <p className="m-0 text-sm font-medium">O que aparece no Discord</p>
                {SHOW.map((s) => (
                  <label key={s.key} className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border p-2.5">
                    <span className="min-w-0">
                      <span className="block text-xs font-medium">{s.label}</span>
                      <span className="block text-[0.6875rem] text-muted-foreground">{s.hint}</span>
                    </span>
                    <Switch checked={!!prefs[s.key]} onCheckedChange={(v) => save({ [s.key]: v } as Partial<Prefs>)} aria-label={s.label} />
                  </label>
                ))}
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() =>
                    unlinkDiscordAccount()
                      .then((p: any) => {
                        setProfile(p);
                        toast.success("Discord desvinculado");
                      })
                      .catch((err: Error) => toast.error(err.message))
                  }
                >
                  <Unplug /> Desvincular o Discord
                </Button>
              </div>
            </>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}

function CharOption({ on, onPick, name, hint, image, color }: { on: boolean; onPick: () => void; name: string; hint?: string; image?: string | null; color?: string | null }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onPick} className={cn("flex items-center gap-2.5 rounded-lg border p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:bg-muted")}>
      <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-xs font-bold" style={color ? { boxShadow: `0 0 0 2px ${color}` } : undefined}>
        {image ? <img src={image} alt="" className="size-full object-cover" loading="lazy" /> : (name || "?").slice(0, 2).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        {hint && <span className="block truncate text-[0.6875rem] text-muted-foreground">{hint}</span>}
      </span>
      {on && <Check className="size-4 shrink-0 text-primary" />}
    </button>
  );
}

/** Guia em três passos para vincular a conta do Discord (o código vale 15 min). */
export function DiscordLinkGuide({ onLinked }: { onLinked: (profile: any) => void }) {
  const [code, setCode] = React.useState<string | null>(null);
  const [until, setUntil] = React.useState(0);
  const [left, setLeft] = React.useState(0);
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!code) return;
    const tick = () => setLeft(Math.max(0, Math.round((until - Date.now()) / 1000)));
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [code, until]);
  // Enquanto o código está na tela, confere se o vínculo já foi feito no Discord.
  React.useEffect(() => {
    if (!code) return;
    const t = window.setInterval(() => {
      syncProfile()
        .then((p: any) => {
          if (p?.discord) {
            setCode(null);
            onLinked(p);
            toast.success("Discord vinculado!");
          }
        })
        .catch(() => {});
    }, 5000);
    return () => window.clearInterval(t);
  }, [code, onLinked]);
  const newCode = () =>
    createDiscordAccountCode()
      .then((r: any) => {
        setCode(r.code);
        setUntil(Date.now() + (Number(r.expiresIn) || 900) * 1000);
      })
      .catch((err: Error) => toast.error(err.message));
  const command = code ? `/aniquimator conta codigo:${code}` : "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      appCopy("Copie", command);
    }
  };
  if (!code)
    return (
      <div className="space-y-2">
        <p className="m-0 text-xs text-muted-foreground">Vincule a conta do Discord para o DRolling saber quem rola, usar o seu personagem de rolagem (nome, cor e imagem) e marcar você.</p>
        <Button type="button" variant="outline" size="sm" onClick={newCode}>
          <DiscordIcon /> Vincular Discord
        </Button>
      </div>
    );
  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
      <Step n={1} title="Abra o Discord">
        Num servidor onde o bot <b>DRolling</b> está (o da sua mesa, por exemplo). Se ele não estiver lá, peça ao mestre ou ao dono do servidor para adicioná-lo.
      </Step>
      <Step n={2} title="Mande este comando">
        <span className="block">Em qualquer canal em que o DRolling responda. O código é só seu: não mande para outras pessoas.</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-2">
          <code className="rounded-lg border bg-muted px-2.5 py-1.5 font-mono text-[0.8125rem]">{command}</code>
          <Button type="button" variant="outline" size="sm" onClick={copy}>
            {copied ? <><Check /> Copiado</> : "Copiar"}
          </Button>
        </span>
        <span className="mt-1 block text-xs text-muted-foreground">
          {left > 0 ? <>Vale por mais {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}.</> : <>Este código venceu. <button type="button" className="font-semibold text-primary underline-offset-2 hover:underline" onClick={newCode}>Gerar outro</button></>}
        </span>
      </Step>
      <Step n={3} title="Escolha o personagem">
        <span className="flex items-center gap-1.5"><LoaderCircle className="size-3.5 animate-spin" /> Esperando o Discord… esta janela confirma sozinha.</span>
        <span className="mt-1 block text-xs">Depois, aqui mesmo, escolha qual personagem do DRolling rola pelas suas fichas e o que aparece no Discord.</span>
      </Step>
      <li>
        <Button type="button" variant="ghost" size="sm" onClick={() => setCode(null)}>Vincular depois</Button>
      </li>
    </ol>
  );
}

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
