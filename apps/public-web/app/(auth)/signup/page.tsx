import Link from "next/link";
import { cookies } from "next/headers";
import { AuthShell } from "@tcg/ui-web/components/patterns/auth-shell";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { SignupForm } from "../../../src/components/SignupForm";
import {
  authDestination,
  authQuery,
  destinationPath,
} from "../../../src/lib/auth/auth-destination";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string; destination?: string }>;
}) {
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const destination = authDestination(params.destination);
  const returnTo = destinationPath(destination, params.returnTo);
  return (
    <AuthShell
      quiet
      eyebrow="Join the club"
      title={
        <>
          Make room for <em>more.</em>
        </>
      }
      description="Build your collector profile, find your people, and give every card a place in the story."
      asideTitle="Collection starts with a first pull."
      asideDescription="Bring your binder online and make every swap, want, and discovery count."
      asideItems={[
        "A profile made for collecting",
        "Local context, global community",
        "Sign in with Google or your password",
      ]}
      footer={
        <>
          Already have a vault?{" "}
          <TextLink asChild>
            <Link href={`/login?${authQuery(destination, returnTo)}`}>Sign in</Link>
          </TextLink>
        </>
      }
    >
      <SignupForm destination={destination} returnTo={returnTo} locale={cookieStore.get("i18next")?.value === "ar" ? "ar" : "en"} />
    </AuthShell>
  );
}
