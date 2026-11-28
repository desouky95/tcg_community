import { Body, Button, Container, Head, Heading, Html, Img, Preview, Section, render, toPlainText } from "react-email";
import type { CSSProperties, ReactElement, ReactNode } from "react";

export type EmailLocale = "en" | "ar";
export const defaultStorefrontUrl = "https://next-pull.com";

export interface EmailOptions {
  locale?: EmailLocale;
  storefrontUrl?: string;
}

const navy = "#101b2d";
export const paper = "#fcfbf9";
const lime = "#c7f33b";

export const divider = "#b0adb2";
export const paragraph: CSSProperties = { fontSize: 16, lineHeight: "25px", margin: "0 0 18px" };
export const note: CSSProperties = { fontSize: 14, lineHeight: "22px", margin: "18px 0 0" };

export function EmailLayout({ locale, title, preview, children, storefrontUrl = defaultStorefrontUrl }: {
  locale: EmailLocale;
  title: string;
  preview: string;
  children: ReactNode;
  storefrontUrl?: string;
}) {
  const direction = locale === "ar" ? "rtl" : "ltr";
  const logoUrl = new URL("/brand/next-pull-email-logo-white.png", storefrontUrl).href;

  return (
    <Html lang={locale} dir={direction}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: paper, color: navy, margin: 0, fontFamily: "Manrope, 'Noto Sans Arabic', Arial, Tahoma, sans-serif" }}>
        <Section style={{ padding: "24px 12px" }}>
          <Container dir={direction} style={{
            maxWidth: 560,
            backgroundColor: "#ffffff",
            border: `1px solid ${divider}`,
            textAlign: direction === "rtl" ? "right" : "left",
          }}>
            <Section style={{ backgroundColor: navy, borderBottom: `3px solid ${lime}`, padding: "14px 22px" }}>
              <Img src={logoUrl} alt="Next Pull" width={144} height={116} style={{ color: paper, display: "inline-block", verticalAlign: "middle" }} />
            </Section>
            <Section style={{ padding: "27px 22px 30px" }}>
              <Heading as="h1" style={{ fontFamily: "Sora, 'Noto Sans Arabic', Arial, Tahoma, sans-serif", fontSize: 30, fontWeight: 700, lineHeight: "37px", margin: "0 0 12px" }}>
                {title}
              </Heading>
              {children}
            </Section>
          </Container>
        </Section>
      </Body>
    </Html>
  );
}

export function EmailButton({ href, children }: { href: string; children: string }) {
  const url = new URL(href);
  const loopback = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !loopback) || url.username || url.password) {
    throw new TypeError("Email action links must use HTTPS or local loopback and cannot contain credentials.");
  }

  return (
    <Button href={url.href} style={{
      backgroundColor: navy,
      color: paper,
      borderRadius: 8,
      fontSize: 15,
      fontWeight: 700,
      padding: "15px 18px",
    }}>
      {children}
    </Button>
  );
}

export async function renderMessage(subject: string, template: ReactElement) {
  const html = await render(template);
  const text = toPlainText(html, {
    selectors: [{ selector: "table.receipt", format: "dataTable", options: { uppercaseHeaderCells: false } }],
  });
  return { subject, html, text };
}
