import { NextRequest, NextResponse } from "next/server";
import {
  API_URL,
  getStorefrontUserId,
} from "../../../../src/lib/clients/adonis.server";
import { retrieveCartWithCustomer } from "../../../../src/lib/commerce/cart-customer.server";

function proxyResponse(upstream: Response) {
  if (upstream.status >= 300 && upstream.status < 400)
    return NextResponse.json({ error: "Commerce is temporarily unavailable." }, { status: 502 });

  const headers = new Headers({ "cache-control": "no-store" });
  for (const name of ["content-type", "retry-after"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) headers.append("set-cookie", cookie);
  return new NextResponse(upstream.body, { status: upstream.status, headers });
}

export async function GET(request: NextRequest) {
  try {
    const upstream = await fetch(`${API_URL.replace(/\/$/, "")}/auth/csrf`, {
      headers: { cookie: request.headers.get("cookie") ?? "" },
      cache: "no-store",
      redirect: "manual",
    });
    return proxyResponse(upstream);
  } catch {
    return NextResponse.json({ error: "Commerce is temporarily unavailable." }, { status: 503 });
  }
}

/** Server-only proxy: browser code never receives the Medusa service credential. */
// fallow-ignore-next-line complexity -- checkout friction flow (docs/tasks/002-checkout-friction.md); split later.
export async function POST(request: NextRequest) {
  const cookie = request.headers.get("cookie") ?? "";
  const cartId = request.cookies.get("next_pull_cart")?.value;
  const action = request.nextUrl.searchParams.get("guest");
  const guest = action === "contact" || action === "account" ? action : null;
  let response: Response;
  try {
    const userId = await getStorefrontUserId(cookie);
    // The account step runs after the order, when the cart cookie is already gone.
    if (guest && (userId !== null || (guest === "contact" && !cartId)))
      return NextResponse.json(
        {
          error: guest === "contact"
            ? "This cart is unavailable for guest checkout."
            : "You are already signed in.",
        },
        { status: 409 },
      );
    if (userId === null && guest !== "account") {
      if (cartId) {
        const { customer } = await retrieveCartWithCustomer(
          cartId,
          "id,*customer",
        );
        if (customer && customer.has_account !== false)
          return NextResponse.json(
            { error: "Sign back in to continue checkout with this cart." },
            { status: 409 },
          );
      }
      if (!guest) return NextResponse.json({ data: { authenticated: false } });
    }
    if (userId !== null && !guest && cartId) {
      const { customer } = await retrieveCartWithCustomer(cartId, "id,*customer");
      // Another account's cart left in this browser (its session expired, no sign-out): drop it so this shopper isn't stuck.
      if (customer && customer.has_account !== false &&
          customer.metadata?.next_pull_user_id !== String(userId)) {
        const foreign = NextResponse.json(
          { error: "This cart belonged to another account, so it was cleared. Add your items again to check out.", cleared: true },
          { status: 409 },
        );
        foreign.cookies.delete("next_pull_cart");
        return foreign;
      }
    }

    const path = guest ? `guest/${guest}` : "customer";
    const input: Record<string, unknown> = guest ? await request.json() : {};
    const body =
      guest === "account"
        ? { password: input.password, passwordConfirmation: input.passwordConfirmation }
        : {
            email: input.email,
            cart_id: cartId,
            create_account: input.create_account === true,
            phone: input.phone,
          };
    response = await fetch(`${API_URL.replace(/\/$/, "")}/auth/commerce/${path}`, {
      method: "POST",
      headers: {
        cookie,
        "content-type": "application/json",
        "x-xsrf-token": request.headers.get("x-xsrf-token") ?? "",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return NextResponse.json(
      { data: { linked: false, available: false } },
      { status: 503 },
    );
  }
  return proxyResponse(response);
}
