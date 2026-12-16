import React, { useCallback, useEffect, useRef, useState } from "react";
import { goTo } from "@/lib/appUrl";
import { useParams, useLocation } from "react-router-dom";
import { firestore, auth } from "../../firebase";
import { useDocumentData } from "@local-db/hooks-firestore";
import { doc, setDoc, collection, addDoc } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import {
  Grid,
  Divider,
  Fab,
  Fade,
  Tooltip,
  IconButton,
  Paper,
  useTheme,
  useMediaQuery,
  Alert,
  Snackbar
} from "@mui/material";
import {
  Download,
  Save,
  Share,
  ArrowUpward,
  ContentCopy,
} from "@mui/icons-material";
import Layout from "../../components/Layout";
import NpcPretty from "../../components/npc/Pretty";
// import NpcUgly from "../../components/npc/Ugly";
import EditBasics from "../../components/npc/EditBasics";
import ExplainSkills from "../../components/npc/ExplainSkills";
import EditAttacks from "../../components/npc/EditAttacks";
import EditWeaponAttacks from "../../components/npc/EditWeaponAttacks";
import EditAffinities from "../../components/npc/EditAffinities";
import EditSpecial from "../../components/npc/EditSpecial";
import ExplainAffinities from "../../components/npc/ExplainAffinities";
import EditExtra from "../../components/npc/EditExtra";
import EditSpells from "../../components/npc/EditSpells";
import EditActions from "../../components/npc/EditActions";
import EditNotes from "../../components/npc/EditNotes";
import EditRareGear from "../../components/npc/EditRareGear";
import EditPublish from "../../components/npc/EditPublish";
import Probs from "../probs/probs";
import useDownloadImage from "../../hooks/useDownloadImage";
import Export from "../../components/Export";
import { useTranslate } from "../../translation/translate";
import CustomHeader from "../../components/common/CustomHeader";
import TagList from "../../components/TagList";
import { moderators } from "../../libs/userGroups";
import deepEqual from "deep-equal";
import { useAutoSave } from "../../hooks/useAutoSave";
import { openCharTab } from "../../libs/charTabs";
import { NpcProvider } from "../../components/npc/NpcContext";
import NpcSkillMeter from "../../components/npc/NpcSkillMeter";
import NpcSheet from "../../components/npc/NpcSheet";
import NpcBasicsForm from "../../components/npc/forms/NpcBasicsForm";
import NpcAffinitiesForm from "../../components/npc/forms/NpcAffinitiesForm";
import { NpcAttacksForm, NpcSpellsForm, NpcTextListForm } from "../../components/npc/forms/NpcListForms";
import NpcHitChance from "../../components/npc/forms/NpcHitChance";
import { RANK_LABEL } from "../../components/npc/NpcCard";
import { Button } from "@/components/ui/button";
import {
  Copy as CopyIcon,
  Download as DownloadIcon,
  ListChecks,
  Percent,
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
  const theme = useTheme(); // Theme hook for MUI
  const secondary = theme.palette.secondary.main; // Secondary color from theme
  const isSmallScreen = useMediaQuery("(max-width: 899px)"); // Media query hook for screen size

  let params = useParams(); // URL parameters hook
  const location = useLocation(); // Location hook for getting URL
  const ref = doc(firestore, "npc-personal", params.npcId); // Firestore document reference

  const [user] = useAuthState(auth); // Authentication state hook
  const [showScrollTop, setShowScrollTop] = useState(true); // State for scroll-to-top button visibility

  const [checkedRules, setCheckedRules] = useState(false);
  const [rulesDialogOpen, setRulesDialogOpen] = useState(false);
  const [openShareSnackbar, setOpenShareSnackbar] = useState(false);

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

  // Scroll-to-top handler
  const handleMoveToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const [npc] = useDocumentData(ref, { idField: "id" }); // Firestore document data hook

  const [npcTemp, setNpcTemp] = useState(npc); // Temporary NPC state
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
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 200);
    };

    const handleFocus = () => {
      setShowScrollTop(false);
    };

    const handleBlur = () => {
      setShowScrollTop(window.scrollY > 200);
    };

    window.addEventListener("scroll", handleScroll);
    document.body.addEventListener("focus", handleFocus, true);
    document.body.addEventListener("blur", handleBlur, true);
    document.addEventListener("keydown", handleCtrlS);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.body.removeEventListener("focus", handleFocus, true);
      document.body.removeEventListener("blur", handleBlur, true);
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

  // Function to share NPC link
  const shareNpc = async () => {
    const url = new URL(window.location.href);
    url.search = ""; // Strip query params
    await navigator.clipboard.writeText(url.toString());
    setOpenShareSnackbar(true); // Show snackbar
  };

  const handleClose = (event, reason) => {
    if (reason === "clickaway") return;
    setOpenShareSnackbar(false);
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
          <Alert
            severity="warning"
            variant="filled"
            sx={{ marginBottom: "10px" }}
          >
            Moderator view
          </Alert>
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
              <Export name={`${npc.name}`} dataType="npc" data={npc} />
              {user && user.uid !== npc.uid && (
                <Button size="sm" onClick={() => copyNpc(npcTemp)}>
                  <CopyIcon /> Copiar e editar
                </Button>
              )}
            </div>
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0">
              <NpcSheet npc={npcTemp} ref={prettyRef} />
            </div>
            <aside className="space-y-3 lg:sticky lg:top-20">
              <NpcSkillMeter npc={npcTemp} />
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
              <nav className="tw sticky top-16 z-20 -mx-1 mt-6 mb-3 flex gap-1 overflow-x-auto rounded-xl border bg-background/90 p-1 backdrop-blur" aria-label="Seções do NPC">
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

              <div className="space-y-4 pb-24">
                <NpcSection id="npc-basico" icon={ScrollText} title="Básico" subtitle="Nome, espécie, nível, patente, atributos e descrição">
                  <NpcBasicsForm npc={npcTemp} setNpc={setNpcTemp} />
                </NpcSection>

                <NpcSection id="npc-afinidades" icon={ShieldHalf} title="Afinidades e bônus" subtitle="Vulnerabilidades dão pontos; resistências e imunidades custam">
                  <NpcAffinitiesForm npc={npcTemp} setNpc={setNpcTemp} />
                  <div className="npc-legacy mt-5 border-t pt-4">
                    <p className="tw mb-1 text-sm font-semibold">Bônus e imunidades a condições</p>
                    <EditExtra npc={npcTemp} setNpc={setNpcTemp} />
                  </div>
                </NpcSection>

                <NpcSection id="npc-ataques" icon={Swords} title="Ataques" subtitle="Ataques básicos e com armas">
                  <NpcAttacksForm npc={npcTemp} setNpc={setNpcTemp} />
                  <div className="npc-legacy mt-5 border-t pt-2">
                    <EditWeaponAttacks npc={npcTemp} setNpc={setNpcTemp} />
                  </div>
                </NpcSection>

                <NpcSection id="npc-magias" icon={Sparkles} title="Magias">
                  <NpcSpellsForm npc={npcTemp} setNpc={setNpcTemp} />
                </NpcSection>

                <NpcSection id="npc-acoes" icon={ListChecks} title="Ações, regras e equipamento" subtitle="Outras ações, regras especiais, equipamento raro e notas">
                  <div className="grid gap-6 lg:grid-cols-2">
                    <NpcTextListForm npc={npcTemp} setNpc={setNpcTemp} field="actions" title="Outras ações" addLabel="Ação" namePlaceholder="Ex.: Rugido" empty="Nenhuma ação extra. Clique para adicionar." hint="Cada outra ação custa pontos de habilidade (veja o medidor)." />
                    <NpcTextListForm npc={npcTemp} setNpc={setNpcTemp} field="special" title="Regras especiais" addLabel="Regra" namePlaceholder="Ex.: Pele de pedra" empty="Nenhuma regra especial. Clique para adicionar." />
                    <NpcTextListForm npc={npcTemp} setNpc={setNpcTemp} field="raregear" title="Equipamento raro" addLabel="Item" namePlaceholder="Ex.: Lâmina rúnica" empty="Nenhum equipamento raro." />
                    <NpcTextListForm npc={npcTemp} setNpc={setNpcTemp} field="notes" title="Notas" addLabel="Nota" namePlaceholder="Ex.: Táticas" empty="Nenhuma nota." />
                  </div>
                </NpcSection>

                <NpcSection id="npc-chance" icon={Percent} title="Chance de acerto" subtitle="Simule a precisão contra uma defesa">
                  <NpcHitChance npc={npcTemp} />
                </NpcSection>
              </div>
            </>
          )}
        </div>
        <Snackbar
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
          open={openShareSnackbar}
          autoHideDuration={2000}
          onClose={handleClose}
          message={t("Copied to Clipboard!")}
        />
      </Layout>
    </NpcProvider>
  );
}
