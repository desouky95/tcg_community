import { Rail } from "@tcg/ui-web/components/patterns/rail";
import { StarRating } from "@tcg/ui-web/components/patterns/star-rating";
import { Star } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { authQuery } from "../../lib/auth/auth-destination";
import { getCustomerReviews, reviewAccess } from "../../lib/cms/customer-reviews.server";
import { REVIEWED_COOKIE } from "../../lib/cms/reviewed-cookie";
import { SectionFrame, railLabels } from "../sections/shared";
import { ReviewDialog } from "./review-dialog";

const heading = { headingEn: "What our customers say", headingAr: "آراء عملائنا" };

/** The form needs its own Strapi token, and disappears once this browser has sent a review. */
async function formAccess() {
  if (!process.env.PUBLIC_WEB_STRAPI_REVIEWS_TOKEN || (await cookies()).has(REVIEWED_COOKIE)) return null;
  return reviewAccess().catch(() => null);
}

type Locale = "en" | "ar";

function ReviewPrompt({ locale, access }: { locale: Locale; access: Awaited<ReturnType<typeof formAccess>> }) {
  if (access === "eligible") return <ReviewDialog locale={locale} />;
  if (access !== "guest") return null;
  return (
    <Link
      rel="nofollow"
      href={`/login?${authQuery("public", "/#customer-reviews")}`}
      className="focus-ring inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
    >
      {locale === "ar" ? "سجّل الدخول لتقييم طلبك" : "Ordered from us? Sign in to review"}
    </Link>
  );
}

const copy = {
  en: { heading: heading.headingEn, outOf: (n: string) => `${n} out of 5`, count: (n: string) => (n === "1" ? "1 review" : `${n} reviews`), empty: "Be the first to review us." },
  ar: { heading: heading.headingAr, outOf: (n: string) => `${n} من ٥`, count: (n: string) => `عدد التقييمات: ${n}`, empty: "كن أول من يقيّمنا." },
};

function ReviewList({ locale, reviews, average, count }: { locale: Locale } & Awaited<ReturnType<typeof getCustomerReviews>>) {
  const t = copy[locale];
  const number = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en", { maximumFractionDigits: 1 });
  if (!reviews.length) return <p className="text-brand-ink-muted">{t.empty}</p>;
  return (
    <>
      <p className="mb-6 flex flex-wrap items-center gap-2">
        {/* One star beside the number: five whole stars would show 4.5 as 5. */}
        <Star aria-hidden="true" className="size-5 fill-wax-gold stroke-brand-ink" />
        <span className="font-semibold tabular-nums">{t.outOf(number.format(average))}</span>
        <span className="text-brand-ink-muted">{t.count(number.format(count))}</span>
      </p>
      <Rail label={t.heading} slideClassName="flex-[0_0_min(85%,24rem)]" {...railLabels({ locale })}>
        {reviews.map((review) => (
          <figure key={review.documentId} className="flex h-full flex-col gap-4 rounded-xl border border-divider-300 bg-card p-6">
            <StarRating value={review.rating} label={t.outOf(number.format(review.rating))} />
            <blockquote dir="auto" className="leading-relaxed whitespace-pre-line wrap-anywhere">{review.text}</blockquote>
            <figcaption dir="auto" className="mt-auto font-display font-semibold wrap-anywhere">{review.name}</figcaption>
          </figure>
        ))}
      </Rail>
    </>
  );
}

/** Reviews of Next Pull. Hidden while there are none, except for customers who can write the first. */
export async function CustomerReviews({ locale }: { locale: Locale }) {
  const [data, access] = await Promise.all([
    getCustomerReviews().catch(() => ({ reviews: [], average: 0, count: 0 })),
    formAccess(),
  ]);
  if (!data.reviews.length && access !== "eligible") return null;
  return (
    <div id="customer-reviews" className="scroll-mt-24">
      <SectionFrame
        header={heading}
        ctx={{ locale, page: { kind: "home" }, link: () => undefined }}
        aside={<ReviewPrompt locale={locale} access={access} />}
      >
        <ReviewList locale={locale} {...data} />
      </SectionFrame>
    </div>
  );
}
