import "server-only";
import { headers } from "next/headers";
import { API_URL } from "../clients/adonis.server";

export type CustomerAuth = Record<string, string>;

/**
 * Medusa customer token for the signed-in storefront user, or {} for guests.
 * shortcut: mints a token on every call; cache it per session if wishlist or review traffic grows.
 */
export async function customerAuth(): Promise<CustomerAuth> {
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
