"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import axios from "axios";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { Field } from "@tcg/ui-web/components/primitives/field";
import { Input } from "@tcg/ui-web/components/primitives/input";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";

type Detail = { field?: string; message?: string };

/**
 * Creates the account the guest asked for at Contact, right after the order is placed; the server
 * checks this browser placed the order. Shows a form only if something needs fixing.
 */
export function GuestAccountForm({ password }: { password: string }) {
  const [values, setValues] = useState({ password, passwordConfirmation: password });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "busy" | "done" | "email_in_use">("busy");
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void create(values);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- runs once with the Contact password

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "busy") return;
    if (values.password.length < 8 || values.password.length > 32)
      return setErrors({ password: "Use 8 to 32 characters." });
    if (values.password !== values.passwordConfirmation)
      return setErrors({ passwordConfirmation: "Passwords don’t match." });
    await create(values);
  }

  async function create(values: { password: string; passwordConfirmation: string }) {
    setState("busy");
    setErrors({});
    setError("");
    try {
      await axios.get("/api/commerce/customer");
      await axios.post("/api/commerce/customer?guest=account", values);
      // No refresh: unverified sessions are redirected to /verify-email, which would hide this confirmation.
      setState("done");
    } catch (cause) {
      const data = axios.isAxiosError(cause) ? cause.response?.data : undefined;
      if (data?.code === "email_in_use") return setState("email_in_use");
      const details: Detail[] = Array.isArray(data?.error?.details) ? data.error.details : [];
      const fields = Object.fromEntries(
        details.filter((item) => item.field && item.message).map((item) => [item.field, item.message]),
      );
      setErrors(fields);
      setError(
        details.length
          ? ""
          : typeof data?.error === "string"
            ? data.error
            : "We couldn’t create your account. Try again shortly.",
      );
      setShowForm(true);
      setState("idle");
    }
  }

  if (state === "done")
    return (
      <section className="mt-8 rounded-md border border-wax-line p-5" aria-labelledby="guest-account">
        <h2 id="guest-account" className="font-display font-semibold">Account created</h2>
        <p role="status" className="mt-2 text-sm">
          This order is now in your account. Check your email to verify your address.
        </p>
        <TextLink asChild className="mt-3 inline-block"><Link href="/account?tab=orders">View your orders</Link></TextLink>
      </section>
    );
  if (state === "email_in_use")
    return (
      <section className="mt-8 rounded-md border border-wax-line p-5" aria-labelledby="guest-account">
        <h2 id="guest-account" className="font-display font-semibold">You already have an account</h2>
        <p role="status" className="mt-2 text-sm">An account already uses this email.</p>
        <TextLink asChild className="mt-3 inline-block"><Link href="/login">Sign in</Link></TextLink>
      </section>
    );

  if (!showForm)
    return (
      <p role="status" className="mt-8 text-sm text-wax-muted">Creating your account…</p>
    );

  const input = (name: keyof typeof values) => ({
    value: values[name],
    disabled: state === "busy",
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [name]: event.target.value })),
  });
  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="mt-8 space-y-4 rounded-md border border-wax-line p-5" aria-labelledby="guest-account">
      <div>
        <h2 id="guest-account" className="font-display font-semibold">Finish creating your account</h2>
        <p className="mt-1 text-sm text-wax-muted">
          Your order is placed. Fix the details below to add it to a new account.
        </p>
      </div>
      <Field label="Password" htmlFor="guest-password" error={errors.password}>
        <Input id="guest-password" type="password" autoComplete="new-password" required {...input("password")} />
      </Field>
      <Field label="Confirm password" htmlFor="guest-password-confirmation" error={errors.passwordConfirmation}>
        <Input id="guest-password-confirmation" type="password" autoComplete="new-password" required {...input("passwordConfirmation")} />
      </Field>
      {error && <p role="alert" className="text-sm font-semibold text-danger-600">{error}</p>}
      <Button type="submit" disabled={state === "busy"}>
        {state === "busy" ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
