"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AxiosError, type FacebookPendingResponse } from "@tcg/api-contracts";
import { authDestination } from "../lib/auth/auth-destination";
import { useAuthRedirect } from "../lib/auth/use-auth-redirect";
import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import { AuthField } from "@tcg/ui-web/components/patterns/auth-field";
import { AuthInput } from "@tcg/ui-web/components/patterns/auth-input";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { api } from "../lib/clients/adonis";


export function FacebookCompletion() {
  const redirectAfterAuth = useAuthRedirect();
  const [provider, setProvider] = useState<"facebook" | "google">("facebook");
  const providerName = provider === "google" ? "Google" : "Facebook";
  const [pending, setPending] = useState<FacebookPendingResponse | null>(null);
  const [mode, setMode] = useState<"choose" | "login" | "confirm">("choose");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const selected = new URLSearchParams(window.location.search).get("provider");
    if (selected && selected !== "facebook" && selected !== "google") { setError("This sign-in provider is not supported."); return; }
    const current = selected === "google" ? "google" : "facebook";
    setProvider(current);
    api.http.get<FacebookPendingResponse>(`/auth/oauth/${current}/pending`).then(({ data }) => { setPending(data); }).catch(() => setError("Social sign-in expired. Please start again."));
  }, []);
  const finish = () => redirectAfterAuth(authDestination(pending?.destination), pending?.returnTo ?? "/");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      if (mode === "login") {
        await api.http.post("/auth/login", data); setMode("confirm");
      } else if (mode === "confirm") {
        await api.http.post(`/auth/oauth/${provider}/link`); finish();
      }
    } catch (cause) {
      const body = cause instanceof AxiosError ? cause.response?.data : undefined;
      const message = typeof body?.error === "string" ? body.error : body?.error?.message;
      setError(message || "We couldn't complete this step. Check your details and try again.");
    } finally { setBusy(false); }
  }
  const input = (name: string, label: string, type = "text", extra?: { defaultValue?: string; autoComplete?: string }) => (
    <AuthField id={name} label={label}>
      <AuthInput id={name} name={name} type={type} required {...extra} />
    </AuthField>
  );
  return <div className="grid gap-4">
    {error && <p role="alert" className="m-0 text-sm text-danger-600">{error} <TextLink asChild><Link href="/login">Return to sign in</Link></TextLink></p>}
    {!pending && !error && <BrandLoader label="Loading your social sign-in…" />}
    {pending && mode === "choose" && <><p>Choose how to continue. Confirm your password to connect this sign-in to your Next Pull account.</p><p>New here? <TextLink asChild><Link href="/signup">Create an account with a password</Link></TextLink>, then return to connect it.</p><Button tone="primary" className="dark:border-primary-200" onClick={() => setMode("login")}>Connect an existing account</Button></>}
    {pending && mode !== "choose" && <form onSubmit={submit} className="grid gap-4">
      {mode === "login" && <>{input("uid", "Email, username, or mobile", "text", { autoComplete: "username" })}{input("password", "Password", "password", { autoComplete: "current-password" })}</>}
      {mode === "confirm" && <p>You are signed in. Confirm that you want to connect this {providerName} identity to your Next Pull account.</p>}
      <Button tone="primary" className="dark:border-primary-200" type="submit" loading={busy}>{mode === "login" ? "Sign in" : "Confirm connection"}</Button>
    </form>}
  </div>;
}
