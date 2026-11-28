import { Section, Text } from "react-email";
import { EmailButton, EmailLayout, divider, note, paper, paragraph, renderMessage } from "./email-layout.js";
import type { EmailOptions } from "./email-layout.js";

export interface VerifyEmailProps extends EmailOptions {
  verification: { code: string } | { url: string };
  expiresInMinutes?: number;
}

export interface ResetPasswordProps extends EmailOptions {
  resetUrl: string;
}

const copy = {
  en: {
    verify: "Verify your email address",
    verifyCode: "Enter this code to confirm your email address.",
    verifyLink: "Follow the link below to confirm your email address.",
    verifyAction: "Verify email",
    verifyNote: "If you didn’t request this, you can ignore this email.",
    expires: (duration: string) => `This verification expires in ${duration}.`,
    reset: "Reset your password",
    resetIntro: "Follow the link below to choose a new password for your Next Pull account.",
    resetNote: "If you didn’t request a reset, you can ignore this email. Your password will stay the same.",
  },
  ar: {
    verify: "أكّد بريدك الإلكتروني",
    verifyCode: "أدخل هذا الرمز لتأكيد بريدك الإلكتروني.",
    verifyLink: "اضغط على الرابط أدناه لتأكيد بريدك الإلكتروني.",
    verifyAction: "تأكيد البريد الإلكتروني",
    verifyNote: "إذا لم تطلب هذا الإجراء، يمكنك تجاهل هذه الرسالة.",
    expires: (duration: string) => `تنتهي صلاحية التحقق خلال ${duration}.`,
    reset: "إعادة تعيين كلمة المرور",
    resetIntro: "اضغط على الرابط أدناه لاختيار كلمة مرور جديدة لحسابك على Next Pull.",
    resetNote: "إذا لم تطلب إعادة تعيين كلمة المرور، يمكنك تجاهل هذه الرسالة. ستبقى كلمة مرورك كما هي.",
  },
};

export function VerifyEmail({ locale = "en", verification, expiresInMinutes, storefrontUrl }: VerifyEmailProps) {
  const labels = copy[locale];
  const intro = "code" in verification ? labels.verifyCode : labels.verifyLink;
  const duration = expiresInMinutes === undefined ? undefined : new Intl.NumberFormat(`${locale}-EG`, {
    style: "unit",
    unit: "minute",
    unitDisplay: "long",
  }).format(expiresInMinutes);

  return (
    <EmailLayout locale={locale} title={labels.verify} preview={intro} storefrontUrl={storefrontUrl}>
      <Text style={paragraph}>{intro}</Text>
      {"code" in verification ? (
        <Section style={{ backgroundColor: paper, border: `1px solid ${divider}`, textAlign: "center" }}>
          <Text dir="ltr" style={{ fontSize: 28, fontWeight: 700, letterSpacing: "0.18em", lineHeight: "38px", margin: 0, padding: "12px" }}>
            {verification.code}
          </Text>
        </Section>
      ) : (
        <EmailButton href={verification.url}>{labels.verifyAction}</EmailButton>
      )}
      <Text style={note}>{duration && `${labels.expires(duration)} `}{labels.verifyNote}</Text>
    </EmailLayout>
  );
}

export function ResetPassword({ locale = "en", resetUrl, storefrontUrl }: ResetPasswordProps) {
  const labels = copy[locale];

  return (
    <EmailLayout locale={locale} title={labels.reset} preview={labels.resetIntro} storefrontUrl={storefrontUrl}>
      <Text style={paragraph}>{labels.resetIntro}</Text>
      <EmailButton href={resetUrl}>{labels.reset}</EmailButton>
      <Text style={note}>{labels.resetNote}</Text>
    </EmailLayout>
  );
}

export function renderVerifyEmail(props: VerifyEmailProps) {
  return renderMessage(copy[props.locale ?? "en"].verify, <VerifyEmail {...props} />);
}

export function renderResetPassword(props: ResetPasswordProps) {
  return renderMessage(copy[props.locale ?? "en"].reset, <ResetPassword {...props} />);
}
