import { NextResponse } from "next/server";
import { fetchMissingListCards } from "#lib/catalog/missing-list-cards.server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  const { productId } = await params;
  try {
    return NextResponse.json(await fetchMissingListCards(productId, new URL(request.url).searchParams));
  } catch {
    return NextResponse.json(
      { message: "Cards are temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
}
