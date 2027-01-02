"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, MapPin, Package, Truck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { StatusBadge } from "@tcg/ui-web/components/primitives/status-badge";
import { Surface } from "@tcg/ui-web/components/primitives/surface";
import { ReviewDialog } from "../../../../../src/components/customer-reviews/review-dialog";
import { api } from "../../../../../src/lib/clients/adonis";
import { authQuery } from "../../../../../src/lib/auth/auth-destination";
import {
  formatPaymentStatus,
  formatMoney,
  formatStatus,
  orderItemTitle,
  type Order,
} from "../../order-utils";

function ErrorState({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="border-t border-wax-line py-10">
      <p>We couldn’t load this order. Please try again.</p>
      <Button variant="outline" className="mt-4" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

function OrderBreadcrumb({ order }: { order?: Order }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-wax-muted">
      <Link href="/account" className="hover:text-wax-ink hover:underline">
        Account
      </Link>
      <span aria-hidden="true" className="mx-2">
        /
      </span>
      <Link
        href="/account?tab=orders"
        className="hover:text-wax-ink hover:underline"
      >
        Orders
      </Link>
      {order && (
        <>
          <span aria-hidden="true" className="mx-2">
            /
          </span>
          <span className="text-wax-ink">
            Your order #{String(order.customer_order_number).padStart(2, "0")}
          </span>
        </>
      )}
    </nav>
  );
}

function OrderItems({ order }: { order: Order }) {
  return order.items?.length ? (
    <ul className="divide-y divide-wax-line border-y border-wax-line">
      {order.items.map((item) => (
        <li key={item.id} className="flex gap-4 py-5">
          {item.thumbnail ? (
            <img
              src={item.thumbnail}
              alt=""
              className="size-20 shrink-0 rounded-lg border border-wax-line bg-card object-contain p-1"
            />
          ) : (
            <span className="grid size-20 shrink-0 place-items-center rounded-lg border border-wax-line bg-card text-wax-muted">
              <Package aria-hidden="true" className="size-7" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold leading-snug">
              {orderItemTitle(item)}
            </h3>
            {item.product_title &&
              item.product_title !== orderItemTitle(item) && (
                <p className="mt-1 text-sm text-wax-muted">
                  {item.product_title}
                </p>
              )}
            <p className="mt-2 text-sm text-wax-muted">
              Qty {item.quantity} ·{" "}
              {formatMoney(item.unit_price, order.currency_code)} each
            </p>
          </div>
          <p className="shrink-0 self-center text-right font-semibold tabular-nums">
            {formatMoney(item.total, order.currency_code)}
          </p>
        </li>
      ))}
    </ul>
  ) : (
    <p className="border-y border-wax-line py-6 text-wax-muted">
      Item details aren’t available for this order.
    </p>
  );
}

function OrderTotals({ order }: { order: Order }) {
  return (
    <dl className="ms-auto mt-5 max-w-sm space-y-2 text-sm">
      <div className="flex justify-between gap-4">
        <dt>Subtotal</dt>
        <dd className="tabular-nums">
          {formatMoney(order.subtotal, order.currency_code)}
        </dd>
      </div>
      {order.discount_total ? (
        <div className="flex justify-between gap-4">
          <dt>Discount</dt>
          <dd className="tabular-nums">
            −{formatMoney(order.discount_total, order.currency_code)}
          </dd>
        </div>
      ) : null}
      {order.tax_total ? (
        <div className="flex justify-between gap-4">
          <dt>Tax</dt>
          <dd className="tabular-nums">
            {formatMoney(order.tax_total, order.currency_code)}
          </dd>
        </div>
      ) : null}
      <div className="flex justify-between gap-4">
        <dt>Shipping</dt>
        <dd className="tabular-nums">
          {formatMoney(order.shipping_total, order.currency_code)}
        </dd>
      </div>
      {!!order.shipping_methods?.length && (
        <div className="flex items-start gap-2 text-wax-muted">
          <Truck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            {order.shipping_methods.map((method) => method.name).join(", ")}
          </p>
        </div>
      )}
      <div className="flex justify-between gap-4 border-t border-wax-line pt-3 font-display text-lg font-semibold">
        <dt>Total</dt>
        <dd className="tabular-nums">
          {formatMoney(order.total, order.currency_code)}
        </dd>
      </div>
    </dl>
  );
}

function ShippingAddress({ address }: { address: Order["shipping_address"] }) {
  return address ? (
    <address className="not-italic leading-6">
      <p className="flex items-start gap-2 font-semibold">
        <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0" />
        {/* Tracked orders carry no name, only the governorate. */}
        <span>
          {[address.first_name, address.last_name].filter(Boolean).join(" ") ||
            "Delivery area"}
        </span>
      </p>
      <p className="ps-6">
        {[
          address.address_1,
          address.address_2,
          address.city,
          address.province,
          address.postal_code,
          address.country_code?.toUpperCase(),
        ]
          .filter(Boolean)
          .join(", ")}
      </p>
      {address.phone && (
        <p className="ps-6 text-sm text-wax-muted">{address.phone}</p>
      )}
    </address>
  ) : (
    <p className="text-sm text-wax-muted">No shipping address recorded.</p>
  );
}

function OrderContent({ order, review }: { order: Order; review: ReactNode }) {
  return (
    <>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-wax-line pb-6">
        <div>
          <p className="inline-flex rounded-md bg-signature-lime-500 px-3 py-1.5 font-display text-lg font-semibold tabular-nums">
            Your order #{String(order.customer_order_number).padStart(2, "0")}
          </p>
          <p className="mt-3 text-sm text-wax-muted">
            Placed {new Date(order.created_at).toLocaleDateString()}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone="warning" className="normal-case tracking-normal">
            Fulfillment: {formatStatus(order.fulfillment_status)}
          </StatusBadge>
          <StatusBadge className="normal-case tracking-normal">
            Payment: {formatPaymentStatus(order.payment_status)}
          </StatusBadge>
        </div>
      </div>

      <div className="mt-7 grid gap-6 md:grid-cols-[minmax(0,1.7fr)_minmax(17rem,0.8fr)]">
        <section aria-labelledby="order-items-heading">
          <h2
            id="order-items-heading"
            className="mb-4 font-display text-xl font-semibold"
          >
            Items ({order.items?.length ?? 0})
          </h2>
          <OrderItems order={order} />

          <OrderTotals order={order} />
        </section>

        <aside className="space-y-6">
          <section aria-labelledby="payment-heading">
            <h2
              id="payment-heading"
              className="mb-3 font-display text-xl font-semibold"
            >
              Payment
            </h2>
            <Surface className="rounded-xl p-5">
              <p className="font-semibold">
                {formatPaymentStatus(order.payment_status)}
              </p>
              <p className="mt-2 text-sm text-wax-muted">
                Order total: {formatMoney(order.total, order.currency_code)}
              </p>
            </Surface>
          </section>

          <section aria-labelledby="shipping-heading">
            <h2
              id="shipping-heading"
              className="mb-3 font-display text-xl font-semibold"
            >
              Shipping address
            </h2>
            <Surface className="rounded-xl p-5">
              <ShippingAddress address={order.shipping_address} />
            </Surface>
          </section>

          {review && order.status !== "canceled" && (
            <section aria-labelledby="review-heading">
              <h2
                id="review-heading"
                className="mb-3 font-display text-xl font-semibold"
              >
                Your review
              </h2>
              <Surface className="grid justify-items-start gap-4 rounded-xl p-5">
                <p className="text-sm text-wax-muted">
                  Tell other collectors how this order went.
                </p>
                {review}
              </Surface>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

/** Signed-in customers read their own order; guests from /track pass a signed token instead. */
export function OrderDetails({
  orderId,
  token,
  reviewsOpen,
}: {
  orderId: string;
  token?: string;
  reviewsOpen: boolean;
}) {
  const id = encodeURIComponent(orderId);
  const order = useQuery({
    queryKey: ["account-order", orderId, token],
    queryFn: async () =>
      (
        await api.http.get<{ order: Order }>(
          token
            ? `/auth/commerce/track/${id}?t=${encodeURIComponent(token)}`
            : `/account/commerce/orders/${id}`,
        )
      ).data.order,
    retry: false,
    staleTime: 0,
    refetchOnMount: "always",
  });
  const errorStatus = (order.error as { response?: { status?: number } } | null)
    ?.response?.status;

  return (
    <div className="mx-auto w-full max-w-6xl px-gutter py-10 sm:py-14">
      <div className="min-w-0">
        {!token && <OrderBreadcrumb order={order.data} />}

        <Link
          href={token ? "/track" : "/account?tab=orders"}
          className="focus-ring inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-wax-navy hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {token ? "Track another order" : "Back to orders"}
        </Link>

        <h1 className="mt-5 font-display text-3xl font-semibold sm:text-4xl">
          Order details
        </h1>

        {order.isPending ? (
          <BrandLoader
            className="mt-8 border-t border-wax-line py-10"
            label="Loading order…"
          />
        ) : token && errorStatus === 404 ? (
          <div role="alert" className="mt-8 border-t border-wax-line py-10">
            <p>This tracking link is invalid. Look up your order again.</p>
            <Button asChild className="mt-4">
              <Link href="/track">Track your order</Link>
            </Button>
          </div>
        ) : !token && (errorStatus === 401 || errorStatus === 403) ? (
          <div className="mt-8 border-t border-wax-line py-10">
            <p>Sign in to view your order.</p>
            <Button asChild className="mt-4">
              <a
                href={`/login?${authQuery("public", `/account/orders/${encodeURIComponent(orderId)}`)}`}
              >
                Sign in
              </a>
            </Button>
          </div>
        ) : order.isError || !order.data ? (
          <div className="mt-8">
            <ErrorState retry={() => void order.refetch()} />
          </div>
        ) : (
          <OrderContent
            order={order.data}
            review={reviewsOpen && <ReviewDialog order={{ id: orderId, token }} />}
          />
        )}
      </div>
    </div>
  );
}
