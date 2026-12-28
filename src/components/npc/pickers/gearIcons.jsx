import React from "react";
import { TbJacket, TbShield, TbShieldChevron, TbShieldOff, TbShirt, TbShirtOff } from "react-icons/tb";

// Ícones de traço da Tabler, no mesmo estilo dos ícones do site (Lucide). Ela não tem manto
// nem túnica nem peitoral, então esses são desenhados aqui na mesma grade: 24×24, traço 2, pontas redondas.
const line = (children) =>
  function GearIcon({ className }) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    );
  };
const plate = (detail) => line(<><path d="M8 3 4 5v6c0 3 1.5 5 2 9h12c.5-4 2-6 2-9V5l-4-2c-.5 3-7.5 3-8 0Z" />{detail}</>);

const Robe = line(<><path d="m9 3-5 4 2 5 2-1-2 10h12l-2-10 2 1 2-5-5-4-3 4Z" /><path d="M12 7v14" /></>);
const Tunic = line(<><path d="m15 4 6 2v5h-3v8a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-8H3V6l6-2a3 3 0 0 0 6 0" /><path d="M6 14.5h12M12 14.5v2.5" /></>);
const RunicShield = line(<><path d="M12 3a12 12 0 0 0 8.5 3A12 12 0 0 1 12 21 12 12 0 0 1 3.5 6 12 12 0 0 0 12 3" /><path d="m12 8.5 2.5 3.5-2.5 3.5L9.5 12Z" /></>);
const Brigandine = plate(<path d="M9 10h.01M15 10h.01M12 13h.01M9 16h.01M15 16h.01" />);
const Bronze = plate(<path d="M12 9v11" />);
const Runic = plate(<path d="m12 9.5 2.5 3.5-2.5 3.5L9.5 13Z" />);
const Steel = plate(<path d="M12 9v3M5 12h14M6 16h12" />);

// Pela posição na lista de equip.js.
export const ARMOR_ICONS = [TbShirtOff, TbJacket, TbShirt, Tunic, Robe, Brigandine, Bronze, Runic, Steel];
export const SHIELD_ICONS = [TbShieldOff, TbShieldChevron, RunicShield];
export const ArmorFallback = Bronze;
export const ShieldFallback = TbShield;
