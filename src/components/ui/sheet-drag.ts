import * as React from "react"

const PHONE = "(max-width: 639px)"

/**
 * No celular, as janelas sobem de baixo: arrasta pela alça ou pelo cabeçalho
 * para fechar, e fica acima do teclado quando ele abre.
 */
export function useBottomSheet(enabled: boolean) {
  const ref = React.useRef<HTMLDivElement>(null)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const drag = React.useRef<{ y: number; t: number; dy: number } | null>(null)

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
    el.style.transition = animate ? "translate 0.2s ease-out" : "none"
    el.style.translate = y ? `0 ${y}px` : ""
  }

  const handlers = enabled
    ? {
        onPointerDown: (e: React.PointerEvent) => {
          const at = e.target as HTMLElement
          if (!window.matchMedia(PHONE).matches || !e.isPrimary || e.button) return
          if (!ref.current?.contains(at) || !at.closest('[data-slot="dialog-grab"],[data-slot="dialog-header"]')) return
          if (at.closest("button,a,input,textarea,select,[role=button],[contenteditable=true]")) return
          drag.current = { y: e.clientY, t: e.timeStamp, dy: 0 }
          ref.current.setPointerCapture(e.pointerId)
        },
        onPointerMove: (e: React.PointerEvent) => {
          if (!drag.current) return
          drag.current.dy = Math.max(0, e.clientY - drag.current.y)
          move(drag.current.dy)
        },
        onPointerUp: (e: React.PointerEvent) => {
          const d = drag.current
          drag.current = null
          if (!d || !d.dy) return
          const speed = d.dy / Math.max(1, e.timeStamp - d.t)
          if (d.dy > 120 || (speed > 0.6 && d.dy > 30)) {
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
