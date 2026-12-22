import * as React from "react"
import { SPRING_CSS, project, rubberband } from "@/lib/motion"

const PHONE = "(max-width: 639px)"

/**
 * No celular, as janelas sobem de baixo: arrasta pela alça ou pelo cabeçalho
 * para fechar, e fica acima do teclado quando ele abre.
 *
 * O arrasto segue o dedo 1:1 a partir de onde foi pego. Para cima, resiste
 * (elástico) em vez de travar. Ao soltar, decide pelo impulso: calcula onde o
 * gesto pararia (projeção) e fecha se passar da metade da janela; senão, volta
 * com a mola sem quique, continuando de onde está.
 */
export function useBottomSheet(enabled: boolean) {
  const ref = React.useRef<HTMLDivElement>(null)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const drag = React.useRef<{ y: number; dy: number; h: number; trail: { y: number; t: number }[] } | null>(null)

  // Teclado aberto: a área visível encolhe, mas "bottom: 0" continua atrás dele.
  React.useEffect(() => {
    const vv = window.visualViewport
    if (!enabled || !vv) return
    const place = () => {
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      ref.current?.style.setProperty("--kb", `${kb > 60 ? kb : 0}px`)
    }
    place()
    vv.addEventListener("resize", place)
    vv.addEventListener("scroll", place)
    return () => {
      vv.removeEventListener("resize", place)
      vv.removeEventListener("scroll", place)
    }
  }, [enabled])

  const move = (y: number, animate = false) => {
    const el = ref.current
    if (!el) return
    el.style.transition = animate ? `translate 0.42s ${SPRING_CSS}` : "none"
    el.style.translate = y ? `0 ${y}px` : ""
  }

  const handlers = enabled
    ? {
        onPointerDown: (e: React.PointerEvent) => {
          const at = e.target as HTMLElement
          if (!window.matchMedia(PHONE).matches || !e.isPrimary || e.button) return
          if (!ref.current?.contains(at) || !at.closest('[data-slot="dialog-grab"],[data-slot="dialog-header"]')) return
          if (at.closest("button,a,input,textarea,select,[role=button],[contenteditable=true]")) return
          drag.current = { y: e.clientY, dy: 0, h: ref.current.offsetHeight || 400, trail: [{ y: e.clientY, t: e.timeStamp }] }
          ref.current.setPointerCapture(e.pointerId)
        },
        onPointerMove: (e: React.PointerEvent) => {
          if (!drag.current) return
          const d = drag.current
          const raw = e.clientY - d.y
          // Para baixo, 1:1; para cima, passa do limite e resiste.
          d.dy = raw >= 0 ? raw : rubberband(raw, d.h)
          d.trail = [...d.trail.filter((p) => e.timeStamp - p.t < 100), { y: e.clientY, t: e.timeStamp }]
          move(d.dy)
        },
        onPointerUp: (e: React.PointerEvent) => {
          const d = drag.current
          drag.current = null
          if (!d || !d.dy) return
          // Velocidade dos últimos 100 ms (px/s), não do gesto inteiro.
          const first = d.trail[0]
          const v = first && e.timeStamp > first.t ? ((e.clientY - first.y) / (e.timeStamp - first.t)) * 1000 : 0
          const end = d.dy + project(v)
          if (d.dy > 0 && end > Math.min(d.h * 0.5, 260)) {
            closeRef.current?.click()
            // Quem tem alterações por salvar pode recusar: a janela volta ao lugar.
            window.setTimeout(() => ref.current?.dataset.state === "open" && move(0, true), 60)
          } else move(0, true)
        },
        onPointerCancel: () => {
          drag.current = null
          move(0, true)
        },
      }
    : {}
  return { ref, closeRef, handlers }
}
