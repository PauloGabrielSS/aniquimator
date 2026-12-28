import React, { useCallback, useEffect, useRef, useState } from "react";
import { dismissScope } from "@/components/shell/toast";
import { goTo } from "@/lib/appUrl";
import { useParams, useLocation } from "react-router-dom";
import { firestore, auth } from "../../firebase";
import { useDocumentData } from "@local-db/hooks-firestore";
import { doc, setDoc, collection, addDoc } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import Layout from "../../components/Layout";
import EditPublish from "../../components/npc/EditPublish";
import useDownloadImage from "../../hooks/useDownloadImage";
import Export from "../../components/Export";
import { useTranslate } from "../../translation/translate";
import TagList from "../../components/TagList";
import { moderators } from "../../libs/userGroups";
import deepEqual from "deep-equal";
import { useAutoSave } from "../../hooks/useAutoSave";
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
import NpcMiniStatus from "../../components/npc/NpcMiniStatus";
import { AnimatePresence, motion } from "motion/react";
import useScrolledPast from "../../hooks/useScrolledPast";
import NpcAffinitiesForm from "../../components/npc/forms/NpcAffinitiesForm";
import NpcExtraForm from "../../components/npc/forms/NpcExtraForm";
import { NpcAttacksForm, NpcWeaponAttacksForm, NpcSpellsForm, NpcTextListForm } from "../../components/npc/forms/NpcListForms";
import NpcHitChance from "../../components/npc/forms/NpcHitChance";
import { RANK_LABEL } from "../../components/npc/NpcCard";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import {
  Copy as CopyIcon,
  Download as DownloadIcon,
  ListChecks,
  Percent,
  ChevronsUpDown,
  ScrollText,
  Share2,
  ShieldHalf,
  Sparkles,
  Swords,
} from "lucide-react";

const NPC_SECTIONS = [
  { id: "npc-basico", label: "Básico", icon: ScrollText },
  { id: "npc-afinidades", label: "Afinidades", icon: ShieldHalf },
  { id: "npc-ataques", label: "Ataques", icon: Swords },
  { id: "npc-magias", label: "Magias", icon: Sparkles },
  { id: "npc-acoes", label: "Ações e regras", icon: ListChecks },
  { id: "npc-chance", label: "Chance de acerto", icon: Percent },
];

/** Seção do editor de NPC (card com título e âncora para os atalhos). */
function NpcSection({ id, icon: Icon, title, subtitle, children }) {
  return (
    <section id={id} data-slot="section-card" className="scroll-mt-32 overflow-hidden rounded-2xl border bg-card text-card-foreground">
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
  const [npc] = useDocumentData(ref, { idField: "id" }); // Firestore document data hook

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
    npc,
    npcTemp,
    setNpcTemp,
    !!user && user.uid === npc?.uid
  );
  const setIsUpdated = () => {}; // mantido para as chamadas existentes

  // Handler for Ctrl+S to save NPC
  const handleCtrlS = useCallback(
    (e) => {
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        setDoc(ref, npcTemp);
      }
    },
    [ref, npcTemp]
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
    return null;
  }

  // O editor inteiro trabalha sobre a fase aberta, como se ela fosse o NPC.
  const at = clampPhase(npcTemp, phase);
  const shown = phaseNpc(npcTemp, at);
  const setShown = (next) => setNpcTemp((p) => writePhase(p, at, typeof next === "function" ? next(phaseNpc(p, at)) : next));

  // Function to publish NPC
  const publish = () => {
    setIsUpdated(false);
    setDoc(ref, {
      ...npcTemp,
      published: true,
      searchString: npcTemp.name
        .replace(/[\W_]+/g, " ")
        .toLowerCase()
        .split(" "),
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
    const data = Object.assign({}, npc);
    data.uid = user.uid;
    delete data.id;
    data.published = false;

    const ref = collection(firestore, "npc-personal");

    addDoc(ref, data)
      .then(function (docRef) {
        goTo(`/npc-gallery/${docRef.id}`);
      })
      .catch(function (error) {
        console.error("Error adding document: ", error);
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
    const url = new URL(window.location.href);
    url.search = ""; // Strip query params
    await navigator.clipboard.writeText(url.toString());
    toast.success("Link copiado");
  };

  // Function to download NPC as image
  function DownloadImage() {
    setTimeout(downloadImage, 100);
  }

  return (
    <NpcProvider npcData={npcTemp}>
      <Layout unsavedChanges={isUpdated}>
        {/* Main Grid Container */}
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
                Nv. {npcTemp.lvl ?? 5} · {t(npcTemp.species || "Beast")} · {t(RANK_LABEL[npcTemp.rank || "soldier"] || "Soldier")}
                {npcTemp.villain ? ` · ${t(`${npcTemp.villain}_villain`)}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant="outline" size="sm" onClick={DownloadImage}>
                <DownloadIcon /> Imagem
              </Button>
              <Button variant="outline" size="sm" onClick={() => shareNpc(npc.id)}>
                <Share2 /> Copiar link
              </Button>
              {user && !["companion", "groupvehicle"].includes(npcTemp.rank) && (
                <Button variant="outline" size="sm" onClick={() => setLeveling(true)}>
                  <ChevronsUpDown /> Outro nível
                </Button>
              )}
              <Export name={`${npc.name}`} dataType="npc" data={npc} />
              {user && user.uid !== npc.uid && (
                <Button size="sm" onClick={() => copyNpc(npcTemp)}>
                  <CopyIcon /> Copiar e editar
                </Button>
              )}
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
                onMood={user && user.uid === npc.uid ? (mood) => setNpcTemp((p) => ({ ...p, mood: mood || null })) : undefined}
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
                  setNpc={setNpcTemp}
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
                <TagList npc={npcTemp} setNpc={setNpcTemp} />
              )}
            </aside>
          </div>

          {user && user.uid === npc.uid && (
            <>
              {/* Atalhos para as seções */}
              <div className="tw sticky top-16 z-20 -mx-1 mt-6 mb-3">
              <nav className="flex gap-1 overflow-x-auto rounded-xl border bg-background/90 p-1 backdrop-blur" aria-label="Seções do NPC">
                {NPC_SECTIONS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => document.getElementById(sec.id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <sec.icon className="size-3.5" /> {sec.label}
                  </button>
                ))}
              </nav>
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
                  <NpcBasicsForm npc={shown} setNpc={setShown} phases={{ npc: npcTemp, value: at, onChange: setPhase, setNpc: setNpcTemp }} />
                </NpcSection>
                <div ref={setBasicsEnd} aria-hidden="true" style={{ height: 1, marginTop: -1 }} />

                <NpcSection id="npc-afinidades" icon={ShieldHalf} title="Afinidades e bônus" subtitle="Vulnerabilidades dão pontos; resistências e imunidades custam">
                  <NpcAffinitiesForm npc={shown} setNpc={setShown} />
                  <div className="mt-5 border-t pt-4">
                    <NpcExtraForm npc={shown} setNpc={setShown} />
                  </div>
                </NpcSection>

                <NpcSection id="npc-ataques" icon={Swords} title="Ataques" subtitle="Ataques básicos e com armas">
                  <NpcAttacksForm npc={shown} setNpc={setShown} />
                  <div className="mt-5 border-t pt-4">
                    <NpcWeaponAttacksForm npc={shown} setNpc={setShown} />
                  </div>
                </NpcSection>

                <NpcSection id="npc-magias" icon={Sparkles} title="Magias">
                  <NpcSpellsForm npc={shown} setNpc={setShown} />
                </NpcSection>

                <NpcSection id="npc-acoes" icon={ListChecks} title="Ações, regras e equipamento" subtitle="Outras ações, regras especiais, equipamento raro e notas">
                  <div className="grid gap-6 lg:grid-cols-2">
                    <NpcTextListForm npc={shown} setNpc={setShown} cost field="actions" title="Outras ações" addLabel="Ação" namePlaceholder="Ex.: Rugido" empty="Nenhuma ação extra. Clique para adicionar." hint="Cada outra ação custa pontos de habilidade (veja o medidor)." />
                    <NpcTextListForm npc={shown} setNpc={setShown} cost field="special" title="Regras especiais" addLabel="Regra" namePlaceholder="Ex.: Pele de pedra" empty="Nenhuma regra especial. Clique para adicionar." />
                    <NpcTextListForm npc={shown} setNpc={setShown} field="raregear" title="Equipamento raro" addLabel="Item" namePlaceholder="Ex.: Lâmina rúnica" empty="Nenhum equipamento raro." />
                    <NpcTextListForm npc={shown} setNpc={setShown} field="notes" title="Notas" addLabel="Nota" namePlaceholder="Ex.: Táticas" empty="Nenhuma nota." />
                  </div>
                </NpcSection>

                <NpcSection id="npc-chance" icon={Percent} title="Chance de acerto" subtitle="Simule a precisão contra uma defesa">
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
