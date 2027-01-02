"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { Field } from "@tcg/ui-web/components/primitives/field";
import { Input } from "@tcg/ui-web/components/primitives/input";
import { api } from "../../../src/lib/clients/adonis";

function errorMessage(error: unknown) {
  const status = (error as { response?: { status?: number } }).response?.status;
  if (status === 404 || status === 422)
    return "We couldn’t find an order with these details. Check them and try again.";
  if (status === 429)
    return "Too many tries. Please try again later, or use the link in your order email.";
  return "Order tracking is unavailable right now. Please try again shortly.";
}

export function TrackOrderForm() {
  const router = useRouter();
  const lookup = useMutation({
    mutationFn: async (values: { order_number: string; contact: string }) =>
      (
        await api.http.post<{ data: { order_id: string; token: string } }>(
          "/auth/commerce/track",
          values,
        )
      ).data.data,
    onSuccess: ({ order_id, token }) =>
      router.push(`/account/orders/${encodeURIComponent(order_id)}?t=${token}`),
  });

  return (
    <form
      className="mt-8 grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        lookup.mutate({
          order_number: String(form.get("order_number")),
          contact: String(form.get("contact")),
        });
      }}
    >
      <Field
        label="Order number"
        hint="You’ll find it in your order confirmation email."
      >
        <Input
          name="order_number"
          required
          maxLength={64}
          inputMode="numeric"
          autoComplete="off"
          placeholder="1024"
        />
      </Field>
      <Field label="Email or mobile number">
        <Input
          name="contact"
          required
          maxLength={254}
          autoComplete="email"
          placeholder="you@example.com or 01xxxxxxxxx"
        />
      </Field>
      {lookup.isError && (
        <p role="alert" className="text-sm text-danger-600">
          {errorMessage(lookup.error)}
        </p>
      )}
      <Button type="submit" disabled={lookup.isPending || lookup.isSuccess}>
        {lookup.isPending ? "Finding your order…" : "Track order"}
      </Button>
    </form>
  );
}
