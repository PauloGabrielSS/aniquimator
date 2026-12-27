// Abas da página do grupo. Cada tela tem um endereço (?aba=), para os avisos
// levarem ao lugar certo e o "voltar" da ficha cair onde a pessoa estava.
export const SECTIONS = [
  { id: "mesa", label: "Mesa", tabs: ["mesa"] },
  { id: "combates", label: "Combates", tabs: ["combates"] },
  { id: "painel", label: "Painel", tabs: ["painel"] },
  { id: "mundo", label: "Mundo", tabs: ["npcs", "lojas", "bau", "wiki", "mapas", "lacos", "classes", "diario"] },
  { id: "chat", label: "Chat", tabs: ["chat"] },
  { id: "grupo", label: "Sobre", tabs: ["membros", "info", "ajustes"] },
] as const;

export const TAB_LABEL: Record<string, string> = { npcs: "NPCs", lojas: "Lojas", bau: "Baú", wiki: "Wiki", mapas: "Mapas", lacos: "Laços", classes: "Classes", diario: "Diário", membros: "Membros", info: "Informações", ajustes: "Ajustes" };

/** Endereço de uma aba, para links e avisos. */
export const groupTab = (groupId: string, tab: string) => `/groups/${groupId}?aba=${tab}`;

/** Seções com o que a pessoa pode abrir; a vazia não aparece. */
export const openSections = (can: (tab: string) => boolean) => SECTIONS.map((s) => ({ ...s, tabs: (s.tabs as readonly string[]).filter(can) })).filter((s) => s.tabs.length);
