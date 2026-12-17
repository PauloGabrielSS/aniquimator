// App de computador (pasta desktop/): a ponte só existe dentro dele.

export interface DesktopState {
  version: string;
  settings: { discord: boolean; discordName: boolean };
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
  setActivity: (a: { details: string; state: string; image?: string; imageText?: string } | null) => void;
  checkUpdate: () => Promise<void>;
  installUpdate: () => Promise<void>;
}

export const desktop: DesktopBridge | undefined = (window as unknown as { aniqDesktop?: DesktopBridge }).aniqDesktop;

/** Navegador num PC com Windows (celular e Mac não veem o convite para baixar). */
export const isWindows = /Windows NT/.test(navigator.userAgent);
