import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AuthShell } from "@tcg/ui-web";
import { authDestination, authQuery, destinationPath } from "../../../src/lib/auth/auth-destination";
import { VerifyEmailForm } from "./verify-email-form";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function VerifyEmailPage({ searchParams }: {
  searchParams: Promise<{ confirm?: string; status?: string; lang?: string; destination?: string; returnTo?: string; from?: string }>;
}) {
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const locale = params.lang === "ar" || (params.lang !== "en" && cookieStore.get("i18next")?.value === "ar") ? "ar" : "en";
  const destination = authDestination(params.destination);
  const login = `/login?${authQuery(destination, destinationPath(destination, params.returnTo))}`;
  const confirm = params.confirm === "1";
  const fromAccount = params.from === "account";
  const labels = locale === "ar" ? {
    title: "تأكيد البريد الإلكتروني",
    confirm: "اضغط على زر التأكيد لإكمال التحقق من بريدك الإلكتروني.",
    sent: "أرسلنا رابط التأكيد إلى بريدك الإلكتروني. يمكنك طلب رابط جديد أدناه.",
    unavailable: "لم نتمكن من إرسال الرابط. اطلب رابطًا جديدًا أدناه.",
    resend: "اطلب رابطًا جديدًا لتأكيد بريدك الإلكتروني.",
    login: "متابعة إلى تسجيل الدخول",
    account: "العودة إلى الحساب",
  } : {
    title: "Verify your email",
    confirm: "Confirm below to finish verifying your email address.",
    sent: "We sent a verification link to your email address. You can request a new link below.",
    unavailable: "We couldn’t send the link. Request a new one below.",
    resend: "Request a new link to verify your email address.",
    login: "Continue to sign in",
    account: "Back to account",
  };
  const description = confirm ? labels.confirm : params.status === "sent" ? labels.sent
    : params.status === "unavailable" ? labels.unavailable : labels.resend;

  return (
    <AuthShell quiet dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}
      eyebrow="" title={labels.title} description=""
      asideTitle="Next Pull" asideDescription="" asideItems={[]}
      footer={<Link href={fromAccount ? "/account" : login} className="underline focus-ring">{fromAccount ? labels.account : labels.login}</Link>}
    >
      <VerifyEmailForm confirm={confirm} locale={locale} description={description} />
    </AuthShell>
  );
}
