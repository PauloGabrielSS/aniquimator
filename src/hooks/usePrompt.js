import { useNavigate, useLocation } from "react-router-dom";
import { useEffect } from "react";

export const usePrompt = (message, when) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!when) return;

    // Handle navigation logic when the user tries to navigate
    // Ao fechar ou recarregar a página, o navegador pergunta com a janela dele
    // (é a única que ele aceita nesse momento); o app para Windows trata em will-prevent-unload.
    const handleNavigate = (event) => {
      event.preventDefault();
      event.returnValue = message;
    };

    // Listen for location change and block navigation if necessary
    window.addEventListener("beforeunload", handleNavigate);

    // Cleanup the event listener when the component is unmounted
    return () => {
      window.removeEventListener("beforeunload", handleNavigate);
    };
  }, [message, when, navigate, location]);

  return null;
};
