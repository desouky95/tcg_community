import type { Metadata } from "next";
import { Surface } from "@tcg/ui-web/components/primitives/surface";
import { connection } from "next/server";
import { Suspense } from "react";
import { ReviewDialog } from "../../../src/components/customer-reviews/review-dialog";
import { AccountHub } from "./account-hub";

export const metadata: Metadata = {
  title: "Your account | Next Pull",
  robots: { index: false, follow: false },
};

/** The page is prerendered, so the token is read per request: image builds do not have it. */
async function StoreReview() {
  await connection();
  if (!process.env.PUBLIC_WEB_STRAPI_REVIEWS_TOKEN) return null;
  return (
    <Surface className="mt-6 grid justify-items-start gap-4 rounded-xl p-5 sm:p-7">
      <div>
        <h3 className="font-display text-lg font-semibold">Review Next Pull</h3>
        <p className="mt-1 text-sm text-wax-muted">
          Tell other collectors what you think of us. To review a purchase, open it from Orders.
        </p>
      </div>
      <ReviewDialog />
    </Surface>
  );
}

export default function AccountPage() {
  return (
    <AccountHub
      storeReview={
        <Suspense fallback={null}>
          <StoreReview />
        </Suspense>
      }
    />
  );
}
