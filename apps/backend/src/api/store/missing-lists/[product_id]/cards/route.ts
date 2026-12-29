import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError, QueryContext } from "@medusajs/framework/utils";
import { activePromotionBadges } from "../../../../../lib/promotion-badges";
import { verifyProductPreviewToken } from "../../../../../lib/product-preview-token";
import { CARD_CATALOG_MODULE } from "../../../../../modules/card-catalog";
import CardCatalogService from "../../../../../modules/card-catalog/service";

function safeImageUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Sellable units at the list's stock location. */
function sellableUnits(offer: any, locationId: string) {
  const levels = (offer?.inventory_items ?? []).flatMap((item: any) => item.inventory?.location_levels ?? []);
  return levels
    .filter((level: any) => level.location_id === locationId)
    // Match cart checks: reserved units (pending orders) are not sellable.
    .reduce((sum: number, level: any) => sum + Number(level.stocked_quantity ?? 0) - Number(level.reserved_quantity ?? 0), 0);
}

/** Cart charges the variant's real EGP price, not the metadata copy. */
function offerPrices(offer: any) {
  const price = Number(offer?.calculated_price?.calculated_amount);
  const original = Number(offer?.calculated_price?.original_amount);
  if (!Number.isFinite(price) || price <= 0) return { price: null, originalPrice: null };
  return { price, originalPrice: original > price ? original : null };
}

const text = (value: unknown) => String(value ?? "");

/** Card identity from the variant's missing-list metadata; price and stock are added later. */
function toCard(variant: any) {
  const metadata = variant.metadata ?? {};
  return {
    variantId: variant.id,
    catalogCardId: text(metadata.catalog_card_id) || null,
    number: text(metadata.card_number),
    name: text(metadata.card_name),
    active: metadata.active === true,
  };
}

export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 24);
  const search = String(req.query.search ?? "").trim().toLocaleLowerCase();
  // album=1 returns every card so the storefront can resolve pasted numbers and draw the album grid.
  const album = req.query.album === "1";
  const inStock = req.query.in_stock === "1";
  if (
    !Number.isSafeInteger(page) || page < 1 || page > 100_000 ||
    !Number.isSafeInteger(limit) || limit < 1 || limit > 48 || search.length > 100
  ) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid missing-list query");
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const [{ metadata: channelMetadata }, { data: products }] = await Promise.all([
    query.graph({
      entity: "sales_channels",
      fields: ["id"],
      pagination: { take: 2, skip: 0 },
    }),
    query.graph({
      entity: "product",
      fields: ["id", "status", "metadata", "sales_channels.id"],
      filters: { id: req.params.product_id },
    }),
  ]);
  const product = products[0] as {
    id: string;
    status: string;
    metadata?: Record<string, unknown>;
    sales_channels?: { id: string }[];
  } | undefined;
  const enforceChannelLink = (channelMetadata?.count ?? 0) > 1;
  const visibleInChannel = !enforceChannelLink || product?.sales_channels?.some((channel) =>
    req.publishable_key_context.sales_channel_ids.includes(channel.id),
  );
  // An admin storefront preview token for this product unlocks drafts and other channels.
  const { jwtSecret } = req.scope.resolve(ContainerRegistrationKeys.CONFIG_MODULE).projectConfig.http;
  const previewed = typeof jwtSecret === "string" && !!jwtSecret && !!product &&
    verifyProductPreviewToken(jwtSecret, req.query.preview_token) === product.id;
  if ((!previewed && (product?.status !== "published" || !visibleInChannel)) || product?.metadata?.type !== "missing_list") {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Missing-list product not found");
  }

  const productMetadata = product.metadata;
  // Price and stock are the slow part, so load them only for the cards being returned.
  const loadOffers = async (variantIds?: string[]) => {
    if (variantIds && !variantIds.length) return [];
    const { data } = await query.graph({
      entity: "product_variant",
      fields: [
        "id", "calculated_price.calculated_amount", "calculated_price.original_amount",
        "inventory_items.inventory.location_levels.location_id",
        "inventory_items.inventory.location_levels.stocked_quantity",
        "inventory_items.inventory.location_levels.reserved_quantity",
      ],
      filters: { product_id: product.id, ...(variantIds && { id: variantIds }) },
      pagination: { take: 5000, skip: 0 },
      // Same calculated price the cart charges, so sale price lists show here too.
      context: { calculated_price: QueryContext({ currency_code: "egp" }) },
    });
    return data as any[];
  };
  const collectionId = String(productMetadata.catalog_collection_id ?? "");
  // The album shows every card and the stock filter needs every stock level; other pages need only their own cards.
  const needsAllOffers = album || inStock;
  const catalog: CardCatalogService = req.scope.resolve(CARD_CATALOG_MODULE);
  const [{ data: variants }, badges, checklist, allOffers] = await Promise.all([
    query.graph({
      entity: "product_variant",
      fields: ["id", "metadata"],
      filters: { product_id: product.id },
      pagination: { take: 5000, skip: 0 },
    }),
    activePromotionBadges(req.scope, true).catch(() => new Map()),
    // Cards stay available in number order if the checklist service is down.
    /^[1-9]\d*$/.test(collectionId)
      ? catalog.getChecklist(collectionId).catch(() => null)
      : null,
    needsAllOffers ? loadOffers() : null,
  ]);
  let checklistOrder = new Map<string, number>();
  let checklistSection = new Map<string, string>();
  let checklistType = new Map<string, string>();
  // Collector Disk (the card catalog API) is the only source of card images.
  let checklistImage = new Map<string, string>();
  // Picks the storefront's default grouping; most missing lists are sticker albums.
  let kind: "sticker" | "card" = "sticker";
  if (checklist) {
    const { collection, cards: checklistCards } = checklist;
    if (collection?.type === "card") kind = "card";
    checklistOrder = new Map(checklistCards.map((card, index) => [card.id, index]));
    // Catalog uses "-" (and blanks) for "no section"; leave those to the storefront's fallback grouping.
    checklistSection = new Map(checklistCards.flatMap((card) => {
      const section = card.section?.trim();
      return section && section !== "-" ? [[card.id, section] as const] : [];
    }));
    // The catalog sends the checklist card type (base, insert, foil) as `rarity`.
    checklistType = new Map(checklistCards.flatMap((card) => {
      const type = card.rarity?.trim();
      return type && type !== "-" ? [[card.id, type] as const] : [];
    }));
    checklistImage = new Map(checklistCards.flatMap((card) => {
      const image = safeImageUrl(card.image_url);
      return image ? [[card.id, image] as const] : [];
    }));
  }
  const locationId = String(productMetadata.location_id ?? "");
  const withOffers = (list: any[], offers: any[]) => {
    const byId = new Map(offers.map((offer) => [offer.id, offer]));
    return list.map((card) => {
      const offer = byId.get(card.variantId);
      return { ...card, ...offerPrices(offer), availableQuantity: card.active ? Math.max(0, sellableUnits(offer, locationId)) : 0 };
    });
  };
  const matching = variants
    .map(toCard)
    .filter((card: any) =>
      !search || card.number.toLocaleLowerCase().includes(search) || card.name.toLocaleLowerCase().includes(search),
    );
  const cards = (allOffers ? withOffers(matching, allOffers) : matching)
    .filter((card: any) => !inStock || (card.availableQuantity > 0 && card.price !== null))
    .sort((a: any, b: any) => {
      const orderA = a.catalogCardId ? checklistOrder.get(a.catalogCardId) : undefined;
      const orderB = b.catalogCardId ? checklistOrder.get(b.catalogCardId) : undefined;
      if (orderA !== undefined || orderB !== undefined) {
        if (orderA === undefined) return 1;
        if (orderB === undefined) return -1;
        if (orderA !== orderB) return orderA - orderB;
      }
      return a.number.localeCompare(b.number, undefined, { numeric: true, sensitivity: "base" });
    });

  if (search) {
    // Stable sort keeps checklist order within each tier: exact number, number prefix, then the rest.
    const rank = (card: any) => {
      const number = card.number.toLocaleLowerCase();
      return number === search ? 2 : number.startsWith(search) ? 1 : 0;
    };
    cards.sort((a: any, b: any) => rank(b) - rank(a));
  }

  const offset = (page - 1) * limit;
  const pageCards = album ? cards : cards.slice(offset, offset + limit);
  const visibleCards = allOffers ? pageCards : withOffers(pageCards, await loadOffers(pageCards.map((card: any) => card.variantId)));
  return res.json({
    cards: visibleCards.map((card: any) => ({
      variantId: card.variantId,
      number: card.number,
      name: card.name,
      image: card.catalogCardId ? checklistImage.get(card.catalogCardId) ?? null : null,
      section: card.catalogCardId ? checklistSection.get(card.catalogCardId) ?? null : null,
      type: card.catalogCardId ? checklistType.get(card.catalogCardId) ?? null : null,
      price: card.price,
      originalPrice: card.originalPrice,
      promotion: badges.get(card.variantId) ?? null,
      currencyCode: "egp",
      availableQuantity: card.availableQuantity,
    })),
    kind,
    total: cards.length,
    page: album ? 1 : page,
    limit: album ? Math.max(1, cards.length) : limit,
  });
}
