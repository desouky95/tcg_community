"use client";

import { StarRatingInput } from "@tcg/ui-web/components/patterns/star-rating";
import { Button, Field, Input, Textarea } from "@tcg/ui-web/components/primitives";
import { Dialog } from "@tcg/ui-web/components/radix/dialog";
import { startTransition, useActionState, useEffect, useState } from "react";
import { sendCustomerReview, type CustomerReviewState } from "../../lib/cms/customer-review-actions";

// English only, like the order and account pages around it.
const t = {
  open: "Write a review",
  title: "Review Next Pull",
  intro: "What do you think of us? Your review can appear on our homepage once we approve it.",
  orderTitle: "Review your order",
  orderIntro: "How did it go? Your review can appear on our homepage, marked as a verified buyer, once we approve it.",
  rating: "Your rating",
  name: "Name shown with your review",
  text: "Your review",
  photo: "Photo (optional)",
  send: "Send review",
  close: "Close",
  done: "Thanks. Your review will appear once we approve it.",
  sentBefore: "You sent your review. Thank you.",
  signin: "Your session ended. Sign in again to send your review.",
  not_allowed: "You can’t send this review.",
  duplicate: "You have already sent this review. Thank you.",
  invalid: "Choose a rating, add your name and write between 2 and 600 characters.",
  image: "We couldn’t read this photo. Choose another, or send your review without one.",
  failed: "We couldn’t send your review. Please try again.",
};

/** A JPEG small enough for a server action (1 MB). Redrawing also drops the photo's location data. */
async function shrinkPhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Empty photo"))), "image/jpeg", 0.8),
  );
}

async function sendReview(previous: CustomerReviewState, form: FormData): Promise<CustomerReviewState> {
  const photo = form.get("image");
  form.delete("image");
  if (photo instanceof File && photo.size) {
    try {
      form.set("image", await shrinkPhoto(photo), "review.jpg");
    } catch {
      return { status: "error", code: "image" };
    }
  }
  return sendCustomerReview(previous, form).catch(() => ({ status: "error", code: "failed" }) as const);
}

/** Reviews an order, or Next Pull itself without one. Render after client data loads: it reads localStorage. */
export function ReviewDialog({ order }: { order?: { id: string; token?: string } }) {
  const [state, action, isPending] = useActionState<CustomerReviewState, FormData>(sendReview, { status: "idle" });
  // Strapi refuses a second review; this only saves the customer from writing one.
  const storageKey = `next_pull_reviewed:${order?.id ?? "store"}`;
  const [sentBefore] = useState(() => localStorage.getItem(storageKey) === "1");
  // Closing the dialog removes the form, so what was written is kept here. Browsers do not allow refilling the photo.
  const [draft, setDraft] = useState({ rating: 0, name: "", text: "" });
  const sent = state.status === "done" || (state.status === "error" && state.code === "duplicate");

  useEffect(() => {
    if (sent) localStorage.setItem(storageKey, "1");
  }, [sent, storageKey]);

  if (sentBefore) return <p className="text-sm text-wax-muted">{t.sentBefore}</p>;
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button variant="outline">{t.open}</Button>
      </Dialog.Trigger>
      <Dialog.Content lang="en" dir="ltr">
        <Dialog.Header>
          <Dialog.Title>{order ? t.orderTitle : t.title}</Dialog.Title>
          <Dialog.Description>{order ? t.orderIntro : t.intro}</Dialog.Description>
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
                if (order) data.set("orderId", order.id);
                if (order?.token) data.set("token", order.token);
                startTransition(() => action(data));
              }}
              onChange={(event) => {
                const data = new FormData(event.currentTarget);
                setDraft({ rating: Number(data.get("rating")), name: String(data.get("name")), text: String(data.get("text")) });
              }}
              className="grid gap-5"
            >
              <StarRatingInput name="rating" label={t.rating} defaultValue={draft.rating} />
              <Field label={t.name}>
                <Input name="name" defaultValue={draft.name} required maxLength={60} autoComplete="given-name" />
              </Field>
              <Field label={t.text}>
                <Textarea name="text" defaultValue={draft.text} required minLength={2} maxLength={600} rows={4} />
              </Field>
              <Field label={t.photo}>
                <Input name="image" type="file" accept="image/*" className="py-2.5" />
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
