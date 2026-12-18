import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { fetchPreviewProduct, previewCookie } from "#lib/catalog/product-preview.server";

// `?token=` from the Medusa admin "Preview on storefront" button starts a preview; no token ends it.
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const draft = await draftMode();
  const jar = await cookies();
  if (!token) {
    draft.disable();
    jar.delete(previewCookie);
    redirect("/shop");
  }

  const preview = await fetchPreviewProduct(token);
  if (!preview?.product.handle) {
    return new Response("This preview link is invalid or has expired. Open a new one from the admin.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  draft.enable();
  // The backend re-checks the token on every page render, so it stops working once it expires.
  jar.set(previewCookie, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 15 * 60 });
  redirect(`/shop/${encodeURIComponent(preview.product.handle)}`);
}
