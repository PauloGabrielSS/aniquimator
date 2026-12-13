// O app usa endereços com "#" (ex.: /#/groups). Assim recarregar qualquer
// página funciona em qualquer hospedagem, sem regra de reescrita no servidor.

const clean = (path) => (path.startsWith("/") ? path : `/${path}`);

/** Endereço completo de uma página do app, para copiar ou compartilhar. */
export const appUrl = (path) => `${window.location.origin}/#${clean(path)}`;

/** Vai para uma página do app (fora dos componentes do React Router). */
export const goTo = (path) => {
  window.location.hash = clean(path);
};

/**
 * Converte endereços antigos sem "#" (ex.: /groups) para o formato novo
 * (/#/groups). Chamado uma vez, antes de o app começar.
 */
export function upgradeLegacyUrl() {
  const { pathname, search, hash } = window.location;
  if (pathname === "/" || pathname === "/index.html" || pathname === "/404.html") {
    if (pathname !== "/") window.history.replaceState(null, "", `/${search}${hash}`);
    return;
  }
  if (!hash || !hash.startsWith("#/")) {
    window.history.replaceState(null, "", `/#${pathname}${search}`);
  }
}
