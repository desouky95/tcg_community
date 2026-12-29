import Link from "next/link";
import { AuthShell } from "@tcg/ui-web/components/patterns/auth-shell";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import {
  authDestination,
  authQuery,
  destinationPath,
} from "../../../src/lib/auth/auth-destination";

export default async function VerifyOtpPage({
  searchParams,
}: {
  searchParams: Promise<{
    mobile?: string;
    destination?: string;
    returnTo?: string;
  }>;
}) {
  const params = await searchParams;
  const destination = authDestination(params.destination);
  const returnTo = destinationPath(destination, params.returnTo);
  return (
    <AuthShell
      quiet
      eyebrow="Your account"
      title="Use password sign-in"
      description="Mobile verification is temporarily disabled."
      asideTitle="Your account"
      asideDescription="Sign in with your password."
      asideItems={[]}
      footer={
        <TextLink asChild>
          <Link href={`/login?${authQuery(destination, returnTo)}`}>Continue to sign in</Link>
        </TextLink>
      }
    >
      {null}
    </AuthShell>
  );
}
