import React, { useState } from "react";
import { ChefHat, Dices, Swords, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import InlineMd from "../../shell/InlineMd";
import { currentText } from "../../../libs/savedTexts";
import { detectDamageTypes } from "../../../libs/damageTypes";
import { effectWithChoices, getEffectChoices, rollDelicacyEffect } from "../../../libs/gourmetCookingData";
import { bookOf, dishCombos, tasteId } from "../../../libs/gourmetCook";
import PrepIsland, { IslandChips } from "./PrepIsland";

const LOVE = "MadeWithLove";

/**
 * Preparar iguaria: ingredientes da despensa, combinações na hora (as novas são
 * descobertas no d12 e vão para o livro) e quem recebe. `update(patch)` grava no feitiço.
 */
export default function CookIsland({ spell, player, setPlayer, update, onClose, t }) {
  const [used, setUsed] = useState([]); // ids na ordem; repetir = mais de um do mesmo
  const [mode, setMode] = useState("eat"); // "eat": você e aliado; "hit": ataque livre
  const pantry = (spell.ingredientInventory || []).filter((x) => x.quantity > 0);
  const max = spell.allYouCanEat && !spell.usedAllYouCanEat ? 4 : 3;
  const amount = (id) => used.filter((x) => x === id).length;
  const combos = dishCombos(used.map((id) => tasteId(pantry.find((x) => x.id === id)?.taste, t)), spell, t);
  const effectOf = (c) => effectWithChoices(c.entry, t);
  const pending = combos.filter((c) => c.entry).flatMap((c) => getEffectChoices(c.entry.effect, t).filter((x) => !c.entry.customChoices?.[x.type]).map((x) => ({ ...x, combo: c })));
  const unknown = combos.filter((c) => !c.entry);
  const ready = used.length >= 2 && combos.length > 0 && !unknown.length && !pending.length;
  const text = combos.filter((c) => c.entry).map(effectOf).join(" ");
  // Feito com Amor: cada 10 PM leva a iguaria a mais um aliado, até o NH.
  const love = (player.classes || []).flatMap((c) => c.skills || []).filter((s) => s?.skillName === LOVE).reduce((n, s) => n + (Number(s.currentLvl) || 0), 0);

  const saveEntry = (combo, patch) => {
    const book = bookOf(spell);
    update({ cookbookEffects: { ...book, [combo.key]: { taste1: combo.taste1, taste2: combo.taste2, customChoices: {}, ...(book[combo.key] || {}), ...patch } } });
  };
  // Duas combinações não podem ter efeito idêntico: sem escolha a fazer, um repetido é rolado de novo.
  const discover = (combo) => {
    const known = Object.values(bookOf(spell)).map((e) => currentText(e.effect || "", t));
    let rolled = rollDelicacyEffect(t);
    for (let i = 0; i < 50 && known.includes(rolled.effect) && !getEffectChoices(rolled.effect, t).length; i++) rolled = rollDelicacyEffect(t);
    saveEntry(combo, { effect: rolled.effect });
  };
  const add = (id) => setUsed((v) => (v.length < max && amount(id) < (pantry.find((x) => x.id === id)?.quantity || 0) ? [...v, id] : v));

  return (
    <PrepIsland
      player={player}
      setPlayer={setPlayer}
      color="#ea580c"
      title={combos.length ? combos.map((c) => c.name).join(" · ") : "Iguaria"}
      costs={(n) => [{ stat: "mp", n: mode === "eat" ? Math.max(0, n - 2) * 10 : 0 }]}
      allies={mode === "eat" ? { max: 2 + love, self: true, kind: "other", effect: { title: "Iguaria", text, duration: "Instantânea", fromName: player.name || "Gourmet" } } : undefined}
      foes={mode === "hit" ? 30 : 0}
      foeNote={`Iguaria no ataque livre: ${text}`}
      dmgType={mode === "hit" ? detectDamageTypes(text.replace(/\*\*/g, ""))[0] : undefined}
      hint={used.length < 2 ? `Escolha de 2 a ${max} ingredientes` : !combos.length ? "Estes sabores não combinam" : unknown.length ? "Descubra a combinação nova" : pending.length ? "Falta uma escolha" : ""}
      disabled={!ready}
      ok="Servir"
      icon={<ChefHat className="size-4" />}
      done={text}
      onUse={() =>
        update({
          ingredientInventory: (spell.ingredientInventory || []).map((x) => ({ ...x, quantity: Math.max(0, x.quantity - amount(x.id)) })),
          ...(used.length === 4 && { usedAllYouCanEat: true }),
        })
      }
      onClose={onClose}
    >
      <IslandChips
        label="Ingredientes"
        value={used}
        onChange={add}
        items={pantry.map((x) => {
          const taste = tasteId(x.taste, t);
          return { v: x.id, disabled: !taste, label: `${x.name}${taste && x.name.toLowerCase() !== String(x.taste).toLowerCase() ? ` (${x.taste})` : ""} ${amount(x.id) ? `${amount(x.id)}/${x.quantity}` : `×${x.quantity}`}${taste ? "" : " · sem sabor"}` };
        })}
      />
      <div className="flex items-center gap-1.5">
        <IslandChips label="Como usar" value={mode} onChange={setMode} items={[{ v: "eat", label: "Você e aliado", icon: <Utensils /> }, { v: "hit", label: "Ataque livre", icon: <Swords /> }]} />
        {used.length > 0 && <Button size="sm" variant="ghost" className="h-8" onClick={() => setUsed([])}>Limpar</Button>}
      </div>
      {combos.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <b>{c.name}:</b>
          {c.entry ? <span className="min-w-0"><InlineMd>{effectOf(c)}</InlineMd></span> : <Button size="sm" variant="outline" className="h-8 rounded-full" onClick={() => discover(c)}><Dices /> Descobrir (d12)</Button>}
        </div>
      ))}
      {pending.map((x) => (
        <IslandChips key={`${x.combo.id}-${x.type}`} label={`Escolha de ${x.combo.name}`} onChange={(v) => saveEntry(x.combo, { customChoices: { ...(x.combo.entry.customChoices || {}), [x.type]: v } })} items={x.options.map((o) => ({ v: o, label: o }))} />
      ))}
    </PrepIsland>
  );
}
