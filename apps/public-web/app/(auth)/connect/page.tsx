import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { APIResponse, User } from "@tcg/api-contracts";
import { AuthShell } from "@tcg/ui-web/components/patterns/auth-shell";
import { createServerApiClient } from "../../../src/lib/clients/adonis.server";
import { ConnectForm } from "./connect-form";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `${copy[localeOf(await cookies())].title} | Next Pull`,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

const requestFields = [
  "response_type",
  "client_id",
  "redirect_uri",
  "state",
  "code_challenge",
  "code_challenge_method",
] as const;

const copy = {
  en: {
    title: "Continue to Collector Disk",
    back: "Go back",
    description: "Collector Disk wants your name and email.",
  },
  ar: {
    title: "المتابعة إلى كولكتور ديسك",
    back: "رجوع",
    description: "يطلب كولكتور ديسك اسمك وبريدك الإلكتروني.",
  },
};

const localeOf = (jar: Awaited<ReturnType<typeof cookies>>) => (jar.get("i18next")?.value === "ar" ? "ar" : "en");

async function sessionUser(cookie: string) {
  if (!cookie) return undefined;
  const response = await createServerApiClient().http.get<
    APIResponse<Pick<User, "username" | "fullName" | "email">>
  >("/auth/me", {
    headers: { cookie },
    maxRedirects: 0,
    validateStatus: (status) => status === 200 || status === 401,
  });
  return response.status === 200 ? response.data.data : undefined;
}

/** Consent for "Continue with Next Pull". The API checks the request again before it gives anything. */
export default async function ConnectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const request = Object.fromEntries(
    requestFields.map((name) => [name, String(params[name] ?? "")]),
  );
  const user = await sessionUser(cookieStore.toString());
  // The API knows whether to log in first, or to skip this page after a login by someone who agreed before.
  const resume = params.resume === "1";
  if (!user || resume)
    redirect(
      `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333/api/v1"}/oauth/authorize?${new URLSearchParams({ ...request, ...(resume && { resume: "1" }) })}`,
    );
  const locale = localeOf(cookieStore);

  return (
    <AuthShell
      quiet
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      backLabel={copy[locale].back}
      eyebrow=""
      title={copy[locale].title}
      description={copy[locale].description}
      asideTitle="Next Pull"
      asideDescription=""
      asideItems={[]}
      footer={null}
    >
      <ConnectForm
        locale={locale}
        request={request}
        name={user.fullName || user.username}
        email={user.email}
      />
    </AuthShell>
  );
}

export const instant = false;
