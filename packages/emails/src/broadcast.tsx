import { Body, Column, Container, Head, Heading, Html, Img, Link, Preview, Row, Section, Text } from "react-email";
import {
  EmailButton, bodyFont, defaultStorefrontUrl, displayFont, divider, emailActionUrl, navy, paper, paragraph, renderMessage,
} from "./email-layout.js";
import type { EmailLocale, EmailOptions } from "./email-layout.js";

export interface BroadcastProps extends EmailOptions {
  subject: string;
  heading: string;
  /** Inbox preview line. Defaults to the intro, then the heading. */
  preview?: string;
  intro?: string;
  action?: { label: string; url: string };
  /** Absolute JPG or PNG URL. Outlook does not show WebP or AVIF. */
  image?: { url: string; alt: string };
  promo?: { code: string; details?: string };
  message?: readonly string[];
  products?: readonly { name: string; price?: string; url: string; imageUrl?: string }[];
  /** Replaces Resend's per-recipient placeholder in messages sent outside a broadcast, such as tests. */
  unsubscribeUrl?: string;
}

const copy = {
  en: {
    reason: "You’re receiving this because you’re a Next Pull customer.",
    unsubscribe: "Unsubscribe",
    store: "Visit the store",
    useCode: "Enter this code at checkout.",
  },
  ar: {
    reason: "تصلك هذه الرسالة لأنك من عملاء Next Pull.",
    unsubscribe: "إلغاء الاشتراك",
    store: "زيارة المتجر",
    useCode: "أدخل هذا الكود عند إتمام الطلب.",
  },
};

// Resend replaces this with each recipient's link when it sends the broadcast.
const resendUnsubscribeUrl = "{{{RESEND_UNSUBSCRIBE_URL}}}";

const narrow = `@media only screen and (max-width: 520px) {
  .hero-column { display: block !important; width: 100% !important; box-sizing: border-box !important; }
  .hero-image { padding-top: 32px !important; text-align: center !important; }
  .hero-image img { margin: 0 auto !important; }
  .hero-heading { font-size: 36px !important; line-height: 41px !important; }
}`;

type Shared = { locale: EmailLocale; storefrontUrl: string };
type Product = NonNullable<BroadcastProps["products"]>[number];

const asset = (name: string, storefrontUrl: string) => new URL(`/brand/${name}`, storefrontUrl).href;
const sides = {
  en: { direction: "ltr", start: "left", end: "right" },
  ar: { direction: "rtl", start: "right", end: "left" },
} as const;
// Arabic letters join, so they take no tracking and need more line height.
const headingStyle = {
  en: { letterSpacing: "-0.02em", lineHeight: "44px" },
  ar: { lineHeight: "54px" },
};

function HeroText({ locale, storefrontUrl, heading, intro, action, width }: Shared & Pick<BroadcastProps, "heading" | "intro" | "action"> & { width: string }) {
  return (
    <Column className="hero-column" style={{ width, verticalAlign: "middle" }}>
      <Img src={asset("next-pull-email-logo-white.png", storefrontUrl)} alt="Next Pull" width={144} height={116} style={{ color: paper }} />
      <Heading as="h1" className="hero-heading" style={{
        color: paper, fontFamily: displayFont, fontSize: 40, fontWeight: 700, margin: "30px 0 14px", textWrap: "balance", ...headingStyle[locale],
      }}>
        {heading}
      </Heading>
      {intro && <Text style={{ ...paragraph, color: paper, margin: "0 0 24px" }}>{intro}</Text>}
      {action && <EmailButton href={action.url} accent>{action.label}</EmailButton>}
    </Column>
  );
}

function Hero({ image, ...text }: Shared & Pick<BroadcastProps, "heading" | "intro" | "action" | "image">) {
  return (
    <>
      <Section style={{ backgroundColor: navy, padding: "28px 28px 20px" }}>
        <Row>
          <HeroText {...text} width={image ? "56%" : "100%"} />
          {image && (
            <Column className="hero-column hero-image" style={{ width: "44%", textAlign: sides[text.locale].end, verticalAlign: "middle" }}>
              <Img src={emailActionUrl(image.url)} alt={image.alt} width={216} style={{ color: paper, display: "inline-block", height: "auto" }} />
            </Column>
          )}
        </Row>
      </Section>
      <Img src={asset("next-pull-email-torn-edge.png", text.storefrontUrl)} alt="" width={600} style={{ width: "100%", height: "auto" }} />
    </>
  );
}

function PromoCode({ locale, promo }: { locale: EmailLocale; promo: NonNullable<BroadcastProps["promo"]> }) {
  return (
    <Section style={{
      backgroundColor: paper, border: `2px dashed ${navy}`, borderRadius: 12, marginBottom: 24, padding: "22px 16px", textAlign: "center",
    }}>
      <Text dir="ltr" style={{ fontFamily: displayFont, fontSize: 32, fontWeight: 700, letterSpacing: "0.04em", lineHeight: "40px", margin: 0, overflowWrap: "anywhere" }}>
        {promo.code}
      </Text>
      {promo.details && <Text dir="auto" style={{ ...paragraph, fontWeight: 700, margin: "8px 0 0" }}>{promo.details}</Text>}
      <Text style={{ fontSize: 14, lineHeight: "22px", margin: "6px 0 0" }}>{copy[locale].useCode}</Text>
    </Section>
  );
}

function ProductRow({ product: { name, price, url, imageUrl }, ruled }: { product: Product; ruled: boolean }) {
  return (
    <Row style={{ borderTop: ruled ? `1px solid ${divider}` : undefined }}>
      {imageUrl && (
        <Column style={{ width: 114, padding: "16px 0" }}>
          <Link href={emailActionUrl(url)}><Img src={emailActionUrl(imageUrl)} alt={name} width={96} style={{ height: "auto" }} /></Link>
        </Column>
      )}
      <Column style={{ padding: "16px 0" }}>
        <Link href={emailActionUrl(url)} style={{ color: navy, fontFamily: displayFont, fontSize: 18, fontWeight: 700, lineHeight: "25px", textDecoration: "underline" }}>
          <span dir="auto">{name}</span>
        </Link>
        {price && <Text style={{ fontSize: 16, lineHeight: "24px", margin: "6px 0 0" }}>{price}</Text>}
      </Column>
    </Row>
  );
}

function Contents({ locale, promo, message = [], products = [] }: Pick<BroadcastProps, "promo" | "message" | "products"> & { locale: EmailLocale }) {
  return (
    <Section style={{ padding: "20px 28px 36px" }}>
      {promo && <PromoCode locale={locale} promo={promo} />}
      {message.map((text, index) => <Text key={index} dir="auto" style={{ ...paragraph, textAlign: sides[locale].start }}>{text}</Text>)}
      {products.map((product, index) => <ProductRow key={product.url} product={product} ruled={index + message.length > 0} />)}
    </Section>
  );
}

function Footer({ locale, storefrontUrl, unsubscribeUrl }: Shared & { unsubscribeUrl: string }) {
  const labels = copy[locale];
  return (
    <Section style={{ backgroundColor: paper, borderTop: `1px solid ${divider}`, padding: "22px 28px 30px" }}>
      <Text style={{ fontSize: 14, lineHeight: "22px", margin: 0 }}>{labels.reason}</Text>
      <Text style={{ fontSize: 14, lineHeight: "22px", margin: "8px 0 0" }}>
        <Link href={storefrontUrl} style={{ color: navy, textDecoration: "underline" }}>{labels.store}</Link>
        {" · "}
        <Link href={unsubscribeUrl} style={{ color: navy, textDecoration: "underline" }}>{labels.unsubscribe}</Link>
      </Text>
    </Section>
  );
}

export function Broadcast({
  locale = "en", storefrontUrl = defaultStorefrontUrl, unsubscribeUrl = resendUnsubscribeUrl, ...content
}: BroadcastProps) {
  const { direction, start } = sides[locale];
  const shared = { locale, storefrontUrl };

  return (
    <Html lang={locale} dir={direction}>
      <Head>
        <meta name="color-scheme" content="light" />
        <style>{narrow}</style>
      </Head>
      <Preview>{[content.preview, content.intro, content.heading].find(Boolean)!}</Preview>
      <Body style={{ backgroundColor: paper, color: navy, margin: 0, fontFamily: bodyFont }}>
        <Container dir={direction} style={{ maxWidth: 600, backgroundColor: "#ffffff", textAlign: start }}>
          <Hero {...shared} heading={content.heading} intro={content.intro} action={content.action} image={content.image} />
          <Contents locale={locale} promo={content.promo} message={content.message} products={content.products} />
          <Footer {...shared} unsubscribeUrl={unsubscribeUrl} />
        </Container>
      </Body>
    </Html>
  );
}

export function renderBroadcast(props: BroadcastProps) {
  return renderMessage(props.subject, <Broadcast {...props} />);
}
