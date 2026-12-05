"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { prepareGoogle } from "../lib/auth/google-identity";

/** Site-wide Google One Tap for signed-out visitors; returns them to the page they were on. */
export function GoogleOneTap() {
  const pathname = usePathname();
  useEffect(() => {
    // The link-confirmation page is mid-flow; a prompt there would start a second sign-in.
    if (pathname.startsWith("/login/social")) return;
    let cancelled = false;
    void prepareGoogle().then((google) => {
      if (!cancelled) google?.prompt();
    });
    return () => {
      cancelled = true;
      window.google?.accounts.id.cancel();
    };
  }, [pathname]);
  return null;
}
