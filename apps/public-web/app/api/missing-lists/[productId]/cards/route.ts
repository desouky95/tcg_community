import { NextResponse } from "next/server";
import { cookies, draftMode } from "next/headers";
import { sdk } from "#lib/clients/medusa";
import { previewCookie } from "#lib/catalog/product-preview.server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  const { productId } = await params;
  const query = new URL(request.url).searchParams;
  // Only the httpOnly preview cookie, never the browser's query, may carry a preview token.
  query.delete("preview_token");
  const previewToken = (await draftMode()).isEnabled && (await cookies()).get(previewCookie)?.value;
  if (previewToken) query.set("preview_token", previewToken);
  try {
    const result = await sdk.client.fetch(
      `/store/missing-lists/${encodeURIComponent(productId)}/cards?${query.toString()}`,
      { method: "GET" },
    );
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { message: "Cards are temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
}
