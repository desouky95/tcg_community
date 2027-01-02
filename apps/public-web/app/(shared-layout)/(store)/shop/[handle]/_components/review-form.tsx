"use client";

import { Button, Field, Input, Textarea } from "@tcg/ui-web/components/primitives";
import { StarRatingInput } from "@tcg/ui-web/components/patterns/star-rating";
import { startTransition, useActionState } from "react";
import { postProductReview, type ReviewFormState } from "#lib/catalog/review-actions";

const errors = {
  signin: "Your session ended. Sign in again to post your review.",
  not_purchased: "You can only review products you have bought.",
  duplicate: "You have already reviewed this product.",
  invalid: "Choose a rating and write between 2 and 2,000 characters.",
  failed: "We couldn’t send your review. Please try again.",
};

export function ReviewForm({ productId }: { productId: string }) {
  const [state, action, isPending] = useActionState<ReviewFormState, FormData>(postProductReview, { status: "idle" });

  if (state.status === "pending")
    return <p role="status" className="font-semibold">Thanks. Your review will appear once it has been approved.</p>;

  return (
    <form
      // Not `action={action}`: React would clear the written review when sending fails.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid gap-5"
    >
      <h3 className="font-display text-lg font-semibold">Write a review</h3>
      <input type="hidden" name="productId" value={productId} />
      <StarRatingInput name="rating" label="Your rating" />
      <Field label="Title (optional)">
        <Input name="title" maxLength={120} />
      </Field>
      <Field label="Your review" hint="Reviews appear after approval, with your first name.">
        <Textarea name="content" required minLength={2} maxLength={2000} rows={4} />
      </Field>
      {state.status === "error" && (
        <p role="alert" className="text-sm font-semibold text-danger-600">{errors[state.code]}</p>
      )}
      <Button type="submit" loading={isPending} className="justify-self-start">Send review</Button>
    </form>
  );
}
