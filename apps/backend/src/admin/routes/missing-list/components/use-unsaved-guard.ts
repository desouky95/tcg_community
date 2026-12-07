import { usePrompt } from "@medusajs/ui";
import { useEffect, useRef } from "react";
import { useBlocker } from "react-router-dom";

// Asks before leaving with unsaved card edits. Call the returned `allow()` before navigating away on purpose.
export function useUnsavedGuard(dirty: boolean) {
  const prompt = usePrompt();
  const bypass = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !bypass.current && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    prompt({
      title: "Discard unsaved changes?",
      description: "Your card edits on this page will be lost.",
      confirmText: "Discard",
      cancelText: "Keep editing",
    }).then((ok) => (ok ? blocker.proceed() : blocker.reset()));
  }, [blocker.state]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return () => {
    bypass.current = true;
  };
}
