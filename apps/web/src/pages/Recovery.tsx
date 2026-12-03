import { useState, type FormEvent } from "react";
import { AuthField, AuthInput, Button, TextLink } from "@tcg/ui-web";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { api } from "../lib/api";

export default function Recovery() {
  const { i18n } = useTranslation();
  const arabic = i18n.resolvedLanguage === "ar";
  const copy = arabic
    ? {
        title: "إعادة تعيين كلمة المرور",
        description: "أدخل بريدك الإلكتروني لطلب رابط إعادة تعيين كلمة المرور.",
        email: "البريد الإلكتروني",
        send: "إرسال الرابط",
        sent: "إذا كان هناك حساب بهذا البريد، فستجد رابط إعادة التعيين في صندوق الوارد.",
        error: "تعذّر إكمال الطلب. حاول مرة أخرى.",
        login: "العودة إلى تسجيل الدخول",
      }
    : {
        title: "Reset your password",
        description: "Enter your email address to request a password reset link.",
        email: "Email address",
        send: "Send reset link",
        sent: "If an account exists for that address, check your inbox for a reset link.",
        error: "We couldn’t complete your request. Please try again.",
        login: "Back to sign in",
      };
  const [status, setStatus] = useState<"idle" | "pending" | "sent" | "error">("idle");
  const pending = status === "pending";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setStatus("pending");
    try {
      await api.http.get("/auth/csrf");
      await api.requestPasswordReset(email);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <AuthShell
      quiet
      dir={arabic ? "rtl" : "ltr"}
      lang={arabic ? "ar" : "en"}
      eyebrow=""
      title={copy.title}
      description={copy.description}
      asideTitle="Next Pull"
      asideDescription=""
      asideItems={[]}
      footer={<TextLink asChild><Link to="/login">{copy.login}</Link></TextLink>}
    >
      <form method="post" onSubmit={submit} className="grid gap-4">
        <AuthField id="recovery-email" label={copy.email}>
          <AuthInput id="recovery-email" name="email" type="email" autoComplete="email" dir="ltr" required maxLength={254} disabled={pending} />
        </AuthField>
        {status === "sent" && <p role="status" className="m-0 text-sm text-success-600 dark:text-green-300">{copy.sent}</p>}
        {status === "error" && <p role="alert" className="m-0 text-sm text-danger-600 dark:text-red-300">{copy.error}</p>}
        <Button type="submit" disabled={pending} loading={pending}>{copy.send}</Button>
      </form>
    </AuthShell>
  );
}
