"use client";

import { useState, type FormEvent } from "react";
import { AxiosError } from "@tcg/api-contracts";
import { AuthField, AuthInput, Button } from "@tcg/ui-web";
import { api } from "../../../src/lib/clients/adonis";

const copy = {
  en: {
    email: "Email address",
    verify: "Confirm email",
    resend: "Send a new link",
    verified: "Your email address is verified.",
    sent: "If this address can be verified, check your inbox for a new link.",
    invalid: "This verification link is invalid or expired. Request a new one below.",
    retry: "We couldn’t complete your request. Please try again.",
  },
  ar: {
    email: "البريد الإلكتروني",
    verify: "تأكيد البريد الإلكتروني",
    resend: "إرسال رابط جديد",
    verified: "تم تأكيد بريدك الإلكتروني.",
    sent: "إذا كان هذا البريد مؤهلًا للتأكيد، ستجد رابطًا جديدًا في صندوق الوارد.",
    invalid: "رابط التأكيد غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا أدناه.",
    retry: "تعذّر إكمال الطلب. حاول مرة أخرى.",
  },
};

export function VerifyEmailForm({ confirm, locale, description }: { confirm: boolean; locale: "en" | "ar"; description: string }) {
  const [status, setStatus] = useState<"idle" | "invalid" | "verified" | "sent" | "retry">("idle");
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(confirm);
  const labels = copy[locale];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setPending(true);
    try {
      if (confirming) {
        const fragment = new URLSearchParams(window.location.hash.slice(1));
        const user = Number(fragment.get("user"));
        const token = fragment.get("token");
        if (!Number.isSafeInteger(user) || user < 1 || !token) {
          setConfirming(false);
          setStatus("invalid");
          return;
        }
        await api.confirmSignupEmail(user, token);
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        setStatus("verified");
      } else {
        await api.resendSignupEmail(String(values.get("email") ?? ""));
        setStatus("sent");
      }
    } catch (error) {
      if (confirming && error instanceof AxiosError && error.response?.status === 422) {
        setConfirming(false);
        setStatus("invalid");
      } else {
        setStatus("retry");
      }
    } finally {
      setPending(false);
    }
  }

  if (status === "verified") return <p role="status" className="text-center">{labels.verified}</p>;

  return (
    <form onSubmit={submit} className="grid gap-4">
      {status === "idle" && <p className="m-0 text-center text-sm text-wax-muted">{description}</p>}
      {status !== "idle" && (
        <p role={status === "sent" ? "status" : "alert"} className="m-0 text-sm">{labels[status]}</p>
      )}
      {!confirming && (
        <AuthField id="verify-email-address" label={labels.email}>
          <AuthInput id="verify-email-address" name="email" type="email" autoComplete="email" autoFocus={status === "invalid"} dir="ltr" required maxLength={254} disabled={pending} />
        </AuthField>
      )}
      <Button type="submit" disabled={pending} loading={pending}>{confirming ? labels.verify : labels.resend}</Button>
    </form>
  );
}
