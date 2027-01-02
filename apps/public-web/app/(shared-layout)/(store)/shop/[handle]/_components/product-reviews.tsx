import Link from "next/link";
import { StarRating } from "@tcg/ui-web/components/patterns/star-rating";
import { getProductReviews } from "#lib/catalog/product-reviews.server";
import { authQuery } from "../../../../../../src/lib/auth/auth-destination";
import { ReviewForm } from "./review-form";

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Cairo" });

const notices = {
  pending: "Thanks for your review. It will appear once it has been approved.",
  reviewed: "You have reviewed this product.",
  not_purchased: "Only customers who bought this product can review it.",
};

export async function ProductReviews({ productId, handle }: { productId: string; handle: string }) {
  // Reviews are extra: a failed load hides the section, never the product.
  const data = await getProductReviews(productId).catch(() => null);
  if (!data) return null;
  const { average, count, viewer, reviews, guest } = data;

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="mt-20 scroll-mt-24 border-t border-wax-line pt-10">
      <h2 id="reviews-heading" className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.1] tracking-tight">
        Customer reviews
      </h2>
      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
        <div>
          {count > 0 ? (
            <p className="flex flex-wrap items-center gap-3">
              <StarRating value={average} label={`${average.toFixed(1)} out of 5`} className="[&_svg]:size-5" />
              <span className="font-semibold tabular-nums">{average.toFixed(1)}</span>
              <span className="text-brand-ink-muted">{count} {count === 1 ? "review" : "reviews"}</span>
            </p>
          ) : (
            <p className="text-brand-ink-muted">No reviews yet.</p>
          )}
          {reviews.length > 0 && (
            <ol role="list" className="mt-6 divide-y divide-wax-line">
              {reviews.map((review) => (
                <li key={review.id} className="py-6">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StarRating value={review.rating} label={`${review.rating} out of 5`} />
                    <span className="font-display font-semibold wrap-anywhere">{review.author || "Collector"}</span>
                    <time dateTime={review.created_at} className="text-sm text-brand-ink-muted tabular-nums">
                      {date.format(new Date(review.created_at))}
                    </time>
                  </p>
                  {review.title && <h3 className="mt-3 font-semibold wrap-anywhere">{review.title}</h3>}
                  <p className="mt-2 max-w-[68ch] leading-relaxed whitespace-pre-line wrap-anywhere">{review.content}</p>
                </li>
              ))}
            </ol>
          )}
        </div>
        {(guest || viewer) && (
          <div className="rounded-xl bg-muted p-5 sm:p-6">
            {viewer === "eligible" ? (
              <ReviewForm productId={productId} />
            ) : viewer ? (
              <p>{notices[viewer]}</p>
            ) : (
              <p className="leading-relaxed">
                <Link
                  rel="nofollow"
                  href={`/login?${authQuery("public", `/shop/${handle}#reviews`)}`}
                  className="focus-ring font-semibold underline underline-offset-4"
                >
                  Sign in
                </Link>{" "}
                to review a product you have bought.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
