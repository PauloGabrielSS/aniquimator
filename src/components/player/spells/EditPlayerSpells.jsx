import React, { useEffect, useMemo, useState } from "react";
import { appAlert } from "@/components/shell/appDialog";
import { removeAt } from "@/lib/undoRemove";
import { useTheme } from "@mui/material/styles";
import { Paper, Grid, TextField, Button, Divider } from "@mui/material";
import Autocomplete from "@mui/material/Autocomplete";
import { useTranslate } from "../../../translation/translate";
import CustomHeader from "../../common/CustomHeader";
import { SectionCard } from "../informations/EditPlayerBasics";
import { Button as UIButton } from "@/components/ui/button";
import { ArrowUpDown, BookOpen, Pencil, Plus, Search, Trash2, WandSparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CardMenu } from "@/components/shell/CardMenu";
import { categoryNameError, categorySetter, foldCategories, newCategory, orderByOwner } from "../../../libs/spellCategories";
import OrganizeSpells, { movableIn } from "./OrganizeSpells";
import CategoryDialog from "./CategoryDialog";
import SpellErrataNotice from "./SpellErrataNotice";
import SpellBookPicker, { bookSpellsFor, isMagisphereClass } from "./SpellBookPicker";

/** Nomes dos tipos de feitiço de classe. */
export const SPELL_TYPE_LABELS = {
  default: "Feitiços",
  gamble: "Aposta",
  arcanist: "Arcanos",
  "arcanist-rework": "Arcanos (revisados)",
  "tinkerer-alchemy": "Alquimia",
  "tinkerer-infusion": "Infusões",
  "tinkerer-magitech": "Tecnomagia",
  magichant: "Magicanto",
  symbol: "Símbolos",
  dance: "Danças",
  gift: "Dons",
  therioform: "Terioformas",
  "pilot-vehicle": "Veículos",
  magiseed: "Magissementes",
  cooking: "Culinária",
  invocation: "Invocações",
  deck: "Baralho",
};
import SpellDefault from "./SpellDefault";
import SpellArcanistModal from "./SpellArcanistModal";
import SpellArcanist from "./SpellArcanist";
import CustomHeader2 from "../../common/CustomHeader2";
import SpellDefaultModal from "./SpellDefaultModal";
import SpellTinkererAlchemy from "./SpellTinkererAlchemy";
import SpellTinkererAlchemyRankModal from "./SpellTinkererAlchemyRankModal";
import SpellTinkererAlchemyTargetModal from "./SpellTinkererAlchemyTargetModal";
import SpellTinkererAlchemyEffectsModal from "./SpellTinkererAlchemyEffectsModal";
import { tinkererAlchemy, tinkererInfusion } from "../../../libs/classes";
import SpellTinkererInfusion from "./SpellTinkererInfusion";
import SpellTinkererInfusionModal from "./SpellTinkererInfusionModal";
import SpellCompendiumModal from "./SpellCompendiumModal";
import SpellTinkererMagitech from "./SpellTinkererMagitech";
import SpellTinkererMagitechRankModal from "./SpellTinkererMagitechRankModal";
import SpellEntropistGambleModal from "./SpellEntropistGambleModal";
import SpellEntropistGamble from "./SpellEntropistGamble";
import SpellChanter from "./SpellChanter";
import SpellChantLearnModal from "./SpellChantLearnModal";
import SpellSymbolist from "./SpellSymbolist";
import SpellSymbolistModal from "./SpellSymbolistModal";
import SpellSymbolistSymbolsModal from "./SpellSymbolistSymbolsModal";
import SpellDancer from "./SpellDancer";
import SpellDancerModal from "./SpellDancerModal";
import SpellDancerDancesModal from "./SpellDancerDancesModal";
import SpellGift from "./SpellGift";
import SpellGiftModal from "./SpellGiftModal";
import SpellGiftGiftsModal from "./SpellGiftGiftsModal";
import SpellMutant from "./SpellMutant";
import SpellMutantModal from "./SpellMutantModal";
import SpellMutantTherioformsModal from "./SpellMutantTherioformsModal";
import SpellPilot from "./SpellPilot";
import SpellPilotModal from "./SpellPilotModal";
import SpellPilotVehiclesModal from "./SpellPilotVehiclesModal";
import SpellMagiseed from "./SpellMagiseed";
import SpellMagiseedModal from "./SpellMagiseedModal";
import SpellMagiseedMagiseedsModal from "./SpellMagiseedMagiseedsModal";
import SpellGourmet from "./SpellGourmet";
import SpellGourmetModal from "./SpellGourmetModal";
import SpellGourmetCookingModal from "./SpellGourmetCookingModal";
import SpellInvoker from "./SpellInvoker";
import SpellInvokerModal from "./SpellInvokerModal";
import SpellInvokerInvocationsModal from "./SpellInvokerInvocationsModal";
import SpellDeck from "./SpellDeck";
import SpellDeckModal from "./SpellDeckModal";
import GambleExplain from "./GambleExplain";
import { VEHICLE_ACTIONS, vehicleReducer } from "./vehicleReducer";

/** Tipo do feitiço para o filtro: ofensivo, de apoio (feitiços comuns) ou de classe especial. */
const spellKind = (sp) => (sp?.spellType && sp.spellType !== "default" ? "special" : sp?.isOffensive ? "offensive" : "support");
const KIND_FILTERS = [
  ["all", "Todos"],
  ["offensive", "Ofensivos"],
  ["support", "Apoio"],
  ["special", "Especiais da classe"],
];

/** Barra de filtro da aba Feitiços: classe, tipo e busca. */
function SpellFilter({ classes, filter, setFilter, count, total, t }) {
  const set = (k, v) => setFilter((f) => ({ ...f, [k]: v }));
  const active = filter.cls || filter.kind !== "all" || filter.q.trim();
  const chip = (on) => cn("inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors", on ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground");
  return (
    <section className="space-y-2 rounded-2xl border bg-card p-3" aria-label="Filtrar feitiços">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={filter.q}
            onChange={(e) => set("q", e.target.value)}
            placeholder="Buscar pelo nome ou efeito"
            aria-label="Buscar feitiço"
            className="h-9 w-full rounded-md border bg-background pl-8 pr-2 text-sm outline-none focus:border-primary"
          />
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">{active ? `${count} de ${total}` : `${total} feitiços`}</span>
        {active && (
          <button type="button" onClick={() => setFilter({ cls: null, kind: "all", q: "" })} className="inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-3.5" /> Limpar
          </button>
        )}
      </div>
      {classes.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Classe">
          <button type="button" aria-pressed={!filter.cls} onClick={() => set("cls", null)} className={chip(!filter.cls)}>
            Todas as classes
          </button>
          {classes.map((c) => (
            <button key={c.name} type="button" aria-pressed={filter.cls === c.name} onClick={() => set("cls", filter.cls === c.name ? null : c.name)} className={chip(filter.cls === c.name)}>
              {t(c.name)} <span className="tabular-nums opacity-70">{c.spells.length}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo">
        {KIND_FILTERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter.kind === id} onClick={() => set("kind", id)} className={chip(filter.kind === id)}>
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function EditPlayerSpells({ player: sheet, setPlayer: setSheet, isEditMode }) {
  // Configurações da ficha → Editar classes e feitiços desligado: sem editar a forma dos feitiços.
  const shapeEdit = isEditMode && !sheet?.sheetPrefs?.lockShape;
  // Aqui as categorias próprias entram na lista como se fossem classes.
  const player = useMemo(() => foldCategories(sheet), [sheet]);
  const setPlayer = useMemo(() => categorySetter(setSheet), [setSheet]);
  const [organizing, setOrganizing] = useState(false);
  const [categoryDialog, setCategoryDialog] = useState(null); // null | "new" | categoria
  const { t } = useTranslate();
  const theme = useTheme();
  const secondary = theme.palette.secondary.main;

  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSpell, setSelectedSpell] = useState(null);
  // Filtro da lista: classe (ou categoria), tipo de feitiço e busca por nome ou efeito.
  const [filter, setFilter] = useState({ cls: null, kind: "all", q: "" });
  const [bookPickerOpen, setBookPickerOpen] = useState(false);

  const [openSpellDefaultModal, setOpenSpellDefaultModal] = useState(false);
  const [openSpellArcanistModal, setOpenSpellArcanistModal] = useState(false);
  const [openAlchemyRankModal, setOpenAlchemyRankModal] = useState(false);
  const [openAlchemyTargetModal, setOpenAlchemyTargetModal] = useState(false);
  const [openAlchemyEffectsModal, setOpenAlchemyEffectsModal] = useState(false);
  const [openInfusionModal, setOpenInfusionModal] = useState(false);
  const [openMagitechRankModal, setOpenMagitechRankModal] = useState(false);
  const [openGambleModal, setOpenGambleModal] = useState(false);
  const [openChantKeyModal, setOpenChantKeyModal] = useState(false);
  const [openChantToneModal, setOpenChantToneModal] = useState(false);
  const [openSymbolModal, setOpenSymbolModal] = useState(false);
  const [openSymbolSymbolsModal, setOpenSymbolSymbolsModal] = useState(false);
  const [openDancerModal, setOpenDancerModal] = useState(false);
  const [openDancerDancesModal, setOpenDancerDancesModal] = useState(false);
  const [openGiftModal, setOpenGiftModal] = useState(false);
  const [openGiftGiftsModal, setOpenGiftGiftsModal] = useState(false);
  const [openMutantModal, setOpenMutantModal] = useState(false);
  const [openMutantTherioformsModal, setOpenMutantTherioformsModal] = useState(false);
  const [openPilotModal, setOpenPilotModal] = useState(false);
  const [openPilotVehiclesModal, setOpenPilotVehiclesModal] = useState(false);
  const [openMagiseedModal, setOpenMagiseedModal] = useState(false);
  const [openMagiseedMagiseedsModal, setOpenMagiseedMagiseedsModal] = useState(false);
  const [openGourmetModal, setOpenGourmetModal] = useState(false);
  const [openGourmetCookingModal, setOpenGourmetCookingModal] = useState(false);
  const [openInvokerModal, setOpenInvokerModal] = useState(false);
  const [openInvokerInvocationsModal, setOpenInvokerInvocationsModal] = useState(false);
  const [openDeckModal, setOpenDeckModal] = useState(false);

  const [spellBeingEdited, setSpellBeingEdited] = useState(null);
  const [editingSpellClass, setEditingSpellClass] = useState(null);
  const [editingSpellIndex, setEditingSpellIndex] = useState(null);

  const [openCompendiumModal, setOpenCompendiumModal] = useState(false);

  const handleClassChange = (event, newValue) => {
    setSelectedClass(
      newValue
        ? player.classes.find((cls) => t(cls.name) === newValue)?.name
        : null
    );
    // Categoria própria só tem um tipo: já entra escolhido.
    setSelectedSpell(player.classes.find((cls) => t(cls.name) === newValue)?._category ? "default" : null);
  };

  const handleSpellChange = (event, newValue) => {
    setSelectedSpell(newValue);
  };

  const filteredSpells = selectedClass
    ? player.classes.find((cls) => cls.name === selectedClass)?.benefits
        .spellClasses || []
    : [];

  const addNewSpell = (spell, className = selectedClass) => {
    setPlayer((prev) => ({
      ...prev,
      classes: prev.classes.map((cls) => {
        if (cls.name === className) {
          if (spell === "default") {
            return {
              ...cls,
              spells: [
                ...cls.spells,
                {
                  spellType: spell,
                  name: "New Spell",
                  _new: true,
                  mp: 0,
                  maxTargets: 1,
                  targetDesc: "",
                  duration: "",
                  description: "",
                  isOffensive: false,
                  attr1: "dexterity",
                  attr2: "dexterity",
                  showInPlayerSheet: true,
                },
              ],
            };
          } else if (spell === "arcanist") {
            return {
              ...cls,
              spells: [
                ...cls.spells,
                {
                  spellType: spell,
                  name: "New Arcana",
                  _new: true,
                  domain: "",
                  description: "",
                  domainDesc: "",
                  merge: "",
                  mergeDesc: "",
                  dismiss: "",
                  dismissDesc: "",
                  showInPlayerSheet: true,
                },
              ],
            };
          } else if (spell === "arcanist-rework") {
            return {
              ...cls,
              spells: [
                ...cls.spells,
                {
                  spellType: spell,
                  name: "New Arcana",
                  _new: true,
                  domain: "",
                  description: "",
                  domainDesc: "",
                  merge: "",
                  mergeDesc: "",
                  pulse: "",
                  pulseDesc: "",
                  dismiss: "",
                  dismissDesc: "",
                  showInPlayerSheet: true,
                },
              ],
            };
          } else if (spell === "tinkerer-alchemy") {
            // Check if there's already a tinkerer-alchemy spell
            const hasTinkererAlchemy = cls.spells.some(
              (sp) => sp.spellType === "tinkerer-alchemy"
            );

            if (hasTinkererAlchemy) {
              if (window.electron) {
                window.electron.alert(
                  "You already have a tinkerer-alchemy spell"
                );
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }

              return cls;
            } else {
              // Add a new tinkerer-alchemy spell
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    // add from tinkererAlchemy const
                    ...tinkererAlchemy,
                  },
                ],
              };
            }
          } else if (spell === "tinkerer-infusion") {
            // Check if there's already a tinkerer-infusion spell
            const hasTinkererInfusion = cls.spells.some(
              (sp) => sp.spellType === "tinkerer-infusion"
            );

            if (hasTinkererInfusion) {
              if (window.electron) {
                window.electron.alert(
                  "You already have a tinkerer-infusion spell"
                );
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              // Add a new tinkerer-infusion spell
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    // add from tinkererAlchemy const
                    ...tinkererInfusion,
                  },
                ],
              };
            }
          } else if (spell === "tinkerer-magitech") {
            // Check if there's already a tinkerer-magitech spell
            const hasTinkererMagitech = cls.spells.some(
              (sp) => sp.spellType === "tinkerer-magitech"
            );

            if (hasTinkererMagitech) {
              if (window.electron) {
                window.electron.alert(
                  "You already have a tinkerer-magitech spell"
                );
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              // Add a new tinkerer-magitech spell
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    rank: 1,
                    magispheres: [],
                  },
                ],
              };
            }
          } else if (spell === "gamble") {
            // Add a new gamble spell
            return {
              ...cls,
              spells: [
                ...cls.spells,
                {
                  spellType: spell,
                  showInPlayerSheet: true,

                  spellName: "New Gamble",
                  mp: 10,
                  maxTargets: 2,
                  targetDesc: "Special",
                  duration: "Instantaneous",
                  attr: "will",
                  targets: [
                    {
                      rangeFrom: 1,
                      rangeTo: 6,
                      effect: "First Effect",
                      secondRoll: false,
                      secondEffects: [],
                    },
                    {
                      rangeFrom: 7,
                      rangeTo: 12,
                      effect: "Second Effect",
                      secondRoll: false,
                      secondEffects: [],
                    },
                  ],
                },
              ],
            };
          } else if (spell === "magichant") {
            // Check if there's already a magichant spell
            const hasMagichant = cls.spells.some(
              (sp) => sp.spellType === "magichant"
            );

            if (hasMagichant) {
              if (window.electron) {
                window.electron.alert("You already have a magichant spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              // Add a new magichant spell
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    keys: [],
                    tones: [],
                  },
                ],
              };
            }
          } else if (spell === "symbol") {
            // Check if there's already a symbol spell
            const hasSymbol = cls.spells.some(
              (sp) => sp.spellType === "symbol"
            );

            if (hasSymbol) {
              if (window.electron) {
                window.electron.alert("You already have a symbol spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              // Add a new symbol spell
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    symbols: [],
                  },
                ],
              };
            }
          } else if (spell === "dance") {
            // Check if there's already a dance spell
            const hasDance = cls.spells.some((sp) => sp.spellType === "dance");

            if (hasDance) {
              if (window.electron) {
                window.electron.alert("You already have a dance spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              // Add a new dance spell
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    dances: [],
                  },
                ],
              };
            }
          } else if (spell === "gift") {
            // Check if there's already a gift spell
            const hasGift = cls.spells.some((sp) => sp.spellType === "gift");
            if (hasGift) {
              if (window.electron) {
                window.electron.alert("You already have a gift spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              // Add a new gift spell
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    gifts: [],
                    clock: 0,
                  },
                ],
              };
            }
          } else if (spell === "therioform") {
            // Check if there's already a mutant spell
            const hasTherioform = cls.spells.some((sp) => sp.spellType === "therioform");
            if (hasTherioform) {
              if (window.electron) {
                window.electron.alert("You already have a mutant spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              // Add a new mutant spell
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    therioforms: [],
                  },
                ],
              };
            }
          } else if (spell === "pilot-vehicle") {
            // Check if there's already a pilot spell
            const hasPilot = cls.spells.some((sp) => sp.spellType === "pilot-vehicle");
            if (hasPilot) {
              if (window.electron) {
                window.electron.alert("You already have a pilot spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              // Add a new pilot spell
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    vehicles: [],
                  },
                ],
              };
            }
          } else if (spell === "magiseed") {
            const hasMagiseed = cls.spells.some((sp) => sp.spellType === "magiseed");
            if (hasMagiseed) {
              if (window.electron) {
                window.electron.alert("You already have a magiseed spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    showInPlayerSheet: true,
                    magiseeds: [],
                    currentMagiseed: null,
                    growthClock: 0,
                    gardenDescription: "",
                  },
                ],
              };
            }
          } else if (spell === "cooking") {
            const hasCooking = cls.spells.some((sp) => sp.spellType === "cooking");
            if (hasCooking) {
              if (window.electron) {
                window.electron.alert("You already have a cooking spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    spellName: "Cookbook",
                    cookbookEffects: [],
                    showInPlayerSheet: true,
                  },
                ],
              };
            }
          } else if (spell === "invocation") {
            const hasInvocation = cls.spells.some((sp) => sp.spellType === "invocation");
            if (hasInvocation) {
              if (window.electron) {
                window.electron.alert("You already have an invocation spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: spell,
                    spellName: "Invocation",
                    invocations: [],
                    activeWellsprings: [],
                    showInPlayerSheet: true,
                  },
                ],
              };
            }
          } else if (spell === "deck") {
            const hasDeck = cls.spells.some((sp) => sp.spellType === "deck");
            if (hasDeck) {
              if (window.electron) {
                window.electron.alert("You already have a deck spell");
              } else {
                appAlert("Este personagem já tem um feitiço desse tipo.");
              }
              return cls;
            } else {
              return {
                ...cls,
                spells: [
                  ...cls.spells,
                  {
                    spellType: "deck",
                    spellName: "Ace of Cards Deck",
                    suitConfiguration: {
                      Air: 'air',
                      Earth: 'earth',
                      Fire: 'fire',
                      Ice: 'ice'
                    },
                    cardsInDeck: 30,
                    hand: [],
                    discardPile: [],
                    showInPlayerSheet: true,
                  },
                ],
              };
            }
          } else {
            if (window.electron) {
              window.electron.alert(
                spell.toUpperCase() + " spell not implemented yet"
              );
            } else {
              appAlert("Este tipo de feitiço ainda não está disponível.");
            }

            return cls;
          }
        }
        return cls;
      }),
    }));

    // Numa categoria própria (ou pelo "+" de outro cartão) a seleção continua.
    if (className !== selectedClass || isCategory(className)) return;
    setSelectedClass(null);
    setSelectedSpell(null);
  };

  const addSpellFromCompendium = (spell) => {
    setPlayer((prev) => ({
      ...prev,
      classes: prev.classes.map((cls) => {
        if (cls.name === selectedClass) {
          if (spell.spellType === "default") {
            return {
              ...cls,
              spells: [
                ...cls.spells,
                {
                  spellType: spell.spellType,
                  name: t(spell.name),
                  mp: spell.mp,
                  maxTargets: spell.maxTargets,
                  targetDesc: t(spell.targetDesc),
                  duration: t(spell.duration),
                  description: t(spell.description),
                  isOffensive: spell.isOffensive,
                  attr1: spell.attr1,
                  attr2: spell.attr2,
                  isMagisphere: spell.isMagisphere || false,
                  showInPlayerSheet: true,
                },
              ],
            };
          } else if (spell.spellType === "gamble") {
            return {
              ...cls,
              spells: [
                ...cls.spells,
                {
                  spellType: spell.spellType,
                  spellName: t(spell.name),
                  mp: spell.mp,
                  maxTargets: spell.maxTargets,
                  targetDesc: t(spell.targetDesc),
                  duration: t(spell.duration),
                  attr: spell.attr,
                  targets: spell.targets,
                  isMagisphere: spell.isMagisphere || false,
                  showInPlayerSheet: true,
                },
              ],
            };
          }
        }
        return cls;
      }),
    }));
    // A seleção continua para poder adicionar vários feitiços seguidos.
  };

  const handleEditDefaultSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenSpellDefaultModal(true);
  };

  // Feitiço recém-criado: abre o editor na hora.
  useEffect(() => {
    for (const cls of player.classes || []) {
      const idx = (cls.spells || []).findIndex((sp) => sp && sp._new);
      if (idx >= 0) {
        const { _new, ...clean } = cls.spells[idx];
        if (String(clean.spellType).startsWith("arcanist")) handleEditArcanistSpell(clean, cls.name, idx);
        else handleEditDefaultSpell(clean, cls.name, idx);
        setPlayer((prev) => ({
          ...prev,
          classes: prev.classes.map((c) =>
            c.name === cls.name ? { ...c, spells: c.spells.map((sp, i) => (i === idx ? clean : sp)) } : c
          ),
        }));
        break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.classes]);

  const handleEditArcanistSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenSpellArcanistModal(true);
  };

  const handleEditAlchemyRank = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenAlchemyRankModal(true);
  };

  const handleEditAlchemyTarget = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenAlchemyTargetModal(true);
  };

  const handleEditAlchemyEffects = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenAlchemyEffectsModal(true);
  };

  const handleEditInfusionSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenInfusionModal(true);
  };

  const handleEditMagitechRank = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenMagitechRankModal(true);
  };

  const handleEditGambleSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenGambleModal(true);
  };

  const handleEditChantKey = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenChantKeyModal(true);
  };

  const handleEditChantTone = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenChantToneModal(true);
  };

  const handleEditSymbol = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenSymbolModal(true);
  };

  const handleEditSymbolSymbols = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenSymbolSymbolsModal(true);
  };

  const handleEditDanceSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenDancerModal(true);
  };

  const handleEditDancerDances = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenDancerDancesModal(true);
  };
  const handleEditGiftSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenGiftModal(true);
  };
  const handleEditGiftGifts = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenGiftGiftsModal(true);
  };
  const handleEditMutantSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenMutantModal(true);
  };
  const handleEditMutantTherioforms = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenMutantTherioformsModal(true);
  };

  const handleEditPilotSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenPilotModal(true);
  };

  const handleEditPilotVehicles = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenPilotVehiclesModal(true);
  };

  const handleEditMagiseedSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenMagiseedModal(true);
  };

  const handleEditGourmetSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenGourmetModal(true);
  };

  const handleEditGourmetCooking = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenGourmetCookingModal(true);
  };

  const handleEditInvokerSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenInvokerModal(true);
  };

  const handleEditInvokerInvocations = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenInvokerInvocationsModal(true);
  };

  const handleEditDeckSpell = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenDeckModal(true);
  };

  const handleDeckUpdate = (spellClass, spellIndex, updatedDeck) => {
    setPlayer(prev => ({
      ...prev,
      classes: prev.classes.map(cls => {
        if (cls.name === spellClass) {
          return {
            ...cls,
            spells: cls.spells.map((spell, idx) => 
              idx === spellIndex ? { ...spell, ...updatedDeck } : spell
            )
          };
        }
        return cls;
      })
    }));
  };

  const handleWellspringToggle = (className, spellIndex, wellspringName) => {
    setPlayer(prev => ({
      ...prev,
      classes: prev.classes.map(cls => {
        if (cls.name === className) {
          return {
            ...cls,
            spells: cls.spells.map((spell, idx) => {
              if (idx === spellIndex && spell.spellType === "invocation") {
                const currentWellsprings = spell.activeWellsprings || [];
                const hasInnerWellspring = spell.innerWellspring && spell.chosenWellspring;
                const isInnerWellspring = hasInnerWellspring && spell.chosenWellspring === wellspringName;
                
                // Don't allow toggling the inner wellspring
                if (isInnerWellspring) {
                  return spell;
                }
                
                let newWellsprings;
                
                if (currentWellsprings.includes(wellspringName)) {
                  // Remove wellspring
                  newWellsprings = currentWellsprings.filter(w => w !== wellspringName);
                } else {
                  // Add wellspring, but limit to 2
                  if (currentWellsprings.length < 2) {
                    newWellsprings = [...currentWellsprings, wellspringName];
                  } else {
                    // Replace the first wellspring with the new one
                    newWellsprings = [currentWellsprings[1], wellspringName];
                  }
                }
                
                return {
                  ...spell,
                  activeWellsprings: newWellsprings,
                };
              }
              return spell;
            })
          };
        }
        return cls;
      })
    }));
  };

  const handleEditMagiseedMagiseeds = (spell, spellClass, spellIndex) => {
    setSpellBeingEdited(spell);
    setEditingSpellClass(spellClass);
    setEditingSpellIndex(spellIndex);
    setOpenMagiseedMagiseedsModal(true);
  };

  const handleMagiseedChange = (spellClass, spellIndex, newMagiseed) => {
    setPlayer((prev) => ({
      ...prev,
      classes: prev.classes.map((cls) => {
        if (cls.name === spellClass) {
          return {
            ...cls,
            spells: cls.spells.map((spell, spellIdx) => {
              if (spellIdx === spellIndex && spell.spellType === "magiseed") {
                return {
                  ...spell,
                  currentMagiseed: newMagiseed,
                };
              }
              return spell;
            }),
          };
        }
        return cls;
      }),
    }));
  };

  const handleGrowthClockChange = (spellClass, spellIndex, newValue) => {
    setPlayer((prev) => ({
      ...prev,
      classes: prev.classes.map((cls) => {
        if (cls.name === spellClass) {
          return {
            ...cls,
            spells: cls.spells.map((spell, spellIdx) => {
              if (spellIdx === spellIndex && spell.spellType === "magiseed") {
                return {
                  ...spell,
                  growthClock: newValue,
                };
              }
              return spell;
            }),
          };
        }
        return cls;
      }),
    }));
  };

  const handleGiftClockChange = (spellClass, spellIndex, newValue) => {
    setPlayer((prev) => ({
      ...prev,
      classes: prev.classes.map((cls) => {
        if (cls.name === spellClass) {
          return {
            ...cls,
            spells: cls.spells.map((spell, spellIdx) => {
              if (spellIdx === spellIndex && spell.spellType === "gift") {
                return {
                  ...spell,
                  clock: newValue,
                };
              }
              return spell;
            }),
          };
        }
        return cls;
      }),
    }));
  };

  const handlePilotModuleChange = (spellClass, spellIndex, vehicleIndex, moduleIndex, field, value) => {
    setPlayer((prev) => ({
      ...prev,
      classes: prev.classes.map((cls) => {
        if (cls.name === spellClass) {
          return {
            ...cls,
            spells: cls.spells.map((spell, spellIdx) => {
              if (spellIdx === spellIndex && spell.spellType === "pilot-vehicle") {
                // Use the vehicleReducer logic to update the state
                const tempState = { 
                  currentVehicles: spell.vehicles,
                  showInPlayerSheet: spell.showInPlayerSheet
                };
                const action = {
                  type: VEHICLE_ACTIONS.UPDATE_MODULE,
                  payload: { vehicleIndex, moduleIndex, field, value, t }
                };
                const newState = vehicleReducer(tempState, action);
                
                return {
                  ...spell,
                  vehicles: newState.currentVehicles
                };
              }
              return spell;
            }),
          };
        }
        return cls;
      }),
    }));
  };

  const handlePilotVehicleChange = (spellClass, spellIndex, vehicleIndex, field, value) => {
    setPlayer((prev) => ({
      ...prev,
      classes: prev.classes.map((cls) => {
        if (cls.name === spellClass) {
          return {
            ...cls,
            spells: cls.spells.map((spell, spellIdx) => {
              if (spellIdx === spellIndex && spell.spellType === "pilot-vehicle") {
                const updatedVehicles = [...spell.vehicles];
                
                if (field === "enabled") {
                  // Only one vehicle can be enabled at a time
                  updatedVehicles.forEach((vehicle, idx) => {
                    vehicle.enabled = idx === vehicleIndex ? value : false;
                  });
                }
                
                return {
                  ...spell,
                  vehicles: updatedVehicles,
                };
              }
              return spell;
            }),
          };
        }
        return cls;
      }),
    }));
  };

  // Tipos que guardam uma coleção (símbolos, danças, dons…): o catálogo do livro fica na janela própria de cada um.
  const CATALOGS = {
    symbol: { open: handleEditSymbolSymbols, what: "os símbolos", book: "Atlas: Alta Fantasia" },
    dance: { open: handleEditDancerDances, what: "as danças", book: "Atlas: Alta Fantasia" },
    magichant: { open: handleEditChantKey, what: "as escalas e os tons do magicanto", book: "Atlas: Alta Fantasia" },
    gift: { open: handleEditGiftGifts, what: "os dons", book: "Atlas: Tecno Fantasia" },
    therioform: { open: handleEditMutantTherioforms, what: "as terioformas", book: "Atlas: Tecno Fantasia" },
    "pilot-vehicle": { open: handleEditPilotVehicles, what: "os veículos", book: "Atlas: Tecno Fantasia" },
    magiseed: { open: handleEditMagiseedMagiseeds, what: "as magissementes", book: "Atlas: Fantasia Natural" },
    cooking: { open: handleEditGourmetCooking, what: "os ingredientes e pratos", book: "Atlas: Fantasia Natural" },
    invocation: { open: handleEditInvokerInvocations, what: "as invocações", book: "Atlas: Fantasia Natural" },
    deck: { open: handleEditDeckSpell, what: "o baralho", book: "Codex Extra" },
    gamble: { open: handleEditGambleSpell, what: "a Aposta", book: "Livro Básico" },
    "tinkerer-alchemy": { open: handleEditAlchemyEffects, what: "os efeitos de alquimia", book: "Livro Básico" },
    "tinkerer-infusion": { open: handleEditInfusionSpell, what: "as infusões", book: "Livro Básico" },
    "tinkerer-magitech": { open: handleEditMagitechRank, what: "o nível de magitecnologia", book: "Livro Básico" },
  };
  const pendingCatalog = React.useRef(null);

  /** Abre o catálogo do tipo: usa o que já existe na classe ou cria e abre. */
  const openCatalog = (type) => {
    const cls = player.classes.find((c) => c.name === selectedClass);
    const idx = (cls?.spells || []).findIndex((sp) => sp.spellType === type);
    if (idx >= 0) {
      CATALOGS[type].open(cls.spells[idx], cls.name, idx);
      setSelectedClass(null);
      setSelectedSpell(null);
    } else {
      pendingCatalog.current = { cls: selectedClass, type };
      addNewSpell(type);
    }
  };

  // Recém-criado pelo catálogo: abre a janela de escolha assim que existir.
  useEffect(() => {
    const p = pendingCatalog.current;
    if (!p) return;
    const cls = (player.classes || []).find((c) => c.name === p.cls);
    const idx = (cls?.spells || []).findIndex((sp) => sp.spellType === p.type);
    if (idx >= 0) {
      pendingCatalog.current = null;
      CATALOGS[p.type].open(cls.spells[idx], cls.name, idx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.classes]);

  const handleSaveEditedSpell = (spellIndex, editedSpell) => {
    setPlayer((prev) => ({
      ...prev,
      classes: prev.classes.map((cls) => {
        if (cls.name === editingSpellClass) {
          return {
            ...cls,
            spells: cls.spells.map((spell, index) => {
              if (index === spellIndex) {
                return editedSpell;
              }
              return spell;
            }),
          };
        }
        return cls;
      }),
    }));

    closeModals();
  };

  const handleDeleteSpell = (spellIndex) => {
    const ci = player.classes.findIndex((cls) => cls.name === editingSpellClass);
    const spell = player.classes[ci]?.spells?.[spellIndex];
    if (spell) removeAt(setPlayer, ["classes", ci, "spells"], spellIndex, t(spell.name || spell.spellName || "") || "feitiço");
    closeModals();
  };

  const closeModals = () => {
    setOpenSpellDefaultModal(false);
    setOpenSpellArcanistModal(false);
    setOpenAlchemyRankModal(false);
    setOpenAlchemyTargetModal(false);
    setOpenAlchemyEffectsModal(false);
    setOpenInfusionModal(false);
    setOpenGambleModal(false);
    setSpellBeingEdited(null);
    setOpenMagitechRankModal(false);
    setOpenChantKeyModal(false);
    setOpenChantToneModal(false);
    setOpenSymbolModal(false);
    setOpenSymbolSymbolsModal(false);
    setOpenDancerModal(false);
    setOpenDancerDancesModal(false);
    setOpenGiftModal(false);
    setOpenGiftGiftsModal(false);
    setOpenMutantModal(false);
    setOpenMutantTherioformsModal(false);
    setOpenPilotModal(false);
    setOpenPilotVehiclesModal(false);
    setOpenMagiseedModal(false);
    setOpenMagiseedMagiseedsModal(false);
    setOpenGourmetModal(false);
    setOpenGourmetCookingModal(false);
    setOpenInvokerModal(false);
    setOpenInvokerInvocationsModal(false);
    setOpenDeckModal(false);
    setEditingSpellClass(null);
  };

  const casterClasses = player.classes.filter((cls) => cls.benefits?.spellClasses?.length > 0);
  const filtering = !!(filter.cls || filter.kind !== "all" || filter.q.trim());
  const query = filter.q.trim().toLowerCase();
  // O índice de cada feitiço continua o da lista (as ações usam ele): quem não passa no filtro só não aparece.
  const spellMatches = (sp) => {
    if (!filtering) return true;
    const kind = spellKind(sp);
    if (filter.kind !== "all" && kind !== filter.kind) return false;
    if (query) {
      const text = [sp.name, sp.spellName, sp.description, sp.targetDesc, sp.duration].filter(Boolean).map((x) => String(t(String(x)))).join(" ").toLowerCase();
      if (!text.includes(query)) return false;
    }
    return true;
  };
  const shownCount = player.classes.reduce((n, c) => n + (!filter.cls || filter.cls === c.name ? (c.spells || []).filter(spellMatches).length : 0), 0);
  const totalSpells = player.classes.reduce((n, c) => n + (c.spells?.length || 0), 0);
  const withSpells = player.classes.filter((c) => c.spells?.length);
  const canOrganize = withSpells.length > 1 || withSpells.some((c) => movableIn(c, SPELL_TYPE_LABELS).length > 0);
  const typeLabel = (k) => SPELL_TYPE_LABELS[k] || k;
  const isCategory = (name) => !!player.classes.find((c) => c.name === name)?._category;
  const saveCategory = (name) => {
    if (categoryDialog === "new") {
      setSheet((p) => ({ ...p, spellCategories: [...(p.spellCategories || []), newCategory(name)] }));
      setSelectedClass(name);
      setSelectedSpell("default");
    } else {
      if (selectedClass === categoryDialog.name) setSelectedClass(name);
      setSheet((p) => ({ ...p, spellCategories: p.spellCategories.map((c) => (c.id === categoryDialog.id ? { ...c, name } : c)) }));
    }
  };
  const removeCategory = (cat) => {
    const i = (sheet.spellCategories || []).findIndex((c) => c.id === cat.id);
    if (i < 0) return;
    if (selectedClass === cat.name) handleClassChange(null, null);
    removeAt(setSheet, ["spellCategories"], i, cat.name);
  };
  /** Tipo que o "+" do cartão cria direto (os demais passam pelo catálogo). */
  const quickType = (cls) => ["default", "arcanist", "arcanist-rework"].find((k) => cls.benefits?.spellClasses?.includes(k));
  const cardActions = (cls) => {
    if (!isEditMode) return null;
    const type = quickType(cls);
    return (
      <div className="flex shrink-0 items-center gap-1">
        {type && (
          <UIButton size="sm" variant="outline" aria-label={`Novo ${type === "default" ? "feitiço" : "Arcano"} em ${t(cls.name)}`} onClick={() => addNewSpell(type, cls.name)}>
            <Plus /> <span className="hidden sm:inline">{type === "default" ? "Feitiço" : "Arcano"}</span>
          </UIButton>
        )}
        {cls._category && shapeEdit && (
          <CardMenu
            label={`Mais ações de ${cls.name}`}
            items={({ Item, Sep }) => (
              <>
                <Item onSelect={() => setCategoryDialog(cls)}><Pencil /> Renomear</Item>
                <Sep />
                <Item variant="destructive" onSelect={() => removeCategory(cls)}><Trash2 /> Excluir categoria</Item>
              </>
            )}
          />
        )}
      </div>
    );
  };

  return (
    <div className="tw flex flex-col gap-3">
      <SpellErrataNotice player={player} setPlayer={setPlayer} isEditMode={isEditMode} />
      {isEditMode && (
        <SectionCard
          icon={WandSparkles}
          title="Feitiços"
          subtitle={totalSpells ? `${totalSpells} no total · escolha onde adicionar` : "Escolha onde adicionar"}
          action={
            canOrganize && !organizing && (
              <UIButton size="sm" variant="outline" onClick={() => setOrganizing(true)}><ArrowUpDown /> Organizar</UIButton>
            )
          }
        >
            <div className="space-y-3">
              {casterClasses.length === 0 && (
                <p className="m-0 rounded-xl border border-dashed px-4 py-4 text-center text-sm text-muted-foreground">
                  Nenhuma classe do personagem conjura feitiços. Defina os <b>tipos de feitiço</b> de uma classe na aba Classes ou crie uma categoria sua no “+”.
                </p>
              )}
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">1. Classe ou categoria</p>
                <div className="flex flex-wrap gap-1.5">
                  {casterClasses.map((cls) => {
                    const on = selectedClass === cls.name;
                    return (
                      <button
                        key={cls.name}
                        type="button"
                        onClick={() => handleClassChange(null, on ? null : t(cls.name))}
                        className={cn(
                          "rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
                          on ? "border-primary bg-primary text-primary-foreground shadow-sm" : "hover:border-primary/50 hover:bg-muted"
                        )}
                      >
                        {t(cls.name)}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setCategoryDialog("new")}
                    className="flex items-center gap-1 rounded-lg border border-dashed px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    <Plus className="size-4" /> Nova categoria
                  </button>
                </div>
              </div>
              {selectedClass && !isCategory(selectedClass) && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">2. Tipo</p>
                  <div className="flex flex-wrap gap-1.5">
                    {filteredSpells.map((sp) => {
                      const on = selectedSpell === sp;
                      return (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => handleSpellChange(null, on ? null : sp)}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                            on ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground hover:border-primary/50 hover:text-foreground"
                          )}
                        >
                          {typeLabel(sp)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {selectedClass && selectedSpell && (() => {
                const catalog = CATALOGS[selectedSpell];
                const isArcana = String(selectedSpell).startsWith("arcanist");
                const existing = (player.classes.find((c) => c.name === selectedClass)?.spells || []).some((sp) => sp.spellType === selectedSpell);
                const own = isCategory(selectedClass);
                const bookCount = selectedSpell === "default" ? bookSpellsFor(selectedClass, own).length : 0;
                const magis = isMagisphereClass(selectedClass);
                const Option = ({ icon: Icon, title, desc, onClick, disabled, primary }) => (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={onClick}
                    className="group flex items-start gap-3 rounded-xl border p-3 text-left transition-colors hover:border-primary/60 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-border disabled:hover:bg-transparent"
                  >
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl shadow-sm", primary ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
                      <Icon className="size-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">{title}</span>
                      <span className="block text-xs text-muted-foreground">{desc}</span>
                    </span>
                  </button>
                );
                return (
                  <div className="space-y-1.5 border-t pt-3">
                    <p className="text-xs font-medium text-muted-foreground">{own ? "2" : "3"}. Como adicionar</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {catalog ? (
                        <Option
                          primary
                          icon={BookOpen}
                          title={existing ? `Abrir ${typeLabel(selectedSpell)}` : "Escolher do livro"}
                          desc={`Abre ${catalog.what} do ${catalog.book} para marcar o que o personagem tem${existing ? " (já está na ficha)" : ""}. Também dá para criar itens próprios lá.`}
                          onClick={() => openCatalog(selectedSpell)}
                        />
                      ) : (
                        <>
                          <Option
                            primary
                            icon={Plus}
                            title="Criar do zero"
                            desc={
                              isArcana
                                ? "Arcano em branco. No editor dá para escolher um Arcano dos livros e preencher tudo."
                                : "Feitiço em branco: você define nome, custo, alvo, duração e efeito. O editor abre em seguida."
                            }
                            onClick={() => addNewSpell(selectedSpell)}
                          />
                          {selectedSpell === "default" && (
                            <Option
                              icon={BookOpen}
                              title={own ? "Escolher dos livros" : magis ? "Criar magisferas" : "Escolher da classe"}
                              desc={
                                own
                                  ? `${bookCount} feitiços prontos, de todas as listas. Adicione vários de uma vez e edite depois.`
                                  : bookCount
                                  ? magis
                                    ? `${bookCount} feitiços das listas de Elementalista, Entropista e Espiritualista para guardar em magisferas.`
                                    : `${bookCount} feitiços prontos de ${t(selectedClass)} no livro, com ícone e prévia. Adicione vários de uma vez.`
                                  : selectedClass === "Chimerist"
                                    ? "O Quimerista aprende feitiços das criaturas que estuda: crie cada um do zero."
                                    : `Ainda não há feitiços prontos de ${t(selectedClass)} cadastrados. Use “Criar do zero”.`
                              }
                              disabled={!bookCount}
                              onClick={() => setBookPickerOpen(true)}
                            />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
              {(!selectedClass || !selectedSpell) && (
                <p className="border-t pt-3 text-xs text-muted-foreground">
                  {!selectedClass ? "Escolha uma classe ou categoria acima, ou crie uma nova." : "Escolha o tipo acima."}
                </p>
              )}
            </div>
        </SectionCard>
      )}
      {isEditMode && organizing && canOrganize && (
        <OrganizeSpells player={player} setPlayer={setPlayer} setSheet={setSheet} labels={SPELL_TYPE_LABELS} onDone={() => setOrganizing(false)} />
      )}
      {totalSpells === 0 && !sheet.spellCategories?.length && (
        <div className="rounded-2xl border border-dashed bg-card/50 px-4 py-10 text-center">
          <WandSparkles className="mx-auto mb-2 size-8 text-muted-foreground/60" />
          <p className="text-sm font-medium">Nenhum feitiço ainda</p>
        </div>
      )}
      {totalSpells > 0 && (
        <SpellFilter
          classes={orderByOwner(player, player.classes).filter((c) => c.spells?.length && (c._category || c.benefits?.spellClasses?.length))}
          filter={filter}
          setFilter={setFilter}
          count={shownCount}
          total={totalSpells}
          t={t}
        />
      )}
      {filtering && shownCount === 0 && (
        <p className="m-0 rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Nenhum feitiço com esse filtro.</p>
      )}
      {orderByOwner(player, player.classes)
        .filter((cls) => cls._category || (cls.spells && cls.spells.length > 0))
        .filter(
          (cls) =>
            cls.benefits.spellClasses && cls.benefits.spellClasses.length > 0
        )
        .filter((cls) => !filtering || (cls.spells || []).some((sp) => (!filter.cls || filter.cls === cls.name) && spellMatches(sp)))
        .map((cls) => {
          const spellTypeHeaders = {
            default: false,
            arcanist: false,
            arcanistRework: false,
            tinkererAlchemy: false,
            tinkererInfusion: false,
            tinkererMagitech: false,
            gamble: false,
            magichant: false,
            symbol: false,
            dance: false,
            gift: false,
            therioform: false,
            pilot: false,
            magiseed: false,
            cooking: false,
            invocation: false,
            deck: false,
          };

          return (
            <React.Fragment key={cls.name}>
              <SectionCard
                icon={WandSparkles}
                title={t(cls.name)}
                subtitle={`${cls._category ? "Categoria própria · " : ""}${cls.spells.length} ${cls.spells.length === 1 ? "item" : "itens"} de magia`}
                action={cardActions(cls)}
                className="spells-class-card"
              >
                <div>
                    {cls.spells.length === 0 && (
                      <p className="m-0 py-2 text-center text-sm text-muted-foreground">
                        {isEditMode ? "Nenhum feitiço aqui ainda. Use o “+” para criar o primeiro." : "Nenhum feitiço aqui ainda."}
                      </p>
                    )}
                    {cls.spells
                      .sort((a, b) => a.spellType.localeCompare(b.spellType))
                      .map((spell, index) => !spellMatches(spell) ? null : (
                        <React.Fragment key={index}>
                          <div
                            style={{
                              marginTop:
                                index === 0 ||
                                spell.spellType === "default" ||
                                spell.spellType === "gamble" ||
                                String(spell.spellType).startsWith("arcanist")
                                  ? 0
                                  : 50,
                            }}
                          >
                            {spell.spellType === "default" &&
                              !cls._category &&
                              !spellTypeHeaders.default && (
                                <>
                                  <CustomHeader2
                                    headerText={t("Default Spells")}
                                  />
                                  {(spellTypeHeaders.default = true)}
                                </>
                              )}
                            {spell.spellType === "arcanist" &&
                              !spellTypeHeaders.arcanist && (
                                <>
                                  <CustomHeader2 headerText="Arcanos" />
                                  {(spellTypeHeaders.arcanist = true)}
                                </>
                              )}
                            {spell.spellType === "arcanist-rework" &&
                              !spellTypeHeaders.arcanistRework && (
                                <>
                                  <CustomHeader2
                                    headerText={t("Arcana - Rework")}
                                  />
                                  {(spellTypeHeaders.arcanistRework = true)}
                                </>
                              )}
                            {spell.spellType === "tinkerer-alchemy" &&
                              !spellTypeHeaders.tinkererAlchemy && (
                                <>
                                  <CustomHeader2 headerText={t("Alchemy")} />
                                  {(spellTypeHeaders.tinkererAlchemy = true)}
                                </>
                              )}
                            {spell.spellType === "tinkerer-infusion" &&
                              !spellTypeHeaders.tinkererInfusion && (
                                <>
                                  <CustomHeader2 headerText={t("Infusions")} />
                                  {(spellTypeHeaders.tinkererInfusion = true)}
                                </>
                              )}
                            {spell.spellType === "tinkerer-magitech" &&
                              !spellTypeHeaders.tinkererMagitech && (
                                <>
                                  <CustomHeader2 headerText={t("Magitech")} />
                                  {(spellTypeHeaders.tinkererMagitech = true)}
                                </>
                              )}
                            {spell.spellType === "gamble" &&
                              !spellTypeHeaders.gamble && (
                                <>
                                  <CustomHeader2 headerText={t("Gamble")} />
                                  {(spellTypeHeaders.gamble = true)}
                                  <GambleExplain />
                                </>
                              )}
                            {spell.spellType === "magichant" &&
                              !spellTypeHeaders.magichant && (
                                <>
                                  <CustomHeader2 headerText={t("Magichant")} />
                                  {(spellTypeHeaders.magichant = true)}
                                </>
                              )}
                            {spell.spellType === "symbol" &&
                              !spellTypeHeaders.symbol && (
                                <>
                                  <CustomHeader2
                                    headerText={t("symbol_symbol")}
                                  />
                                  {(spellTypeHeaders.symbol = true)}
                                </>
                              )}
                            {spell.spellType === "dance" &&
                              !spellTypeHeaders.dance && (
                                <>
                                  <CustomHeader2
                                    headerText={t("dance_dance")}
                                  />
                                  {(spellTypeHeaders.dance = true)}
                                </>
                              )}
                            {spell.spellType === "gift" &&
                              !spellTypeHeaders.gift && (
                                <>
                                  <CustomHeader2
                                    headerText={t("esper_gift")}
                                  />
                                  {(spellTypeHeaders.gift = true)}
                                </>
                              )}
                            {spell.spellType === "therioform" &&
                              !spellTypeHeaders.therioform && (
                                <>
                                  <CustomHeader2
                                    headerText={t("mutant_therioforms")}
                                  />
                                  {(spellTypeHeaders.therioform = true)}
                                </>
                              )}
                            {spell.spellType === "pilot-vehicle" &&
                              !spellTypeHeaders.pilot && (
                                <>
                                  <CustomHeader2
                                    headerText={t("pilot_vehicles")}
                                  />
                                  {(spellTypeHeaders.pilot = true)}
                                </>
                              )}
                            {spell.spellType === "magiseed" &&
                              !spellTypeHeaders.magiseed && (
                                <>
                                  <CustomHeader2
                                    headerText={t("magiseed_garden")}
                                  />
                                  {(spellTypeHeaders.magiseed = true)}
                                </>
                              )}
                            {spell.spellType === "cooking" &&
                              !spellTypeHeaders.cooking && (
                                <>
                                  <CustomHeader2
                                    headerText={t("gourmet_cookbook")}
                                  />
                                  {(spellTypeHeaders.cooking = true)}
                                </>
                              )}
                            {spell.spellType === "invocation" &&
                              !spellTypeHeaders.invocation && (
                                <>
                                  <CustomHeader2
                                    headerText={t("invoker_invocation")}
                                  />
                                  {(spellTypeHeaders.invocation = true)}
                                </>
                              )}
                            {spell.spellType === "deck" &&
                              !spellTypeHeaders.deck && (
                                <>
                                  <CustomHeader2
                                    headerText={t("ace_deck_of_cards")}
                                  />
                                  {(spellTypeHeaders.deck = true)}
                                </>
                              )}
                          </div>
                          {spell.spellType === "default" && (
                            <SpellDefault
                              spell={spell}
                              spellName={spell.name}
                              mp={spell.mp}
                              maxTargets={spell.maxTargets}
                              targetDesc={spell.targetDesc}
                              duration={spell.duration}
                              description={spell.description}
                              onEdit={() =>
                                handleEditDefaultSpell(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                              isOffensive={spell.isOffensive}
                              attr1={spell.attr1}
                              attr2={spell.attr2}
                              isMagisphere={spell.isMagisphere || false}
                              showInPlayerSheet={
                                spell.showInPlayerSheet ||
                                spell.showInPlayerSheet === undefined
                              }
                              index={index}
                              key={index}
                            />
                          )}
                          {spell.spellType === "arcanist" && (
                            <SpellArcanist
                              arcana={spell}
                              rework={false}
                              key={index}
                              onEdit={() =>
                                handleEditArcanistSpell(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "arcanist-rework" && (
                            <SpellArcanist
                              arcana={spell}
                              rework={true}
                              key={index}
                              onEdit={() =>
                                handleEditArcanistSpell(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "tinkerer-alchemy" && (
                            <SpellTinkererAlchemy
                              alchemy={spell}
                              key={index}
                              onEditRank={() => {
                                handleEditAlchemyRank(spell, cls.name, index);
                              }}
                              onEditTargets={() => {
                                handleEditAlchemyTarget(spell, cls.name, index);
                              }}
                              onEditEffects={() => {
                                handleEditAlchemyEffects(
                                  spell,
                                  cls.name,
                                  index
                                );
                              }}
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "tinkerer-infusion" && (
                            <SpellTinkererInfusion
                              infusion={spell}
                              key={index}
                              onEdit={() =>
                                handleEditInfusionSpell(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "tinkerer-magitech" && (
                            <SpellTinkererMagitech
                              magitech={spell}
                              key={index}
                              onEdit={() =>
                                handleEditMagitechRank(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "gamble" && (
                            <SpellEntropistGamble
                              gamble={spell}
                              key={index}
                              onEdit={() =>
                                handleEditGambleSpell(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "magichant" && (
                            <SpellChanter
                              magichant={spell}
                              key={index}
                              player={player}
                              onEditKeys={() =>
                                handleEditChantKey(spell, cls.name, index)
                              }
                              onEditTones={() =>
                                handleEditChantTone(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "symbol" && (
                            <SpellSymbolist
                              symbol={spell}
                              key={index}
                              onEdit={() =>
                                handleEditSymbol(spell, cls.name, index)
                              }
                              onEditSymbols={() =>
                                handleEditSymbolSymbols(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                              player={player}
                              onChangeActive={(active) =>
                                handleDeckUpdate(cls.name, index, { active })
                              }
                              onSpendIp={(n) =>
                                setPlayer((p) => ({
                                  ...p,
                                  stats: { ...p.stats, ip: { ...p.stats.ip, current: Math.max(0, p.stats.ip.current - n) } },
                                }))
                              }
                            />
                          )}
                          {spell.spellType === "dance" && (
                            <SpellDancer
                              dance={spell}
                              key={index}
                              onEdit={() =>
                                handleEditDanceSpell(spell, cls.name, index)
                              }
                              onEditDances={() =>
                                handleEditDancerDances(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "gift" && (
                            <SpellGift
                              gift={spell}
                              key={index}
                              onEdit={() =>
                                handleEditGiftSpell(spell, cls.name, index)
                              }
                              onEditGifts={() =>
                                handleEditGiftGifts(spell, cls.name, index)
                              }
                              onClockChange={(newValue) =>
                                handleGiftClockChange(cls.name, index, newValue)
                              }
                              onUpdate={(patch) => handleDeckUpdate(cls.name, index, patch)}
                              onSpendMp={(n) =>
                                setPlayer((p) => ({
                                  ...p,
                                  stats: { ...p.stats, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - n) } },
                                }))
                              }
                              player={player}
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "therioform" && (
                            <SpellMutant
                              mutant={spell}
                              key={index}
                              onEdit={() =>
                                handleEditMutantSpell(spell, cls.name, index)
                              }
                              onEditTherioforms={() =>
                                handleEditMutantTherioforms(spell, cls.name, index)
                              }
                              onUpdate={(patch) => handleDeckUpdate(cls.name, index, patch)}
                              setPlayer={setPlayer}
                              player={player}
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "pilot-vehicle" && (
                            <SpellPilot
                              pilot={spell}
                              key={index}
                              onEdit={() =>
                                handleEditPilotSpell(spell, cls.name, index)
                              }
                              onEditVehicles={() =>
                                handleEditPilotVehicles(spell, cls.name, index)
                              }
                              onModuleChange={(vehicleIndex, moduleIndex, field, value) =>
                                handlePilotModuleChange(cls.name, index, vehicleIndex, moduleIndex, field, value)
                              }
                              onVehicleChange={(vehicleIndex, field, value) =>
                                handlePilotVehicleChange(cls.name, index, vehicleIndex, field, value)
                              }
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "magiseed" && (
                            <SpellMagiseed
                              magiseed={spell}
                              key={index}
                              onEdit={() =>
                                handleEditMagiseedSpell(spell, cls.name, index)
                              }
                              onEditMagiseeds={() =>
                                handleEditMagiseedMagiseeds(spell, cls.name, index)
                              }
                              onMagiseedChange={(newMagiseed) =>
                                handleMagiseedChange(cls.name, index, newMagiseed)
                              }
                              onGrowthClockChange={(newValue) =>
                                handleGrowthClockChange(cls.name, index, newValue)
                              }
                              onUpdate={(patch) => handleDeckUpdate(cls.name, index, patch)}
                              onSpendMp={(n) =>
                                setPlayer((p) => ({
                                  ...p,
                                  stats: { ...p.stats, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - n) } },
                                }))
                              }
                              player={player}
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "cooking" && (
                            <SpellGourmet
                              spell={spell}
                              key={`${cls.name}-cooking-${index}-${spell.spellName}-${JSON.stringify(spell.cookbookEffects)}`}
                              onEdit={() =>
                                handleEditGourmetSpell(spell, cls.name, index)
                              }
                              onEditCooking={() =>
                                handleEditGourmetCooking(spell, cls.name, index)
                              }
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "invocation" && (
                            <SpellInvoker
                              invoker={spell}
                              key={`${cls.name}-invocation-${index}-${spell.spellName}-${JSON.stringify(spell.invocations)}-${JSON.stringify(spell.activeWellsprings)}`}
                              onEdit={() =>
                                handleEditInvokerSpell(spell, cls.name, index)
                              }
                              onEditInvocations={() =>
                                handleEditInvokerInvocations(spell, cls.name, index)
                              }
                              onWellspringToggle={(wellspringName) =>
                                handleWellspringToggle(cls.name, index, wellspringName)
                              }
                              onUpdate={(patch) => handleDeckUpdate(cls.name, index, patch)}
                              onSpendMp={(n) =>
                                setPlayer((p) => ({
                                  ...p,
                                  stats: { ...p.stats, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - n) } },
                                }))
                              }
                              player={player}
                              index={index}
                              isEditMode={shapeEdit}
                            />
                          )}
                          {spell.spellType === "deck" && (
                            <SpellDeck
                              deck={spell}
                              key={`${cls.name}-deck-${index}-${spell.spellName}`}
                              onEdit={() =>
                                handleEditDeckSpell(spell, cls.name, index)
                              }
                              onDeckUpdate={(updatedDeck) =>
                                handleDeckUpdate(cls.name, index, updatedDeck)
                              }
                              isEditMode={shapeEdit}
                              player={player}
                              onSpendMp={(n) =>
                                setPlayer((p) => ({
                                  ...p,
                                  stats: { ...p.stats, mp: { ...p.stats.mp, current: Math.min(p.stats.mp.max, Math.max(0, p.stats.mp.current - n)) } },
                                }))
                              }
                            />
                          )}
                        </React.Fragment>
                      ))}
                </div>
              </SectionCard>
            </React.Fragment>
          );
        })}
      <SpellDefaultModal
        isEditMode={isEditMode}
        open={openSpellDefaultModal}
        onClose={() => {
          setOpenSpellDefaultModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={handleDeleteSpell}
        spell={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellArcanistModal
        open={openSpellArcanistModal}
        onClose={() => {
          setOpenSpellArcanistModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={handleDeleteSpell}
        spell={{ ...spellBeingEdited, index: editingSpellIndex }}
        isRework={spellBeingEdited?.spellType === "arcanist-rework"}
        playtest={!!player.playtest}
      />
      <SpellTinkererAlchemyRankModal
        open={openAlchemyRankModal}
        onClose={() => {
          setOpenAlchemyRankModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={handleDeleteSpell}
        alchemy={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellTinkererAlchemyTargetModal
        open={openAlchemyTargetModal}
        onClose={() => {
          setOpenAlchemyTargetModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        alchemy={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellTinkererAlchemyEffectsModal
        open={openAlchemyEffectsModal}
        onClose={() => {
          setOpenAlchemyEffectsModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        alchemy={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellTinkererInfusionModal
        open={openInfusionModal}
        onClose={() => {
          setOpenInfusionModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={handleDeleteSpell}
        infusion={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellTinkererMagitechRankModal
        open={openMagitechRankModal}
        onClose={() => {
          setOpenMagitechRankModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={handleDeleteSpell}
        magitech={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellEntropistGambleModal
        open={openGambleModal}
        onClose={() => {
          setOpenGambleModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={handleDeleteSpell}
        gamble={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellChantLearnModal
        open={openChantKeyModal || openChantToneModal}
        tab={openChantToneModal ? "tones" : "keys"}
        player={player}
        onClose={() => {
          setOpenChantKeyModal(false);
          setOpenChantToneModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={handleDeleteSpell}
        magichant={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellSymbolistModal
        open={openSymbolModal}
        onClose={() => {
          setOpenSymbolModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={handleDeleteSpell}
        symbol={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellSymbolistSymbolsModal
        open={openSymbolSymbolsModal}
        onClose={() => {
          setOpenSymbolSymbolsModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        symbol={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellDancerModal
        open={openDancerModal}
        onClose={() => {
          setOpenDancerModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={handleDeleteSpell}
        dance={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellDancerDancesModal
        open={openDancerDancesModal}
        onClose={() => {
          setOpenDancerDancesModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        dance={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellGiftModal
        open={openGiftModal}
        onClose={() => {
          setOpenGiftModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={(spellIndex) =>
          handleDeleteSpell(spellIndex, editingSpellClass)
        }
        gift={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellGiftGiftsModal
        open={openGiftGiftsModal}
        onClose={() => {
          setOpenGiftGiftsModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        gift={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellMutantModal
        open={openMutantModal}
        onClose={() => {
          setOpenMutantModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={(spellIndex) =>
          handleDeleteSpell(spellIndex, editingSpellClass)
        }
        mutant={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellMutantTherioformsModal
        open={openMutantTherioformsModal}
        onClose={() => {
          setOpenMutantTherioformsModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        mutant={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellPilotModal
        open={openPilotModal}
        onClose={() => {
          setOpenPilotModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={(spellIndex) =>
          handleDeleteSpell(spellIndex, editingSpellClass)
        }
        pilot={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellPilotVehiclesModal
        open={openPilotVehiclesModal}
        onClose={() => {
          setOpenPilotVehiclesModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        pilot={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellMagiseedModal
        open={openMagiseedModal}
        onClose={() => {
          setOpenMagiseedModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={(spellIndex) =>
          handleDeleteSpell(spellIndex, editingSpellClass)
        }
        magiseed={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellMagiseedMagiseedsModal
        open={openMagiseedMagiseedsModal}
        onClose={() => {
          setOpenMagiseedMagiseedsModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        magiseed={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellGourmetModal
        open={openGourmetModal}
        onClose={() => {
          setOpenGourmetModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={(spellIndex) =>
          handleDeleteSpell(spellIndex, editingSpellClass)
        }
        spell={{ ...spellBeingEdited, index: editingSpellIndex }}
        player={player}
        onPlayerUpdate={setPlayer}
      />
      <SpellGourmetCookingModal
        open={openGourmetCookingModal}
        onClose={() => {
          setOpenGourmetCookingModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={(cookbookEffects, inventory, spellData) => {
          const updatedSpell = { 
            ...spellBeingEdited, 
            cookbookEffects,
            ingredientInventory: inventory || [],
            ...spellData
          };
          handleSaveEditedSpell(editingSpellIndex, updatedSpell);
        }}
        cookbookEffects={spellBeingEdited?.cookbookEffects || []}
        ingredientInventory={spellBeingEdited?.ingredientInventory || []}
        player={player}
        onPlayerUpdate={setPlayer}
        spell={spellBeingEdited}
      />
      <SpellInvokerModal
        open={openInvokerModal}
        onClose={() => {
          setOpenInvokerModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={(spellIndex) =>
          handleDeleteSpell(spellIndex, editingSpellClass)
        }
        spell={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellInvokerInvocationsModal
        open={openInvokerInvocationsModal}
        onClose={() => {
          setOpenInvokerInvocationsModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={(spellIndex) =>
          handleDeleteSpell(spellIndex, editingSpellClass)
        }
        invoker={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellDeckModal
        open={openDeckModal}
        onClose={() => {
          setOpenDeckModal(false);
          setEditingSpellClass(null);
          setSpellBeingEdited(null);
        }}
        onSave={handleSaveEditedSpell}
        onDelete={(spellIndex) =>
          handleDeleteSpell(spellIndex, editingSpellClass)
        }
        deck={{ ...spellBeingEdited, index: editingSpellIndex }}
      />
      <SpellBookPicker
        open={bookPickerOpen}
        onOpenChange={(v) => {
          setBookPickerOpen(v);
          if (!v && !isCategory(selectedClass)) {
            setSelectedClass(null);
            setSelectedSpell(null);
          }
        }}
        className={selectedClass}
        anyList={isCategory(selectedClass)}
        owned={(player.classes.find((c) => c.name === selectedClass)?.spells || []).map((sp) => sp.name)}
        onAdd={(spell) => addSpellFromCompendium(spell)}
      />
      <CategoryDialog
        open={!!categoryDialog}
        onOpenChange={(v) => !v && setCategoryDialog(null)}
        value={categoryDialog?.name || ""}
        check={(name) => categoryNameError(sheet, name, t, categoryDialog?.id)}
        onSave={saveCategory}
      />
      <SpellCompendiumModal
        open={openCompendiumModal}
        onClose={() => setOpenCompendiumModal(false)}
        typeName={selectedClass}
        onSave={(spell) => addSpellFromCompendium(spell)}
      />
    </div>
  );
}
