import React from "react";

const C = 100; // centro do desenho (viewBox 0 0 200 200)

function polygon(n, r, rot = -Math.PI / 2, step = 1) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = rot + ((i * step) % n) * ((2 * Math.PI) / n);
    pts.push(`${C + r * Math.cos(a)},${C + r * Math.sin(a)}`);
  }
  return pts.join(" ");
}

/** Linhas de fundo (geometria sagrada) de cada símbolo. */
function Geometry({ kind, color }) {
  const s = { fill: "none", stroke: color, strokeWidth: 1, opacity: 0.38 };
  switch (kind) {
    case "triangle":
      return <polyline points={polygon(3, 78)} {...s} />;
    case "triangle-down":
      return <polyline points={polygon(3, 78, Math.PI / 2)} {...s} />;
    case "square":
      return <polyline points={polygon(4, 76, -Math.PI / 4)} {...s} />;
    case "diamond":
      return <polyline points={polygon(4, 80)} {...s} />;
    case "hexagram":
      return (
        <>
          <polyline points={polygon(3, 80)} {...s} />
          <polyline points={polygon(3, 80, Math.PI / 2)} {...s} />
        </>
      );
    case "pentagram":
      return <polyline points={polygon(5, 80, -Math.PI / 2, 2)} {...s} />;
    case "heptagram":
      return <polyline points={polygon(7, 80, -Math.PI / 2, 3)} {...s} />;
    case "octagon":
      return <polyline points={polygon(8, 78, -Math.PI / 2 + Math.PI / 8)} {...s} />;
    case "triangles":
      return (
        <>
          <polyline points={`${C},${C - 82} ${C - 16},${C - 56} ${C + 16},${C - 56} ${C},${C - 82}`} {...s} />
          <polyline points={`${C},${C + 82} ${C - 16},${C + 56} ${C + 16},${C + 56} ${C},${C + 82}`} {...s} />
          <polyline points={`${C - 82},${C} ${C - 56},${C - 16} ${C - 56},${C + 16} ${C - 82},${C}`} {...s} />
          <polyline points={`${C + 82},${C} ${C + 56},${C - 16} ${C + 56},${C + 16} ${C + 82},${C}`} {...s} />
        </>
      );
    default:
      return null;
  }
}

/**
 * Círculo de constelação de um símbolo. `choice` é o índice da opção
 * escolhida (o astro correspondente na borda fica preenchido, a partir do
 * topo em sentido horário). `onPick` torna os astros clicáveis.
 */
export default function SymbolSigil({ meta, choice = null, onPick, size = 180, className, title }) {
  const color = meta.color;
  const n = meta.options?.length || 0;
  const R = 58; // raio útil do glifo
  const pt = ([x, y]) => [C + x * R, C + y * R];
  const nodes = new Map();
  (meta.glyph || []).forEach((line) => line.forEach((p) => nodes.set(p.join(","), p)));

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label={title || meta.title}>
      {/* anéis */}
      <circle cx={C} cy={C} r={96} fill="none" stroke={color} strokeWidth={2.2} />
      <circle cx={C} cy={C} r={90.5} fill="none" stroke={color} strokeWidth={5} strokeDasharray="0.9 4.2" opacity={0.7} />
      <circle cx={C} cy={C} r={80} fill="none" stroke={color} strokeWidth={1} opacity={0.75} />
      <circle cx={C} cy={C} r={56} fill="none" stroke={color} strokeWidth={0.9} strokeDasharray="3 4" opacity={0.45} />
      <Geometry kind={meta.geometry} color={color} />

      {/* constelação */}
      <g stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {(meta.glyph || []).map((line, i) => (
          <polyline key={i} points={line.map((p) => pt(p).join(",")).join(" ")} />
        ))}
      </g>
      <g fill="currentColor">
        {[...nodes.values()].map((p, i) => {
          const [x, y] = pt(p);
          return <circle key={i} cx={x} cy={y} r={i === 0 ? 4.2 : 3.2} />;
        })}
      </g>

      {/* astros de escolha na borda */}
      {Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const x = C + 80 * Math.cos(a);
        const y = C + 80 * Math.sin(a);
        const on = choice === i;
        return (
          <g
            key={i}
            onClick={onPick ? () => onPick(i) : undefined}
            style={onPick ? { cursor: "pointer" } : undefined}
            role={onPick ? "button" : undefined}
            aria-label={onPick ? meta.options[i] : undefined}
          >
            <title>{meta.options[i]}</title>
            {onPick && <circle cx={x} cy={y} r={14} fill="transparent" />}
            <circle cx={x} cy={y} r={on ? 8.5 : 7.5} fill={on ? color : "var(--card)"} stroke={color} strokeWidth={2} />
            {on && <circle cx={x} cy={y} r={3} fill="var(--card)" />}
          </g>
        );
      })}
    </svg>
  );
}
