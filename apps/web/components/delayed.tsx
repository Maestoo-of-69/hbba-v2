"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Renders children only after `ms`: a fast load never flashes a loader. */
export function Delayed({ ms = 300, children }: { ms?: number; children: ReactNode }) {
  const [isShown, setIsShown] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setIsShown(true), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return isShown ? <>{children}</> : null;
}

export function PageSkeleton() {
  return (
    <Delayed>
      <div className="skeleton" role="status" aria-label="Загрузка">
        <i style={{ width: "32%", height: 34 }} />
        <i style={{ width: "58%" }} />
        <i style={{ height: 160, marginTop: 16, borderRadius: 20 }} />
        <i style={{ height: 160, borderRadius: 20 }} />
      </div>
    </Delayed>
  );
}
