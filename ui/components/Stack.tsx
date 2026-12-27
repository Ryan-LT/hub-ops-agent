import type { ReactNode } from "react";

/** Every version of a block in one place, with one of them visible. The space is always the tallest one's, so nothing around it moves. */
export default function Stack({ at, items, className = "" }: { at: number; items: ReactNode[]; className?: string }) {
  return (
    <div className={`grid ${className}`}>
      {items.map((x, i) => <div key={i} className={`min-w-0 [grid-area:1/1] transition-opacity duration-200 ${i === at ? "" : "invisible opacity-0"}`}>{x}</div>)}
    </div>
  );
}
