"use client";

import { useEffect, useRef, useState } from "react";
import type { AuthDestination } from "../lib/auth/auth-destination";
import { googleClientId, prepareGoogle, setGoogleTarget, type GoogleId } from "../lib/auth/google-identity";

/**
 * Google's Sign in with Google button. The ID token goes to the API, which signs in, links a
 * verified-email account, creates one, or starts linking (AUTH-001). One Tap is site-wide (GoogleOneTap).
 */
export function GoogleSignInButton({
  destination,
  returnTo,
  divider,
}: {
  destination: AuthDestination;
  returnTo: string;
  divider: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  // Signed-in visitors get no nonce, so no button: drop the empty slot and its divider.
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const renderButton = (google: GoogleId) => {
      if (cancelled || !container.current) return;
      container.current.replaceChildren();
      google.renderButton(container.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "center",
        width: Math.min(400, container.current.offsetWidth || 400),
      });
    };
    // One Tap on this page should also honour this page's destination.
    setGoogleTarget({ destination, returnTo, renderButton });
    void prepareGoogle().then((google) => {
      if (google) renderButton(google);
      else if (!cancelled) setUnavailable(true);
    });
    return () => {
      cancelled = true;
      setGoogleTarget(null);
    };
  }, [destination, returnTo]);
  if (!googleClientId || unavailable) return null;
  // Google's iframe button needs a fixed height to avoid layout shift while it loads.
  return (
    <>
      <div ref={container} className="flex min-h-11 w-full justify-center" />
      <p className="m-0 text-center text-sm text-muted-foreground">{divider}</p>
    </>
  );
}
