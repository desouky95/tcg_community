"use client";

import { useContext, useLayoutEffect, useRef } from "react";
import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";

const FrozenRoute = ({
  children,
  freeze = true,
}: {
  children: React.ReactNode;
  freeze?: boolean;
}) => {
  const context = useContext(LayoutRouterContext);
  const lastActiveContext = useRef(context);
  useLayoutEffect(() => {
    if (!freeze) lastActiveContext.current = context;
  }, [context, freeze]);

  return (
    <LayoutRouterContext.Provider
      value={freeze ? lastActiveContext.current : context}
    >
      {children}
    </LayoutRouterContext.Provider>
  );
};

export { FrozenRoute };
