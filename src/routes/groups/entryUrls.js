/** Endereço do diário na página do grupo. */
export const journalUrl = (groupId) => `/groups/${groupId}?aba=diario`;
/** Endereço da página de uma anotação: `nova` cria. */
export const entryUrl = (groupId, id = "nova", query = "") => `/groups/${groupId}/diario/${id}${query}`;
