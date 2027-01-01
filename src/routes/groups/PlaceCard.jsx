import React from "react";
import { Eye, EyeOff, MapPin, Pencil, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Um local da campanha na lista. No PC, uma folha de atlas: o mapa com moldura em régua e o nome escrito nele.
// No celular, uma luneta: o recorte redondo ao lado do texto, para caberem mais por tela.

const INK = "var(--foreground)";
const PAPER = "var(--card)";
const STEP = 20; // comprimento de cada trecho da régua, em px
const EDGE = 7; // largura da régua
const ruler = (angle, a, b) => `repeating-linear-gradient(${angle}, ${a} 0 ${STEP}px, ${b} ${STEP}px ${STEP * 2}px)`;
const FRAME = {
  padding: EDGE,
  background: [
    `${ruler("90deg", INK, PAPER)} top / 100% ${EDGE}px no-repeat`,
    `${ruler("90deg", PAPER, INK)} bottom / 100% ${EDGE}px no-repeat`,
    `${ruler("180deg", INK, PAPER)} left / ${EDGE}px 100% no-repeat`,
    `${ruler("180deg", PAPER, INK)} right / ${EDGE}px 100% no-repeat`,
  ].join(", "),
};
// Contorno do nome, para ler sobre qualquer mapa.
const HALO = { textShadow: [[2, 0], [-2, 0], [0, 2], [0, -2], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]].map(([x, y]) => `${x}px ${y}px 1px ${PAPER}`).join(", ") };
const mix = (n) => `color-mix(in srgb, var(--primary) ${n}%, ${PAPER})`;

/** O mapa do local, ou um papel quadriculado quando ainda não há. Escondido dos jogadores: névoa riscada. */
function Crop({ place, hidden, className }) {
  const at = place.party ? `${place.party.x * 100}% ${place.party.y * 100}%` : "center";
  return (
    <>
      {place.image ? (
        <img src={place.image} alt="" loading="lazy" decoding="async" draggable={false} className={cn("absolute inset-0 size-full object-cover", className)} style={{ objectPosition: at }} />
      ) : (
        <span className="absolute inset-0" style={{ backgroundColor: mix(10), backgroundImage: `linear-gradient(${mix(28)} 1px, transparent 1px), linear-gradient(90deg, ${mix(28)} 1px, transparent 1px)`, backgroundSize: "34px 34px", backgroundPosition: "center" }}>
          <svg viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden><path d="M20 96q44-58 96-38t76 32 108-44" fill="none" stroke={mix(60)} strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" /></svg>
        </span>
      )}
      {hidden && <span className="absolute inset-0 opacity-45" style={{ backgroundImage: `repeating-linear-gradient(45deg, ${PAPER} 0 4px, transparent 4px 8px)` }} />}
    </>
  );
}

const TICKS = Array.from({ length: 48 }, (_, i) => {
  const a = (i * Math.PI) / 24;
  const r = i % 12 ? (i % 4 ? 55.5 : 53.5) : 50;
  const p = (d) => `${(60 + d * Math.cos(a)).toFixed(1)} ${(60 + d * Math.sin(a)).toFixed(1)}`;
  return { d: `M${p(58.5)}L${p(r)}`, w: i % 12 ? 1 : 2.5 };
});

function Facts({ place, hidden, className }) {
  const n = (place.markers || []).length;
  return (
    <div className={cn("flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-muted-foreground [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1 [&_svg]:size-3.5", className)}>
      {place.party && <span className="font-semibold text-emerald-700 dark:text-emerald-300"><Users /> O grupo está aqui</span>}
      {hidden && <span className="font-semibold text-amber-700 dark:text-amber-300"><EyeOff /> Só você vê</span>}
      {place.image ? n > 0 && <span><MapPin /> {n} {n === 1 ? "marcador" : "marcadores"}</span> : <span>Ainda sem mapa</span>}
    </div>
  );
}

function MasterButtons({ place, onEdit, onReveal, className }) {
  return (
    <span className={cn("relative z-10 flex gap-1", className)}>
      <Button size="icon-sm" variant="outline" className="bg-card/90 pointer-coarse:size-10" aria-label={place.revealed ? `Esconder ${place.name} dos jogadores` : `Revelar ${place.name} aos jogadores`} title={place.revealed ? "Os jogadores veem: clique para esconder" : "Só você vê: clique para revelar"} onClick={onReveal}>{place.revealed ? <Eye /> : <EyeOff />}</Button>
      <Button size="icon-sm" variant="outline" className="bg-card/90 pointer-coarse:size-10" aria-label={`Editar ${place.name}`} title="Editar" onClick={onEdit}><Pencil /></Button>
    </span>
  );
}

export default function PlaceCard({ place, master, wide, onOpen, onEdit, onReveal }) {
  const hidden = master && !place.revealed;
  // O cartão inteiro abre o local: um botão por cima de tudo, abaixo só dos botões do mestre.
  const open = <button type="button" aria-label={place.image ? `Abrir o mapa de ${place.name}` : `Ver ${place.name}`} onClick={onOpen} className="absolute inset-0 z-[5] cursor-pointer touch-manipulation outline-none focus-visible:ring-3 focus-visible:ring-ring" />;
  const tools = master && <MasterButtons place={place} onEdit={onEdit} onReveal={onReveal} className={wide ? "absolute top-3.5 right-3.5" : "shrink-0 flex-col"} />;

  if (!wide)
    return (
      <article className="group relative flex items-center gap-3.5 transition-transform duration-100 has-[>button:active]:scale-98 motion-reduce:transition-none">
        {open}
        <span className="relative size-28 shrink-0">
          <span className="absolute inset-[11%] overflow-hidden rounded-full ring-2 ring-foreground"><Crop place={place} hidden={hidden} className="scale-125" /></span>
          <svg viewBox="0 0 120 120" aria-hidden className="absolute inset-0 size-full text-muted-foreground">{TICKS.map((t, i) => <path key={i} d={t.d} stroke="currentColor" strokeWidth={t.w} />)}</svg>
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="m-0 line-clamp-2 font-serif text-lg leading-tight font-semibold break-words">{place.name}</h3>
          {place.desc && <p className="m-0 mt-1 line-clamp-3 text-sm leading-snug break-words text-muted-foreground">{place.desc}</p>}
          <Facts place={place} hidden={hidden} className="mt-1.5" />
        </div>
        {tools}
      </article>
    );

  return (
    <article className="group relative flex min-w-0 flex-col border border-foreground/35 bg-card transition-[translate,box-shadow] duration-200 ease-out [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0!">
      {open}
      <div style={FRAME}>
        <div className="relative aspect-[5/2] overflow-hidden border border-foreground">
          <Crop place={place} hidden={hidden} className="transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover:scale-105 motion-reduce:scale-100!" />
          <h3 className="absolute inset-x-3 bottom-2 m-0 line-clamp-2 text-center font-serif text-2xl leading-tight font-semibold tracking-wide text-balance break-words text-foreground" style={HALO}>{place.name}</h3>
        </div>
      </div>
      {tools}
      <div className="flex flex-1 flex-col gap-2 px-3.5 pt-2 pb-3.5">
        <p className="m-0 line-clamp-3 flex-1 text-sm leading-normal break-words text-muted-foreground">{place.desc || "Sem descrição."}</p>
        <Facts place={place} hidden={hidden} />
      </div>
    </article>
  );
}
