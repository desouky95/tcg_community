import "server-only";
import { cookies, draftMode } from "next/headers";
import type { CardPage } from "../../components/missing-list/shared";
import { sdk } from "../clients/medusa";
import { previewCookie } from "./product-preview.server";

/** One page of a missing list's cards, with live prices and stock. */
export async function fetchMissingListCards(productId: string, query: URLSearchParams) {
  // Only the httpOnly preview cookie, never the browser's query, may carry a preview token.
  query.delete("preview_token");
  const previewToken = (await draftMode()).isEnabled && (await cookies()).get(previewCookie)?.value;
  if (previewToken) query.set("preview_token", previewToken);
  return sdk.client.fetch<CardPage>(`/store/missing-lists/${encodeURIComponent(productId)}/cards?${query}`, { method: "GET" });
}
