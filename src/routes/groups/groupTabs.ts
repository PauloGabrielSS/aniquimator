// Abas da página do grupo. Cada tela tem um endereço (?aba=), para os avisos
// levarem ao lugar certo e o "voltar" da ficha cair onde a pessoa estava.
// "Preparar" é só do mestre. "Mesa e membros" (grupo) abre pela engrenagem do alto, não pela barra.
export const SECTIONS = [
  { id: "mesa", label: "Mesa", tabs: ["mesa"] },
  { id: "preparar", label: "Preparar", tabs: ["roteiro", "combates"] },
  { id: "mundo", label: "Mundo", tabs: ["npcs", "lojas", "bau", "wiki", "mapas", "lacos", "classes", "diario"] },
  { id: "chat", label: "Chat", tabs: ["chat"] },
  { id: "grupo", label: "Membros e ajustes", tabs: ["membros", "info", "ajustes"] },
] as const;

export const TAB_LABEL: Record<string, string> = { roteiro: "Roteiro", combates: "Combates", npcs: "NPCs", lojas: "Lojas", bau: "Baú", wiki: "Wiki", mapas: "Locais", lacos: "Laços", classes: "Classes", diario: "Diário", membros: "Membros", info: "Informações", ajustes: "Ajustes" };

/** Aba pedida no endereço. O antigo Painel do mestre virou a própria Mesa: links e abas guardadas continuam valendo. */
export const askedTab = (aba: string | null) => (!aba || aba === "painel" ? "mesa" : aba);

/** Seções que aparecem na barra: fora dela, a página mostra "Voltar à mesa". */
export const inBar = (section: string, master: boolean) => section !== "grupo" && (section !== "preparar" || master);

/** Endereço de uma aba, para links e avisos. */
export const groupTab = (groupId: string, tab: string) => `/groups/${groupId}?aba=${tab}`;

/** Seções com o que a pessoa pode abrir; a vazia não aparece. */
export const openSections = (can: (tab: string) => boolean) => SECTIONS.map((s) => ({ ...s, tabs: (s.tabs as readonly string[]).filter(can) })).filter((s) => s.tabs.length);
