"use client";

import { StarRatingInput } from "@tcg/ui-web/components/patterns/star-rating";
import { Button, Field, Input, Textarea } from "@tcg/ui-web/components/primitives";
import { Dialog } from "@tcg/ui-web/components/radix/dialog";
import { startTransition, useActionState, useEffect } from "react";
import { sendCustomerReview, type CustomerReviewState } from "../../lib/cms/customer-review-actions";
import { REVIEWED_COOKIE } from "../../lib/cms/reviewed-cookie";

const copy = {
  en: {
    open: "Write a review",
    title: "Review Next Pull",
    intro: "How was buying from us? Your review appears once we approve it.",
    rating: "Your rating",
    stars: (n: number) => `${n} ${n === 1 ? "star" : "stars"}`,
    name: "Name shown with your review",
    text: "Your review",
    send: "Send review",
    close: "Close",
    done: "Thanks. Your review will appear once we approve it.",
    signin: "Your session ended. Sign in again to send your review.",
    no_order: "Only customers who ordered from Next Pull can review it.",
    duplicate: "You have already sent a review. Thank you.",
    invalid: "Choose a rating, add your name and write between 2 and 600 characters.",
    failed: "We couldn’t send your review. Please try again.",
  },
  ar: {
    open: "اكتب تقييمك",
    title: "قيّم نيكست بول",
    intro: "كيف كانت تجربة الشراء معنا؟ يظهر تقييمك بعد موافقتنا عليه.",
    rating: "تقييمك",
    stars: (n: number) => `${n} من ٥ نجوم`,
    name: "الاسم الظاهر مع تقييمك",
    text: "رأيك",
    send: "إرسال التقييم",
    close: "إغلاق",
    done: "شكرًا. سيظهر تقييمك بعد موافقتنا عليه.",
    signin: "انتهت جلستك. سجّل الدخول مرة أخرى لإرسال تقييمك.",
    no_order: "التقييم متاح فقط لمن طلب من نيكست بول.",
    duplicate: "لقد أرسلت تقييمًا من قبل. شكرًا لك.",
    invalid: "اختر التقييم واكتب اسمك ورأيك من ٢ إلى ٦٠٠ حرف.",
    failed: "تعذّر إرسال تقييمك. حاول مرة أخرى.",
  },
};

export function ReviewDialog({ locale }: { locale: "en" | "ar" }) {
  const [state, action, isPending] = useActionState<CustomerReviewState, FormData>(sendCustomerReview, { status: "idle" });
  const t = copy[locale];
  const sent = state.status === "done" || (state.status === "error" && state.code === "duplicate");

  // Set here, not in the action: a cookie set there refreshes the page and closes this dialog before the thank-you shows.
  useEffect(() => {
    if (sent) document.cookie = `${REVIEWED_COOKIE}=1; path=/; max-age=31536000; samesite=lax`;
  }, [sent]);

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button variant="outline">{t.open}</Button>
      </Dialog.Trigger>
      <Dialog.Content dir={locale === "ar" ? "rtl" : "ltr"}>
        <Dialog.Header>
          <Dialog.Title>{t.title}</Dialog.Title>
          <Dialog.Description>{t.intro}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Body>
          {state.status === "done" ? (
            <div className="grid justify-items-start gap-5">
              <p role="status" className="font-semibold">{t.done}</p>
              <Dialog.Close asChild><Button variant="outline">{t.close}</Button></Dialog.Close>
            </div>
          ) : (
            <form
              // Not `action={action}`: React would clear the written review when sending fails.
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                startTransition(() => action(data));
              }}
              className="grid gap-5"
            >
              <StarRatingInput name="rating" label={t.rating} optionLabel={t.stars} />
              <Field label={t.name}>
                <Input name="name" required maxLength={60} autoComplete="given-name" />
              </Field>
              <Field label={t.text}>
                <Textarea name="text" required minLength={2} maxLength={600} rows={4} />
              </Field>
              {state.status === "error" && (
                <p role="alert" className="text-sm font-semibold text-danger-600">{t[state.code]}</p>
              )}
              <div className="flex flex-wrap gap-3">
                <Button type="submit" loading={isPending}>{t.send}</Button>
                <Dialog.Close asChild><Button variant="outline">{t.close}</Button></Dialog.Close>
              </div>
            </form>
          )}
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
}
