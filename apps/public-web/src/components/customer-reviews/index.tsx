import { Rail } from "@tcg/ui-web/components/patterns/rail";
import { Star } from "lucide-react";
import { getCustomerReviews } from "../../lib/cms/customer-reviews.server";
import { resizedImage } from "../../lib/images";
import { SectionFrame, headingOf, railLabels, themeOf, tones, type SectionContext, type SectionOf } from "../sections/shared";
import { ReviewCard } from "./review-card";

type Props = { section: SectionOf<"section.customer-reviews">; ctx: SectionContext };

const copy = {
  en: { outOf: (n: string) => `${n} out of 5`, count: (n: string) => (n === "1" ? "1 review" : `${n} reviews`), photo: (name: string) => `Photo from ${name}’s review`, verified: "Verified buyer", title: (name: string) => `Review from ${name}`, openPhoto: (name: string) => `Open photo from ${name}’s review`, more: "Read more", close: "Close" },
  ar: { outOf: (n: string) => `${n} من ٥`, count: (n: string) => `عدد التقييمات: ${n}`, photo: (name: string) => `صورة من تقييم ${name}`, verified: "مشترٍ موثّق", title: (name: string) => `تقييم ${name}`, openPhoto: (name: string) => `فتح صورة من تقييم ${name}`, more: "اقرأ المزيد", close: "إغلاق" },
};

function ReviewList({ section, ctx, reviews, average, count }: Props & Awaited<ReturnType<typeof getCustomerReviews>>) {
  const { locale } = ctx;
  const theme = themeOf(section.header);
  const t = copy[locale];
  const number = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en", { maximumFractionDigits: 1 });
  return (
    <>
      <p className="mb-6 flex flex-wrap items-center gap-2">
        {/* One star beside the number: five whole stars would show 4.5 as 5. */}
        <Star aria-hidden="true" className="size-5 fill-wax-gold stroke-brand-ink" />
        <span className="font-semibold tabular-nums">{t.outOf(number.format(average))}</span>
        <span className={tones[theme].muted}>{t.count(number.format(count))}</span>
      </p>
      <Rail label={headingOf(section.header, locale)} dark={theme === "dark"} slideClassName="flex-[0_0_min(85%,24rem)]" {...railLabels({ locale })}>
        {reviews.map((review) => (
          <ReviewCard
            key={review.documentId}
            locale={locale}
            name={review.name}
            text={review.text}
            rating={review.rating}
            verified={Boolean(review.verifiedBuyer)}
            photo={review.image ? { thumbnail: resizedImage(review.image, "4.5rem"), full: resizedImage(review.image, "34rem") } : undefined}
            labels={{
              title: t.title(review.name),
              rating: t.outOf(number.format(review.rating)),
              photo: t.photo(review.name),
              openPhoto: t.openPhoto(review.name),
              verified: t.verified,
              more: t.more,
              close: t.close,
            }}
          />
        ))}
      </Rail>
    </>
  );
}

/** Approved reviews of orders and of Next Pull. Hidden while there are none. */
export async function CustomerReviews({ section, ctx }: Props) {
  const data = await getCustomerReviews().catch(() => null);
  if (!data?.reviews.length) return null;
  return (
    <SectionFrame header={section.header} ctx={ctx}>
      <ReviewList section={section} ctx={ctx} {...data} />
    </SectionFrame>
  );
}
