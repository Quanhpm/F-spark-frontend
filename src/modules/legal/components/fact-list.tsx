import type { ReactNode } from "react";

import { cn } from "@/shared/lib";

type FactListProps = Readonly<{
  className?: string;
  items: ReadonlyArray<{ detail: ReactNode; term: string }>;
}>;

/** Names on the left, what they mean on the right; stacked on narrow screens. */
export function FactList({ className, items }: FactListProps) {
  return (
    <dl className={cn("m-0 border-t border-border", className)}>
      {items.map(({ detail, term }) => (
        <div
          className="grid gap-1 border-b border-border py-4 sm:grid-cols-[172px_minmax(0,1fr)] sm:gap-6"
          key={term}
        >
          <dt className="font-bold">{term}</dt>
          <dd className="m-0 leading-relaxed text-foreground/80">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}
