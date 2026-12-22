import React, { useEffect, useMemo, useState } from "react";
import { removeDocs } from "@/lib/undoRemove";
import { useNavigate, useParams } from "react-router-dom";
import { addDoc, collection, doc, orderBy, query, updateDoc, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { CLOUD } from "@local-db/config";
import { DoorOpen, Dices, Link2, Plus, Trash2 } from "lucide-react";
import { auth, firestore } from "../../firebase";
import Layout from "../../components/Layout";
import { SignIn } from "../../components/auth";
import PageHeader, { EmptyState } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/components/shell/toast";
import { appUrl } from "@/lib/appUrl";
import { globalConfirm } from "../../utility/globalConfirm";
import { random, roomSlug } from "../../libs/rolls";
import { SectionCard } from "../../components/player/informations/EditPlayerBasics";
import RollBuilder from "../../components/roller/RollBuilder";
import RollCard, { toMs } from "../../components/roller/RollCard";
import { randomRoom, rememberRoom, roomTitle } from "../../components/roller/room";
import { diceOf } from "../../libs/charLook";

const PAGE = 20;
const read = (k) => {
  try {
    return localStorage.getItem(k) || "";
  } catch {
    return "";
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* opcional */
  }
};
const fail = (e) => toast.error(e?.message || "Não deu para salvar a rolagem");

export default function RollerScoped() {
  const [user, loading] = useAuthState(auth);
  if (loading) return null;
  if (!user) {
    return (
      <Layout>
        <div className="tw">
          <PageHeader title="Dados" description="Entre na sua conta para rolar dados com a mesa." />
          <SignIn />
        </div>
      </Layout>
    );
  }
  return <Room user={user} />;
}

/** Trocar de sala: pelo nome ou sorteando uma nova. */
function RoomSwitch({ scope }) {
  const go = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const enter = (to) => {
    const s = roomSlug(to);
    if (!s) return;
    setOpen(false);
    setName("");
    if (s !== scope) go(`/roller/${s}`);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button variant="outline"><DoorOpen /> Trocar de sala</Button></PopoverTrigger>
      <PopoverContent align="end" className="tw w-72 space-y-3">
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); enter(name); }}>
          <label className="block text-xs font-medium text-muted-foreground" htmlFor="room-name">Nome da sala</label>
          <Input id="room-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Ex.: mesa de sexta" />
          <Button type="submit" className="w-full" disabled={!roomSlug(name)}>Entrar</Button>
        </form>
        <Button variant="ghost" className="w-full" onClick={() => enter(randomRoom())}><Plus /> Sala nova</Button>
        <p className="m-0 text-xs text-muted-foreground">Quem souber o nome da sala vê as rolagens dela.</p>
      </PopoverContent>
    </Popover>
  );
}

function Room({ user }) {
  const { scope } = useParams();
  const [name, setName] = useState(() => read("aniq.diceName") || user.displayName || "");
  const [charId, setCharId] = useState(() => read("aniq.diceChar"));
  const [secret, setSecret] = useState(false);
  const [hidden, setHidden] = useState([]); // rolagens secretas: só na memória deste aparelho
  const [shown, setShown] = useState(PAGE);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    rememberRoom(scope);
    setHidden([]);
    setShown(PAGE);
  }, [scope]);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 20000);
    return () => window.clearInterval(id);
  }, []);

  const q = useMemo(() => ({
    rolls: query(collection(firestore, "rolls"), where("scope", "==", scope), orderBy("timestamp", "desc")),
    prepared: query(collection(firestore, "rolls-prepared"), where("uid", "==", user.uid), orderBy("timestamp", "desc")),
    pcs: query(collection(firestore, "player-personal"), where("uid", "==", user.uid)),
  }), [scope, user.uid]);
  const [saved, loading] = useCollectionData(q.rolls, { idField: "id" });
  const [prepared] = useCollectionData(q.prepared, { idField: "id" });
  const [pcs] = useCollectionData(q.pcs, { idField: "id" });
  const characters = useMemo(() => [...(pcs || [])].sort((a, b) => String(a.name).localeCompare(String(b.name), "pt-BR")), [pcs]);
  const pc = characters.find((c) => c.id === charId);
  const who = pc?.name || name.trim() || "Sem nome";

  const rolls = useMemo(() => [...hidden, ...(saved || []).filter((r) => r.attempts?.length && r.dice?.length)].sort((a, b) => toMs(b.timestamp) - toMs(a.timestamp)), [saved, hidden]);
  const mineCount = (saved || []).filter((r) => r.uid === user.uid).length;

  const roll = (r) => {
    const timestamp = new Date();
    // Estilo dos dados do personagem escolhido (todos na sala veem os dados dele com essa cor).
    const skin = diceOf(pc?.diceStyle);
    const data = { uid: user.uid, username: who, scope, ...r, ...(skin ? { skin } : {}), attempts: [{ timestamp, attempt: r.dice.map(random) }], timestamp };
    setNow(Date.now());
    if (secret) setHidden((h) => [{ ...data, id: `s${timestamp.getTime()}-${h.length}`, secret: true }, ...h]);
    else addDoc(collection(firestore, "rolls"), data).catch(fail);
  };
  const reroll = (r, picked) => {
    const before = r.attempts[r.attempts.length - 1].attempt;
    const attempts = [...r.attempts, { timestamp: new Date(), attempt: before.map((v, i) => (picked.includes(i) ? random(r.dice[i]) : v)) }];
    setNow(Date.now());
    if (r.secret) setHidden((h) => h.map((x) => (x.id === r.id ? { ...x, attempts } : x)));
    else updateDoc(doc(firestore, "rolls", r.id), { attempts }).catch(fail);
  };
  const remove = (r) => {
    if (r.secret) setHidden((h) => h.filter((x) => x.id !== r.id));
    else removeDocs(doc(firestore, "rolls", r.id), "rolagem").catch(fail);
  };
  const clear = async () => {
    if (!(await globalConfirm(`Apagar suas ${mineCount} rolagens desta sala? As dos outros ficam.`))) return;
    removeDocs(saved.filter((r) => r.uid === user.uid).map((r) => doc(firestore, "rolls", r.id)), "suas rolagens").catch(fail);
  };
  const share = () => navigator.clipboard?.writeText(appUrl(`/roller/${scope}`)).then(() => toast.success("Link da sala copiado"), () => toast.error("Não foi possível copiar"));

  return (
    <Layout>
      <div className="tw">
        <PageHeader
          eyebrow="Sala de dados"
          title={roomTitle(scope)}
          description={CLOUD ? "Quem abrir o link desta sala vê as rolagens na hora." : "Sem conta, as rolagens ficam só neste aparelho."}
          actions={<>{CLOUD && <Button onClick={share}><Link2 /> Copiar link</Button>}<RoomSwitch scope={scope} /></>}
        />
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <SectionCard icon={Dices} title="Sua rolagem" subtitle={`Aparece como ${who}`}>
            <div className="space-y-4">
              {!pc && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Seu nome na sala</span>
                  <Input value={name} maxLength={50} onChange={(e) => { setName(e.target.value); write("aniq.diceName", e.target.value); }} />
                </label>
              )}
              <RollBuilder
                characters={characters}
                charId={charId}
                onChar={(id) => { setCharId(id); write("aniq.diceChar", id); }}
                onRoll={roll}
                onSave={(r) => addDoc(collection(firestore, "rolls-prepared"), { uid: user.uid, scope, ...r, timestamp: new Date() }).then(() => toast.success("Rolagem guardada"), fail)}
                prepared={prepared || []}
                onDelete={(id) => removeDocs(doc(firestore, "rolls-prepared", id), "rolagem guardada").catch(fail)}
                secret={secret}
                onSecret={setSecret}
              />
            </div>
          </SectionCard>
          <section aria-label="Rolagens da sala" className="min-w-0">
            <div className="mb-2 flex min-h-8 items-center justify-between gap-2">
              <h2 className="m-0 text-base font-semibold">Rolagens {rolls.length > 0 && <span className="text-sm font-normal text-muted-foreground">{rolls.length}</span>}</h2>
              {mineCount > 0 && <Button size="sm" variant="ghost" onClick={clear}><Trash2 /> Apagar as minhas</Button>}
            </div>
            {!rolls.length && !loading && <EmptyState icon={Dices} title="Nenhuma rolagem ainda" description="Junte os dados e role. Com dois dados, o site mostra a Rolagem Alta, o sucesso e a falha crítica." />}
            <ul className="m-0 space-y-2">
              {rolls.slice(0, shown).map((r, i) => <RollCard key={r.id} index={i} roll={r} big={i === 0} mine={r.uid === user.uid} now={now} onReroll={reroll} onRemove={remove} />)}
            </ul>
            {rolls.length > shown && <Button variant="outline" className="mt-3 w-full" onClick={() => setShown((n) => n + PAGE)}>Mostrar mais antigas</Button>}
          </section>
        </div>
      </div>
    </Layout>
  );
}
