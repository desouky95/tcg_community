"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { AxiosError } from "@tcg/api-contracts";
import { AuthField } from "@tcg/ui-web/components/patterns/auth-field";
import { AuthInput, AuthPasswordInput } from "@tcg/ui-web/components/patterns/auth-input";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { api } from "../lib/clients/adonis";

const errorClass = "m-0 text-sm text-danger-600";

export function ResetLinkRequestForm({ arabic }: { arabic: boolean }) {
  const [status, setStatus] = useState<"idle" | "pending" | "sent" | "error">("idle");
  const pending = status === "pending";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setStatus("pending");
    try {
      await api.requestPasswordReset(email);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-4">
      <p className="m-0 text-center text-sm text-wax-muted">
        {arabic ? "أدخل بريدك الإلكتروني لطلب رابط إعادة تعيين كلمة المرور." : "Enter your email address to request a password reset link."}
      </p>
      <AuthField id="recovery-email" label={arabic ? "البريد الإلكتروني" : "Email address"}>
        <AuthInput id="recovery-email" name="email" type="email" autoComplete="email" dir="ltr" required maxLength={254} disabled={pending} />
      </AuthField>
      {status === "sent" && (
        <p role="status" className="m-0 text-sm text-success-600">
          {arabic ? "إذا كان هناك حساب بهذا البريد، فستجد رابط إعادة التعيين في صندوق الوارد." : "If an account exists for that address, check your inbox for a reset link."}
        </p>
      )}
      {status === "error" && (
        <p role="alert" className={errorClass}>
          {arabic ? "تعذّر إكمال الطلب. حاول مرة أخرى." : "We couldn’t complete your request. Please try again."}
        </p>
      )}
      <Button tone="primary" type="submit" className="dark:border-primary-200" loading={pending} disabled={pending}>
        {arabic ? "إرسال الرابط" : "Send reset link"}
      </Button>
    </form>
  );
}

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function PasswordResetForm({ arabic }: { arabic: boolean }) {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash, () => null);
  return hash === null ? null : <ResetProofForm arabic={arabic} initialHash={hash} />;
}

function ResetProofForm({ arabic, initialHash }: { arabic: boolean; initialHash: string }) {
  const [proof, setProof] = useState(() => parseResetProof(initialHash));

  useEffect(() => {
    const { hash, pathname, search } = window.location;
    if (hash) window.history.replaceState(window.history.state, "", pathname + search);
  }, []);

  if (!proof) {
    return (
      <div className="grid justify-items-center gap-4 text-center">
        <p role="alert" className={errorClass}>
          {arabic ? "رابط إعادة التعيين غير صالح أو انتهت صلاحيته." : "This password reset link is invalid or expired."}
        </p>
        <TextLink asChild>
          <Link href={arabic ? "/forgot-password?lang=ar" : "/forgot-password?lang=en"}>
            {arabic ? "اطلب رابطًا جديدًا" : "Request a new link"}
          </Link>
        </TextLink>
      </div>
    );
  }

  return <NewPasswordForm arabic={arabic} proof={proof} onInvalid={() => setProof(null)} />;
}

function parseResetProof(hash: string) {
  const fragment = new URLSearchParams(hash.slice(1));
  const user = Number(fragment.get("user"));
  const token = fragment.get("token") ?? "";
  if (!Number.isInteger(user) || user < 1 || user > 2147483647 || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  return { user, token };
}

const newPasswordCopy = {
  en: {
    hint: "Choose a password with 8 to 32 characters.",
    password: "New password",
    confirmation: "Confirm new password",
    mismatch: "The passwords don’t match.",
    error: "We couldn’t change your password. Check it and try again.",
    save: "Set new password",
    show: "Show password",
    hide: "Hide password",
  },
  ar: {
    hint: "اختر كلمة مرور من ٨ إلى ٣٢ حرفًا.",
    password: "كلمة المرور الجديدة",
    confirmation: "تأكيد كلمة المرور",
    mismatch: "كلمتا المرور غير متطابقتين.",
    error: "تعذّر تغيير كلمة المرور. تحقق منها وحاول مرة أخرى.",
    save: "تغيير كلمة المرور",
    show: "إظهار كلمة المرور",
    hide: "إخفاء كلمة المرور",
  },
};

function NewPasswordForm({ arabic, proof, onInvalid }: {
  arabic: boolean;
  proof: { user: number; token: string };
  onInvalid: () => void;
}) {
  const [status, setStatus] = useState<"idle" | "pending" | "mismatch" | "error">("idle");
  const pending = status === "pending";
  const copy = newPasswordCopy[arabic ? "ar" : "en"];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password"));
    const passwordConfirmation = String(data.get("passwordConfirmation"));
    if (password !== passwordConfirmation) {
      setStatus("mismatch");
      return;
    }
    setStatus("pending");
    try {
      await api.confirmPasswordReset({ ...proof, password, passwordConfirmation });
      window.location.replace("/login");
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.error?.code === "invalid_password_reset") {
        onInvalid();
      } else {
        setStatus("error");
      }
    }
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-4">
      <p className="m-0 text-center text-sm text-wax-muted">
        {copy.hint}
      </p>
      <AuthField id="new-password" label={copy.password}>
        <AuthPasswordInput showLabel={copy.show} hideLabel={copy.hide} id="new-password" name="password" autoComplete="new-password" required minLength={8} maxLength={32} disabled={pending} />
      </AuthField>
      <AuthField id="confirm-password" label={copy.confirmation} error={status === "mismatch" ? copy.mismatch : undefined}>
        <AuthPasswordInput showLabel={copy.show} hideLabel={copy.hide} id="confirm-password" name="passwordConfirmation" autoComplete="new-password" required minLength={8} maxLength={32} disabled={pending} />
      </AuthField>
      {status === "error" && (
        <p role="alert" className={errorClass}>{copy.error}</p>
      )}
      <Button tone="primary" type="submit" className="dark:border-primary-200" loading={pending} disabled={pending}>
        {copy.save}
      </Button>
    </form>
  );
}
