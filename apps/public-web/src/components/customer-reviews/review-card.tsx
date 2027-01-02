"use client";

import { StarRating } from "@tcg/ui-web/components/patterns/star-rating";
import { Button, StatusBadge, TextLink } from "@tcg/ui-web/components/primitives";
import { Dialog } from "@tcg/ui-web/components/radix/dialog";
import { BadgeCheck } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

type Image = { src: string; srcSet?: string; sizes?: string };
type Props = {
  locale: "en" | "ar";
  name: string;
  text: string;
  rating: number;
  verified: boolean;
  photo?: { thumbnail: Image; full: Image };
  labels: { title: string; rating: string; photo: string; openPhoto: string; verified: string; more: string; close: string };
};

const quote = "leading-relaxed whitespace-pre-line wrap-anywhere";

function Author({ name, verified, labels }: Props) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
      <span dir="auto" className="font-display font-semibold wrap-anywhere">{name}</span>
      {verified && (
        <StatusBadge className="normal-case tracking-normal"><BadgeCheck aria-hidden="true" className="size-3.5" />{labels.verified}</StatusBadge>
      )}
    </span>
  );
}

/** The whole review with its uncropped photo. Each trigger has its own, so focus returns to the one used. */
function FullReview({ trigger, photoFirst = false, ...review }: Props & { trigger: ReactNode; photoFirst?: boolean }) {
  const { locale, text, rating, photo, labels } = review;
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Content lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} aria-describedby={undefined}>
        <Dialog.Header><Dialog.Title>{labels.title}</Dialog.Title></Dialog.Header>
        <Dialog.Body className="grid gap-5">
          <div dir="auto" className="grid justify-items-start gap-4">
            <StarRating value={rating} label={labels.rating} />
            <blockquote className={quote}>{text}</blockquote>
            <Author {...review} />
            {photo && <img {...photo.full} alt={labels.photo} className={`max-h-[70dvh] max-w-full rounded-lg ${photoFirst ? "order-first" : ""}`} />}
          </div>
          <Dialog.Close asChild><Button variant="outline" className="justify-self-start">{labels.close}</Button></Dialog.Close>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
}

/** Every card has the same height and order, so long text is cut and the photo is a thumbnail. */
export function ReviewCard(review: Props) {
  const { text, rating, photo, labels } = review;
  const quoteRef = useRef<HTMLQuoteElement>(null);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const element = quoteRef.current!;
    const observer = new ResizeObserver(() => setCut(element.scrollHeight > element.clientHeight + 1));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    // `dir="auto"` follows the review's own language, so its stars, text and name share one side.
    <figure dir="auto" className="flex h-full flex-col items-start rounded-xl border border-divider-300 bg-card p-6 text-brand-ink">
      <StarRating value={rating} label={labels.rating} />
      <blockquote ref={quoteRef} className={`mt-4 line-clamp-5 ${quote}`}>{text}</blockquote>
      {cut && (
        <FullReview
          {...review}
          trigger={<TextLink asChild><button type="button" aria-label={`${labels.more}: ${labels.title}`} className="inline-flex min-h-11 items-center">{labels.more}</button></TextLink>}
        />
      )}
      <figcaption className="mt-auto flex w-full items-end justify-between gap-4 pt-4">
        <Author {...review} />
        {photo && (
          <FullReview
            {...review}
            photoFirst
            trigger={
              <button type="button" aria-label={labels.openPhoto} className="focus-ring size-18 shrink-0 cursor-zoom-in overflow-hidden rounded-lg">
                <img {...photo.thumbnail} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            }
          />
        )}
      </figcaption>
    </figure>
  );
}
