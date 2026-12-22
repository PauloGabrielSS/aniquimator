import * as React from "react";
import { hasOsNotice } from "@/lib/desktopNotify";
import { useDesktopState } from "@/lib/useDesktopState";
import { Bell, Accessibility, FileText, MonitorCog, Palette } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { desktop } from "@/lib/desktop";
import { TEXT_SIZES, setTextSize, useTextSize } from "@/lib/textSize";
import { AppearanceContent, MotionPicker, SoundSwitch } from "./ThemePanel";
import { CLOUD } from "@local-db/config";
import { setAlertsOn, setSystemNotifyOn, systemNotifyBlocked, useAlertsOn, useSystemNotifyOn } from "./alertStore";
import DesktopSettings from "./DesktopSettings";
import { toast } from "./toast";
import { setA11y, useA11y, type A11yKey } from "@/lib/a11y";
import { ShortcutsDialog } from "./Shortcuts";
// @ts-ignore módulo em JS
import { guideWanted, rememberGuide } from "@/libs/creationGuide";

const TABS = [
  { id: "look", label: "Aparência", icon: Palette },
  { id: "notify", label: "Notificações e sons", icon: Bell },
  { id: "access", label: "Idioma e acessibilidade", icon: Accessibility },
  { id: "sheet", label: "Preferências da ficha", icon: FileText },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Preferência guardada neste aparelho, com leitura e escrita seguras. */
function useLocalFlag(key: string, on: string, fallback: boolean) {
  const [v, setV] = React.useState(() => {
    try {
      const s = localStorage.getItem(key);
      return s == null ? fallback : s === on;
    } catch {
      return fallback;
    }
  });
  const set = (next: boolean) => {
    setV(next);
    try {
      localStorage.setItem(key, next ? on : on === "1" ? "0" : "off");
    } catch {
      /* vale só até fechar a página */
    }
  };
  return [v, set] as const;
}

function Row({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border p-3">
      <span className="min-w-0">
        <span className="block text-sm font-medium">{title}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function A11ySwitch({ k, title, hint, disabled }: { k: A11yKey; title: string; hint?: React.ReactNode; disabled?: boolean }) {
  const on = useA11y(k);
  return (
    <Row title={title} hint={hint}>
      <Switch checked={on} disabled={disabled} onCheckedChange={(v) => setA11y(k, v)} aria-label={title} />
    </Row>
  );
}

/** Configurações deste aparelho: avisos e sons, idioma e acessibilidade, e como as fichas abrem. */
export default function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [tab, setTab] = React.useState<Tab>("look");
  const popups = useAlertsOn();
  const system = useSystemNotifyOn();
  const [desk, setDesk] = useDesktopState();
  const textSize = useTextSize();
  const [compact, setCompact] = useLocalFlag("aniq.compactSheet", "1", false);
  const [guide, setGuide] = React.useState<boolean>(guideWanted);
  const [appOpen, setAppOpen] = React.useState(false);
  const [keysOpen, setKeysOpen] = React.useState(false);
  const shortcuts = useA11y("shortcuts");
  return (
    <>
      <ShortcutsDialog open={keysOpen} onOpenChange={setKeysOpen} />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="tw max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Configurações</DialogTitle>
            <DialogDescription>{CLOUD ? "Ficam salvas na sua conta e valem em todos os seus aparelhos." : "Valem para este aparelho."}</DialogDescription>
          </DialogHeader>
          <div className="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1" role="tablist" aria-label="Seções">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn("flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium", tab === t.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                <t.icon className="size-3.5" /> {t.label}
              </button>
            ))}
          </div>

          {tab === "look" && (
            <div role="tabpanel">
              <AppearanceContent />
            </div>
          )}
          {tab === "notify" && (
            <div className="flex flex-col gap-2" role="tabpanel">
              <Row title="Avisos na tela" hint="Mensagens novas, ofertas, combate e outros avisos da mesa aparecem num cartão no canto.">
                <Switch checked={popups} onCheckedChange={setAlertsOn} aria-label="Avisos na tela" />
              </Row>
              {hasOsNotice ? (
                <Row title="Notificações do Windows" hint="Com o app atrás de outras janelas ou minimizado, os avisos chegam como notificação do Windows. Mais opções em Configurações do aplicativo.">
                  <Switch checked={desk?.settings.notify !== false} disabled={!popups || !desk} onCheckedChange={(v) => desktop?.setSettings({ notify: v }).then((n) => n && setDesk(n))} aria-label="Notificações do Windows" />
                </Row>
              ) : (
              <Row
                title="Notificações do sistema"
                hint={systemNotifyBlocked() ? "O navegador bloqueou as notificações deste site. Libere nas configurações dele e volte aqui." : "Com o site em segundo plano, os mesmos avisos chegam como notificação do computador ou do celular."}
              >
                <Switch
                  checked={system}
                  disabled={!popups}
                  onCheckedChange={(v) => setSystemNotifyOn(v).then((ok) => v && !ok && toast.error("O navegador não deixou mostrar notificações."))}
                  aria-label="Notificações do sistema"
                />
              </Row>
              )}
              <A11ySwitch k="stickyAlerts" title="Avisos ficam na tela" hint="Os avisos e mensagens curtas só saem quando você fecha (no ×), em vez de sumirem sozinhos." />
              <SoundSwitch />
            </div>
          )}

          {tab === "access" && (
            <div className="flex flex-col gap-2" role="tabpanel">
              <div className="rounded-lg border p-3">
                <p className="m-0 text-sm font-medium">Idioma</p>
                <p className="m-0 mt-0.5 text-xs text-muted-foreground">Português (Brasil). Os nomes das regras seguem a edição brasileira do Fabula Ultima.</p>
              </div>
              <div className="space-y-2 rounded-lg border p-3">
                <p className="m-0 text-sm font-medium">Tamanho do texto</p>
                <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Tamanho do texto">
                  {TEXT_SIZES.map((s) => (
                    <button key={s.id} type="button" aria-pressed={textSize === s.id} onClick={() => setTextSize(s.id)} className={cn("min-h-8 rounded-md px-1 text-xs font-medium", textSize === s.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                      {s.label}
                    </button>
                  ))}
                </div>
                <p className="m-0 text-xs text-muted-foreground">Aumenta letras, botões e espaços juntos. O zoom do navegador (Ctrl e + ou −) também funciona.</p>
              </div>
              <MotionPicker />
              <A11ySwitch k="still" title="Parar efeitos que se mexem" hint="Sem nada em laço: brilho do arcano, balão de emoção, coração e mana em crise, bordas que correm e a abertura do site. Abrir janelas e rolar dados continuam." />
              <A11ySwitch k="noflash" title="Sem flashes" hint="Clarões dos feitiços, tremidas de dano, letreiro de crítico e piscadas da crise viram um destaque parado." />
              <A11ySwitch k="confirm" title="Confirmar antes de ações importantes" hint="Pergunta antes de gastar PM ou PI num feitiço, gastar Pontos de Fabula e encerrar, pular ou avançar o turno no combate." />
              <A11ySwitch k="focus" title="Contorno de foco forte" hint="Ao navegar com Tab, o botão ou campo escolhido ganha uma borda grossa e bem visível." />
              <div className="rounded-lg border p-3">
                <label className="flex cursor-pointer items-start justify-between gap-4">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">Atalhos de teclado</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">Teclas para as abas da ficha, rolar e passar o turno. Aperte ? em qualquer tela para ver a lista.</span>
                  </span>
                  <Switch checked={shortcuts} onCheckedChange={(v) => setA11y("shortcuts", v)} aria-label="Atalhos de teclado" />
                </label>
                <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setKeysOpen(true)}>Ver os atalhos</Button>
              </div>
            </div>
          )}

          {tab === "sheet" && (
            <div className="flex flex-col gap-2" role="tabpanel">
              <Row title="Abrir as fichas compactas" hint="A ficha começa na versão resumida. O botão no alto de cada ficha continua trocando.">
                <Switch checked={compact} onCheckedChange={setCompact} aria-label="Abrir as fichas compactas" />
              </Row>
              <Row title="Guia de criação nas fichas novas" hint="O passo a passo aparece no alto de cada personagem criado. Dá para desligar em cada ficha, em Informações.">
                <Switch
                  checked={guide}
                  onCheckedChange={(v) => {
                    setGuide(v);
                    rememberGuide(v);
                  }}
                  aria-label="Guia de criação nas fichas novas"
                />
              </Row>
              {desktop && (
                <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">Aplicativo do Windows</span>
                    <span className="block text-xs text-muted-foreground">Discord, avisos do Windows, mini-janela, backup, OBS e atualizações.</span>
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={() => setAppOpen(true)}>
                    <MonitorCog /> Abrir
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      {desktop && <DesktopSettings open={appOpen} onOpenChange={setAppOpen} />}
    </>
  );
}
