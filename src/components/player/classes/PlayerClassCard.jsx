import React, { useEffect, useState } from "react";
import { useTheme } from "@mui/material/styles";
import ReactMarkdown from "react-markdown";
import { styled } from "@mui/system";
import { useTranslate } from "../../../translation/translate";
import {
  Backpack,
  Check,
  ChevronDown,
  Crosshair,
  Crown,
  Droplet,
  FlaskConical,
  GraduationCap,
  Heart,
  Minus,
  Pencil,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Sword,
  Trash2,
  TriangleAlert,
  WandSparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { SkillIcon } from "../../../libs/skillIcons";
import { Markdown } from "../../shell/MarkdownField";
import { ClassBadge, classBook } from "../../../libs/classIcons";
import EditClassNameModal from "./EditClassNameModal";
import AddSkillModal from "./AddSkillModal";
import EditFreeBenefitsModal from "./EditFreeBenefitsModal";
import EditSpellClassesModal from "./EditSpellClassesModal";
import EditHeroicSkillModal from "./EditHeroicSkillModal";
import SelectCompanionModal from "./SelectCompanionModal";
import CastFlash from "../spells/CastFlash";
import useTurnedOn from "../../../hooks/useTurnedOn";
import spellClasses from "../../../libs/spellClasses";
import classList from "../../../libs/classes";
import { PLAYTEST_LABEL, variantsOf } from "../../../libs/playtest";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import Export from "../../Export";
import { firestore } from "../../../firebase";
import { query, orderBy, collection, where, getDocs } from "@local-db/firestore";

const CHOICE_BONUS = 5;
const isHpMpChoice = (text) =>
  /hit points or mind points|pv ou pm/i.test(String(text || ""));

export default function PlayerClassCard({
  allClasses,
  classItem,
  onRemove,
  onLevelChange,
  onSaveBenefits,
  onAddSkill,
  onEditSkill,
  onDeleteSkill,
  onIncreaseSkillLevel,
  onDecreaseSkillLevel,
  editCompanion,
  isEditMode,
  editClassName,
  editHeroic,
  onUseBook,
  userId,
  isHomebrew,
  playtest = false,
}) {
  const { t } = useTranslate();
  const theme = useTheme();
  const secondary = theme.palette.secondary.main;

  const StyledMarkdown = styled(ReactMarkdown)({
    whiteSpace: "pre-line",
  });

  const [openAddSkillModal, setOpenAddSkillModal] = useState(false);
  const [openEditBenefitsModal, setOpenEditBenefitsModal] = useState(false);
  const [openEditClassNameModal, setOpenEditClassNameModal] = useState(false);
  const [openEditSpellClassesModal, setOpenEditSpellClassesModal] =
    useState(false);
  const [openEditHeroicSkillModal, setOpenEditHeroicSkillModal] =
    useState(false);
  const [openSelectCompanionModal, setOpenSelectCompanionModal] =
    useState(false);
  const [editSkillIndex, setEditSkillIndex] = useState(null);
  const [skillName, setSkillName] = useState("");
  const [maxLevel, setMaxLevel] = useState(1);
  const [description, setDescription] = useState("");
  const [specialSkill, setSpecialSkill] = useState("");
  const [warnings, setWarnings] = useState([]);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const [heroic, setHeroic] = useState({
    name: classItem.heroic ? classItem.heroic.name : "",
    description: classItem.heroic ? classItem.heroic.description : "",
  });

  const [className, setClassName] = useState(classItem.name);

  const [selectedCompanion, setSelectedCompanion] = useState(
    classItem.companion ? classItem.companion : null
  );

  const [companionList, setCompanionList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    setWarnings([]);
    checkWarnings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classItem]);

  const checkWarnings = () => {
    const warnings = [];

    const sumOfSkillLevels = classItem.skills.reduce(
      (acc, skill) => acc + skill.currentLvl,
      0
    );
    if (sumOfSkillLevels !== classItem.lvl) {
      warnings.push(
        t("The sum of the skill levels is different from the class level")
      );
      setWarnings(warnings);
    }
  };

  const handleOpenEditClassNameModal = () => {
    setOpenEditClassNameModal(true);
    setClassName(classItem.name);
  };

  const handleCloseEditClassNameModal = () => {
    setOpenEditClassNameModal(false);
  };

  const handleSaveClassName = () => {
    editClassName(className);
    setOpenEditClassNameModal(false);
  };

  // Define state variables for the benefits modal
  const [benefits, setBenefits] = useState({
    hpplus: classItem.benefits.hpplus || 0,
    mpplus: classItem.benefits.mpplus || 0,
    ipplus: classItem.benefits.ipplus || 0,
    rituals: {
      ritualism: classItem.benefits.rituals?.ritualism || false,
      arcanism: classItem.benefits.rituals?.arcanism || false,
      elementalism: classItem.benefits.rituals?.elementalism || false,
    },
    martials: classItem.benefits.martials || {},
    custom: classItem.benefits.custom || [],
    hpmpChoice: classItem.benefits.hpmpChoice || null,
    spellClasses: classItem.benefits.spellClasses || [],
  });

  // Update the state when changes are made in the modal
  const handleBenefitChange = (field, value) => {
    setBenefits((prevBenefits) => ({
      ...prevBenefits,
      [field]: value,
    }));
  };

  const handleRitualChange = (field, value) => {
    setBenefits((prevBenefits) => ({
      ...prevBenefits,
      rituals: {
        ...prevBenefits.rituals,
        [field]: value,
      },
    }));
  };

  const handleMartialChange = (field, value) => {
    setBenefits((prevBenefits) => ({
      ...prevBenefits,
      martials: {
        ...prevBenefits.martials,
        [field]: value,
      },
    }));
  };

  const handleCustomBenefitChange = (index, value) => {
    setBenefits((prevBenefits) => ({
      ...prevBenefits,
      custom: prevBenefits.custom.map((benefit, i) => {
        if (i === index) {
          return value;
        }
        return benefit;
      }),
    }));
  };

  const handleSaveBenefits = () => {
    onSaveBenefits(benefits);
    setOpenEditBenefitsModal(false);
  };

  const handleAddCustomBenefit = () => {
    setBenefits((prevBenefits) => ({
      ...prevBenefits,
      custom: [...prevBenefits.custom, [""]],
    }));
  };

  const handleRemoveCustomBenefit = (index) => {
    setBenefits((prevBenefits) => ({
      ...prevBenefits,
      custom: prevBenefits.custom.filter((_, i) => i !== index),
    }));
  };

  const handleResetBenefits = () => {
    setBenefits({
      hpplus: classItem.benefits.hpplus || 0,
      mpplus: classItem.benefits.mpplus || 0,
      ipplus: classItem.benefits.ipplus || 0,
      rituals: {
        ritualism: classItem.benefits.rituals?.ritualism || false,
        arcanism: classItem.benefits.rituals?.arcanism || false,
        elementalism: classItem.benefits.rituals?.elementalism || false,
      },
      martials: classItem.benefits.martials || {},
      custom: classItem.benefits.custom || [],
      hpmpChoice: classItem.benefits.hpmpChoice || null,
      spellClasses: classItem.benefits.spellClasses || [],
    });
  };

  const handleSpellClassChange = (spellClassName, isSelected) => {
    setBenefits((prevBenefits) => {
      const updatedSpellClasses = isSelected
        ? [...prevBenefits.spellClasses, spellClassName]
        : prevBenefits.spellClasses.filter((name) => name !== spellClassName);

      return {
        ...prevBenefits,
        spellClasses: updatedSpellClasses,
      };
    });
  };

  const handleSaveSpellClasses = () => {
    onSaveBenefits(benefits);
    setOpenEditSpellClassesModal(false);
  };

  const handleAddSkill = () => {
    if (editSkillIndex !== null) {
      // Edit existing skill
      onEditSkill(
        classItem.name,
        editSkillIndex,
        skillName,
        maxLevel,
        description,
        specialSkill
      );
    } else {
      // Add new skill
      onAddSkill(
        classItem.name,
        skillName,
        maxLevel,
        description,
        specialSkill
      );
    }

    // Reset the state and close the modal
    setOpenAddSkillModal(false);
    setSkillName("");
    setMaxLevel(1);
    setDescription("");
    setEditSkillIndex(null);
    setSpecialSkill("");
  };

  const handleEditSkill = (index) => {
    const skill = classItem.skills[index];
    setSkillName(skill.skillName);
    setMaxLevel(skill.maxLvl);
    setDescription(skill.description);
    setEditSkillIndex(index);
    setSpecialSkill(skill.specialSkill);
    setOpenAddSkillModal(true);
  };

  const handleDeleteSkill = () => {
    onDeleteSkill(editSkillIndex);
    setOpenAddSkillModal(false);
    setEditSkillIndex(null);
    setSkillName("");
    setMaxLevel(1);
    setDescription("");
    setSpecialSkill("");
  };

  // Benefício "PV ou PM +5, à sua escolha" (carteador, necromante,
  // dançarino, floralista, invocador): guarda a escolha e soma o bônus.
  const choice = classItem.benefits?.hpmpChoice;
  const fixedHp = (classItem.benefits?.hpplus || 0) - (choice === "hp" ? CHOICE_BONUS : 0);
  const fixedMp = (classItem.benefits?.mpplus || 0) - (choice === "mp" ? CHOICE_BONUS : 0);
  const chooseHpMp = (value) => {
    if (!value || value === choice) return;
    const b = classItem.benefits || {};
    onSaveBenefits({
      ...b,
      hpmpChoice: value,
      hpplus: fixedHp + (value === "hp" ? CHOICE_BONUS : 0),
      mpplus: fixedMp + (value === "mp" ? CHOICE_BONUS : 0),
    });
  };

  const handleEditHeroicSkill = () => {
    setOpenEditHeroicSkillModal(true);
    setHeroic(heroic);
  };

  const handleSaveHeroicSkill = () => {
    editHeroic(heroic);
    setOpenEditHeroicSkillModal(false);
  };

  const handleSaveCompanion = () => {
    editCompanion(selectedCompanion);
    setOpenSelectCompanionModal(false);
  };

  // Filter out all "Faithful Companion" skills across all classes
  const faithfulCompanionSkills = allClasses
    .flatMap((cls) => cls.skills)
    .filter((skill) => skill.specialSkill === "Faithful Companion");

  // Determine if there are multiple "Faithful Companion" skills
  const hasMultipleFaithfulCompanionSkills = faithfulCompanionSkills.length > 1;

  // Determine if there is exactly one "Faithful Companion" skill with currentLvl > 0 in classItem
  const faithfulCompanionSkillsInClassItem = classItem.skills.filter(
    (skill) =>
      skill.specialSkill === "Faithful Companion" && skill.currentLvl > 0
  );

  const hasSingleFaithfulCompanionSkill =
    faithfulCompanionSkillsInClassItem.length === 1;

  // Only query Firestore when the necessary conditions are met
  useEffect(() => {
    if (
      !hasMultipleFaithfulCompanionSkills &&
      hasSingleFaithfulCompanionSkill
    ) {
      console.log("Fetching companions...");
      setLoading(true);
      setErr(null);
      const companionsQuery = query(
        collection(firestore, `npc-personal`),
        where("uid", "==", userId),
        where("rank", "==", "companion"),
        orderBy("lvl", "asc"),
        orderBy("name", "asc")
      );

      const fetchCompanions = async () => {
        try {
          const querySnapshot = await getDocs(companionsQuery);
          const companions = querySnapshot.docs.map((doc) => doc.data());
          setCompanionList(companions);
        } catch (error) {
          setErr(error.message);
        } finally {
          setLoading(false);
        }
      };

      fetchCompanions();
    }
  }, [
    hasMultipleFaithfulCompanionSkills,
    hasSingleFaithfulCompanionSkill,
    userId,
  ]);

  const lvl = parseInt(classItem.lvl, 10) || 0;
  const book = classBook(classItem.name);
  const bookClass = isHomebrew ? null : classList.find((c) => c.name === classItem.name);
  const noSkills = !classItem.skills.length && bookClass?.skills.length > 0;
  const mastered = lvl >= 10;
  const justMastered = useTurnedOn(mastered);
  const skillSum = classItem.skills.reduce((acc, sk) => acc + (sk.currentLvl || 0), 0);
  const skillsOk = skillSum === lvl;
  const b = classItem.benefits || {};
  const benefitChips = [
    fixedHp !== 0 && { icon: Heart, text: `PV máx. +${fixedHp}`, tone: "text-rose-600 dark:text-rose-400" },
    fixedMp !== 0 && { icon: Droplet, text: `PM máx. +${fixedMp}`, tone: "text-sky-600 dark:text-sky-400" },
    (b.ipplus || 0) !== 0 && { icon: Backpack, text: `PI máx. +${b.ipplus}`, tone: "text-emerald-600 dark:text-emerald-400" },
    b.rituals?.ritualism && { icon: Sparkles, text: "Rituais de Ritualismo" },
    b.rituals?.arcanism && { icon: Sparkles, text: "Rituais de Arcanismo" },
    b.rituals?.elementalism && { icon: Sparkles, text: "Rituais de Elementalismo" },
    b.martials?.melee && { icon: Sword, text: "Armas marciais corpo a corpo" },
    b.martials?.ranged && { icon: Crosshair, text: "Armas marciais à distância" },
    b.martials?.shields && { icon: Shield, text: "Escudos marciais" },
    b.martials?.armor && { icon: ShieldCheck, text: "Armaduras marciais" },
  ].filter(Boolean);
  const customBenefits = (b.custom || []).filter((c) => String(c || "").trim());

  return (
    <section data-slot="class-card" className="tw overflow-hidden rounded-2xl border bg-card text-left text-card-foreground">
      {/* ---------- Cabeçalho: nome, nível, barra de 10 níveis ---------- */}
      <header className="relative isolate overflow-hidden border-b border-primary/20 bg-primary/15 px-4 py-3 sm:px-5">
        {justMastered && <CastFlash kind="arcane" color="#f59e0b" strong />}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className={cn("relative", justMastered && "aq-mastered")}>
            <ClassBadge name={classItem.name} size="lg" mastered={mastered} className="shadow-md" />
            {mastered && (
              <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-amber-500 text-white shadow ring-2 ring-card">
                <Crown className="size-3" />
              </span>
            )}
          </span>
          <div className="min-w-0 flex-1">
            {book && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{(t(book) || book).trim()}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-1.5">
              <h3 className="min-w-0 break-words text-xl font-bold leading-tight tracking-tight sm:text-[1.7rem]">{t(classItem.name)}</h3>
              {isEditMode && (
                <button
                  type="button"
                  aria-label="Renomear classe"
                  onClick={handleOpenEditClassNameModal}
                  className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
                >
                  <Pencil className="size-3.5" />
                </button>
              )}
              {mastered && (
                <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">Dominada</span>
              )}
            </div>
            <div className="mt-2 flex max-w-xs gap-0.5" aria-label={`Nível ${lvl} de 10`}>
              {Array.from({ length: 10 }, (_, k) => (
                <span key={k} className={cn("h-1.5 flex-1 rounded-full", k < lvl ? (mastered ? "bg-amber-500" : "bg-primary") : "bg-foreground/10")} />
              ))}
            </div>
          </div>
          <div className="flex w-full items-center justify-between gap-1 rounded-xl border bg-background/70 p-1 sm:w-auto">
            {isEditMode && (
              <button
                type="button"
                aria-label="Diminuir nível da classe"
                disabled={lvl <= 1}
                onClick={() => onLevelChange(lvl - 1)}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <Minus className="size-4" />
              </button>
            )}
            <span className="min-w-[4.5rem] text-center text-sm">
              <span className="text-xs text-muted-foreground">Nível </span>
              <b className="text-base tabular-nums">{lvl}</b>
              <span className="text-xs text-muted-foreground">/10</span>
            </span>
            {isEditMode && (
              <button
                type="button"
                aria-label="Aumentar nível da classe"
                disabled={lvl >= 10}
                onClick={() => onLevelChange(lvl + 1)}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <Plus className="size-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="space-y-5 px-4 py-4 sm:px-5">
        {/* ---------- Benefícios gratuitos ---------- */}
        {classItem.benefits && (
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Benefícios gratuitos</h4>
              {isEditMode && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-muted-foreground"
                  onClick={() => {
                    handleResetBenefits();
                    setOpenEditBenefitsModal(true);
                  }}
                >
                  <Pencil /> Editar
                </Button>
              )}
            </div>
            {benefitChips.length === 0 && customBenefits.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum benefício.</p>
            ) : (
              <div className="space-y-2">
                {benefitChips.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {benefitChips.map((c) => (
                      <span key={c.text} className="inline-flex items-center gap-1.5 rounded-lg border bg-background/50 px-2 py-1 text-xs font-medium">
                        <c.icon className={cn("size-3.5", c.tone || "text-primary")} />
                        {c.text}
                      </span>
                    ))}
                  </div>
                )}
                {customBenefits.map((custombenefit, index) =>
                  isHpMpChoice(custombenefit) ? (
                    <div key={index} className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-sm">
                      <span className="flex-1">PV ou PM máximos +5, à sua escolha:</span>
                      <div role="radiogroup" aria-label="Escolha do bônus" className="flex gap-1 rounded-lg bg-muted/60 p-0.5">
                        {[
                          ["hp", "PV +5", Heart],
                          ["mp", "PM +5", Droplet],
                        ].map(([v, label, Icon]) => {
                          const on = b.hpmpChoice === v;
                          return (
                            <button
                              key={v}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              disabled={!isEditMode}
                              onClick={() => chooseHpMp(v)}
                              className={cn(
                                "flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:cursor-default",
                                on ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              <Icon className="size-3.5" /> {label}
                            </button>
                          );
                        })}
                      </div>
                      {!b.hpmpChoice && <span className="w-full text-xs font-medium text-amber-600 dark:text-amber-400">Escolha um para aplicar o bônus.</span>}
                    </div>
                  ) : (
                    <p key={index} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <span>{t(custombenefit)}</span>
                    </p>
                  )
                )}
              </div>
            )}
          </div>
        )}

        {/* ---------- Habilidades ---------- */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Habilidades
              <span
                className={cn(
                  "rounded-md px-1.5 py-px text-[11px] normal-case tracking-normal tabular-nums",
                  skillsOk ? "bg-primary/15 text-primary" : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                )}
                title="A soma dos níveis das habilidades deve ser igual ao nível da classe."
              >
                {skillSum}/{lvl} níveis usados
              </span>
            </h4>
            {isEditMode && classItem.skills.length < 5 && (
              <Button type="button" variant="ghost" size="sm" className="h-7 text-muted-foreground" onClick={() => setOpenAddSkillModal(true)}>
                <Plus /> Habilidade
              </Button>
            )}
          </div>
          {!skillsOk && (
            <p className="mb-2 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
              <TriangleAlert className="size-3.5" />
              {skillSum < lvl ? `Ainda ${lvl - skillSum === 1 ? "falta 1 nível" : `faltam ${lvl - skillSum} níveis`} para distribuir nas habilidades.` : `Há ${skillSum - lvl} nível(is) a mais nas habilidades.`}
            </p>
          )}
          {noSkills && isEditMode && (
            <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-3 py-2.5 text-sm">
              <span className="min-w-0 flex-1">As habilidades desta classe já estão no site ({PLAYTEST_LABEL.toLowerCase()}).</span>
              <Button type="button" size="sm" onClick={() => onUseBook(bookClass)}><Plus /> Trazer habilidades</Button>
            </div>
          )}
          <ul className="space-y-1.5">
            {classItem.skills.map((skill, index) => (
              <SkillItem
                key={index}
                skillKey={skill.skillName}
                name={isHomebrew ? skill.skillName : t(skill.skillName)}
                description={isHomebrew ? skill.description : t(skill.description)}
                current={skill.currentLvl}
                max={skill.maxLvl}
                isEditMode={isEditMode}
                canIncrease={skill.currentLvl < skill.maxLvl && skillSum < lvl}
                onIncrease={() => onIncreaseSkillLevel(index)}
                onDecrease={() => onDecreaseSkillLevel(index)}
                onEdit={() => handleEditSkill(index)}
                variants={bookClass ? variantsOf(skill, bookClass.skills, playtest) : []}
                onVariant={(v) => onEditSkill(classItem.name, index, v.skillName, v.maxLvl, v.description, v.specialSkill || "")}
                t={t}
              />
            ))}
          </ul>
        </div>

        {/* ---------- Habilidade Heroica ---------- */}
        {mastered && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                <Crown className="size-3.5" /> Habilidade Heroica
              </h4>
              {isEditMode && (
                <Button type="button" variant="ghost" size="sm" className="h-7" onClick={handleEditHeroicSkill}>
                  <Pencil /> {classItem.heroic?.name ? "Trocar" : "Escolher"}
                </Button>
              )}
            </div>
            {classItem.heroic?.name ? (
              <div className="mt-1.5">
                <p className="text-sm font-semibold">{classItem.heroic.name}</p>
                <div className="mt-1 text-sm text-foreground/85">
                  <Markdown>{classItem.heroic.description || ""}</Markdown>
                </div>
              </div>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">Classe dominada: escolha uma Habilidade Heroica.</p>
            )}
          </div>
        )}

        {/* ---------- Companheiro Fiel ---------- */}
        {faithfulCompanionSkills.length === 0 ? null : hasMultipleFaithfulCompanionSkills && faithfulCompanionSkillsInClassItem.length > 0 ? (
          <p className="text-sm text-destructive">Há mais de uma habilidade de Companheiro Fiel.</p>
        ) : (
          hasSingleFaithfulCompanionSkill && (
            <div className="rounded-xl border p-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Companheiro Fiel</h4>
                {isEditMode && (
                  <Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => setOpenSelectCompanionModal(true)}>
                    Escolher
                  </Button>
                )}
              </div>
              <p className="mt-1 text-sm">
                {classItem.companion ? (
                  <>
                    <b>{classItem.companion.name}</b> <span className="text-muted-foreground">· Nv. {classItem.companion.lvl}</span>
                  </>
                ) : (
                  <span className="text-muted-foreground">Nenhum companheiro escolhido.</span>
                )}
              </p>
              {loading && <p className="text-xs text-muted-foreground">Carregando…</p>}
              {err && <p className="text-xs text-destructive">Erro ao carregar companheiros: {err}</p>}
            </div>
          )
        )}

        {/* ---------- Rodapé ---------- */}
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          {isEditMode && (
            <Button type="button" variant="outline" size="sm" onClick={() => setOpenEditSpellClassesModal(true)}>
              <WandSparkles /> Tipos de feitiço
              {(b.spellClasses || []).length > 0 && <span className="rounded bg-primary/15 px-1 text-[11px] text-primary">{b.spellClasses.length}</span>}
            </Button>
          )}
          <div className="[&_button]:!text-xs">
            <Export name={classItem.name} dataType="class" data={classItem} />
          </div>
          {isEditMode && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-auto text-muted-foreground hover:text-destructive"
              onClick={() => setConfirmRemove(true)}
            >
              <Trash2 /> Remover classe
            </Button>
          )}
        </div>
      </div>

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {t(classItem.name)}?</AlertDialogTitle>
            <AlertDialogDescription>As habilidades, benefícios e a habilidade heroica desta classe saem da ficha.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={onRemove}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Class Name Modal */}
      <EditClassNameModal
        open={openEditClassNameModal}
        onClose={handleCloseEditClassNameModal}
        onSave={handleSaveClassName}
        className={className}
        setClassName={setClassName}
      />
      {/* Add Skill Modal */}
      <AddSkillModal
        open={openAddSkillModal}
        onClose={() => {
          setOpenAddSkillModal(false);
          setSkillName("");
          setMaxLevel(1);
          setDescription("");
          setEditSkillIndex(null);
          setSpecialSkill("");
        }}
        className={className}
        editSkillIndex={editSkillIndex}
        skillName={skillName}
        setSkillName={setSkillName}
        maxLevel={maxLevel}
        setMaxLevel={setMaxLevel}
        description={description}
        setDescription={setDescription}
        specialSkill={specialSkill}
        setSpecialSkill={setSpecialSkill}
        onAddSkill={handleAddSkill}
        onDeleteSkill={handleDeleteSkill}
      />
      {/* Edit Free Benefits Modal */}
      <EditFreeBenefitsModal
        open={openEditBenefitsModal}
        onClose={() => {
          handleResetBenefits();
          setOpenEditBenefitsModal(false);
        }}
        benefits={benefits}
        onBenefitChange={handleBenefitChange}
        onRitualChange={handleRitualChange}
        onMartialChange={handleMartialChange}
        onCustomBenefitChange={handleCustomBenefitChange}
        onSaveBenefits={handleSaveBenefits}
        onAddCustomBenefit={handleAddCustomBenefit}
        onRemoveCustomBenefit={handleRemoveCustomBenefit}
        t={t}
      />
      {/* Edit Class Spell Types Modal */}
      <EditSpellClassesModal
        open={openEditSpellClassesModal}
        onClose={() => {
          setOpenEditSpellClassesModal(false);
        }}
        onSave={handleSaveSpellClasses}
        onSpellClassChange={handleSpellClassChange}
        spellClassesList={spellClasses.filter((x) => playtest || x !== "arcanist-rework" || (benefits.spellClasses || []).includes(x))}
        selectedSpellClasses={benefits.spellClasses}
      />
      {/* Edit Heroic Skill Modal */}
      <EditHeroicSkillModal
        open={openEditHeroicSkillModal}
        onClose={() => setOpenEditHeroicSkillModal(false)}
        onSave={handleSaveHeroicSkill}
        heroic={heroic}
        setHeroic={setHeroic}
        classKey={classItem.name}
        playtest={playtest}
        masteredClasses={(allClasses || [])
          .filter((c) => c.lvl >= 10)
          .map((c) => c.name)}
      />
      {/* Select Companion Modal */}
      <SelectCompanionModal
        open={openSelectCompanionModal}
        onClose={() => setOpenSelectCompanionModal(false)}
        onSave={handleSaveCompanion}
        companionList={companionList}
        setSelectedCompanion={setSelectedCompanion}
      />
    </section>
  );
}


/** Estrela de quatro pontas (o "brilho" característico do nível de habilidade). */
function SparkStar({ on, className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn(className, "shrink-0 transition-colors")}>
      <path
        d="M12 1.5c.7 5.6 3.9 9.1 10.5 10.5-6.6 1.4-9.8 4.9-10.5 10.5-.7-5.6-3.9-9.1-10.5-10.5C8.1 10.6 11.3 7.1 12 1.5Z"
        className={on ? "fill-amber-400 stroke-amber-500/70 dark:fill-amber-300 dark:stroke-amber-200/40" : "fill-foreground/[0.07] stroke-foreground/25"}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Nível da habilidade em estrelas: douradas até o nível atual, vazias até o máximo. */
export function SkillStars({ current, max, size = "size-4" }) {
  const total = Math.max(1, max || 1);
  return (
    <span className="flex shrink-0 items-center gap-0.5" role="img" aria-label={`Nível ${current} de ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <SparkStar key={i} on={i < current} className={size} />
      ))}
    </span>
  );
}

/** Uma habilidade da classe: nome, nível em bolinhas, − / + e descrição recolhível. */
function SkillItem({ name, skillKey, description, current, max, isEditMode, canIncrease, onIncrease, onDecrease, onEdit, variants = [], onVariant, t }) {
  const [open, setOpen] = useState(false);
  const active = current > 0;
  return (
    <li className={cn("rounded-xl border transition-colors", active ? "border-primary/30 bg-primary/5" : "bg-background/40")}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-3 py-2 sm:flex-nowrap">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex min-h-7 w-full min-w-0 items-center gap-2 text-left sm:w-auto sm:flex-1"
        >
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
          <SkillIcon skillName={skillKey} className={cn("size-5 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
          <span className={cn("min-w-0 break-words text-sm font-semibold", !active && "text-muted-foreground")}>{name || "Sem nome"}</span>
        </button>
        <SkillStars current={current} max={max} />
        <span className="mr-auto shrink-0 text-right text-xs tabular-nums sm:mr-0 sm:w-9 text-muted-foreground">
          {current}/{max}
        </span>
        {isEditMode && (
          <span className="flex shrink-0 items-center gap-0.5">
            {variants.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" aria-label={`Variantes de ${name}`} title="Trocar por uma variante" className={cn("grid size-8 place-items-center rounded-md transition-colors hover:bg-muted hover:text-foreground sm:size-7", variants.some((v) => v.current && !v.book) ? "text-primary" : "text-muted-foreground")}>
                    <FlaskConical className="size-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-72">
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Variantes · {PLAYTEST_LABEL}</DropdownMenuLabel>
                  {variants.map((v) => (
                    <DropdownMenuItem key={v.description} onSelect={() => !v.current && onVariant(v)} className="items-start">
                      <Check className={cn("mt-0.5", !v.current && "opacity-0")} />
                      <span className="min-w-0"><b className="block font-semibold leading-tight">{v.label || t(v.skillName)}</b><span className="block text-xs text-muted-foreground">{v.hint} · até NH {v.maxLvl}{v.book ? "" : ` · p. ${v.page}`}</span></span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <button
              type="button"
              aria-label={`Diminuir ${name}`}
              disabled={current <= 0}
              onClick={onDecrease}
              className="grid size-8 place-items-center rounded-md border sm:size-7 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
            >
              <Minus className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Aumentar ${name}`}
              disabled={!canIncrease}
              onClick={onIncrease}
              className="grid size-8 place-items-center rounded-md border sm:size-7 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
            >
              <Plus className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Editar ${name}`}
              onClick={onEdit}
              className="grid size-8 place-items-center rounded-md sm:size-7 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Pencil className="size-3.5" />
            </button>
          </span>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="border-t px-3 py-2 pl-9 text-sm text-foreground/85">
              {description?.trim() ? <Markdown>{description}</Markdown> : <span className="text-muted-foreground">Sem descrição.</span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
