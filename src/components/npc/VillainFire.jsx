import React, { useEffect, useRef } from "react";
import { useMotionLevel } from "@/lib/motionPref";
import { cn } from "@/lib/utils";
import { FRAGMENT, VERTEX } from "./villainFireShader";

const UNIFORMS = ["R", "C", "B", "T", "H", "W", "S"];
const MAX_PIXELS = 700000; // cards altos desenham em resolução menor: fogo é borrado mesmo
const FRAME_MS = 1000 / 30;

// Um WebGL só para todos os cards (o navegador limita quantos podem existir): cada card
// recebe uma cópia do que foi desenhado nele.
let shared; // undefined = ainda não tentou; null = o aparelho não tem
function renderer() {
  if (shared !== undefined) return shared;
  shared = null;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    // O navegador pode tomar o WebGL de volta: o próximo quadro monta outro.
    canvas.addEventListener("webglcontextlost", () => (shared = undefined));
    shared = { canvas, gl, at: Object.fromEntries(UNIFORMS.map((k) => [k, gl.getUniformLocation(program, k)])) };
  } catch {
    shared = null;
  }
  return shared;
}

function paint(target, time, top, side, base) {
  const r = renderer();
  const w = target.clientWidth;
  const h = target.clientHeight;
  if (!r || !w || !h) return;
  const scale = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(MAX_PIXELS / (w * h)));
  const pw = Math.max(1, Math.round(w * scale));
  const ph = Math.max(1, Math.round(h * scale));
  if (target.width !== pw || target.height !== ph) Object.assign(target, { width: pw, height: ph });
  const { canvas, gl, at } = r;
  if (canvas.width < pw || canvas.height < ph) Object.assign(canvas, { width: Math.max(canvas.width, pw), height: Math.max(canvas.height, ph) });
  gl.viewport(0, 0, pw, ph);
  gl.uniform2f(at.R, w, h);
  gl.uniform2f(at.B, w / 2 - side, (h - top - base) / 2);
  gl.uniform2f(at.C, w / 2, base + (h - top - base) / 2);
  gl.uniform1f(at.T, time);
  gl.uniform1f(at.H, top);
  gl.uniform1f(at.W, side);
  gl.uniform1f(at.S, scale);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const ctx = target.getContext("2d");
  ctx.clearRect(0, 0, pw, ph);
  ctx.drawImage(canvas, 0, canvas.height - ph, pw, ph, 0, 0, pw, ph);
}

/**
 * Labaredas sombrias em volta do elemento pai (que precisa de `relative`), só do vilão
 * Supremo. `top`, `side` e `base`: quanto o fogo passa da borda, em px. Só anima à vista e com
 * as animações completas; senão, fica um quadro parado.
 */
export default function VillainFire({ top = 56, side = 14, base = 10, className }) {
  const ref = useRef(null);
  const full = useMotionLevel() === "full";
  useEffect(() => {
    const el = ref.current;
    let frame = 0;
    let last = 0;
    let seen = false;
    let time = 4 + Math.random() * 40; // dois vilões não queimam iguais
    const draw = () => paint(el, time, top, side, base);
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS - 2) return;
      time += Math.min(0.06, (now - last) / 1000);
      last = now;
      draw();
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (seen && full) frame = requestAnimationFrame(tick);
    };
    const sight = new IntersectionObserver(([e]) => ((seen = e.isIntersecting), run()));
    const size = new ResizeObserver(draw);
    sight.observe(el);
    size.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      sight.disconnect();
      size.disconnect();
    };
  }, [full, top, side, base]);
  return <canvas ref={ref} aria-hidden="true" className={cn("pointer-events-none absolute max-w-none", className)} style={{ top: -top, left: -side, width: `calc(100% + ${side * 2}px)`, height: `calc(100% + ${top + base}px)` }} />;
}
