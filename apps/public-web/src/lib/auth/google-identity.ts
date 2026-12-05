import toast from "react-hot-toast";
import { api } from "../clients/adonis";
import type { AuthDestination } from "./auth-destination";

export type GoogleId = {
  initialize(options: Record<string, unknown>): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
  prompt(): void;
  cancel(): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

export const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const scriptSrc = "https://accounts.google.com/gsi/client";

// Where a Google sign-in returns; a mounted button sets it, otherwise the current page.
let target: { destination: AuthDestination; returnTo: string } | null = null;
export const setGoogleTarget = (value: typeof target) => {
  target = value;
};

let script: Promise<void> | undefined;
const loadScript = () =>
  (script ??= new Promise<void>((resolve, reject) => {
    const element = Object.assign(document.createElement("script"), { src: scriptSrc, async: true });
    element.onload = () => resolve();
    element.onerror = () => {
      script = undefined;
      reject(new Error("Google script failed to load"));
    };
    document.head.append(element);
  }));

async function handleCredential({ credential }: { credential: string }) {
  const { destination, returnTo } = target ?? {
    destination: "public" as const,
    returnTo: window.location.pathname + window.location.search,
  };
  try {
    const { data } = await api.http.post<
      { status: "signed_in"; redirectTo: string } | { status: "link_required" }
    >("/auth/oauth/google/token", { credential, destination, returnTo });
    window.location.assign(data.status === "signed_in" ? data.redirectTo : "/login/social?provider=google");
  } catch {
    toast.error("Google sign-in could not be completed. Please try again.");
    void prepareGoogle(); // the API consumed the nonce; arm a fresh one for the next try
  }
}

async function init() {
  await loadScript();
  // Fresh single-use nonce each time; null means the visitor is signed in.
  const { data } = await api.http.get<{ nonce: string | null }>("/auth/oauth/google/nonce");
  const google = window.google?.accounts.id;
  if (!data.nonce || !google) return null;
  // Google keeps only the last initialize call, so the newest nonce always matches the session.
  google.initialize({
    client_id: googleClientId,
    nonce: data.nonce,
    callback: handleCredential,
    use_fedcm_for_prompt: true,
    cancel_on_tap_outside: true,
  });
  return google;
}

let chain: Promise<GoogleId | null> = Promise.resolve(null);
/** Serialized so overlapping callers (button + One Tap) never initialize with a stale nonce. */
export function prepareGoogle(): Promise<GoogleId | null> {
  if (!googleClientId) return Promise.resolve(null);
  const run = () => init().catch(() => null);
  chain = chain.then(run, run);
  return chain;
}
