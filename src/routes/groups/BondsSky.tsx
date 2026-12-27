import React, { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { AXIS_COLORS, FEELINGS, buildSky, layoutSky, pointOn, threadPath } from "@/libs/bondsGraph";

const W = 800;
const H = 520;
const initial = (name: string) => (String(name || "?").trim()[0] || "?").toUpperCase();
const MIN_K = 0.6;
const MAX_K = 3;
const clamp = (k: number) => Math.min(MAX_K, Math.max(MIN_K, k));
const STARS = Array.from({ length: 70 }, (_, i) => ({ x: (i * 137.5) % W, y: (i * 71.3 + (i % 7) * 19) % H, r: [0.8, 1.2, 1.6, 2.1][i % 4] }));

/** Céu de Laços: personagens e NPCs viram estrelas; cada sentimento marcado vira um fio. */
export default function BondsSky({ group, characters, npcs, me }: { group: any; characters: any[]; npcs: any[]; me?: string }) {
  const master = !!group.isOwner;
  const shared = group.features?.bondsShared === true;
  const sky = useMemo(() => buildSky(characters, npcs), [characters, npcs]);
  const pos = useMemo(() => layoutSky(sky.nodes, W, H), [sky]);
  const firstMine = sky.nodes.find((n: any) => n.kind === "pc" && n.uid === me && n.hasBonds) || sky.nodes.find((n: any) => n.kind === "pc" && n.uid === me);
  const [picked, setPicked] = useState<string | null>(null);
  const selId = sky.nodes.some((n: any) => n.id === picked) ? picked! : (firstMine || sky.nodes.find((n: any) => n.hasBonds) || sky.nodes[0])?.id;
  const sel = sky.nodes.find((n: any) => n.id === selId);
  const node = (id: string) => sky.nodes.find((n: any) => n.id === id);
  const mine = sky.links.filter((l: any) => l.from === selId);
  const incoming = sky.links.filter((l: any) => l.to === selId);
  const touched = new Set([selId, ...mine.map((l: any) => l.to), ...incoming.map((l: any) => l.from)]);
  // Mover e dar zoom: o fundo fica parado e o céu (estrelas e fios) se move.
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const svgRef = useRef<SVGSVGElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: false, pinch: 0 });
  const toSvg = (cx: number, cy: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((cx - r.left) * W) / r.width, y: ((cy - r.top) * H) / r.height, scale: W / r.width };
  };
  const zoomAt = (sx: number, sy: number, factor: number) =>
    setView((v) => {
      const k = clamp(v.k * factor);
      const f = k / v.k;
      return { k, x: sx - (sx - v.x) * f, y: sy - (sy - v.y) * f };
    });
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = toSvg(e.clientX, e.clientY);
      zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [sky.links.length]);
  const down = (e: React.PointerEvent) => {
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current = { moved: false, pinch: 0 };
  };
  const move = (e: React.PointerEvent) => {
    const prev = pts.current.get(e.pointerId);
    if (!prev) return;
    const now = { x: e.clientX, y: e.clientY };
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()];
      const before = Math.hypot(a.x - b.x, a.y - b.y);
      pts.current.set(e.pointerId, now);
      const [c, d] = [...pts.current.values()];
      const after = Math.hypot(c.x - d.x, c.y - d.y);
      if (before > 0) {
        const m = toSvg((c.x + d.x) / 2, (c.y + d.y) / 2);
        zoomAt(m.x, m.y, after / before);
      }
      gesture.current.moved = true;
      return;
    }
    if (!gesture.current.moved && Math.hypot(now.x - prev.x, now.y - prev.y) < 5) return;
    if (!gesture.current.moved) svgRef.current?.setPointerCapture(e.pointerId);
    gesture.current.moved = true;
    const sc = toSvg(0, 0).scale;
    setView((v) => ({ ...v, x: v.x + (now.x - prev.x) * sc, y: v.y + (now.y - prev.y) * sc }));
    pts.current.set(e.pointerId, now);
  };
  const up = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
    if (!pts.current.size) setTimeout(() => (gesture.current.moved = false), 0); // depois do clique que o arrastar solta
  };
  const has = (a: string, b: string) => sky.links.some((l: any) => l.from === a && l.to === b);

  const note = master
    ? shared
      ? "Liberado: a mesa vê os Laços de todos. Para voltar a deixar privado, desligue em Ajustes."
      : "Os jogadores veem só os próprios Laços. Para a mesa ver os dos outros, libere em Ajustes, em “O que os jogadores veem”."
    : shared
      ? "O mestre liberou: você vê os Laços de todos da mesa."
      : "Só você e o mestre veem os seus Laços.";

  if (!sky.links.length)
    return (
      <div className="flex flex-col gap-3">
        <p className="m-0 rounded-2xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">Ninguém marcou um Laço ainda. Os Laços ficam na ficha, em Informações, e viram fios aqui.</p>
        <p className="m-0 text-xs text-muted-foreground">{note}</p>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="grid overflow-hidden rounded-2xl border bg-[#0d1217] text-[#eef1f6] lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="relative">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Céu de Laços da mesa. Arraste para mover e use a roda ou os botões para o zoom." className="block h-auto w-full touch-none select-none" style={{ cursor: "grab" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <path d={`M-20 400 Q200 290 420 270 T830 100 V240 Q640 300 470 370 T-20 520 Z`} fill="#141d2b" />
          <path d={`M-20 450 Q220 350 430 315 T830 150 V200 Q640 260 460 340 T-20 500 Z`} fill="#1a2536" />
          <g fill="#dfe8f7" opacity="0.7">{STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} />)}</g>
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {sky.nodes.map((n: any) => {
            const p = pos[n.id];
            const on = n.id === selId;
            const near = touched.has(n.id);
            if (!on && !near) return null;
            return (
              <g key={"h" + n.id} transform={`translate(${p.x} ${p.y})`} opacity={on ? 0.55 : 0.2} style={{ pointerEvents: "none" }}>
                <circle r={on ? 78 : 50} fill={on ? "#f0c25e" : "#9fc3f0"} opacity="0.1" />
                <circle r={on ? 52 : 38} fill={on ? "#f0c25e" : "#9fc3f0"} opacity="0.14" />
              </g>
            );
          })}
          {sky.links.map((l: any) => {
            const a = pos[l.from];
            const b = pos[l.to];
            const hot = l.from === selId || l.to === selId;
            const rev = l.from > l.to && has(l.to, l.from); // dois sentidos: um fio por lado
            return l.feelings.map((f: any, i: number) => {
              const { d } = threadPath(a, b, i, rev);
              return (
                <path key={l.id + f.key} d={d} fill="none" stroke={AXIS_COLORS[f.axis]} strokeWidth={hot ? 3.2 : 1.6} strokeDasharray={f.dark ? "3 8" : undefined} strokeLinecap="round" style={{ opacity: hot ? 1 : 0.26, transition: "opacity 200ms cubic-bezier(0.23, 1, 0.32, 1), stroke-width 200ms cubic-bezier(0.23, 1, 0.32, 1)" }} />
              );
            });
          })}
          {mine.map((l: any) => {
            const a = pos[l.from];
            const b = pos[l.to];
            const rev = l.from > l.to && has(l.to, l.from);
            return l.feelings.map((f: any, i: number) => {
              const { cx, cy } = threadPath(a, b, i, rev);
              return [0.28, 0.5, 0.72].map((t, j) => {
                const q = pointOn(a, { x: cx, y: cy }, b, t);
                return <circle key={l.id + f.key + j} cx={q.x} cy={q.y} r={j === 1 ? 4.5 : 3} fill={AXIS_COLORS[f.axis]} style={{ pointerEvents: "none" }} />;
              });
            });
          })}
          {sky.nodes.map((n: any) => {
            const p = pos[n.id];
            const on = n.id === selId;
            const near = touched.has(n.id);
            const stroke = on ? "#f0c25e" : near ? "#9fc3f0" : "#506078";
            const clip = "c" + n.id.replace(/[^a-z0-9]/gi, "_");
            const label = n.name.length > 18 ? n.name.slice(0, 17) + "…" : n.name;
            const pick = () => !gesture.current.moved && setPicked(n.id);
            return (
              <g key={n.id} transform={`translate(${p.x} ${p.y})`} role="button" tabIndex={0} aria-pressed={on} aria-label={`${n.name}${n.kind === "loose" ? " (não está na mesa)" : ""}`} onClick={pick} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick())} className="cursor-pointer outline-none [&:focus-visible>.ring]:stroke-[#e3b34c]" style={{ opacity: on || near ? 1 : 0.62 }}>
                <clipPath id={clip}>{n.kind === "pc" ? <circle r="26" /> : <rect x="-26" y="-26" width="52" height="52" rx="14" />}</clipPath>
                {n.kind === "pc" ? <circle r="28" fill={on ? "#3a2e10" : "#1c2530"} stroke={stroke} strokeWidth="2" /> : <rect x="-28" y="-28" width="56" height="56" rx="15" fill={on ? "#3a2e10" : "#1c2530"} stroke={stroke} strokeWidth="2" strokeDasharray={n.kind === "loose" ? "4 5" : undefined} />}
                {n.img && n.kind !== "loose" ? <image href={n.img} x="-26" y="-26" width="52" height="52" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clip})`} /> : <text textAnchor="middle" dy="7" fontSize="20" fontWeight="700" fill="#eef1f6">{initial(n.name)}</text>}
                <circle className="ring" r="33" fill="none" stroke="transparent" strokeWidth="2" />
                <text y="46" textAnchor="middle" fontSize="13" fontWeight="600" fill="#eef1f6" stroke="#0d1217" strokeWidth="4" paintOrder="stroke">{label}</text>
              </g>
            );
          })}
          </g>
        </svg>
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          {([["Aproximar", Plus, () => zoomAt(W / 2, H / 2, 1.3)], ["Afastar", Minus, () => zoomAt(W / 2, H / 2, 1 / 1.3)], ["Voltar ao centro", Maximize2, () => setView({ x: 0, y: 0, k: 1 })]] as const).map(([label, Icon, run]) => (
            <button key={label} type="button" aria-label={label} title={label} onClick={run} className="grid size-9 place-items-center rounded-lg border border-[#263140] bg-[#151c24]/90 text-[#eef1f6] outline-none transition-[transform,background-color] duration-150 hover:bg-[#1c2530] focus-visible:ring-2 focus-visible:ring-[#e3b34c] active:scale-[0.97]"><Icon className="size-4" /></button>
          ))}
        </div>
        </div>

        <aside className="flex flex-col gap-3 border-t border-[#263140] bg-[#151c24] p-5 lg:border-l lg:border-t-0">
          <div>
            <h3 className="m-0 text-lg font-semibold">Laços de {sel?.name}</h3>
            <p className="m-0 mt-1 text-sm text-[#b3bccb]">
              {mine.length ? `${mine.length} ${mine.length === 1 ? "Laço" : "Laços"} e ${mine.reduce((n: number, l: any) => n + l.feelings.length, 0)} sentimentos. Cada brilho no fio é um sentimento.` : sel?.kind === "pc" ? "Nenhum Laço marcado nesta ficha." : "Quem não tem ficha na mesa só aparece nos Laços dos outros."}
            </p>
          </div>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {mine.map((l: any) => (
              <li key={l.id} className="rounded-xl bg-[#1c2530] p-3">
                <div className="flex items-center justify-between gap-2">
                  <button type="button" onClick={() => setPicked(l.to)} className="min-w-0 truncate bg-transparent p-0 text-left text-[15px] font-semibold text-inherit">{node(l.to)?.name}</button>
                  <span className="flex shrink-0 gap-1.5" aria-hidden>{l.feelings.map((f: any) => <i key={f.key} className="size-2.5 rounded-full" style={{ background: AXIS_COLORS[f.axis], outline: f.dark ? "1px dashed #0d1217" : undefined }} />)}</span>
                </div>
                <p className="m-0 mt-1 text-[13px] text-[#d2d9e4]">{l.feelings.length ? l.feelings.map((f: any) => f.label).join(", ") : "Sem sentimento marcado"}</p>
                {has(l.to, l.from) ? <p className="m-0 mt-1 text-xs text-[#a7b2c3]">{node(l.to)?.name} também marcou um Laço de volta.</p> : <p className="m-0 mt-1 text-xs text-[#a7b2c3]">O fio vai só num sentido.</p>}
              </li>
            ))}
          </ul>
          {incoming.filter((l: any) => !has(l.to, l.from)).length > 0 && (
            <p className="m-0 text-xs text-[#a7b2c3]">Marcaram {sel?.name}: {incoming.filter((l: any) => !has(l.to, l.from)).map((l: any) => node(l.from)?.name).join(", ")}.</p>
          )}
        </aside>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {[0, 1, 2].map((a) => (
          <span key={a} className="flex items-center gap-2"><i className="h-[3px] w-5 rounded" style={{ background: AXIS_COLORS[a] }} />{FEELINGS.filter((f) => f.axis === a).map((f) => f.label).join(" / ")}</span>
        ))}
        <span>Linha cheia: o lado bom. Pontilhada: o sombrio.</span>
      </div>
      <p className={cn("m-0 text-xs text-muted-foreground")}>{note}</p>
    </div>
  );
}
