import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type SkeletonKind = "sheet" | "gallery" | "battle" | "sim" | "page";

const Card = ({ className }: { className?: string }) => (
  <div className={cn("flex gap-3 rounded-2xl border bg-card p-4", className)}>
    <Skeleton className="size-12 shrink-0 rounded-xl" />
    <div className="flex flex-1 flex-col gap-2 pt-0.5">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
      <Skeleton className="mt-2 h-2 w-full rounded-full" />
    </div>
  </div>
);
const Grid = ({ n }: { n: number }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: n }, (_, i) => <Card key={i} className={i > 2 ? "max-sm:hidden" : undefined} />)}</div>
);

const BODY: Record<SkeletonKind, () => React.ReactElement> = {
  sheet: () => (
    <>
      <Skeleton className="h-12 w-full rounded-2xl" />
      <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:p-5 lg:grid-cols-[200px_minmax(0,1fr)_280px]">
        <Skeleton className="w-full rounded-xl" style={{ aspectRatio: "1000 / 1220" }} />
        <div className="flex flex-col gap-3">
          <Skeleton className="h-7 w-3/5" />
          <Skeleton className="h-4 w-4/5" />
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
          <Skeleton className="h-3 w-full rounded-full" />
          <Skeleton className="h-3 w-full rounded-full" />
        </div>
        <Skeleton className="hidden h-full min-h-40 rounded-xl lg:block" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>
    </>
  ),
  gallery: () => (
    <>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-32" />
      </div>
      <Skeleton className="h-10 w-full rounded-xl" />
      <Grid n={6} />
    </>
  ),
  battle: () => (
    <>
      <Skeleton className="h-16 w-full rounded-2xl" />
      <Skeleton className="h-5 w-24" />
      <Grid n={3} />
      <Skeleton className="h-5 w-32" />
      <Grid n={3} />
    </>
  ),
  sim: () => (
    <>
      <Skeleton className="h-14 w-full rounded-2xl" />
      <div className="flex gap-2 overflow-hidden">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[104px] w-56 shrink-0 rounded-xl" />)}</div>
      <div className="grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Skeleton className="hidden h-96 rounded-2xl lg:block" />
        <div className="flex flex-col gap-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      </div>
    </>
  ),
  page: () => (
    <>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80 max-w-full" />
      <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>
    </>
  ),
};

/** Contorno da página enquanto ela carrega. Só aparece se demorar um instante. */
export default function PageSkeleton({ kind = "page" }: { kind?: SkeletonKind }) {
  const Body = BODY[kind];
  return (
    <div className="tw aq-late flex flex-col gap-4 pb-8" role="status" aria-label="Carregando" data-slot="page-skeleton">
      <Body />
    </div>
  );
}
