"use client";

import { useState } from "react";
import type { HttpTypes } from "@medusajs/types";
import {
  applyPromoCode,
  removePromoCode,
  selectPayment,
} from "../../../src/lib/commerce/checkout-actions";

type Message = { text: string; error?: boolean };
type PromoResult = Extract<Awaited<ReturnType<typeof applyPromoCode>>, { kind: "ready" }>;

/** The single shopper-entered code on the cart; automatic promotions are not shown. */
export function enteredPromoCode(cart?: HttpTypes.StoreCart) {
  return cart?.promotions?.find((promotion) => promotion.code && !promotion.is_automatic)?.code ?? undefined;
}

export function usePromoCode(
  setCart: (cart: HttpTypes.StoreCart) => void,
  providerId: string | undefined,
  // Gets the payment methods left after the change; returns false when the chosen one is gone.
  onPayment: (payment: NonNullable<PromoResult["payment"]>) => boolean,
) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>();

  async function run(action: () => ReturnType<typeof applyPromoCode>, done: string) {
    setBusy(true);
    setMessage(undefined);
    try {
      const result = await action();
      if (result.kind === "error") return setMessage({ text: result.message, error: true });
      setCart(result.cart);
      if (result.payment && !onPayment(result.payment))
        return setMessage({ text: `${done} This code limits payment methods. Choose your payment method again.` });
      // A total change resets the payment collection, so the chosen payment method is prepared again.
      if (providerId) {
        const payment = await selectPayment(providerId);
        if (payment.kind === "ready") setCart(payment.cart);
        else return setMessage({ text: "Your total changed. Choose your payment method again.", error: true });
      }
      setMessage({ text: done });
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    message,
    apply: (code: string) => run(() => applyPromoCode(code), "Promo code applied."),
    remove: () => run(removePromoCode, "Promo code removed."),
  };
}
