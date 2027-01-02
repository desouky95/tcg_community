import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AuthShell } from "@tcg/ui-web/components/patterns/auth-shell";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import type { APIResponse, User } from "@tcg/api-contracts";
import {
  authDestination,
  authQuery,
  destinationPath,
} from "../../../src/lib/auth/auth-destination";
import { createServerApiClient } from "../../../src/lib/clients/adonis.server";
import { VerifyEmailForm } from "./verify-email-form";

type SearchParams = Promise<{
  confirm?: string;
  status?: string;
  lang?: string;
  destination?: string;
  returnTo?: string;
  from?: string;
}>;

const titles = { en: "Verify your email", ar: "تأكيد البريد الإلكتروني" };

const localeOf = (lang: string | undefined, jar: Awaited<ReturnType<typeof cookies>>) =>
  lang === "ar" || (lang !== "en" && jar.get("i18next")?.value === "ar") ? "ar" : "en";

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  return {
    title: `${titles[localeOf((await searchParams).lang, await cookies())]} | Next Pull`,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const locale = localeOf(params.lang, cookieStore);
  const destination = authDestination(params.destination);
  const login = `/login?${authQuery(destination, destinationPath(destination, params.returnTo))}`;
  const confirm = params.confirm === "1";
  const cookie = cookieStore.toString();
  const user =
    !confirm && cookie
      ? (
          await createServerApiClient().http.get<
            APIResponse<Pick<User, "email" | "emailVerified">>
          >("/auth/me", {
            headers: { cookie },
            maxRedirects: 0,
            validateStatus: (status) => status === 200 || status === 401,
          })
        ).data?.data
      : undefined;
  const fromAccount = params.from === "account";
  const fromStore = params.from === "store";
  const storePath = destinationPath("public", params.returnTo);
  const labels =
    locale === "ar"
      ? {
          back: "رجوع",
          confirm: "اضغط على زر التأكيد لإكمال التحقق من بريدك الإلكتروني.",
          sent: "افتح بريدك الإلكتروني واضغط على رابط التأكيد.",
          verified: "تم تأكيد بريدك الإلكتروني.",
          missing: "أضف بريدًا إلكترونيًا من إعدادات حسابك أولًا.",
          unavailable: "لم نتمكن من إرسال الرابط. اطلب رابطًا جديدًا أدناه.",
          resend: "اطلب رابطًا جديدًا لتأكيد بريدك الإلكتروني.",
          login: "متابعة إلى تسجيل الدخول",
          account: "العودة إلى الحساب",
          store: "متابعة إلى المتجر",
        }
      : {
          back: "Go back",
          confirm: "Confirm below to finish verifying your email address.",
          sent: "Check your inbox and open the verification link.",
          verified: "Your email address is verified.",
          missing: "Add an email address in your account settings first.",
          unavailable: "We couldn’t send the link. Request a new one below.",
          resend: "Request a new link to verify your email address.",
          login: "Continue to sign in",
          account: "Back to account",
          store: "Continue to store",
        };
  const description = confirm
    ? labels.confirm
    : params.status === "unavailable"
      ? labels.unavailable
      : params.status === "sent"
        ? labels.sent
        // Never claim a link is waiting: any earlier one may have expired (30 min).
        : labels.resend;
  const notice = confirm
    ? undefined
    : user?.emailVerified
      ? labels.verified
      : user && !user.email
          ? labels.missing
          : undefined;
  const backToAccount = fromAccount || Boolean(user);

  return (
    <AuthShell
      quiet
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      backLabel={labels.back}
      eyebrow=""
      title={titles[locale]}
      description=""
      asideTitle="Next Pull"
      asideDescription=""
      asideItems={[]}
      footer={
        fromStore ? (
          <TextLink href={storePath}>{labels.store}</TextLink>
        ) : (
          <TextLink asChild>
            <Link href={backToAccount ? "/account" : login}>{backToAccount ? labels.account : labels.login}</Link>
          </TextLink>
        )
      }
    >
      {notice ? (
        <p className="m-0 text-center text-sm text-wax-muted">{notice}</p>
      ) : (
        <VerifyEmailForm
          confirm={confirm}
          locale={locale}
          description={description}
          accountEmail={user?.email ?? undefined}
          continueToStore={
            confirm && !fromStore && destination === "public"
              ? { href: storePath, label: labels.store }
              : undefined
          }
        />
      )}
    </AuthShell>
  );
}

export const instant = false;
