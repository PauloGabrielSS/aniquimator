// Liga o service worker (public/sw.js), que deixa o site abrir sem internet.

export function startOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
      const { active } = await navigator.serviceWorker.ready;
      // Espera a página assentar antes de baixar o resto do site.
      setTimeout(() => {
        if (navigator.connection?.saveData) return;
        const fonts = performance.getEntriesByType("resource").map((r) => r.name).filter((u) => u.startsWith("https://fonts."));
        active.postMessage({ type: "keep", fonts });
      }, 8000);
    } catch (e) {
      console.warn("O site não vai abrir sem internet neste navegador:", e);
    }
  });
}
