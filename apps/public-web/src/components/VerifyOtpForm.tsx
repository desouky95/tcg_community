"use client";
import { useState, type FormEvent } from "react";
import { useAuth } from "@tcg/react-query";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { AuthField } from "@tcg/ui-web/components/patterns/auth-field";
import { AuthInput } from "@tcg/ui-web/components/patterns/auth-input";
import type { AuthDestination } from "../lib/auth/auth-destination";
import { useAuthRedirect } from "../lib/auth/use-auth-redirect";

export function VerifyOtpForm({
  mobile,
  destination,
  returnTo,
}: {
  mobile: string;
  destination: AuthDestination;
  returnTo: string;
}) {
  const { verifyOtp, requestOtp } = useAuth();
  const redirectAfterAuth = useAuthRedirect();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const otp = String(new FormData(event.currentTarget).get("otp") ?? "");
    try {
      await verifyOtp.mutateAsync({ mobile, otp });
      redirectAfterAuth(destination, returnTo);
    } catch {
      setError("Invalid or expired verification code. Please try again.");
    }
  }
  async function resend() {
    setError("");
    setNotice("");
    try {
      await requestOtp.mutateAsync(mobile);
      setNotice("A new verification code was requested.");
    } catch {
      setError("Could not request another code. Please wait and try again.");
    }
  }
  if (!mobile)
    return (
      <p role="alert" className="m-0 text-sm text-danger-600">
        We need your mobile number. Please start again from sign in or signup.
      </p>
    );
  return (
    <form onSubmit={submit} className="grid gap-5">
      <p>Enter the verification code sent to {mobile}.</p>
      <AuthField id="otp" label="Verification code">
        <AuthInput
          id="otp"
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          required
        />
      </AuthField>
      <Button
        tone="primary"
        className="dark:border-primary-200"
        type="submit"
        loading={verifyOtp.isPending}
        disabled={verifyOtp.isPending}
      >
        Verify and continue
      </Button>
      <Button
        type="button"
        variant="ghost"
        onClick={resend}
        disabled={requestOtp.isPending}
      >
        Request another code
      </Button>
      {notice && <p role="status" className="m-0 text-sm text-success-600">{notice}</p>}
      {error && <p role="alert" className="m-0 text-sm text-danger-600">{error}</p>}
    </form>
  );
}
