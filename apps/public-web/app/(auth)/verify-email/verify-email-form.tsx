"use client";

import { useState, type FormEvent } from "react";
import { AxiosError } from "@tcg/api-contracts";
import { AuthField } from "@tcg/ui-web/components/patterns/auth-field";
import { AuthInput, AuthPasswordInput } from "@tcg/ui-web/components/patterns/auth-input";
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
    password: "Password",
    passwordNeeded: "Enter this account’s password to show that it is yours. Didn’t create it? Close this page.",
    wrongPassword: "Incorrect password. Try again or reset it.",
    forgot: "Forgot password?",
    show: "Show password",
    hide: "Hide password",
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
    password: "كلمة المرور",
    passwordNeeded: "أدخل كلمة مرور هذا الحساب لتأكيد أنه حسابك. لم تنشئه أنت؟ أغلق هذه الصفحة.",
    wrongPassword: "كلمة المرور غير صحيحة. حاول مرة أخرى أو أعد تعيينها.",
    forgot: "نسيت كلمة المرور؟",
    show: "إظهار كلمة المرور",
    hide: "إخفاء كلمة المرور",
    hint: "بريد خاطئ؟ صحّحه هنا وسنرسل الرابط إلى العنوان الجديد.",
  },
};

async function confirmFromLink(password?: string) {
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const user = Number(fragment.get("user"));
  const token = fragment.get("token");
  if (!Number.isSafeInteger(user) || user < 1 || !token) return "invalid" as const;
  await api.confirmSignupEmail(user, token, password);
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  return "verified" as const;
}

function failureStatus(error: unknown, confirming: boolean) {
  const response = error instanceof AxiosError ? error.response : undefined;
  const code = response?.status;
  if (confirming && code === 422) {
    const reason = response?.data?.error?.code;
    if (reason === "password_required") return "passwordNeeded" as const;
    return reason === "wrong_password" ? ("wrongPassword" as const) : ("invalid" as const);
  }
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

/** The other statuses are errors. */
const statusStyle: Record<string, string | undefined> = {
  sent: "text-success-600",
  passwordNeeded: "text-wax-muted",
};

function StatusMessage({ status, children }: { status: string; children: string }) {
  const style = statusStyle[status];
  return (
    <p role={style ? "status" : "alert"} className={`m-0 text-sm ${style ?? "text-danger-600"}`}>{children}</p>
  );
}

function PasswordStep({ labels, pending, error }: { labels: (typeof copy)["en"]; pending: boolean; error?: string }) {
  return (
    <>
      <AuthField id="verify-email-password" label={labels.password} error={error}>
        {/* Not disabled while pending: that would drop keyboard focus. */}
        <AuthPasswordInput showLabel={labels.show} hideLabel={labels.hide} id="verify-email-password" name="password" autoComplete="current-password" autoFocus required maxLength={32} readOnly={pending} />
      </AuthField>
      <TextLink href="/forgot-password">{labels.forgot}</TextLink>
    </>
  );
}

export function VerifyEmailForm({ confirm, locale, description, accountEmail, continueToStore }: {
  confirm: boolean;
  locale: "en" | "ar";
  description: string;
  accountEmail?: string;
  continueToStore?: { href: string; label: string };
}) {
  const [status, setStatus] = useState<"idle" | "invalid" | "verified" | "sent" | "retry" | "taken" | "wait" | "passwordNeeded" | "wrongPassword">("idle");
  const [currentEmail, setCurrentEmail] = useState(accountEmail);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(confirm);
  const [needsPassword, setNeedsPassword] = useState(false);
  const labels = copy[locale];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get("email") ?? "").trim().toLowerCase();
    const password = String(values.get("password") ?? "") || undefined;
    setPending(true);
    let next: typeof status;
    try {
      next = confirming ? await confirmFromLink(password) : await sendLink(email, currentEmail);
      if (!confirming && next === "sent" && currentEmail) setCurrentEmail(email);
    } catch (error) {
      next = failureStatus(error, confirming);
    }
    if (next === "invalid") setConfirming(false);
    if (next === "passwordNeeded") setNeedsPassword(true);
    setStatus(next);
    setPending(false);
    if (next === "wrongPassword") form.querySelector<HTMLInputElement>("#verify-email-password")?.focus();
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
      {status !== "idle" && status !== "wrongPassword" && <StatusMessage status={status}>{labels[status]}</StatusMessage>}
      {!confirming && (
        <AuthField id="verify-email-address" label={labels.email}>
          <AuthInput id="verify-email-address" name="email" type="email" autoComplete="email" autoFocus={status === "invalid"} defaultValue={accountEmail} dir="ltr" required maxLength={254} disabled={pending} />
        </AuthField>
      )}
      {confirming && needsPassword && <PasswordStep labels={labels} pending={pending} error={status === "wrongPassword" ? labels.wrongPassword : undefined} />}
      {!confirming && accountEmail && <p className="m-0 text-sm text-wax-muted">{labels.hint}</p>}
      <Button tone="primary" className="dark:border-primary-200" type="submit" disabled={pending} loading={pending}>{confirming ? labels.verify : labels.resend}</Button>
    </form>
  );
}
