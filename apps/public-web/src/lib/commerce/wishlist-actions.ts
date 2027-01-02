"use server";
import { cookies, headers } from "next/headers";
import { getCachedStoreCurrency } from "../catalog/product-detail.server";
import { API_URL } from "../clients/adonis.server";
import { sdk } from "../clients/medusa";

const WISHLIST_COOKIE = "next_pull_wishlist";
// shortcut: reads the first 100 saved items only; paginate when lists grow past that.
const ITEM_LIMIT = 100;

export type WishlistItem = {
  id: string;
  product_variant_id: string;
  product_variant: {
    id: string;
    title?: string | null;
    manage_inventory?: boolean | null;
    allow_backorder?: boolean | null;
    /** Sellable quantity in the list's sales channel; set by `include_inventory_count`. */
    availability?: number | null;
    product?: {
      id: string;
      title?: string | null;
      thumbnail?: string | null;
      type?: { value?: string | null } | null;
    } | null;
    calculated_price?: { calculated_amount?: number | null; currency_code?: string | null } | null;
  };
};
type Wishlist = { id: string; items: WishlistItem[] };
export type WishlistState =
  | { kind: "ready"; items: WishlistItem[] }
  | { kind: "unavailable" };
type Auth = Record<string, string>;

const status = (error: unknown) =>
  typeof error === "object" && error !== null && "status" in error ? error.status : undefined;
const gone = (error: unknown) => status(error) === 404 || status(error) === 401;

/**
 * Medusa customer token for the signed-in storefront user, or {} for guests.
 * shortcut: mints a token on every call; cache it per session if wishlist traffic grows.
 */
async function customerAuth(): Promise<Auth> {
  const response = await fetch(`${API_URL.replace(/\/$/, "")}/account/commerce/token`, {
    headers: { cookie: (await headers()).get("cookie") ?? "" },
    cache: "no-store",
    redirect: "manual",
  });
  if (response.status === 401) return {};
  if (!response.ok) throw new Error("Customer token unavailable");
  const { token } = (await response.json()) as { token?: unknown };
  if (typeof token !== "string" || !token) throw new Error("Invalid customer token");
  return { authorization: `Bearer ${token}` };
}

async function retrieve(id: string, auth: Auth) {
  let store: Awaited<ReturnType<typeof getCachedStoreCurrency>>;
  try {
    store = await getCachedStoreCurrency();
  } catch {
    /* Saved items still list without regional prices. */
  }
  return sdk.client.fetch<Wishlist>(`/store/wishlists/${encodeURIComponent(id)}`, {
    headers: auth,
    query: {
      items_limit: ITEM_LIMIT,
      items_fields: [
        "product_variant_id",
        "product_variant.manage_inventory",
        "product_variant.allow_backorder",
        "product_variant.product.title",
        "product_variant.product.type.value",
      ],
      include_inventory_count: true,
      // Medusa pricing needs currency_code; the plugin forwards region_id alone, which fails with 400.
      ...(store && {
        include_calculated_price: true,
        region_id: store.regionId,
        currency_code: store.currencyCode,
      }),
    },
  });
}

async function createWishlist(auth: Auth) {
  const { sales_channel_id } = await sdk.client.fetch<{ sales_channel_id: string | null }>(
    "/store/sales-channel",
  );
  if (!sales_channel_id) throw new Error("No sales channel for this storefront");
  const { id } = await sdk.client.fetch<Wishlist>("/store/wishlists", {
    method: "POST",
    headers: auth,
    body: { name: "Wishlist", sales_channel_id },
  });
  return id;
}

/**
 * Signed-in shoppers use their account list; a guest list saved in this browser is moved
 * onto it first (the plugin merges it when multiple wishlists are off). Guests use the cookie list.
 */
async function resolveWishlistId(auth: Auth, create: boolean) {
  const jar = await cookies();
  const guestId = jar.get(WISHLIST_COOKIE)?.value;
  if (!auth.authorization) {
    if (guestId || !create) return guestId;
    const id = await createWishlist(auth);
    jar.set(WISHLIST_COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return id;
  }
  if (guestId) {
    try {
      const { id } = await sdk.client.fetch<{ id: string }>(
        `/store/wishlists/${encodeURIComponent(guestId)}/transfer`,
        { method: "POST", headers: auth },
      );
      jar.delete(WISHLIST_COOKIE);
      return id;
    } catch (error) {
      // A missing or someone else's guest list is dropped; any other failure retries next time.
      if (!gone(error)) throw error;
      jar.delete(WISHLIST_COOKIE);
    }
  }
  const { data } = await sdk.client.fetch<{ data: { id: string }[] }>("/store/wishlists", {
    headers: auth,
    query: { limit: 1, order: "created_at" },
  });
  return data[0]?.id ?? (create ? createWishlist(auth) : undefined);
}

export async function readWishlist(): Promise<WishlistState> {
  try {
    const auth = await customerAuth();
    const id = await resolveWishlistId(auth, false);
    if (!id) return { kind: "ready", items: [] };
    return { kind: "ready", items: (await retrieve(id, auth)).items };
  } catch (error) {
    // A deleted guest list behaves like an empty one; the next save starts a new list.
    return gone(error) ? { kind: "ready", items: [] } : { kind: "unavailable" };
  }
}

/** Saves the variant, or removes it when already saved. Returns the fresh list. */
export async function toggleWishlistItem(variantId: string): Promise<WishlistState> {
  if (!variantId) return { kind: "unavailable" };
  try {
    const auth = await customerAuth();
    let id = (await resolveWishlistId(auth, true))!;
    let items = await retrieve(id, auth).then(
      (wishlist) => wishlist.items,
      async (error) => {
        if (auth.authorization || !gone(error)) throw error;
        (await cookies()).delete(WISHLIST_COOKIE);
        id = (await resolveWishlistId(auth, true))!;
        return [] as WishlistItem[];
      },
    );
    const saved = items.find((item) => item.product_variant_id === variantId);
    if (saved)
      await sdk.client.fetch(
        `/store/wishlists/${encodeURIComponent(id)}/items/${encodeURIComponent(saved.id)}`,
        { method: "DELETE", headers: auth },
      );
    else
      await sdk.client.fetch(`/store/wishlists/${encodeURIComponent(id)}/add-item`, {
        method: "POST",
        headers: auth,
        body: { product_variant_id: variantId },
      });
    items = (await retrieve(id, auth)).items;
    return { kind: "ready", items };
  } catch {
    return { kind: "unavailable" };
  }
}
