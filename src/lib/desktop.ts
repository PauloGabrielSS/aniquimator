// App de computador (pasta desktop/): a ponte só existe dentro dele.

export interface DesktopState {
  version: string;
  settings: { discord: boolean; discordName: boolean; discordInvite?: boolean; notify?: boolean; flash?: boolean };
  /** A mini-janela está aberta. */
  mini?: boolean;
  /** off | unconfigured | waiting | refused | connected */
  discord: string;
  /** dev | idle | checking | latest | downloading | ready | error */
  update: { status: string; version: string | null; percent: number };
}

export interface DesktopBridge {
  version: string;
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
  openMini?: () => Promise<void>;
  setMiniPinned?: (on: boolean) => Promise<boolean>;
  miniPinned?: () => Promise<boolean>;
  show?: (route: string) => Promise<void>;
  onNavigate?: (fn: (route: string) => void) => () => void;
  checkUpdate: () => Promise<void>;
  installUpdate: () => Promise<void>;
}

export const desktop: DesktopBridge | undefined = (window as unknown as { aniqDesktop?: DesktopBridge }).aniqDesktop;

/** Navegador num PC com Windows (celular e Mac não veem o convite para baixar). */
export const isWindows = /Windows NT/.test(navigator.userAgent);
