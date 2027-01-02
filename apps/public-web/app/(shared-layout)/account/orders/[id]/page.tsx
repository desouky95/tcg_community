import type { Metadata } from "next";
import { OrderDetails } from "./order-details";

export const metadata: Metadata = {
  title: "Order details | Next Pull",
  robots: { index: false, follow: false },
  // Guest links carry a tracking token in the URL.
  referrer: "no-referrer",
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const { id } = await params;
  const { t } = await searchParams;
  return (
    <OrderDetails
      orderId={id}
      token={typeof t === "string" ? t : undefined}
      reviewsOpen={Boolean(process.env.PUBLIC_WEB_STRAPI_REVIEWS_TOKEN)}
    />
  );
}
