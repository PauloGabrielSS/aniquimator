import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dismissScope } from "@/components/shell/toast";
import { appUrl, goTo } from "@/lib/appUrl";
import { useParams, useLocation } from "react-router-dom";
import { firestore, auth } from "../../firebase";
import { useDocumentData } from "@local-db/hooks-firestore";
import { doc, setDoc, collection, addDoc } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import Layout from "../../components/Layout";
import EditPublish from "../../components/npc/EditPublish";
import useDownloadImage from "../../hooks/useDownloadImage";
import { useTranslate } from "../../translation/translate";
import TagList from "../../components/TagList";
import { moderators } from "../../libs/userGroups";
import { useAutoSave } from "../../hooks/useAutoSave";
import useEditHistory from "../../hooks/useEditHistory";
import { openCharTab } from "../../libs/charTabs";
import { NpcProvider } from "../../components/npc/NpcContext";
import NpcSkillMeter from "../../components/npc/NpcSkillMeter";
import NpcSkillIsland from "../../components/npc/NpcSkillIsland";
import NpcGroupEffects from "../../components/npc/NpcGroupEffects";
import NpcInPlay, { useMyEncounters } from "../../components/npc/NpcInPlay";
import LevelDialog from "../../components/npc/LevelDialog";
import PhaseBar from "../../components/npc/PhaseBar";
import { clampPhase, phaseNpc, writePhase } from "../../libs/npcPhases";
import NpcBasicsForm from "../../components/npc/forms/NpcBasicsForm";
import { attributeBalance } from "../../libs/npcLevel";
import NpcMenu from "../../components/npc/NpcMenu";
import NpcSectionNav from "../../components/npc/NpcSectionNav";
import { speciesView } from "../../libs/npcSpecies";
import { fixNpc } from "../../libs/npcShape";
import { EmptyState } from "@/components/shell/PageHeader";
import PageSkeleton from "@/components/shell/PageSkeleton";
import NpcMiniStatus from "../../components/npc/NpcMiniStatus";
import { AnimatePresence, motion } from "motion/react";
import useScrolledPast from "../../hooks/useScrolledPast";
import NpcAffinitiesForm from "../../components/npc/forms/NpcAffinitiesForm";
import NpcExtraForm from "../../components/npc/forms/NpcExtraForm";
import NpcAttacksForm from "../../components/npc/forms/NpcAttacksForm";
import NpcSpellsForm from "../../components/npc/forms/NpcSpellsForm";
import NpcTraitsForm from "../../components/npc/forms/NpcTraitsForm";
import NpcHitChance from "../../components/npc/forms/NpcHitChance";
import { RANK_LABEL } from "../../components/npc/NpcCard";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import {
  Copy as CopyIcon,
  ListChecks,
  Percent,
  ScrollText,
  SearchX,
  ShieldHalf,
  Sparkles,
  Swords,
} from "lucide-react";

const NPC_SECTIONS = [
  { id: "npc-basico", label: "Básico", icon: ScrollText },
  { id: "npc-afinidades", label: "Afinidades", icon: ShieldHalf },
  { id: "npc-ataques", label: "Ataques", icon: Swords, lists: ["attacks", "weaponattacks"] },
  { id: "npc-magias", label: "Magias", icon: Sparkles, lists: ["spells"] },
  { id: "npc-acoes", label: "Ações e regras", icon: ListChecks, lists: ["actions", "special", "raregear", "notes"] },
  { id: "npc-chance", label: "Chance", icon: Percent },
];

/** Seção do editor de NPC (card com título e âncora para os atalhos). */
function NpcSection({ id, icon: Icon, title, subtitle, children }) {
  return (
    <section id={id} data-slot="section-card" className="scroll-mt-40 overflow-hidden rounded-2xl border bg-card text-card-foreground">
      <header className="tw flex items-center gap-2.5 border-b border-primary/20 bg-primary/15 px-4 py-3 sm:px-5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold leading-tight">{title}</h3>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </header>
      <div className="npc-section-body px-4 py-4 sm:px-5">{children}</div>
    </section>
  );
}

export default function NpcEdit() {
  const { t } = useTranslate(); // Translation hook

  let params = useParams(); // URL parameters hook
  const location = useLocation(); // Location hook for getting URL
  const ref = doc(firestore, "npc-personal", params.npcId); // Firestore document reference

  const [user] = useAuthState(auth); // Authentication state hook

  const [checkedRules, setCheckedRules] = useState(false);
  const [basicsEnd, setBasicsEnd] = useState(null); // fim do card Básico: daí em diante a barra do NPC aparece
  const pastBasics = useScrolledPast(basicsEnd, 120);
  const [rulesDialogOpen, setRulesDialogOpen] = useState(false);

  const handleCheckboxChange = (event) => {
    setCheckedRules(event.target.checked);
  };

  const handleDialogOpen = (event) => {
    event.preventDefault();
    setRulesDialogOpen(true);
  };

  const handleDialogClose = () => {
    setRulesDialogOpen(false);
  };

  let isModerator = false;

  if (user && moderators.includes(user.uid)) {
    isModerator = true;
  }

  const encounters = useMyEncounters(user?.uid);
  const [stored, reading] = useDocumentData(ref, { idField: "id" });
  const live = useMemo(() => fixNpc(stored), [stored]);
  // Se a leitura falhar (sessão, conexão, excluído em outra aba), o editor continua com o último NPC lido.
  const lastRead = useRef(null);
  if (live) lastRead.current = live;
  const npc = live || lastRead.current || undefined;
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (live || !lastRead.current) return setMissing(false);
    const timer = setTimeout(() => setMissing(true), 3000);
    return () => clearTimeout(timer);
  }, [live]);

  const [npcTemp, setNpcTemp] = useState(npc); // Temporary NPC state
  const [leveling, setLeveling] = useState(false);
  const [phase, setPhase] = useState(location.state?.phase || 0); // fase aberta no editor
  // Ao sair, o "Desfazer" desta ficha não vale mais.
  useEffect(() => () => dismissScope("sheet"), []);
  // Cada NPC aberto vira uma aba no topo.
  useEffect(() => {
    if (npc?.id) openCharTab({ type: "npc", id: npc.id, name: npc.name, img: npc.imgurl || "" });
  }, [npc?.id, npc?.name, npc?.imgurl]);

  // Auto-save: cada alteração no NPC é gravada no banco local na hora.
  const { isUpdated } = useAutoSave(
    ref,
    live,
    npcTemp,
    setNpcTemp,
    !!user && user.uid === npc?.uid
  );
  // Daqui em diante, as mudanças da tela passam por `edit`, que sabe desfazer.
  const history = useEditHistory(npcTemp, setNpcTemp);
  const setIsUpdated = () => {}; // mantido para as chamadas existentes

  // Ctrl+S: grava na hora. Só o dono, e só com o NPC ainda no banco.
  const canSave = !!user && !!live && user.uid === live.uid;
  const handleCtrlS = useCallback(
    (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (canSave && npcTemp) setDoc(ref, npcTemp);
      }
    },
    [ref, npcTemp, canSave]
  );

  // Effect for scroll, focus, and blur events, and keyboard shortcuts
  useEffect(() => {
    document.addEventListener("keydown", handleCtrlS);
    return () => {
      document.removeEventListener("keydown", handleCtrlS);
    };
  }, [handleCtrlS]);

  useEffect(() => {
    // Change page title with npc name
    const originalTitle = document.title;
    document.title = npc?.name ? `${npc.name} | Aniquimator` : "Aniquimator";
    return () => {
      document.title = originalTitle;
    };
  }, [npc?.name]);

  // Download image hook and reference
  const prettyRef = useRef();
  const [downloadImage] = useDownloadImage(npc?.name, prettyRef);

  // Check if the 'json' query parameter is true and return the JSON response
  const urlParams = new URLSearchParams(location.search);
  if (urlParams.get("json") === "true" && npc) {
    return <pre>{JSON.stringify(npc, null, 2)}</pre>;
  }

  if (!npcTemp) {
    return (
      <Layout loading>
        {npc || reading ? (
          <PageSkeleton kind="sheet" />
        ) : (
          <div className="tw py-8">
            <EmptyState icon={SearchX} title="NPC não encontrado" description="Ele pode ter sido excluído, ou você não tem acesso a ele." />
          </div>
        )}
      </Layout>
    );
  }

  // O editor inteiro trabalha sobre a fase aberta, como se ela fosse o NPC.
  const at = clampPhase(npcTemp, phase);
  const shown = phaseNpc(npcTemp, at);
  const setShown = (next) => history.edit((p) => writePhase(p, at, typeof next === "function" ? next(phaseNpc(p, at)) : next));

  // Function to publish NPC
  const publish = () => {
    setIsUpdated(false);
    setDoc(ref, {
      ...npcTemp,
      published: true,
      publishedAt: Date.now(),
    });
  };

  // Function to update publish language as moderator
  const updatePublishLanguage = async (newLang) => {
    setIsUpdated(false);
    setDoc(ref, { ...npcTemp, language: newLang });

  };

  // Function to unpublish NPC
  const unPublish = async () => {
    setIsUpdated(false);
    setDoc(ref, {
      ...npcTemp,
      published: false,
    });

  };

  // Function to copy NPC
  const copyNpc = async (npc) => {
    // Pasta, grupos e publicação são de quem criou.
    const { id: _id, folder: _f, groups: _g, publishedAt: _p, ...rest } = npc;
    const data = { ...rest, uid: user.uid, published: false };

    const ref = collection(firestore, "npc-personal");

    addDoc(ref, data)
      .then(function (docRef) {
        goTo(`/npc-gallery/${docRef.id}`);
      })
      .catch(function (error) {
        console.error("Error adding document: ", error);
        toast.error("Não foi possível copiar. Tente de novo.");
      });
  };

  // Cópia em outro nível, já aberta no editor.
  const createAtLevel = async ({ id: _id, publishedAt: _at, ...data }) => {
    try {
      const made = await addDoc(collection(firestore, "npc-personal"), { ...data, uid: user.uid, published: false });
      setLeveling(false);
      toast.success(`Cópia criada no nível ${data.lvl}`);
      goTo(`/npc-gallery/${made.id}`);
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    }
  };

  // Function to share NPC link
  const shareNpc = async () => {
    // Sem os filtros da lista, que vêm no endereço.
    await navigator.clipboard.writeText(appUrl(`/npc-gallery/${npc.id}`)).then(
      () => toast.success("Link copiado"),
      () => toast.error("Não foi possível copiar")
    );
  };

  // Function to download NPC as image
  function DownloadImage() {
    setTimeout(downloadImage, 100);
  }

  return (
    <NpcProvider npcData={npcTemp}>
      <Layout unsavedChanges={isUpdated}>
        {/* Main Grid Container */}
        {missing && (
          <p role="status" className="tw m-0 mb-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm">
            <b>Não estou conseguindo ler este NPC agora.</b> O que você mudar fica nesta tela e só é salvo quando ele voltar. Se ele foi excluído, não volta.
          </p>
        )}
        {user && isModerator && user.uid !== npc.uid && (
          <p className="tw m-0 mb-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm">Você está vendo como moderador.</p>
        )}
        <div>
          {/* Cabeçalho: nome, resumo e ações */}
          <div className="tw mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">NPC's</p>
              <h1 className="truncate text-2xl font-semibold tracking-tight">{npcTemp.name || "Sem nome"}</h1>
              <p className="text-sm text-muted-foreground">
                Nv. {npcTemp.lvl ?? 5} · {speciesView(npcTemp, t).name} · {t(RANK_LABEL[npcTemp.rank || "soldier"] || "Soldier")}
                {npcTemp.villain ? ` · ${t(`${npcTemp.villain}_villain`)}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {user && user.uid !== npc.uid && (
                <Button size="sm" onClick={() => copyNpc(npcTemp)}>
                  <CopyIcon /> Copiar e editar
                </Button>
              )}
              <NpcMenu
                npc={npc}
                onImage={DownloadImage}
                onLink={() => shareNpc(npc.id)}
                onLevel={user && !["companion", "groupvehicle"].includes(npcTemp.rank) ? () => setLeveling(true) : null}
              />
            </div>
          </div>

          {user && <LevelDialog npc={npcTemp} open={leveling} onClose={() => setLeveling(false)} onCreate={createAtLevel} />}
          <PhaseBar npc={npcTemp} value={at} onChange={setPhase} />

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0">
              <NpcInPlay
                npc={shown}
                encounters={encounters}
                ref={prettyRef}
                onMood={user && user.uid === npc.uid ? (mood) => history.edit((p) => ({ ...p, mood: mood || null })) : undefined}
                onAffinity={user && user.uid === npc.uid ? (type, value) => setShown((p) => {
                  const next = { ...(p.affinities || {}) };
                  if (!value) delete next[type];
                  else next[type] = value;
                  return { ...p, affinities: next };
                }) : undefined}
              />
              <NpcGroupEffects npcId={npc.id} />
            </div>
            <aside className="space-y-3 lg:sticky lg:top-20">
              <NpcSkillMeter npc={shown} />
              <EditPublish
                  npc={npcTemp}
                  setNpc={history.edit}
                  user={user}
                  isModerator={isModerator}
                  checkedRules={checkedRules}
                  rulesDialogOpen={rulesDialogOpen}
                  handleDialogOpen={handleDialogOpen}
                  handleDialogClose={handleDialogClose}
                  handleCheckboxChange={handleCheckboxChange}
                  publish={publish}
                  unPublish={unPublish}
                  updatePublishLanguage={updatePublishLanguage}
                  isUpdated={isUpdated}
                />
              {user && user.uid === npc.uid && (
                <TagList npc={npcTemp} setNpc={history.edit} />
              )}
            </aside>
          </div>

          {user && user.uid === npc.uid && (
            <>
              {/* Atalhos para as seções */}
              <div className="tw sticky top-16 z-20 -mx-1 mt-6 mb-3">
              <NpcSectionNav history={history} sections={NPC_SECTIONS.map((sec) => ({ ...sec, alert: sec.id === "npc-basico" && attributeBalance(shown).missing > 0 ? "Falta aumentar atributos" : null, count: (sec.lists || []).reduce((sum, k) => sum + (shown[k]?.length || 0), 0) }))} />
              {/* Depois do card Básico, os números do NPC ficam à vista ao rolar. */}
              <div className="relative h-0">
                <AnimatePresence>
                  {pastBasics && (
                    <motion.div key="npc-mini" className="absolute inset-x-0 top-1.5" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
                      <NpcMiniStatus npc={shown} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              </div>

              <div key={at} className="space-y-4 pb-32">
                <NpcSection id="npc-basico" icon={ScrollText} title="Básico" subtitle="Nome, espécie, nível, patente, atributos e descrição">
                  <NpcBasicsForm npc={shown} setNpc={setShown} phases={{ npc: npcTemp, value: at, onChange: setPhase, setNpc: history.edit }} />
                </NpcSection>
                <div ref={setBasicsEnd} aria-hidden="true" style={{ height: 1, marginTop: -1 }} />

                <NpcSection id="npc-afinidades" icon={ShieldHalf} title="Afinidades e bônus" subtitle="Vulnerabilidades dão pontos; resistências e imunidades custam">
                  <NpcAffinitiesForm npc={shown} setNpc={setShown} />
                  <div className="mt-5 border-t pt-4">
                    <NpcExtraForm npc={shown} setNpc={setShown} />
                  </div>
                </NpcSection>

                <NpcSection id="npc-ataques" icon={Swords} title="Ataques" subtitle="Próprios, com arma ou do compêndio">
                  <NpcAttacksForm npc={shown} setNpc={setShown} />
                </NpcSection>

                <NpcSection id="npc-magias" icon={Sparkles} title="Magias" subtitle="Ofensivas, de apoio ou do compêndio">
                  <NpcSpellsForm npc={shown} setNpc={setShown} />
                </NpcSection>

                <NpcSection id="npc-acoes" icon={ListChecks} title="Ações, regras e equipamento" subtitle="O que ele faz de diferente, o que carrega e o que você quer lembrar">
                  <NpcTraitsForm npc={shown} setNpc={setShown} />
                </NpcSection>

                <NpcSection id="npc-chance" icon={Percent} title="Chance de acerto" subtitle="Todos os ataques contra um personagem ou uma defesa">
                  <NpcHitChance npc={shown} />
                </NpcSection>
              </div>
              {/* key: trocar de fase não conta como mudança de pontos */}
              <NpcSkillIsland key={`ilha-${at}`} npc={shown} />
            </>
          )}
        </div>
      </Layout>
    </NpcProvider>
  );
}
