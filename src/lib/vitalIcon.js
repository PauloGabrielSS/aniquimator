import { Boxes } from "lucide-react";

/**
 * Ícones de PV, PM e PI preenchidos. O coração e a gota ficam cheios; as caixas
 * do PI levam um preenchimento mais leve, senão as divisões entre elas somem.
 */
export const vitalFill = (Icon, color) => ({ fill: color, fillOpacity: Icon === Boxes ? 0.4 : 1 });
