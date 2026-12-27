import React, { useState, useEffect, useRef, useMemo } from "react";
import { Button as UIButton } from "@/components/ui/button";
import { Input as UIInput } from "@/components/ui/input";
import { Dialog as UIDialog, DialogContent as UIDialogContent, DialogDescription as UIDialogDescription, DialogFooter as UIDialogFooter, DialogHeader as UIDialogHeader, DialogTitle as UIDialogTitle } from "@/components/ui/dialog";
import { Field } from "../../npc/forms/NpcBasicsForm";
import { appAlert } from "@/components/shell/appDialog";
import { removeAt } from "@/lib/undoRemove";
import { useTranslate } from "../../../translation/translate";
import classList from "../../../libs/classes";
import PlayerClassCard from "./PlayerClassCard";
import { useGroupClasses } from "@local-db/classes";
import { refreshSheetClass, toSheetClass } from "../../../libs/groupClasses";
import ClassPicker from "./ClassPicker";
import { SectionCard } from "../informations/EditPlayerBasics";
import { CircleCheck, GraduationCap, Plus, TriangleAlert, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import useUploadJSON from "../../../hooks/useUploadJSON";

/** O mestre mudou a classe depois que ela entrou nesta ficha. */
function ClassUpdate({ cls, from, show, onUse }) {
  const c = show && cls.groupClass && from.find((x) => x.id === cls.groupClass.id && x.updatedAt > (cls.groupClass.rev || 0));
  if (!c) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-3 py-2.5 text-sm">
      <span className="min-w-0 flex-1">O mestre mudou a classe <b>{c.name}</b>. Os níveis e os feitiços do personagem continuam.</span>
      <UIButton type="button" size="sm" onClick={() => onUse(c)}>Atualizar</UIButton>
    </div>
  );
}

// O aviso de classe repetida sai uma vez só, mesmo que o React rode a atualização duas vezes.
const warned = new Set();
function warnDuplicate(name) {
  if (warned.has(name)) return;
  warned.add(name);
  setTimeout(() => warned.delete(name), 1500);
  setTimeout(() => appAlert(`O personagem já tem a classe ${name}.`), 0);
}

export default function EditPlayerClasses({
  player,
  setPlayer,
  updateMaxStats,
  isEditMode,
  only, // índice de uma classe: mostra só o cartão dela (janela aberta pela ficha)
}) {
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    checkWarnings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, player.classes, player.lvl]);

  const checkWarnings = () => {
    const newWarnings = [];

    // Check if player has at least 2 classes
    if (!player.classes || player.classes.length < 2) {
      newWarnings.push("Character must have at least 2 classes.");
    }

    // Check if class count exceeds 3 beyond the number of classes at level 10
    const maxLevelClasses = player.classes
      ? player.classes.filter((cls) => cls.lvl >= 10).length
      : 0;
    if (player.classes && player.classes.length - maxLevelClasses > 3) {
      newWarnings.push(
        "The number of classes exceeds the limit beyond the number of classes at level 10."
      );
    }

    // Calculate total levels of classes
    const totalLevels = player.classes
      ? player.classes.reduce((acc, cls) => acc + parseInt(cls.lvl), 0)
      : 0;

    // Check if sum of levels isn't equal to player level
    if (totalLevels !== player.lvl) {
      newWarnings.push("Sum of class levels isn't equal to character level.");
    }

    setWarnings(newWarnings);
  };

  const { handleFileUpload } = useUploadJSON((data) => {
    if (data) {
      const { name, lvl, benefits, skills, heroic, spells, isHomebrew } = data;

      if (!name) return;
      // Em cima do valor atual: vários arquivos de uma vez não se sobrescrevem.
      setPlayer((p) => {
        const list = Array.isArray(p.classes) ? p.classes : [];
        if (list.some((cls) => cls.name.toLowerCase() === String(name).toLowerCase())) {
          warnDuplicate(name);
          return p;
        }
        return { ...p, classes: [...list, { name, lvl, benefits, skills, heroic, spells, isHomebrew: isHomebrew || false }] };
      });
      updateMaxStats();
      setSelectedClass(null);
    }
  });

  const handleAddClass = () => {
    if (selectedClass) {
      if (selectedClass.name === "Blank Class") {
        setDialogOpen(true);
      } else {
        addClassToPlayer(selectedClass.name, false);
      }
    }
  };

  const addClassToPlayer = (name, isHomebrew, source = selectedClass) => {
    // Check if the selected class type already exists in player's classes
    const classExists = player.classes.some(
      (cls) => cls.name.toLowerCase() === name.toLowerCase()
    );

    if (classExists) {
      appAlert(t("This class type already exists for the character"));
      return;
    }

    const updatedPlayer = {
      ...player,
      classes: Array.isArray(player.classes) ? player.classes : [],
    };

    const sortedSkills = [...source.skills].sort((a, b) => {
      if (a.skillName < b.skillName) {
        return -1;
      }
      if (a.skillName > b.skillName) {
        return 1;
      }
      return 0;
    });

    updatedPlayer.classes.push({
      name: name,
      lvl: 1,
      benefits: source.benefits,
      skills: sortedSkills,
      heroic: {
        name: "",
        description: "",
      },
      spells: [],
      isHomebrew: isHomebrew,
    });

    setPlayer(updatedPlayer);
    updateMaxStats();
    setSelectedBook(null);
    setSelectedClass(null);
    setDialogOpen(false);
    setNewClassName("");
  };

  const handleRemoveClass = (index) => removeAt(setPlayer, ["classes"], index, t(player.classes[index]?.name || "classe"), updateMaxStats);

  const editClassName = (index, newClassName) => {
    const updatedPlayer = {
      ...player,
      classes: player.classes.map((cls, i) => {
        if (i === index) {
          return { ...cls, name: newClassName };
        }
        return cls;
      }),
    };
    setPlayer(updatedPlayer);
  };

  const handleLevelChange = (index, newLevel) => {
    const updatedPlayer = {
      ...player,
      classes: player.classes.map((cls, i) => {
        if (i === index) {
          return { ...cls, lvl: newLevel };
        }
        return cls;
      }),
    };

    if (newLevel === 10 && !updatedPlayer.classes[index].heroic) {
      updatedPlayer.classes[index].heroic = {
        name: "",
        description: "",
      };
    }

    setPlayer(updatedPlayer);
    updateMaxStats();
  };

  const handleSaveBenefits = (index, benefits) => {
    const updatedPlayer = {
      ...player,
      classes: player.classes.map((cls, i) => {
        if (i === index) {
          return { ...cls, benefits };
        }
        return cls;
      }),
    };
    setPlayer(updatedPlayer);
    updateMaxStats();
  };

  const handleAddSkill = (
    className,
    skillName,
    maxLevel,
    description,
    specialSkill
  ) => {
    const updatedPlayer = {
      ...player,
      classes: player.classes.map((cls) => {
        if (cls.name === className) {
          return {
            ...cls,
            skills: [
              ...cls.skills,
              {
                skillName: skillName,
                currentLvl: 1,
                maxLvl: maxLevel, // Ensure maxLevel is parsed as a number
                description: description,
                specialSkill: specialSkill,
              },
            ],
          };
        }
        return cls;
      }),
    };
    setPlayer(updatedPlayer);
    updateMaxStats();
  };

  const handleEditSkill = (
    className,
    skillIndex,
    skillName,
    maxLevel,
    description,
    specialSkill
  ) => {
    const updatedPlayer = {
      ...player,
      classes: player.classes.map((cls) => {
        if (cls.name === className) {
          return {
            ...cls,
            skills: cls.skills.map((skill, index) => {
              if (index === skillIndex) {
                const newMaxLevel = parseInt(maxLevel); // Ensure maxLevel is parsed as a number
                const newCurrentLevel = Math.min(skill.currentLvl, newMaxLevel); // Adjust current level if necessary
                return {
                  ...skill,
                  skillName,
                  maxLvl: newMaxLevel,
                  currentLvl: newCurrentLevel,
                  description,
                  specialSkill,
                };
              }
              return skill;
            }),
          };
        }
        return cls;
      }),
    };
    setPlayer(updatedPlayer);
    updateMaxStats();
    updateMaxStats();
  };

  const handleDeleteSkill = (classIndex, skillIndex) =>
    removeAt(setPlayer, ["classes", classIndex, "skills"], skillIndex, t(player.classes[classIndex]?.skills?.[skillIndex]?.skillName || "habilidade"), updateMaxStats);

  const handleIncreaseSkillLevel = (classIndex, skillIndex) => {
    const updatedPlayer = {
      ...player,
      classes: player.classes.map((cls, i) => {
        if (i === classIndex) {
          return {
            ...cls,
            skills: cls.skills.map((skill, j) => {
              if (j === skillIndex && skill.currentLvl < skill.maxLvl) {
                return { ...skill, currentLvl: skill.currentLvl + 1 };
              }
              return skill;
            }),
          };
        }
        return cls;
      }),
    };
    setPlayer(updatedPlayer);
    updateMaxStats();
  };

  const handleDecreaseSkillLevel = (classIndex, skillIndex) => {
    const updatedPlayer = {
      ...player,
      classes: player.classes.map((cls, i) => {
        if (i === classIndex) {
          return {
            ...cls,
            skills: cls.skills.map((skill, j) => {
              if (j === skillIndex && skill.currentLvl > 0) {
                return { ...skill, currentLvl: skill.currentLvl - 1 };
              }
              return skill;
            }),
          };
        }
        return cls;
      }),
    };
    setPlayer(updatedPlayer);
    updateMaxStats();
  };

  const editCompanion = (index, newCompanion) => {
    const updatedPlayer = {
      ...player,
      classes: player.classes.map((cls, i) => {
        if (i === index) {
          return { ...cls, companion: newCompanion };
        }
        return cls;
      }),
    };
    setPlayer(updatedPlayer);
  };

  const editHeroic = (index, newHeroic) => {
    const updatedPlayer = {
      ...player,
      classes: player.classes.map((cls, i) => {
        if (i === index) {
          return { ...cls, heroic: newHeroic };
        }
        return cls;
      }),
    };

    setPlayer(updatedPlayer);
  };

  // Classes que o mestre criou para as mesas deste personagem.
  const published = useGroupClasses(player.groups);
  const tableClasses = useMemo(() => (published || []).filter((c) => c.published), [published]);
  const { t } = useTranslate();

  const filteredClasses = selectedBook
    ? classList.filter((cls) => cls.book === selectedBook)
    : classList;

  const classes = player.classes || [];
  const totalLevels = classes.reduce((acc, cls) => acc + (parseInt(cls.lvl, 10) || 0), 0);
  const masteredCount = classes.filter((c) => c.lvl >= 10).length;
  const openCount = classes.length - masteredCount;
  const rules = [
    { ok: classes.length >= 2, text: "Pelo menos 2 classes", detail: `${classes.length} no momento` },
    { ok: totalLevels === player.lvl, text: "Níveis das classes = nível do personagem", detail: `${totalLevels}/${player.lvl}` },
    { ok: openCount <= 3, text: "No máximo 3 classes não dominadas", detail: `${openCount} em andamento` },
  ];
  const atLimit = classes.length >= 7;

  const renderCard = (cls, index) => (
          <React.Fragment key={index}>
            <ClassUpdate cls={cls} from={tableClasses} show={isEditMode} onUse={(c) => {
              setPlayer((p) => ({ ...p, classes: p.classes.map((x, i) => (i === index ? refreshSheetClass(x, c) : x)) }));
              updateMaxStats();
            }} />
            <PlayerClassCard
              tableClasses={tableClasses}
              player={player}
              allClasses={player.classes}
              classItem={{ ...cls, name: cls.name }}
              onRemove={() => handleRemoveClass(index)}
              onLevelChange={(newLevel) => handleLevelChange(index, newLevel)}
              onSaveBenefits={(benefits) => handleSaveBenefits(index, benefits)}
              onAddSkill={handleAddSkill}
              onEditSkill={handleEditSkill}
              onDeleteSkill={(skillIndex) =>
                handleDeleteSkill(index, skillIndex)
              }
              onIncreaseSkillLevel={(skillIndex) =>
                handleIncreaseSkillLevel(index, skillIndex)
              }
              onDecreaseSkillLevel={(skillIndex) =>
                handleDecreaseSkillLevel(index, skillIndex)
              }
              isEditMode={isEditMode}
              shapeEdit={!player.sheetPrefs?.lockShape}
              playtest={!!player.playtest}
              editCompanion={(companion) => editCompanion(index, companion)}
              editClassName={(newClassName) =>
                editClassName(index, newClassName)
              }
              editHeroic={(heroic) => editHeroic(index, heroic)}
              onUseBook={(book) => {
                // Arcanista revisado criado antes de o site ter as habilidades: o +5 de PM fixo vira a escolha feita.
                const b = cls.benefits || {};
                const chosen = book.benefits.custom && !b.hpmpChoice && !(b.custom || []).length;
                setPlayer((p) => ({
                  ...p,
                  classes: p.classes.map((c, i) => (i === index ? { ...c, skills: book.skills.map((s) => ({ ...s })), benefits: chosen ? { ...b, custom: book.benefits.custom, ...(b.mpplus === 5 && { hpmpChoice: "mp" }) } : b } : c)),
                }));
              }}
              isHomebrew={cls.isHomebrew === undefined ? true : cls.isHomebrew}
            />
          </React.Fragment>
  );

  if (only != null) {
    const cls = player.classes?.[only];
    return cls ? <div className="tw flex flex-col gap-3">{renderCard(cls, only)}</div> : <p className="text-sm text-muted-foreground">Classe não encontrada.</p>;
  }

  return (
    <div className="tw flex flex-col gap-3">
      <SectionCard
        icon={GraduationCap}
        title="Classes"
        subtitle={classes.length ? `${classes.length} classe${classes.length === 1 ? "" : "s"} · ${masteredCount} dominada${masteredCount === 1 ? "" : "s"}` : "Escolha as classes do personagem"}
        action={
          isEditMode && (
            <div className="flex items-center gap-1.5">
              <UIButton type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => fileInputRef.current.click()} disabled={atLimit}>
                <Upload /> <span className="hidden sm:inline">Importar</span>
              </UIButton>
              <UIButton type="button" size="sm" onClick={() => setPickerOpen(true)} disabled={atLimit}>
                <Plus /> Adicionar<span className="hidden sm:inline"> classe</span>
              </UIButton>
            </div>
          )
        }
      >
        <div className="space-y-3">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between text-xs">
              <span className="font-medium text-muted-foreground">Níveis distribuídos</span>
              <span className={cn("font-semibold tabular-nums", totalLevels === player.lvl ? "text-primary" : "text-amber-700 dark:text-amber-400")}>
                {totalLevels} / {player.lvl}
              </span>
            </div>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
              {classes.map((c, i) => (
                <div
                  key={i}
                  title={`${t(c.name)}: ${c.lvl}`}
                  className={cn("h-full border-r border-card last:border-0", c.lvl >= 10 ? "bg-amber-500" : i % 2 ? "bg-primary/70" : "bg-primary")}
                  style={{ width: `${Math.min(100, ((parseInt(c.lvl, 10) || 0) / Math.max(player.lvl, totalLevels, 1)) * 100)}%` }}
                />
              ))}
            </div>
          </div>
          <ul className="grid gap-1.5 sm:grid-cols-3">
            {rules.map((r) => (
              <li
                key={r.text}
                className={cn(
                  "flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs",
                  r.ok ? "border-primary/25 bg-primary/5" : "border-amber-500/40 bg-amber-500/10"
                )}
              >
                {r.ok ? <CircleCheck className="mt-px size-3.5 shrink-0 text-primary" /> : <TriangleAlert className="mt-px size-3.5 shrink-0 text-amber-700 dark:text-amber-400" />}
                <span>
                  <span className="font-medium">{r.text}</span>
                  <span className="block text-muted-foreground">{r.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <input ref={fileInputRef} type="file" accept=".json" multiple onChange={handleFileUpload} style={{ display: "none" }} />
      </SectionCard>

      {classes.length === 0 && (
        <div className="rounded-2xl border border-dashed bg-card/50 px-4 py-10 text-center">
          <GraduationCap className="mx-auto mb-2 size-8 text-muted-foreground/60" />
          <p className="text-sm font-medium">Nenhuma classe ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">Personagens começam com 2 ou 3 classes somando o nível 5.</p>
          {isEditMode && (
            <UIButton type="button" className="mt-4" onClick={() => setPickerOpen(true)}>
              <Plus /> Adicionar classe
            </UIButton>
          )}
        </div>
      )}

      <ClassPicker
        open={pickerOpen}
        playtest={!!player.playtest}
        own={tableClasses}
        onOpenChange={setPickerOpen}
        owned={classes.map((c) => c.name.toLowerCase())}
        t={t}
        onPick={(cls) => {
          setPickerOpen(false);
          if (cls.groupId) {
            setPlayer((p) => ({ ...p, classes: [...(p.classes || []), toSheetClass(cls)] }));
            updateMaxStats();
          } else if (cls.name === "Blank Class") {
            setSelectedClass(cls);
            setDialogOpen(true);
          } else {
            addClassToPlayer(cls.name, false, cls);
          }
        }}
      />

      {player.classes && player.classes.map((cls, index) => renderCard(cls, index))}

      <UIDialog open={dialogOpen} onOpenChange={(v) => !v && setDialogOpen(false)}>
        <UIDialogContent className="tw gap-0 p-0 sm:max-w-md">
          <UIDialogHeader className="border-b px-5 py-4">
            <UIDialogTitle>{t("Enter Class Name")}</UIDialogTitle>
            <UIDialogDescription>{t("Please enter the name for the new class")}.</UIDialogDescription>
          </UIDialogHeader>
          <form
            id="new-class-form"
            className="px-5 py-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (newClassName.trim()) addClassToPlayer(newClassName.trim(), true);
            }}
          >
            <Field label={t("Class Name")}>
              <UIInput autoFocus value={newClassName} maxLength={50} onChange={(e) => setNewClassName(e.target.value)} placeholder="Ex.: Caçador de Relíquias" />
            </Field>
          </form>
          <UIDialogFooter className="flex-row justify-end gap-2 border-t px-5 py-3">
            <UIButton variant="ghost" onClick={() => setDialogOpen(false)}>{t("Cancel")}</UIButton>
            <UIButton type="submit" form="new-class-form" disabled={!newClassName.trim()}>{t("Add")}</UIButton>
          </UIDialogFooter>
        </UIDialogContent>
      </UIDialog>
    </div>
  );
}
