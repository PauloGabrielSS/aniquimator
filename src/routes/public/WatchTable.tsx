import * as React from "react";
import { useParams } from "react-router-dom";
import { Eye } from "lucide-react";
import { readWatch } from "@local-db/shares";
import { TvView } from "../desktop/TableTv";

// Link de espectador (rota /assistir/:código): o combate aberto, o que o mestre
// mostrou e os relógios liberados, como um jogador vê, sem conta. Só leitura.
// Confere a cada 5 s; a API responde da memória e devolve { same } quando nada mudou.

export default function WatchTable() {
  const { token = "" } = useParams();
  const [data, setData] = React.useState<any>(undefined); // undefined: carregando; null: link desligado
  const v = React.useRef("");
  React.useEffect(() => {
    let alive = true;
    let fails = 0;
    const load = () =>
      readWatch(token, v.current).then(
        (r: any) => {
          fails = 0;
          if (!alive || r?.same) return;
          v.current = r.v;
          setData(r);
        },
        (e: any) => {
          if (!alive) return;
          if (e?.status === 404) setData(null);
          else if (++fails > 3 && v.current === "") setData(null);
        }
      );
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [token]);
  React.useEffect(() => {
    if (data?.name) document.title = `${data.name} · assistindo · Aniquimator`;
  }, [data?.name]);

  if (data === undefined) return <div className="tw grid min-h-screen place-items-center bg-[#0b0d14] text-white/60">Entrando na mesa…</div>;
  if (!data) {
    return (
      <div className="tw grid min-h-screen place-items-center bg-[#0b0d14] p-6 text-center text-white">
        <div className="max-w-sm space-y-2">
          <p className="m-0 text-lg font-semibold">Este link não abre mais</p>
          <p className="m-0 text-sm text-white/60">O mestre desligou o link de espectador. Peça um novo a quem mandou.</p>
        </div>
      </div>
    );
  }
  return (
    <TvView
      name={data.name}
      characters={data.chars}
      battle={data.battle}
      table={data.table}
      note={<span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm text-white/70"><Eye className="size-4" /> Assistindo</span>}
    />
  );
}
