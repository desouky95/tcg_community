"use client";

import { useState, type FormEvent } from "react";
import { AxiosError } from "@tcg/api-contracts";
import { AuthField } from "@tcg/ui-web/components/patterns/auth-field";
import { AuthInput } from "@tcg/ui-web/components/patterns/auth-input";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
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
    taken: "This email can’t be used. It may already belong to another account.",
    wait: "A link was sent moments ago. Wait a minute, then send a new one.",
    hint: "Wrong email? Fix it here and we’ll send the link to the new address.",
  },
  ar: {
    email: "البريد الإلكتروني",
    verify: "تأكيد البريد الإلكتروني",
    resend: "إرسال رابط جديد",
    verified: "تم تأكيد بريدك الإلكتروني.",
    sent: "إذا كان هذا البريد مؤهلًا للتأكيد، ستجد رابطًا جديدًا في صندوق الوارد.",
    invalid: "رابط التأكيد غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا أدناه.",
    retry: "تعذّر إكمال الطلب. حاول مرة أخرى.",
    taken: "لا يمكن استخدام هذا البريد. ربما يخص حسابًا آخر.",
    wait: "أُرسل رابط منذ لحظات. انتظر دقيقة ثم اطلب رابطًا جديدًا.",
    hint: "بريد خاطئ؟ صحّحه هنا وسنرسل الرابط إلى العنوان الجديد.",
  },
};

async function confirmFromLink() {
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const user = Number(fragment.get("user"));
  const token = fragment.get("token");
  if (!Number.isSafeInteger(user) || user < 1 || !token) return "invalid" as const;
  await api.confirmSignupEmail(user, token);
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  return "verified" as const;
}

function failureStatus(error: unknown, confirming: boolean) {
  const code = error instanceof AxiosError ? error.response?.status : undefined;
  if (confirming && code === 422) return "invalid" as const;
  return code === 429 ? ("wait" as const) : ("retry" as const);
}

/** Signed in with a mistyped address: saving the new one resets verification, then the link goes there. */
async function sendLink(email: string, currentEmail?: string) {
  if (currentEmail && email !== currentEmail.toLowerCase()) {
    try {
      await api.updateProfile({ email });
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 422) return "taken" as const;
      throw error;
    }
  }
  await api.resendSignupEmail(email);
  return "sent" as const;
}

export function VerifyEmailForm({ confirm, locale, description, accountEmail, continueToStore }: {
  confirm: boolean;
  locale: "en" | "ar";
  description: string;
  accountEmail?: string;
  continueToStore?: { href: string; label: string };
}) {
  const [status, setStatus] = useState<"idle" | "invalid" | "verified" | "sent" | "retry" | "taken" | "wait">("idle");
  const [currentEmail, setCurrentEmail] = useState(accountEmail);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(confirm);
  const labels = copy[locale];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim().toLowerCase();
    setPending(true);
    let next: typeof status;
    try {
      next = confirming ? await confirmFromLink() : await sendLink(email, currentEmail);
      if (!confirming && next === "sent" && currentEmail) setCurrentEmail(email);
    } catch (error) {
      next = failureStatus(error, confirming);
    }
    if (next === "invalid") setConfirming(false);
    setStatus(next);
    setPending(false);
  }

  if (status === "verified") return (
    <div className="grid justify-items-center gap-4">
      <p role="status" className="m-0 text-center text-success-600">{labels.verified}</p>
      {continueToStore && <TextLink href={continueToStore.href}>{continueToStore.label}</TextLink>}
    </div>
  );

  return (
    <form onSubmit={submit} className="grid gap-4">
      {status === "idle" && <p className="m-0 text-center text-sm text-wax-muted">{description}</p>}
      {status !== "idle" && (
        <p role={status === "sent" ? "status" : "alert"} className={status === "sent" ? "m-0 text-sm text-success-600" : "m-0 text-sm text-danger-600"}>{labels[status]}</p>
      )}
      {!confirming && (
        <AuthField id="verify-email-address" label={labels.email}>
          <AuthInput id="verify-email-address" name="email" type="email" autoComplete="email" autoFocus={status === "invalid"} defaultValue={accountEmail} dir="ltr" required maxLength={254} disabled={pending} />
        </AuthField>
      )}
      {!confirming && accountEmail && <p className="m-0 text-sm text-wax-muted">{labels.hint}</p>}
      <Button tone="primary" className="dark:border-primary-200" type="submit" disabled={pending} loading={pending}>{confirming ? labels.verify : labels.resend}</Button>
    </form>
  );
}
