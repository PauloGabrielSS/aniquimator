import { useEffect, useRef, useState } from "react";

/** Quantas vezes o valor mudou desde que a tela abriu (0 = nenhuma): serve de `key` para repetir um efeito. */
export default function useChanged(value) {
  const was = useRef(value);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (was.current === value) return;
    was.current = value;
    setCount((n) => n + 1);
  }, [value]);
  return count;
}
