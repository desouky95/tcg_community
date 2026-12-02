import { PasswordRecoveryPage } from "../../../src/components/PasswordRecoveryPage";

export { recoveryMetadata as metadata } from "../../../src/components/PasswordRecoveryPage";

export const instant = false;

export default function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  return <PasswordRecoveryPage searchParams={searchParams} />;
}
