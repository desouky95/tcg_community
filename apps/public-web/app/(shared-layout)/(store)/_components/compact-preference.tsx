"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Rows2, SquareDashed } from "lucide-react";
import { Button } from "@tcg/ui-web/components/primitives";

const CompactModeContext = createContext({ compact: false, toggle: () => {} });

export function ShopCompactMode({ children }: { children: ReactNode }) {
  const [compact, setCompact] = useState(false);
  useEffect(() => { setCompact(localStorage.getItem("shop-compact") === "true"); }, []);
  function toggle() {
    setCompact((value) => {
      localStorage.setItem("shop-compact", String(!value));
      return !value;
    });
  }
  return <CompactModeContext.Provider value={{ compact, toggle }}>
    {children}
  </CompactModeContext.Provider>;
}

export function CompactModeControl() {
  const { compact, toggle } = useContext(CompactModeContext);
  return (
    <div className="flex shrink-0">
      <Button type="button" variant="outline" size="sm" aria-pressed={compact} onClick={toggle} className="gap-2">
        {compact ? <SquareDashed aria-hidden="true" className="size-4" /> : <Rows2 aria-hidden="true" className="size-4" />}
        {compact ? "Comfortable view" : "Compact view"}
      </Button>
    </div>
  );
}

export function useShopCompactMode() {
  return useContext(CompactModeContext).compact;
}
