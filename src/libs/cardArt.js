// Desenho de fundo do topo de cada card da ficha no PC (shell/CardArt.jsx), achado pelo ícone do card.
// Cards sem linha aqui usam o desenho da aba. Desenhos de game-icons.net (CC BY 3.0).
import { Backpack, Brain, Dices, Fingerprint, Flame, Gem, GraduationCap, Hammer, Heart, History, Link2, Music, NotebookPen, Package, PawPrint, ShieldAlert, ShieldCheck, SlidersHorizontal, Sparkle, Tent, Trophy, UserRound } from "lucide-react";
import { GiAnvil, GiCampfire, GiCharacter, GiCrossedSwords, GiCutDiamond, GiFlame, GiGears, GiHearts, GiKnapsack, GiLinkedRings, GiLyre, GiPawPrint, GiPerspectiveDiceSixFacesRandom, GiPoisonBottle, GiQuillInk, GiSandsOfTime, GiScrollUnfurled, GiShieldReflect, GiThirdEye, GiTrophy } from "react-icons/gi";

export const CARD_ART = new Map([
  [Backpack, GiKnapsack], [Package, GiKnapsack], [Link2, GiLinkedRings], [Sparkle, GiThirdEye], [Tent, GiCampfire], [History, GiSandsOfTime],
  [PawPrint, GiPawPrint], [Flame, GiFlame], [Fingerprint, GiScrollUnfurled], [UserRound, GiCharacter], [Trophy, GiTrophy], [Music, GiLyre],
  [GraduationCap, GiCrossedSwords], [NotebookPen, GiQuillInk], [Dices, GiPerspectiveDiceSixFacesRandom], [Heart, GiHearts], [ShieldCheck, GiShieldReflect],
  [ShieldAlert, GiPoisonBottle], [SlidersHorizontal, GiGears], [Gem, GiCutDiamond], [Hammer, GiAnvil],
]);
