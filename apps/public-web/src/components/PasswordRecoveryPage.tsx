import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { AuthShell } from "@tcg/ui-web/components/patterns/auth-shell";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { PasswordResetForm, ResetLinkRequestForm } from "./PasswordRecoveryForms";

export const recoveryMetadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export async function PasswordRecoveryPage({
  searchParams,
  confirm = false,
}: {
  searchParams: Promise<{ lang?: string }>;
  confirm?: boolean;
}) {
  const [{ lang }, cookieStore] = await Promise.all([searchParams, cookies()]);
  const arabic = lang === "ar" || (lang !== "en" && cookieStore.get("i18next")?.value === "ar");
  return (
    <AuthShell
      quiet
      dir={arabic ? "rtl" : "ltr"}
      lang={arabic ? "ar" : "en"}
      backLabel={arabic ? "رجوع" : "Go back"}
      eyebrow=""
      title={arabic ? "إعادة تعيين كلمة المرور" : "Reset your password"}
      description=""
      asideTitle="Next Pull"
      asideDescription=""
      asideItems={[]}
      footer={<TextLink asChild><Link href="/login">{arabic ? "العودة إلى تسجيل الدخول" : "Back to sign in"}</Link></TextLink>}
    >
      {confirm ? <PasswordResetForm arabic={arabic} /> : <ResetLinkRequestForm arabic={arabic} />}
    </AuthShell>
  );
}
