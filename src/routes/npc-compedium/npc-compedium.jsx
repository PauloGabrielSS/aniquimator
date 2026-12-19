import React, { useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { LibraryBig, Skull } from "lucide-react";
import { useAuthState } from "@local-db/hooks-auth";
import PageHeader from "@/components/shell/PageHeader";
import PageSkeleton from "@/components/shell/PageSkeleton";
import { cn } from "@/lib/utils";
import Layout from "../../components/Layout";
import { SignIn } from "../../components/auth";
import { auth } from "../../firebase";
import Library from "./Library";
import PublishedNpcs from "./PublishedNpcs";

const TABS = [
  [null, "Biblioteca", LibraryBig, "Classes, poderes, feitiços e itens dos livros, em resumos próprios com a fonte."],
  ["npcs", "NPCs da comunidade", Skull, "NPCs publicados por quem usa o site. Copie um para os seus e adapte."],
];

/** Compêndio: consulta das regras do site e NPCs publicados. Filtros e entrada aberta ficam no endereço. */
export default function Compendium() {
  const [user, loading] = useAuthState(auth);
  const [params, setParams] = useSearchParams();
  // Sempre o endereço mais novo: a busca grava com atraso e não pode desfazer um filtro escolhido nesse meio-tempo.
  const latest = useRef(params);
  latest.current = params;
  const tab = params.get("aba") === "npcs" ? "npcs" : null;
  /** `null` tira o filtro. `push` cria um passo no Voltar (abrir uma entrada). */
  const setParam = (patch, push = false) => {
    const next = new URLSearchParams(latest.current);
    Object.entries(patch).forEach(([k, v]) => (v == null ? next.delete(k) : next.set(k, v)));
    if (next.toString() === latest.current.toString()) return;
    latest.current = next;
    setParams(next, { replace: !push });
  };

  return (
    <Layout>
      {loading ? (
        <PageSkeleton kind="gallery" />
      ) : !user ? (
        <div className="tw flex flex-col gap-3"><p className="m-0">Entre na sua conta para abrir o compêndio.</p><SignIn /></div>
      ) : (
        <div className="tw">
          <PageHeader
            className="mb-4"
            title="Compêndio"
            description={TABS.find(([id]) => id === tab)[3]}
            actions={
              <div className="flex rounded-xl border bg-muted/60 p-1" role="tablist" aria-label="Compêndio">
                {TABS.map(([id, label, Icon]) => (
                  <button key={label} type="button" role="tab" aria-selected={tab === id} onClick={() => tab !== id && setParams(id ? { aba: id } : {})} className={cn("flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", tab === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                    <Icon className="size-4" /> {label}
                  </button>
                ))}
              </div>
            }
          />
          {tab ? <PublishedNpcs user={user} /> : <Library params={params} setParam={setParam} />}
        </div>
      )}
    </Layout>
  );
}
