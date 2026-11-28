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
export async function POST(request: NextRequest) {
  const cookie = request.headers.get("cookie") ?? "";
  const cartId = request.cookies.get("next_pull_cart")?.value;
  const action = request.nextUrl.searchParams.get("guest");
  const guest = action === "request" || action === "verify" ? action : null;
  let response: Response;
  try {
    const userId = await getStorefrontUserId(cookie);
    if (guest && (userId !== null || !cartId))
      return NextResponse.json(
        { error: "This cart is unavailable for guest checkout." },
        { status: 409 },
      );
    if (userId === null) {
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

    const path = guest ? `guest/${guest}` : "customer";
    const input: { email?: unknown; code?: unknown } | null = guest
      ? await request.json()
      : null;
    response = await fetch(`${API_URL.replace(/\/$/, "")}/auth/commerce/${path}`, {
      method: "POST",
      headers: {
        cookie,
        "content-type": "application/json",
        "x-xsrf-token": request.headers.get("x-xsrf-token") ?? "",
      },
      body: JSON.stringify({ email: input?.email, code: input?.code, cart_id: cartId }),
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
