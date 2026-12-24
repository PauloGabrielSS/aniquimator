// App de computador (pasta desktop/): a ponte só existe dentro dele.

export interface DesktopState {
  version: string;
  settings: { discord: boolean; discordName: boolean; discordInvite?: boolean; notify?: boolean; flash?: boolean; tray?: boolean; rollKey?: string; beta?: boolean; obs?: boolean; frame?: "integrated" | "native" };
  /** A mini-janela está aberta. */
  mini?: boolean;
  // A partir da 1.0.6:
  /** Abre junto com o Windows. */
  startup?: boolean;
  /** Atalhos possíveis para os dados rápidos; ok = false quando outro programa já usa o escolhido. */
  shortcut?: { keys: string[]; ok: boolean };
  /** Pasta dos backups ("" = desligado) e quando foi o último. */
  backup?: { dir: string; last: number };
  /** Fonte para o OBS: endereço, se está no ar e se a porta estava ocupada. */
  obs?: { url: string; on: boolean; error: boolean };
  /** Quantos monitores. */
  displays?: number;
  /** off | unconfigured | waiting | refused | connected */
  discord: string;
  /** dev | idle | checking | latest | downloading | ready | error */
  update: { status: string; version: string | null; percent: number };
  // A partir da 1.0.7: barra de título integrada (vale a partir da próxima abertura).
  titleBar?: { now: "integrated" | "native"; height: number };
  /** "tauri" no beta de desktop-tauri/ (o app em Electron não manda). */
  engine?: "tauri";
}

export interface DesktopBridge {
  version: string;
  /** "tauri" no beta de desktop-tauri/. */
  engine?: "tauri";
  login: () => Promise<void>;
  onLogin: (fn: (done: { code: string; verifier: string }) => void) => () => void;
  getState: () => Promise<DesktopState | null>;
  onState: (fn: (s: DesktopState) => void) => () => void;
  setSettings: (patch: Partial<DesktopState["settings"]>) => Promise<DesktopState | null>;
  setActivity: (a: { details: string; state: string; image?: string; imageText?: string; since?: number; party?: [number, number]; partyId?: string; invite?: string } | null) => void;
  // A partir da versão 1.0.5: apps antigos não têm estes membros.
  notify?: (n: { key: string; title: string; body?: string; picture?: string; flash?: boolean }) => Promise<boolean>;
  onNotifyClick?: (fn: (key: string) => void) => () => void;
  attention?: () => Promise<void>;
  setBadge?: (count: number, image: string | null) => Promise<void>;
  openMini?: (tab?: string) => Promise<void>;
  setMiniPinned?: (on: boolean) => Promise<boolean>;
  miniPinned?: () => Promise<boolean>;
  show?: (route: string) => Promise<void>;
  onNavigate?: (fn: (route: string) => void) => () => void;
  // A partir da versão 1.0.6:
  onMiniTab?: (fn: (tab: string) => void) => () => void;
  setStartup?: (on: boolean) => Promise<DesktopState | null>;
  setRecent?: (list: { title: string; route: string }[]) => Promise<void>;
  openWindow?: (route: string) => Promise<void>;
  openTv?: (groupId: string) => Promise<void>;
  setSfx?: (on: boolean) => Promise<void>;
  onSfx?: (fn: (on: boolean) => void) => () => void;
  onFileReady?: (fn: () => void) => () => void;
  takeFile?: () => Promise<{ name: string; text: string } | null>;
  pickBackupDir?: () => Promise<DesktopState | null>;
  backupOff?: () => Promise<DesktopState | null>;
  openBackupDir?: () => Promise<void>;
  saveBackup?: (bytes: Uint8Array) => Promise<string | null>;
  setOverlay?: (data: unknown) => Promise<void>;
  // A partir da 1.0.7:
  setTitleBar?: (c: { color: string; symbol: string }) => Promise<boolean>;
  relaunch?: () => Promise<void>;
  checkUpdate: () => Promise<void>;
  installUpdate: () => Promise<void>;
}

export const desktop: DesktopBridge | undefined = (window as unknown as { aniqDesktop?: DesktopBridge }).aniqDesktop;
// Marca no <html> para o CSS: no app, avisos saem do rodapé da janela (tailwind.css).
if (desktop) document.documentElement.dataset.desktop = "";

/** Navegador num PC com Windows (celular e Mac não veem o convite para baixar). */
export const isWindows = /Windows NT/.test(navigator.userAgent);

/** Beta do app em Tauri (desktop-tauri/): Releases num repositório separado. */
export const BETA_PAGE = "https://github.com/PauloGabrielSS/aniquimator-beta/releases/latest";
export const BETA_DOWNLOAD = `${BETA_PAGE}/download/Aniquimator-Beta-Setup.exe`;
