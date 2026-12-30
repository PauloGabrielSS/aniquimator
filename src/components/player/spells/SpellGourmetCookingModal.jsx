import { useState, useEffect, useRef } from "react";
import { BookOpen, ChefHat, ChevronDown, Copy, Dices, Minus, Pencil, Plus, ShoppingBasket, Store, Trash2, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { appConfirm } from "@/components/shell/appDialog";
import { dismissScope } from "@/components/shell/toast";
import { confirmDiscard } from "@/lib/confirmDiscard";
import { toastUndo } from "@/lib/undoRemove";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import DishBadge from "./DishBadge";
import { useTranslate } from "../../../translation/translate";
import { currentText } from "../../../libs/savedTexts";
import {
  getDelicacyEffects,
  getIngredientTastes,
  getTasteCombinations,
  rollDelicacyEffect,
  rollIngredientTaste, effectWithChoices, getEffectChoices } from "../../../libs/gourmetCookingData";
import { Field, NativeSelect, Stepper } from "../../npc/forms/NpcBasicsForm";
import { Toggle } from "../equipment/GearEditor";

const MarkdownComponents = {
  p: (props) => <span {...props} />,
};

/** Combinações de dois sabores (sem repetir) que existem na tabela, a partir de uma lista de sabores. */
function tastePairs(tastes, t) {
  const combos = getTasteCombinations(t);
  const out = [];
  for (let i = 0; i < tastes.length; i++) {
    for (let j = i + 1; j < tastes.length; j++) {
      const a = tastes[i].trim().toLowerCase();
      const b = tastes[j].trim().toLowerCase();
      const combo = combos.find((c) => {
        const parts = c.combination.split(" + ").map((x) => x.trim().toLowerCase());
        return parts.length === 2 && ((parts[0] === a && parts[1] === b) || (parts[0] === b && parts[1] === a));
      });
      if (combo && !out.includes(combo)) out.push(combo);
    }
  }
  return out;
}

function tasteLabel(taste, t) {
  if (!taste?.trim()) return t("gourmet_taste_no_assigned");
  if (taste === "choice") return t("gourmet_taste_your_choice");
  const map = { bitter: t("gourmet_taste_bitter"), salty: t("gourmet_taste_salty"), sour: t("gourmet_taste_sour"), sweet: t("gourmet_taste_sweet"), umami: t("gourmet_taste_umami") };
  return map[taste.toLowerCase()] || taste.charAt(0).toUpperCase() + taste.slice(1).toLowerCase();
}

function Section({ title, action, children, className }) {
  return (
    <section className={cn("rounded-xl border bg-card p-3", className)}>
      {(title || action) && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          {title && <h3 className="text-sm font-semibold">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function CookingTab({ inventory, onCook, effects, renderEffectWithChoices, allYouCanEat, usedAllYouCanEat, onUsedAllYouCanEatChange, t, onRollForCombination, selectedIngredients, setSelectedIngredients, onClearSelections }) {
  const amountOf = (id) => selectedIngredients.find((s) => s.id === id)?.amount || 0;
  const setAmount = (id, amount) => {
    setSelectedIngredients(
      selectedIngredients.some((s) => s.id === id)
        ? selectedIngredients.map((s) => (s.id === id ? { ...s, amount } : s))
        : [...selectedIngredients, { id, amount }]
    );
  };
  const tastes = selectedIngredients
    .filter((s) => s.amount > 0)
    .flatMap((s) => {
      const ing = inventory.find((i) => i.id === s.id);
      return ing?.taste?.trim() && ing.taste !== "choice" ? Array(s.amount).fill(ing.taste.toLowerCase()) : [];
    });
  const maxIngredients = allYouCanEat && !usedAllYouCanEat ? 4 : 3;
  const totalSelected = selectedIngredients.filter((s) => s.amount > 0).length;
  const combos = tastes.length >= 2 ? tastePairs(tastes, t).map((combination) => ({ combination, effect: effects.find((e) => e.tasteCombination === combination.combination) })) : [];
  const available = inventory.filter((i) => i.quantity > 0);

  const cook = () => {
    if (totalSelected === 4 && allYouCanEat && !usedAllYouCanEat) onUsedAllYouCanEatChange(true);
    onCook(selectedIngredients);
  };

  if (!available.length) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{t("gourmet_no_ingredients_available")}</p>;
  }
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        {allYouCanEat && <Toggle checked={usedAllYouCanEat} onChange={onUsedAllYouCanEatChange} label={t("gourmet_all_you_can_eat_used")} />}
        <Section title={t("gourmet_ingredient_select_to_cook")} action={<span className="text-xs text-muted-foreground tabular-nums">{totalSelected}/{maxIngredients}</span>}>
          <ul className="divide-y">
            {available.map((ing) => {
              const amount = amountOf(ing.id);
              const noTaste = !ing.taste?.trim() || ing.taste === "choice";
              return (
                <li key={ing.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium" title={ing.name}>{ing.name}</span>
                    <span className={cn("text-xs", noTaste ? "text-amber-600" : "text-muted-foreground")}>
                      {tasteLabel(ing.taste, t)} · {ing.quantity} {t("gourmet_available").toLowerCase()}
                      {noTaste && <> · defina o sabor na despensa para usar</>}
                    </span>
                  </span>
                  <div className="flex shrink-0 items-center rounded-lg border">
                    <Button size="icon" variant="ghost" className="size-8" aria-label={`Usar menos ${ing.name}`} disabled={amount <= 0 || noTaste} onClick={() => setAmount(ing.id, Math.max(0, amount - 1))}><Minus /></Button>
                    <span className="w-6 text-center text-sm font-semibold tabular-nums">{amount}</span>
                    <Button size="icon" variant="ghost" className="size-8" aria-label={`Usar mais ${ing.name}`} disabled={amount >= ing.quantity || (amount === 0 && totalSelected >= maxIngredients) || noTaste} onClick={() => setAmount(ing.id, Math.min(ing.quantity, amount + 1))}><Plus /></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
        <div className="flex flex-wrap gap-2">
          <Button onClick={cook} disabled={totalSelected < 2 || totalSelected > maxIngredients}><ChefHat /> {t("gourmet_cook_selected_ingredients")}</Button>
          {totalSelected > 0 && <Button variant="outline" onClick={onClearSelections}><X /> {t("Clear")}</Button>}
        </div>
        {totalSelected > 0 && totalSelected < 2 && <p className="text-xs text-muted-foreground">Escolha pelo menos dois ingredientes.</p>}
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <Section title={t("gourmet_cooking_preview")}>
          {!tastes.length ? (
            <p className="text-sm text-muted-foreground">{t("gourmet_combination_select_combo_hint")}</p>
          ) : (
            <div className="flex flex-col gap-2 text-sm">
              <p><span className="text-muted-foreground">{t("gourmet_selected_tastes")}:</span> {tastes.map((x) => tasteLabel(x, t)).join(" + ")}</p>
              {combos.length === 0 && tastes.length >= 2 && <p className="text-amber-600">{t("gourmet_combination_no_valid_combo")}</p>}
              {combos.length === 0 && tastes.length < 2 && <p className="text-muted-foreground">{t("gourmet_combination_select_combo_hint")}</p>}
              {combos.map(({ combination, effect }) => (
                <div key={combination.key} className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2">
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400">{combination.combination}</p>
                  {effect && effect.effect.trim() && <div className="mt-1">{renderEffectWithChoices(effect)}</div>}
                  {effect && !effect.effect.trim() && <p className="mt-1 italic text-muted-foreground">{t("gourmet_combination_no_defined")}</p>}
                  {!effect && (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="italic text-muted-foreground">{t("gourmet_combination_not_in_cookbook")}</span>
                      <Button size="sm" variant="outline" onClick={() => onRollForCombination?.(combination.combination)}><Dices /> {t("gourmet_roll_d12")}</Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Section>
        {effects.length > 0 && (
          <Section title={t("gourmet_cookbook_effects")}>
            <ul className="flex flex-col gap-1.5 text-sm">
              {effects.map((effect) => (
                <li key={effect.tasteCombination} className="rounded-lg bg-muted/40 px-2.5 py-1.5">
                  <span className="font-semibold text-primary">{effect.tasteCombination}</span>
                  <span className="block text-muted-foreground">{effect.effect.trim() ? renderEffectWithChoices(effect) : t("gourmet_combination_no_defined")}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </div>
  );
}

const NONE = [];
const NO_PLAYER = {};

export default function SpellGourmetCookingModal({
  open,
  onClose,
  onSave,
  cookbookEffects = NONE,
  ingredientInventory = NONE,
  player = NO_PLAYER,
  onPlayerUpdate,
  spell = {},
}) {
  const { t } = useTranslate();
  const [effects, setEffects] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [rollResultOpen, setRollResultOpen] = useState(false);
  const [rollResult, setRollResult] = useState({ title: "", result: "", effectData: null, combinationData: null, targetCombination: null });
  const [activeTab, setActiveTab] = useState(0);
  const [newIngredientName, setNewIngredientName] = useState("");
  const [editingEffects, setEditingEffects] = useState(new Set());
  const [bulkRollCount, setBulkRollCount] = useState(3);
  const [shopModalOpen, setShopModalOpen] = useState(false);
  const [usedAllYouCanEat, setUsedAllYouCanEat] = useState(spell?.usedAllYouCanEat || false);
  const [combinationSelectOpen, setCombinationSelectOpen] = useState(false);
  // Zênites das compras na loja: só saem da ficha ao salvar, junto com os ingredientes.
  const [spent, setSpent] = useState(0);
  const [tablesOpen, setTablesOpen] = useState(false);
  const loadedRef = useRef("");

  const [selectedIngredients, setSelectedIngredients] = useState([]);

  // Helper to generate taste combination key
  const generateTasteKey = (taste1, taste2) => {
    const t1 = taste1.toLowerCase();
    const t2 = taste2.toLowerCase();
    // Sort alphabetically for consistency
    return t1 <= t2 ? `${t1}_${t2}` : `${t2}_${t1}`;
  };

  // Helper to extract tastes from combination string
  const getTastesFromCombination = (combination) => {
    const parts = combination.split(' + ').map(t => t.trim().toLowerCase());
    return parts.length === 2 ? { taste1: parts[0], taste2: parts[1] } : null;
  };

  // Carrega o livro de receitas e a despensa ao abrir. Enquanto a janela está aberta, a ficha
  // pode re-renderizar (salvamento, sincronização) e trazer listas novas: isso não pode apagar o
  // que a pessoa está mexendo. (Antes, uma lista vazia nova a cada render prendia a tela num laço.)
  const loadRef = useRef({ cookbookEffects, ingredientInventory, usedAllYouCanEat: spell?.usedAllYouCanEat });
  loadRef.current = { cookbookEffects, ingredientInventory, usedAllYouCanEat: spell?.usedAllYouCanEat };
  useEffect(() => {
    if (!open) return;
    const { cookbookEffects } = loadRef.current;
    let list = [];
    if (cookbookEffects && typeof cookbookEffects === 'object' && !Array.isArray(cookbookEffects)) {
      list = Object.entries(cookbookEffects).map(([key, data]) => ({
        tasteCombination: data.taste1 && data.taste2
          ? `${data.taste1.charAt(0).toUpperCase() + data.taste1.slice(1)} + ${data.taste2.charAt(0).toUpperCase() + data.taste2.slice(1)}`
          : key.split('_').map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(' + '),
        effect: currentText(data.effect || "", t),
        customChoices: data.customChoices || {},
        taste1: data.taste1,
        taste2: data.taste2,
        key: key
      }));
    }
    const inv = [...(loadRef.current.ingredientInventory || [])];
    const used = !!loadRef.current.usedAllYouCanEat;
    setEffects(list);
    setInventory(inv);
    setUsedAllYouCanEat(used);
    setSpent(0);
    setSelectedIngredients([]);
    setEditingEffects(new Set());
    // Na mesa, o que mais se usa é cozinhar: abre direto lá quando há ingredientes.
    setActiveTab(inv.some((i) => i.quantity > 0) ? 2 : 0);
    loadedRef.current = JSON.stringify([list, inv, used]);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRollDelicacyEffect = () => {
    const rolledEffect = rollDelicacyEffect(t);
    return rolledEffect;
  };

  const handleRollIngredientTaste = () => {
    return rollIngredientTaste(t);
  };

  const handleBulkRollIngredientTaste = () => {
    const rolls = [];
    for (let i = 0; i < bulkRollCount; i++) {
      rolls.push(handleRollIngredientTaste());
    }
    return rolls;
  };

  const addCombinationEffect = (combination) => {
    const existingEffect = effects.find(e => e.tasteCombination === combination.combination);
    if (!existingEffect) {
      const tastes = getTastesFromCombination(combination.combination);
      const newEffect = {
        tasteCombination: combination.combination,
        effect: "",
        customChoices: {},
        taste1: tastes?.taste1 || "",
        taste2: tastes?.taste2 || "",
        key: combination.key
      };
      setEffects([...effects, newEffect]);
    }
  };

  const removeCombinationEffect = (combination) => {
    const index = effects.findIndex((e) => e.tasteCombination === combination);
    if (index < 0) return;
    const gone = effects[index];
    setEffects((list) => list.filter((e) => e.tasteCombination !== combination));
    setEditingEffects((prev) => { const n = new Set(prev); n.delete(combination); return n; });
    toastUndo(combination, () => setEffects((list) => (list.some((e) => e.tasteCombination === combination) ? list : [...list.slice(0, index), gone, ...list.slice(index)])), "gourmet");
  };

  const updateEffectText = (combination, text) => {
    setEffects(effects.map(e => 
      e.tasteCombination === combination 
        ? { ...e, effect: text }
        : e
    ));
  };

  const updateCustomChoice = (combination, choiceType, value) => {
    setEffects(effects.map(e => 
      e.tasteCombination === combination 
        ? { ...e, customChoices: { ...e.customChoices, [choiceType]: value } }
        : e
    ));
  };

  // O livro é gravado como objeto ({ "bitter_salty": {...} }); uma lista aqui apagaria o livro ao reabrir.
  const effectsToObject = (list) => {
    const effectsObject = {};
    effects.forEach(effect => {
      const tastes = getTastesFromCombination(effect.tasteCombination);
      if (tastes) {
        const key = generateTasteKey(tastes.taste1, tastes.taste2);
        effectsObject[key] = {
          taste1: tastes.taste1,
          taste2: tastes.taste2,
          effect: effect.effect,
          customChoices: effect.customChoices || {}
        };
      }
    });
    return effectsObject;
  };

  const handleSave = () => {
    dismissScope("gourmet");
    onSave(effectsToObject(effects), inventory, { usedAllYouCanEat, ...(spent > 0 && { zenitSpent: spent }) });
  };
  const dirty = open && loadedRef.current !== "" && (spent > 0 || JSON.stringify([effects, inventory, usedAllYouCanEat]) !== loadedRef.current);
  const requestClose = async () => {
    if (!(await confirmDiscard(dirty))) return;
    dismissScope("gourmet");
    onClose();
  };

  // Ingredient inventory management functions
  const addIngredient = () => {
    if (newIngredientName.trim()) {
      const newIngredient = {
        id: Date.now(),
        name: newIngredientName.trim(),
        quantity: 1,
        taste: "",
      };
      setInventory([...inventory, newIngredient]);
      setNewIngredientName("");
    }
  };

  const removeIngredient = (id) => {
    const index = inventory.findIndex((i) => i.id === id);
    if (index < 0) return;
    const gone = inventory[index];
    setInventory(inventory.filter(ingredient => ingredient.id !== id));
    toastUndo(gone.name || t("gourmet_ingredient"), () => setInventory((list) => (list.some((i) => i.id === id) ? list : [...list.slice(0, index), gone, ...list.slice(index)])), "gourmet");
  };

  const addRolledIngredientToInventory = () => {
    if (rollResult.combinationData) {
      const rolledIngredient = rollResult.combinationData;
      const newIngredient = {
        id: Date.now(),
        name: `${rolledIngredient.name}`,
        quantity: 1,
        taste: rolledIngredient.name.toLowerCase(),
      };
      setInventory([...inventory, newIngredient]);
      setRollResultOpen(false);
    }
  };

  const addAllBulkRolledIngredientsToInventory = () => {
    if (rollResult.bulkResults) {
      const newIngredients = rollResult.bulkResults.map((ingredient, index) => ({
        id: Date.now() + index,
        name: `${ingredient.name}`,
        quantity: 1,
        taste: ingredient.name.toLowerCase(),
      }));
      setInventory([...inventory, ...newIngredients]);
      setRollResultOpen(false);
    }
  };

  // Shop functions
  const zenitLeft = Math.max(0, (player?.info?.zenit || 0) - spent);
  const buyRandomIngredient = () => {
    if (zenitLeft < 10) return;
    const randomTaste = handleRollIngredientTaste();
    setInventory((list) => [...list, { id: Date.now(), name: `${randomTaste.name}`, quantity: 1, taste: randomTaste.name.toLowerCase() }]);
    setSpent((n) => n + 10);
  };

  const buyChosenIngredient = (taste) => {
    if (zenitLeft < 20) return;
    setInventory((list) => [...list, { id: Date.now(), name: `${taste}`, quantity: 1, taste: taste.toLowerCase() }]);
    setSpent((n) => n + 20);
  };

  const updateIngredientTaste = (id, taste) => {
    setInventory(inventory.map(ingredient => 
      ingredient.id === id 
        ? { ...ingredient, taste: taste.toLowerCase() }
        : ingredient
    ));
  };

  const updateIngredientName = (id, name) => {
    setInventory(inventory.map(ingredient => 
      ingredient.id === id 
        ? { ...ingredient, name }
        : ingredient
    ));
  };

  const cookWithIngredients = (cookingSelectedIngredients) => {
    // Remove used ingredients from inventory
    const updatedInventory = inventory.map(ingredient => {
      const usedAmount = cookingSelectedIngredients.find(selected => selected.id === ingredient.id)?.amount || 0;
      return { ...ingredient, quantity: Math.max(0, ingredient.quantity - usedAmount) };
    }).filter(ingredient => ingredient.quantity > 0);
    
    setInventory(updatedInventory);
    
    // Registra no livro todas as combinações de dois sabores que a prévia mostrou.
    const tastes = cookingSelectedIngredients
      .filter((selected) => selected.amount > 0)
      .flatMap((selected) => {
        const ingredient = inventory.find((i) => i.id === selected.id);
        const taste = ingredient?.taste?.trim().toLowerCase();
        return taste && taste !== "choice" ? Array(selected.amount).fill(taste) : [];
      });
    const found = tastePairs(tastes, t).filter((combo) => !effects.some((e) => e.tasteCombination === combo.combination));
    if (found.length) {
      setEffects([
        ...effects,
        ...found.map((combo) => {
          const tastesData = getTastesFromCombination(combo.combination);
          return { tasteCombination: combo.combination, effect: "", customChoices: {}, taste1: tastesData?.taste1 || "", taste2: tastesData?.taste2 || "", key: combo.key };
        }),
      ]);
    }
    if (tastePairs(tastes, t).length) setActiveTab(0);

    // Clear cooking selections after cooking
    setSelectedIngredients([]);
  };

  // Copy roll result to cookbook
  // Handle combination selection for standalone rolls
  const handleCombinationSelect = async (combination) => {
    if (rollResult.effectData) {
      // Check if combination already has an effect
      const existingEffect = effects.find(e => e.tasteCombination === combination);
      
      if (existingEffect) {
        // Show confirmation dialog for overwrite
        if (await appConfirm({ title: `${t("gourmet_delete_effect_confirm_2")}?`, text: `${t("gourmet_delete_effect_confirm_1")}: “${existingEffect.effect}”` })) {
          // Update existing effect
          updateEffectText(combination, `#${rollResult.effectData.id} - ${rollResult.effectData.effect}`);
          setCombinationSelectOpen(false);
          setRollResultOpen(false);
        }
      } else {
        // Add new effect
        const tastes = getTastesFromCombination(combination);
        const key = tastes ? generateTasteKey(tastes.taste1, tastes.taste2) : null;
        
        const newEffect = {
          tasteCombination: combination,
          effect: `#${rollResult.effectData.id} - ${rollResult.effectData.effect}`,
          customChoices: {},
          taste1: tastes?.taste1 || "",
          taste2: tastes?.taste2 || "",
          key: key
        };
        setEffects([...effects, newEffect]);
        setCombinationSelectOpen(false);
        setRollResultOpen(false);
      }
    }
  };

  const copyRollToCookbook = () => {
    if (rollResult.effectData) {
      if (rollResult.targetCombination) {
        // Check if the combination already exists in effects
        const existingEffect = effects.find(e => e.tasteCombination === rollResult.targetCombination);
        if (existingEffect) {
          // Update existing effect with rolled result
          updateEffectText(rollResult.targetCombination, `#${rollResult.effectData.id} - ${rollResult.effectData.effect}`);
        } else {
          // Add new effect for this combination
          const tastes = getTastesFromCombination(rollResult.targetCombination);
          const key = tastes ? generateTasteKey(tastes.taste1, tastes.taste2) : null;
          const newEffect = {
            tasteCombination: rollResult.targetCombination,
            effect: `#${rollResult.effectData.id} - ${rollResult.effectData.effect}`,
            customChoices: {},
            taste1: tastes?.taste1 || "",
            taste2: tastes?.taste2 || "",
            key: key
          };
          setEffects([...effects, newEffect]);
        }
        setRollResultOpen(false);
      } else {
        // Open combination selection dialog for standalone rolls
        setCombinationSelectOpen(true);
      }
    } else if (rollResult.combinationData) {
      // For taste combinations, just add it
      addCombinationEffect(rollResult.combinationData);
      setRollResultOpen(false);
      setActiveTab(0); // Switch to cookbook tab
    }
  };

  // Reroll current result
  const rerollResult = () => {
    if (rollResult.effectData) {
      // Reroll delicacy effect
      const roll = handleRollDelicacyEffect();
      setRollResult(prev => ({
        ...prev,
        result: `${t("gourmet_ingredient_roll_result")}: #${roll.id} - ${roll.effect}`,
        effectData: roll
      }));
    } else if (rollResult.combinationData) {
      // Reroll ingredient taste
      const roll = handleRollIngredientTaste();
      setRollResult(prev => ({
        ...prev,
        result: `${t("gourmet_ingredient_roll_result")}: ${roll.id} - ${roll.name}`,
        combinationData: roll
      }));
    } else if (rollResult.bulkResults) {
      // Reroll bulk ingredient tastes
      const rolls = handleBulkRollIngredientTaste();
      const resultText = rolls.map((roll, index) => `${index + 1}. ${roll.id} - ${roll.name}`).join('\n');
      setRollResult(prev => ({
        ...prev,
        result: `${t("gourmet_ingredient_roll_result")} ${bulkRollCount} ${t("times")}:\n${resultText}`,
        bulkResults: rolls
      }));
    }
  };

  // Edit mode functions for cookbook effects
  const toggleEditMode = (combination) => {
    setEditingEffects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(combination)) {
        newSet.delete(combination);
      } else {
        newSet.add(combination);
      }
      return newSet;
    });
  };

  const isEditing = (combination) => {
    return editingEffects.has(combination);
  };

  const getAvailableCombinations = () => {
    return getTasteCombinations(t).filter(combo => 
      !effects.some(e => e.tasteCombination === combo.combination)
    );
  };

  const renderEffectWithChoices = (effect) => <ReactMarkdown components={MarkdownComponents}>{effectWithChoices(effect, t)}</ReactMarkdown>;

  const openRoll = (data) => { setRollResult({ effectData: null, combinationData: null, bulkResults: null, targetCombination: null, ...data }); setRollResultOpen(true); };
  const rollEffectFor = (targetCombination) => {
    const roll = handleRollDelicacyEffect();
    openRoll({ title: t("gourmet_effect_roll_result"), result: `${t("gourmet_effect_roll_result_label")}: #${roll.id} - ${roll.effect}`, effectData: roll, targetCombination });
  };
  const zenit = zenitLeft;
  const choiceLabel = (type) => (type === "statusEffect" ? t("Status Effect") : type === "damageType" ? t("Damage Type") : type === "attribute" ? t("Attribute") : type);
  const tabs = [
    [0, t("gourmet_cookbook_effects"), BookOpen],
    [1, t("gourmet_ingredient_inventory"), ShoppingBasket],
    [2, t("gourmet_cooking"), ChefHat],
  ];

  return (
    <>
    <Dialog open={open} onOpenChange={(v) => !v && requestClose()}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 p-0 sm:max-w-6xl">
        <DialogHeader className="border-b px-5 pt-5 pb-3">
          <DialogTitle>{t("gourmet_cookbook_management")}</DialogTitle>
          <DialogDescription className="sr-only">Livro de receitas, despensa e cozinha do Gourmet.</DialogDescription>
          <div role="tablist" aria-label="Seções" className="mt-2 inline-flex w-fit max-w-full overflow-x-auto rounded-lg border bg-muted/40 p-0.5">
            {tabs.map(([v, label, Icon]) => (
              <button key={v} type="button" role="tab" aria-selected={activeTab === v} onClick={() => setActiveTab(v)} className={cn("inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-medium", activeTab === v ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="size-4" /> {label}
                {v === 0 && <span className="text-xs tabular-nums text-muted-foreground">{effects.length}/15</span>}
                {v === 1 && <span className="text-xs tabular-nums text-muted-foreground">{inventory.reduce((n, i) => n + (i.quantity || 0), 0)}</span>}
              </button>
            ))}
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {activeTab === 0 && (
            <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => rollEffectFor(null)}><Dices /> {t("gourmet_roll_d12")}</Button>
                    <Button size="sm" variant="outline" onClick={() => {
                      const roll = handleRollIngredientTaste();
                      openRoll({ title: t("gourmet_ingredient_roll_result"), result: `${t("gourmet_effect_roll_result_label")}: ${roll.id} - ${roll.name}`, combinationData: roll });
                    }}><Dices /> {t("gourmet_roll_d6")}</Button>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="outline" onClick={() => {
                        const rolls = handleBulkRollIngredientTaste();
                        const resultText = rolls.map((roll, index) => `${index + 1}. ${roll.id} - ${roll.name}`).join("\n");
                        openRoll({ title: t("gourmet_ingredient_bulk_roll_result"), result: `${t("gourmet_ingredient_roll_result")} ${bulkRollCount} ${t("times")}:\n${resultText}`, bulkResults: rolls });
                      }}><Dices /> {t("gourmet_bulk_roll_d6")}</Button>
                      <Stepper value={bulkRollCount} onChange={setBulkRollCount} min={1} max={20} className="w-24" label={t("Count")} />
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => setShopModalOpen(true)}><Store /> {t("Shop")}</Button>
                  </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="flex min-w-0 flex-col gap-2">
                <h3 className="text-sm font-semibold">{t("gourmet_cookbook_effects")} <span className="tabular-nums text-muted-foreground">({effects.length}/15)</span></h3>
                {effects.length === 0 && (
                  <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("No cookbook effects defined yet. Click on taste combinations to add them.")}</p>
                )}
                {effects.map((effect) => {
                  const editing = isEditing(effect.tasteCombination);
                  return (
                    <div key={effect.tasteCombination} className={cn("rounded-xl border p-3", editing && "border-primary/40")}>
                      <div className="flex items-start justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2 font-semibold"><DishBadge name={effect.tasteCombination} className="size-9" /> {effect.tasteCombination}</span>
                        <div className="flex shrink-0 gap-0.5">
                          <Button size="icon" variant="ghost" className="size-8" aria-label={editing ? "Fechar edição" : `Editar ${effect.tasteCombination}`} aria-expanded={editing} onClick={() => toggleEditMode(effect.tasteCombination)}>{editing ? <X /> : <Pencil />}</Button>
                          <Button size="icon" variant="ghost" className="size-8 text-destructive" aria-label={`Remover ${effect.tasteCombination}`} onClick={() => removeCombinationEffect(effect.tasteCombination)}><Trash2 /></Button>
                        </div>
                      </div>
                      {!editing && (
                        <div className={cn("mt-1 text-sm text-muted-foreground", !effect.effect.trim() && "italic")}>
                          {effect.effect.trim() ? renderEffectWithChoices(effect) : t("gourmet_combination_no_defined")}
                        </div>
                      )}
                      {editing && (
                        <div className="mt-2 flex flex-col gap-2">
                          <div className="flex gap-2">
                            <Textarea rows={3} value={effect.effect} maxLength={1000} onChange={(e) => updateEffectText(effect.tasteCombination, e.target.value)} placeholder={t("gourmet_combination_combo_placeholder")} aria-label={`Efeito de ${effect.tasteCombination}`} />
                            {!effect.effect.trim() && <Button variant="outline" size="sm" className="shrink-0" onClick={() => rollEffectFor(effect.tasteCombination)}><Dices /> {t("Roll")}</Button>}
                          </div>
                          {getEffectChoices(effect.effect, t, effect.customChoices).map((choice) => (
                            <Field key={choice.type} label={choiceLabel(choice.type)}>
                              <NativeSelect value={effect.customChoices[choice.type] || ""} onChange={(v) => updateCustomChoice(effect.tasteCombination, choice.type, v)}>
                                <option value="">—</option>
                                {choice.options.map((option) => <option key={option} value={option}>{option}</option>)}
                              </NativeSelect>
                            </Field>
                          ))}
                          {effect.effect && (
                            <div className="rounded-lg bg-muted/40 px-2.5 py-1.5 text-sm"><strong>{t("Preview")}:</strong> {renderEffectWithChoices(effect)}</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex min-w-0 flex-col gap-3">
                <Section title={t("Available Taste Combinations")}>
                  {getAvailableCombinations().length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {getAvailableCombinations().map((combo) => (
                        <button key={combo.key} type="button" onClick={() => addCombinationEffect(combo)} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-primary/40 px-3 text-xs font-medium text-primary hover:bg-primary/10">
                          <Plus className="size-3" /> {combo.combination}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">{t("gourmet_max_combination_effects")}</p>
                  )}
                </Section>
                <div className="rounded-xl border bg-card">
                  <button type="button" aria-expanded={tablesOpen} onClick={() => setTablesOpen((v) => !v)} className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-semibold">
                    <Dices className="size-4 text-primary" /> <span className="flex-1">Tabelas de rolagem</span>
                    <span className="text-xs font-normal text-muted-foreground">d12 de efeitos e d6 de sabores</span>
                    <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", tablesOpen && "rotate-180")} />
                  </button>
                  {tablesOpen && (
                    <div className="flex flex-col gap-3 border-t p-3">
                <Section title={t("gourmet_delicacy_effect_label")}>
                  <ol className="max-h-72 divide-y overflow-y-auto pr-1 text-sm">
                    {getDelicacyEffects(t).map((effect) => (
                      <li key={effect.id} className="flex gap-2 py-1.5">
                        <span className="w-6 shrink-0 text-right font-semibold tabular-nums text-muted-foreground">{effect.id}</span>
                        <span className="min-w-0"><ReactMarkdown components={MarkdownComponents}>{effect.effect}</ReactMarkdown></span>
                      </li>
                    ))}
                  </ol>
                </Section>
                <Section title={t("gourmet_details")}>
                  <p className="mb-2 text-xs text-muted-foreground">{t("gourmet_details_1")}</p>
                  <ul className="grid grid-cols-2 gap-1 text-sm sm:grid-cols-3">
                    {getIngredientTastes(t).map((taste) => (
                      <li key={taste.id} className="flex gap-2 rounded-md bg-muted/40 px-2 py-1"><span className="font-semibold tabular-nums text-muted-foreground">{taste.id}</span> {taste.name}</li>
                    ))}
                  </ul>
                </Section>
                    </div>
                  )}
                </div>
              </div>
            </div>
            </div>
          )}
          {activeTab === 1 && (
            <div className="flex flex-col gap-3">
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addIngredient(); }}>
                <Input value={newIngredientName} maxLength={60} onChange={(e) => setNewIngredientName(e.target.value)} placeholder={t("gourmet_ingredient_name")} aria-label={t("gourmet_ingredient_name")} />
                <Button type="submit" disabled={!newIngredientName.trim()} className="shrink-0"><Plus /> {t("gourmet_ingredient_add")}</Button>
              </form>
              {inventory.length === 0 ? (
                <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("gourmet_no_ingredients_available")}</p>
              ) : (
                <ul className="divide-y rounded-xl border">
                  {inventory.map((ingredient) => (
                    <li key={ingredient.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-2 sm:grid-cols-[minmax(0,1fr)_8rem_10rem_auto]">
                      <Input value={ingredient.name} maxLength={60} onChange={(e) => updateIngredientName(ingredient.id, e.target.value)} aria-label={t("gourmet_ingredient_name")} className="col-span-1" />
                      <Button size="icon" variant="ghost" className="text-destructive sm:order-last" aria-label={`${t("gourmet_ingredient_remove")} ${ingredient.name}`} onClick={() => removeIngredient(ingredient.id)}><Trash2 /></Button>
                      <div className="col-span-2 grid grid-cols-2 gap-2 sm:contents">
                      <Stepper value={ingredient.quantity} min={0} max={99} label={t("Quantity")} onChange={(value) => setInventory(inventory.map((ing) => (ing.id === ingredient.id ? { ...ing, quantity: value } : ing)))} />
                      <NativeSelect value={ingredient.taste || ""} onChange={(v) => updateIngredientTaste(ingredient.id, v)} aria-label={t("gourmet_ingredient_taste_label")}>
                        <option value="">{t("gourmet_taste_no_assigned")}</option>
                        {getIngredientTastes(t).filter((taste) => taste.name !== t("gourmet_taste_your_choice")).map((taste) => (
                          <option key={taste.id} value={taste.name.toLowerCase()}>{taste.name}</option>
                        ))}
                      </NativeSelect>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === 2 && (
            <CookingTab
              inventory={inventory}
              onCook={cookWithIngredients}
              effects={effects}
              renderEffectWithChoices={renderEffectWithChoices}
              allYouCanEat={spell?.allYouCanEat || false}
              usedAllYouCanEat={usedAllYouCanEat}
              onUsedAllYouCanEatChange={setUsedAllYouCanEat}
              t={t}
              selectedIngredients={selectedIngredients}
              setSelectedIngredients={setSelectedIngredients}
              onClearSelections={() => setSelectedIngredients([])}
              onRollForCombination={rollEffectFor}
            />
          )}
        </div>

        <DialogFooter className="border-t px-5 py-3">
          <Button variant="outline" onClick={requestClose}>{t("Cancel")}</Button>
          <Button onClick={handleSave}>{t("Save Cookbook")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={rollResultOpen} onOpenChange={setRollResultOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{rollResult.title}</DialogTitle>
          <DialogDescription className="sr-only">Resultado da rolagem.</DialogDescription>
        </DialogHeader>
        <div className="whitespace-pre-line text-sm"><ReactMarkdown components={MarkdownComponents}>{rollResult.result}</ReactMarkdown></div>
        {rollResult.effectData && !rollResult.targetCombination && getAvailableCombinations().length === 0 && (
          <p className="text-sm text-amber-600">{t("gourmet_max_combination_effects")}</p>
        )}
        <DialogFooter className="flex-wrap gap-2">
          <Button variant="outline" onClick={() => setRollResultOpen(false)}>{t("Close")}</Button>
          {(rollResult.effectData || rollResult.combinationData || rollResult.bulkResults) && <Button variant="outline" onClick={rerollResult}><Dices /> {t("Reroll")}</Button>}
          {rollResult.effectData && <Button onClick={copyRollToCookbook} disabled={!rollResult.targetCombination && getAvailableCombinations().length === 0}><Copy /> {t("gourmet_copy_to_cookbook")}</Button>}
          {rollResult.combinationData && <Button onClick={addRolledIngredientToInventory}><Plus /> {t("gourmet_add_to_inventory")}</Button>}
          {rollResult.bulkResults && <Button onClick={addAllBulkRolledIngredientsToInventory}><Plus /> {t("gourmet_add_all_to_inventory")} ({rollResult.bulkResults.length})</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={shopModalOpen} onOpenChange={setShopModalOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("gourmet_shop")}</DialogTitle>
          <DialogDescription>
            {t("Zenit")}: <strong className="tabular-nums text-foreground">{zenit}</strong>
            {spent > 0 && <> · {spent} gastos nesta janela, descontados da ficha quando você salvar o livro.</>}
          </DialogDescription>
        </DialogHeader>
        <Section title={t("gourmet_shop_random_ingredient")}>
          <p className="mb-2 text-xs text-muted-foreground">{t("gourmet_shop_buy_random_hint")}</p>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold tabular-nums">10 {t("Zenit")}</span>
            <Button size="sm" onClick={buyRandomIngredient} disabled={zenit < 10}>{t("gourmet_shop_buy_random")}</Button>
          </div>
        </Section>
        <Section title={t("gourmet_shop_choose_ingredient")} action={<span className="text-sm font-semibold tabular-nums">20 {t("Zenit")}</span>}>
          <p className="mb-2 text-xs text-muted-foreground">{t("gourmet_shop_buy_choose_hint")}</p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {getIngredientTastes(t).filter((taste) => taste.name !== t("gourmet_taste_your_choice")).map((taste) => {
              const have = inventory.filter((i) => i.taste && i.taste.toLowerCase() === taste.name.toLowerCase() && i.quantity > 0).reduce((n, i) => n + i.quantity, 0);
              return (
                <Button key={taste.id} size="sm" variant="outline" onClick={() => buyChosenIngredient(taste.name)} disabled={zenit < 20} className="justify-between">
                  {taste.name} <span className="tabular-nums text-muted-foreground">{have}</span>
                </Button>
              );
            })}
          </div>
        </Section>
        <DialogFooter>
          <Button variant="outline" onClick={() => setShopModalOpen(false)}>{t("Close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={combinationSelectOpen} onOpenChange={setCombinationSelectOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("gourmet_select_combination")}</DialogTitle>
          <DialogDescription>{t("gourmet_select_combination_hint")}</DialogDescription>
        </DialogHeader>
        {rollResult.effectData && (
          <div className="rounded-lg bg-muted/40 p-2.5 text-sm">
            <p className="mb-1 font-semibold">{t("gourmet_effect_to_copy")}:</p>
            <ReactMarkdown components={MarkdownComponents}>{`#${rollResult.effectData.id} - ${rollResult.effectData.effect}`}</ReactMarkdown>
          </div>
        )}
        <div className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
          {getTasteCombinations(t).map((combo) => {
            const existing = effects.find((e) => e.tasteCombination === combo.combination);
            return (
              <button key={combo.key} type="button" onClick={() => handleCombinationSelect(combo.combination)} className={cn("rounded-lg border px-3 py-2 text-left text-sm hover:bg-muted/50", existing && "border-amber-500/50 bg-amber-500/5")}>
                <span className="flex items-center gap-2">
                  <span className={cn(existing && "font-semibold")}>{combo.combination}</span>
                  {existing && <span className="rounded bg-amber-500/15 px-1.5 text-[0.6875rem] font-medium text-amber-700 dark:text-amber-400">{t("gourmet_has_effect")}</span>}
                </span>
                {existing?.effect && <span className="block truncate text-xs text-muted-foreground">{existing.effect}</span>}
              </button>
            );
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setCombinationSelectOpen(false)}>{t("Cancel")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}
