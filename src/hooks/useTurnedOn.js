import { useEffect, useRef, useState } from "react";

/** `true` só quando `on` passou a valer com a tela aberta; quem já estava assim ao abrir não anima. */
export default function useTurnedOn(on) {
  const before = useRef(!!on);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (!!on !== before.current) setFresh(!!on);
    before.current = !!on;
  }, [on]);
  return fresh;
}
