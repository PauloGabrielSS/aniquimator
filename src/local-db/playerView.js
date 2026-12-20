// "Ver como jogador": o mestre vê o grupo com as respostas que a API daria a um
// jogador (`?as=player`). Só vale dentro de <PlayerView.Provider>; o resto do site
// (barra do topo, avisos, chat) continua sendo do mestre.
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { api, blockWrites } from "./session";

/** Um jogador sem personagens na mesa. Igual a PLAYER_VIEW em server/src/app.js. */
export const VIEWER = "~jogador";
export const PlayerView = createContext(null); // { groupId, group, table, classes }
export const usePlayerView = () => useContext(PlayerView);

const path = (gid) => `/api/groups/${encodeURIComponent(gid)}`;
const get = (url) => api("GET", `${url}?as=player`, undefined, { timeoutMs: 20000 });

/** Busca o grupo de novo quando ele (`group`) ou a mesa (`tableV`) mudam para o mestre. */
export function usePlayerViewData(group, tableV) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const turn = useRef(0);
  const gid = group?.id;
  useEffect(() => (gid ? blockWrites(path(gid), "Você está vendo como jogador: nada é enviado.") : undefined), [gid]);
  useEffect(() => {
    if (!gid) return;
    const mine = ++turn.current;
    Promise.all([get(path(gid)), get(`${path(gid)}/table`), group.classesRev > 0 ? get(`${path(gid)}/classes`) : { classes: [] }]).then(
      ([g, t, c]) => {
        if (mine !== turn.current) return;
        // API anterior a esta função: devolveria os dados de mestre como se fossem de jogador.
        if (g.group?.isOwner) return setError("O servidor ainda está atualizando. Tente de novo em um minuto.");
        setData({ groupId: gid, group: g.group, table: t.table, classes: c.classes.map((x) => ({ ...x, groupId: gid, groupName: g.group.name })) });
        setError("");
      },
      (e) => mine === turn.current && setError(e.message)
    );
  }, [gid, group, tableV]);
  useEffect(() => () => void turn.current++, []);
  return { view: data?.groupId === gid ? data : null, error };
}
