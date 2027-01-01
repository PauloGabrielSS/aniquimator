import * as React from "react";
import { useSheetVisual } from "@/lib/sheetVisual";
import { hasOsNotice } from "@/lib/desktopNotify";
import { useDesktopState } from "@/lib/useDesktopState";
import { Bell, Accessibility, FileText, MonitorCog, Palette } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { desktop } from "@/lib/desktop";
import { TEXT_SIZES, setTextSize, useTextSize } from "@/lib/textSize";
import { AppearanceContent, MotionPicker, ReadingFont, ResourceColors, SoundSwitch } from "./ThemePanel";
import { CLOUD } from "@local-db/config";
import { setAlertsOn, setSystemNotifyOn, systemNotifyBlocked, useAlertsOn, useSystemNotifyOn } from "./alertStore";
import { DesktopSettingsBody } from "./DesktopSettings";
import { toast } from "./toast";
import { setA11y, useA11y, type A11yKey } from "@/lib/a11y";
import { ShortcutsDialog } from "./Shortcuts";
// @ts-ignore módulo em JS
import { guideWanted, rememberGuide } from "@/libs/creationGuide";

const TABS = [
  { id: "look", label: "Aparência", hint: "Claro ou escuro, tema e cor", icon: Palette },
  { id: "notify", label: "Avisos e sons", hint: "Cartões, notificações e efeitos sonoros", icon: Bell },
  { id: "access", label: "Acessibilidade", hint: "Idioma, texto, movimento e teclado", icon: Accessibility },
  { id: "sheet", label: "Ficha", hint: "Como as fichas abrem", icon: FileText },
  { id: "app", label: "Aplicativo", hint: "Discord, Windows, backup e OBS", icon: MonitorCog },
] as const;
type Tab = (typeof TABS)[number]["id"];
const TAB_KEY = "aniq.settingsTab";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="m-0 text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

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
  const tabs = TABS.filter((t) => t.id !== "app" || desktop);
  const [tab, setTabState] = React.useState<Tab>(() => {
    try {
      const v = localStorage.getItem(TAB_KEY);
      return (tabs.find((t) => t.id === v)?.id as Tab) || "look";
    } catch {
      return "look";
    }
  });
  const setTab = (t: Tab) => {
    setTabState(t);
    try {
      localStorage.setItem(TAB_KEY, t);
    } catch {
      /* só nesta visita */
    }
  };
  const body = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    body.current?.scrollTo({ top: 0 }); // o Chrome novo devolve uma promessa aqui: não pode virar a limpeza do efeito
  }, [tab]);
  const current = tabs.find((t) => t.id === tab) || tabs[0];
  // Setas mudam de seção, como numa lista de abas.
  const onNavKey = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (!(e.key in keys) && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.id === current.id);
    const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + keys[e.key] + tabs.length) % tabs.length;
    setTab(tabs[next].id);
    (e.currentTarget.querySelectorAll("[role=tab]")[next] as HTMLElement | undefined)?.focus();
  };
  const popups = useAlertsOn();
  const system = useSystemNotifyOn();
  const [desk, setDesk] = useDesktopState();
  const textSize = useTextSize();
  const [compact, setCompact] = useLocalFlag("aniq.compactSheet", "1", false);
  const [sheetLayout, setSheetLayoutPref] = useSheetVisual();
  const [guide, setGuide] = React.useState<boolean>(guideWanted);
  const [keysOpen, setKeysOpen] = React.useState(false);
  const shortcuts = useA11y("shortcuts");
  return (
    <>
      <ShortcutsDialog open={keysOpen} onOpenChange={setKeysOpen} />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="tw flex h-[min(88dvh,720px)] max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
          <DialogHeader className="px-5 pb-3 pt-5 text-left">
            <DialogTitle>Configurações</DialogTitle>
            <DialogDescription>{CLOUD ? "Ficam salvas na sua conta e valem em todos os seus aparelhos." : "Valem para este aparelho."}</DialogDescription>
          </DialogHeader>
          <div className="grid min-h-0 flex-1 grid-rows-[auto_1fr] sm:grid-cols-[13.5rem_1fr] sm:grid-rows-1">
            {/* Celular: grade de botões, sem rolar de lado. Tela larga: lista na lateral. */}
            <nav
              role="tablist"
              aria-label="Seções"
              aria-orientation="vertical"
              onKeyDown={onNavKey}
              className="aq-scroll-fade grid grid-cols-3 gap-1 bg-muted/40 p-2 sm:flex sm:flex-col sm:gap-0.5 sm:overflow-y-auto sm:p-3"
            >
              {tabs.map((t) => {
                const on = current.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    id={`set-tab-${t.id}`}
                    aria-selected={on}
                    aria-controls="set-panel"
                    tabIndex={on ? 0 : -1}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "group flex min-h-11 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring max-sm:flex-col max-sm:justify-center max-sm:gap-1 max-sm:text-center",
                      on ? "bg-background text-foreground shadow-sm ring-1 ring-border" : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                    )}
                  >
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-md transition-colors max-sm:size-6", on ? "bg-primary text-primary-foreground" : "bg-muted group-hover:bg-muted-foreground/10")}>
                      <t.icon className="size-4 max-sm:size-3.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium leading-tight max-sm:text-[0.6875rem]">{t.label}</span>
                      <span className="hidden truncate text-[0.6875rem] leading-tight text-muted-foreground sm:block">{t.hint}</span>
                    </span>
                  </button>
                );
              })}
            </nav>
            <div ref={body} id="set-panel" role="tabpanel" aria-labelledby={`set-tab-${current.id}`} className="aq-scroll-fade min-h-0 overflow-y-auto overscroll-contain px-5 pb-6 pt-4">
              <h2 className="m-0 mb-4 hidden text-lg font-semibold tracking-tight sm:block">{current.label}</h2>
              {(() => {
                const tab = current.id;
                return (
                  <>

          {tab === "look" && (
            <div>
              <AppearanceContent />
            </div>
          )}
          {tab === "notify" && (
            <div className="flex flex-col gap-5">
              <Group title="Avisos">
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
              </Group>
              <Group title="Sons">
                <SoundSwitch />
              </Group>
            </div>
          )}

          {tab === "access" && (
            <div className="flex flex-col gap-5">
              <Group title="Idioma e leitura">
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
              <ReadingFont />
              <ResourceColors />
              </Group>
              <Group title="Movimento">
              <MotionPicker />
              <A11ySwitch k="still" title="Parar efeitos que se mexem" hint="Sem nada em laço: brilho do arcano, balão de emoção, coração e mana em crise, bordas que correm e a abertura do site. Abrir janelas e rolar dados continuam." />
              <A11ySwitch k="noflash" title="Sem flashes" hint="Clarões dos feitiços, tremidas de dano, letreiro de crítico e piscadas da crise viram um destaque parado." />
              </Group>
              <Group title="Controles">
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
              </Group>
            </div>
          )}

          {tab === "sheet" && (
            <div className="flex flex-col gap-2">
              <Row title="Visual da ficha" hint="Moderno é o visual novo, em modo experimental: Principal, Habilidades e Feitiços, Equipamentos, Informações e Notas, com um cadeado para editar. Dá para voltar a qualquer hora.">
                <div role="radiogroup" aria-label="Visual da ficha" className="inline-flex shrink-0 rounded-lg border bg-muted/40 p-0.5">
                  {([["classic", "Clássico"], ["tabs", "Moderno"]] as const).map(([v, label]) => (
                    <button key={v} type="button" role="radio" aria-checked={sheetLayout === v} onClick={() => setSheetLayoutPref(v)}
                      className={cn("min-h-8 rounded-md px-3 text-sm font-medium", sheetLayout === v ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                      {label}
                    </button>
                  ))}
                </div>
              </Row>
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
            </div>
          )}

          {tab === "app" && desktop && (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-xs text-muted-foreground">Valem só neste computador.</p>
              <DesktopSettingsBody />
            </div>
          )}
                  </>
                );
              })()}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
