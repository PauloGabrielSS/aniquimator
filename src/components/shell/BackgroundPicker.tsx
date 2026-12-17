import * as React from "react";
import { backgroundAt, backgroundPoint } from "@/theme/safeBackground";
import { useDrag } from "./ColorPicker";

const W = 24;
const H = 12;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Seletor da cor de fundo: o quadro mostra só a faixa em que o texto continua
 * legível (na horizontal a intensidade, na vertical o brilho).
 */
export default function BackgroundPicker({ value, dark, onChange }: { value: string; dark: boolean; onChange: (hex: string) => void }) {
  const [p, setP] = React.useState(() => backgroundPoint(value, dark));
  const last = React.useRef(value);
  const canvas = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (value === last.current) return;
    last.current = value;
    setP((cur) => {
      const next = backgroundPoint(value, dark);
      return next.x < 0.02 ? { ...next, h: cur.h } : next; // cinza não muda a matiz
    });
  }, [value, dark]);

  React.useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    for (let i = 0; i < W; i++)
      for (let j = 0; j < H; j++) {
        ctx.fillStyle = backgroundAt(p.h, i / (W - 1), j / (H - 1), dark);
        ctx.fillRect(i, j, 1, 1);
      }
  }, [p.h, dark]);

  const commit = (next: typeof p) => {
    setP(next);
    const hex = backgroundAt(next.h, next.x, next.y, dark);
    last.current = hex;
    onChange(hex);
  };
  const area = useDrag((x, y) => commit({ ...p, x, y }));
  const hue = useDrag((x) => commit({ ...p, h: x * 359.9 }));
  const areaKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.15 : 0.04;
    const d = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, number[]>)[e.key];
    if (!d) return;
    e.preventDefault();
    commit({ ...p, x: clamp(p.x + d[0]), y: clamp(p.y + d[1]) });
  };
  const hueKey = (e: React.KeyboardEvent) => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    commit({ ...p, h: (p.h + d * (e.shiftKey ? 15 : 3) + 360) % 360 });
  };
  const color = backgroundAt(p.h, p.x, p.y, dark);
  const thumb =
    "pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_1px_3px_rgb(0_0_0/0.4)]";

  return (
    <div className="space-y-2.5 select-none">
      <div
        {...area}
        role="slider"
        tabIndex={0}
        aria-label="Intensidade e brilho do fundo"
        aria-valuenow={Math.round(p.x * 100)}
        aria-valuetext={color}
        onKeyDown={areaKey}
        className="relative h-32 w-full cursor-crosshair touch-none overflow-hidden rounded-lg border outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <canvas ref={canvas} width={W} height={H} className="size-full" aria-hidden="true" />
        <span className={thumb} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, background: color }} />
      </div>
      <div
        {...hue}
        role="slider"
        tabIndex={0}
        aria-label="Matiz do fundo"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(p.h)}
        onKeyDown={hueKey}
        className="relative h-3 w-full cursor-pointer touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ background: `linear-gradient(to right, ${[0, 60, 120, 180, 240, 300, 359.9].map((h) => backgroundAt(h, 1, 0, dark)).join(", ")})` }}
      >
        <span className={`${thumb} top-1/2`} style={{ left: `${(p.h / 360) * 100}%`, background: backgroundAt(p.h, 1, 0, dark) }} />
      </div>
    </div>
  );
}
