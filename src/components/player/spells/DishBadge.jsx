import React from "react";
import { Candy, Citrus, Coffee, Fish, Soup, Utensils } from "lucide-react";
import { useTranslate } from "../../../translation/translate";
import { tasteId } from "../../../libs/gourmetCook";
import ClassTile from "./ClassTile";

export const TASTE = {
  bitter: { icon: Coffee, color: "#6b4a2f" },
  salty: { icon: Fish, color: "#2f6f94" },
  sour: { icon: Citrus, color: "#74840c" },
  sweet: { icon: Candy, color: "#b43c7c" },
  umami: { icon: Soup, color: "#b0481c" },
};

/** Iguaria no caldeirão: a panela na cor do primeiro sabor, as bolhas na do segundo e os ícones dos dois. `name`: "Doce + Amargo". */
export default function DishBadge({ name, className = "size-10" }) {
  const { t } = useTranslate();
  const [a, b] = String(name || "").split("+").map((x) => TASTE[tasteId(x, t)]);
  const both = a && b && a !== b ? [a, b] : [a || b].filter(Boolean);
  const icons = both.length ? both.map(({ icon: Icon }, i) => <Icon key={i} />) : [<Utensils key="x" />];
  return <ClassTile shape="cauldron" color={both[0]?.color} color2={both[1]?.color} icon={icons} className={className} />;
}
