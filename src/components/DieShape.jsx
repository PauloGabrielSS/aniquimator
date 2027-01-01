import { cn } from "@/lib/utils";

// Dados de faces cheias, separadas por frestas transparentes (viewBox 0 0 24 24). Desenho próprio.
const DIE = {
  6: "M12.00 1.64L20.40 6.50L12.00 11.36L3.60 6.50ZM3.05 7.45L11.45 12.32L11.45 22.05L3.05 17.18ZM12.55 12.32L20.95 7.45L20.95 17.18L12.55 22.05Z",
  8: "M11.45 16.36L1.55 12.11L11.45 1.95ZM12.55 1.95L22.45 12.11L12.55 16.36ZM3.11 13.98L11.45 17.56L11.45 22.10ZM12.55 22.10L12.55 17.56L20.89 13.98Z",
  10: "M16.31 9.10L12.00 13.24L7.69 9.10L12.00 1.69ZM1.56 12.36L6.89 9.86L11.45 14.23L11.45 21.91ZM12.55 21.91L12.55 14.23L17.11 9.86L22.44 12.36ZM6.61 8.77L3.14 10.40L9.33 4.11ZM14.67 4.11L20.86 10.40L17.39 8.77Z",
  12: "M12.00 7.02L16.74 10.46L14.93 16.03L9.07 16.03L7.26 10.46ZM12.50 6.15L12.50 1.29L18.39 3.20L22.03 8.21L17.41 9.72ZM17.72 10.67L22.34 9.17L22.34 15.36L18.70 20.37L15.85 16.44ZM15.04 17.03L17.89 20.96L12.00 22.87L6.11 20.96L8.96 17.03ZM8.15 16.44L5.30 20.37L1.66 15.36L1.66 9.17L6.28 10.67ZM6.59 9.72L1.97 8.21L5.61 3.20L11.50 1.29L11.50 6.15Z",
};

/** O dado de um atributo (d6 a d12), na cor do texto. */
export function DieShape({ size, className }) {
  const d = DIE[size];
  if (!d) return null;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("shrink-0", className)} fill="currentColor">
      <path d={d} />
    </svg>
  );
}
