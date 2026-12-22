import { desktop } from "./desktop";

/**
 * Tela para os jogadores. No app, abre numa janela própria, em tela cheia no
 * outro monitor se houver; no navegador, numa aba nova (F11 deixa em tela cheia).
 */
export function openTableTv(groupId: string) {
  if (desktop?.openTv) desktop.openTv(groupId).catch(() => {});
  else window.open(`${window.location.origin}${window.location.pathname}#/tv/${encodeURIComponent(groupId)}`, "_blank", "noopener");
}
