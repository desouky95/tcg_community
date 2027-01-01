import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, MedusaError, Modules, QueryContext } from "@medusajs/framework/utils";

import type { BroadcastContent } from "../api/admin/broadcasts/validators";

/** Set on customers by the storefront's email preference, or by an admin for guests. */
export const MARKETING_FLAG = "marketing_email";

export type BroadcastRecipient = { email: string; first_name?: string; last_name?: string };

type Customer = { email: string | null; first_name: string | null; last_name: string | null; metadata?: Record<string, unknown> | null };

const marketingChoice = ({ metadata }: Customer) => metadata?.[MARKETING_FLAG];
const emailKey = ({ email }: Customer) => (email ?? "").toLowerCase();

/** Opted-in customers among `ids`, one per email. An opt-out on any customer record with that email wins. */
export async function broadcastRecipients(container: MedusaContainer, ids: string[]): Promise<BroadcastRecipient[]> {
  if (!ids.length) return [];
  const service = container.resolve(Modules.CUSTOMER);
  const selected = ((await service.listCustomers({ id: ids }, { take: ids.length })) as Customer[])
    .filter((customer) => customer.email && marketingChoice(customer) === true);
  if (!selected.length) return [];
  const sameEmail = (await service.listCustomers({ email: selected.map(({ email }) => email!) }, { take: null as any })) as Customer[];
  const optedOut = new Set(sameEmail.filter((customer) => marketingChoice(customer) === false).map(emailKey));
  const recipients = new Map(selected.map((customer) => [emailKey(customer), {
    email: emailKey(customer), first_name: customer.first_name ?? undefined, last_name: customer.last_name ?? undefined,
  }]));
  return [...recipients.values()].filter(({ email }) => !optedOut.has(email));
}

const hasEnded = (endsAt?: string | Date | null) => Boolean(endsAt) && new Date(endsAt!) <= new Date();

async function assertPromotionUsable(container: MedusaContainer, code: string) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "promotion",
    fields: ["code", "campaign.ends_at"],
    filters: { code, status: "active", is_automatic: false } as any,
  });
  if (!data.some(({ campaign }) => !hasEnded(campaign?.ends_at))) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `Promo code ${code} is not active. Choose another code.`);
  }
}

// Outlook shows neither WebP nor AVIF, so prefer an image every client can open.
const emailImage = (urls: (string | null | undefined)[]) =>
  urls.find((url) => url && /\.(jpe?g|png|gif)(\?|$)/i.test(url)) ?? urls.find(Boolean) ?? undefined;

type PriceRegion = { id: string; currency_code: string };
type EmailProduct = {
  id: string; title: string; handle: string; thumbnail?: string | null; images?: { url: string }[];
  variants?: { calculated_price?: { calculated_amount?: number | null } | null }[];
};

async function priceRegion(container: MedusaContainer): Promise<PriceRegion | undefined> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: [store] } = await query.graph({ entity: "store", fields: ["default_region_id"] });
  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "currency_code"] });
  return regions.find(({ id }) => id === store?.default_region_id) ?? regions[0];
}

const withPrices = ({ id, currency_code }: PriceRegion) => ({
  fields: ["variants.calculated_price.*"],
  context: { variants: { calculated_price: QueryContext({ region_id: id, currency_code }) } },
});

async function publishedProducts(container: MedusaContainer, ids: string[], region?: PriceRegion) {
  const prices = region ? withPrices(region) : { fields: [], context: undefined };
  const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "product",
    fields: ["id", "title", "handle", "thumbnail", "images.url", ...prices.fields],
    filters: { id: ids, status: "published" } as any,
    context: prices.context,
  });
  const found = new Map((data as unknown as EmailProduct[]).map((product) => [product.id, product]));
  if (ids.some((id) => !found.has(id))) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "A selected product is no longer published. Choose the products again.");
  }
  return ids.map((id) => found.get(id)!);
}

/** The cheapest variant's price, or nothing when the product has none in this region. */
function lowestPrice({ variants = [] }: EmailProduct, locale: string, region?: PriceRegion) {
  const amounts = variants
    .map((variant) => variant.calculated_price?.calculated_amount)
    .filter((amount): amount is number => typeof amount === "number");
  if (!region || !amounts.length) return undefined;
  return new Intl.NumberFormat(`${locale}-EG`, { style: "currency", currency: region.currency_code }).format(Math.min(...amounts));
}

async function broadcastProducts(container: MedusaContainer, ids: string[], locale: "en" | "ar", storefrontUrl: string) {
  if (!ids.length) return [];
  const region = await priceRegion(container);
  return (await publishedProducts(container, ids, region)).map((product) => ({
    name: product.title,
    url: new URL(`/shop/${encodeURIComponent(product.handle)}`, storefrontUrl).href,
    imageUrl: emailImage([product.thumbnail, ...(product.images ?? []).map(({ url }) => url)]),
    price: lowestPrice(product, locale, region),
  }));
}

const paragraphs = (message = "") => message.split(/\n+/).map((line) => line.trim()).filter(Boolean);

/** Renders the email from live promotion and product data. Throws when either can no longer be used. */
export async function renderBroadcastContent(container: MedusaContainer, content: BroadcastContent, options: { test?: boolean } = {}) {
  const { defaultStorefrontUrl, renderBroadcast } = await import("@tcg/emails");
  const storefrontUrl = process.env.BACKEND_STOREFRONT_URL || defaultStorefrontUrl;
  const { product_ids = [], message, ...rest } = content;
  if (content.promo) await assertPromotionUsable(container, content.promo.code);
  return renderBroadcast({
    ...rest,
    storefrontUrl,
    message: paragraphs(message),
    products: await broadcastProducts(container, product_ids, content.locale, storefrontUrl),
    ...(options.test ? { unsubscribeUrl: storefrontUrl } : {}),
  });
}
