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

export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 24);
  const search = String(req.query.search ?? "").trim().toLocaleLowerCase();
  // album=1 returns every card (variant images only, no catalog lookup) so the storefront can resolve pasted numbers and draw the album grid.
  const album = req.query.album === "1";
  const inStock = req.query.in_stock === "1";
  if (
    !Number.isSafeInteger(page) || page < 1 || page > 100_000 ||
    !Number.isSafeInteger(limit) || limit < 1 || limit > 48 || search.length > 100
  ) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid missing-list query");
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { metadata: channelMetadata } = await query.graph({
    entity: "sales_channels",
    fields: ["id"],
    pagination: { take: 2, skip: 0 },
  });
  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "status", "metadata", "sales_channels.id"],
    filters: { id: req.params.product_id },
  });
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

  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: [
      "id", "title", "metadata", "thumbnail", "calculated_price.calculated_amount", "calculated_price.original_amount",
      "inventory_items.inventory.location_levels.location_id",
      "inventory_items.inventory.location_levels.stocked_quantity",
      "inventory_items.inventory.location_levels.reserved_quantity",
    ],
    filters: { product_id: product.id },
    pagination: { take: 5000, skip: 0 },
    // Same calculated price the cart charges, so sale price lists show here too.
    context: { calculated_price: QueryContext({ currency_code: "egp" }) },
  });
  const badges = await activePromotionBadges(req.scope, true).catch(() => new Map());
  const collectionId = String(product.metadata.catalog_collection_id ?? "");
  let catalog: CardCatalogService | undefined;
  let checklistOrder = new Map<string, number>();
  let checklistSection = new Map<string, string>();
  let checklistType = new Map<string, string>();
  // Picks the storefront's default grouping; most missing lists are sticker albums.
  let kind: "sticker" | "card" = "sticker";
  if (/^[1-9]\d*$/.test(collectionId)) {
    try {
      catalog = req.scope.resolve<CardCatalogService>(CARD_CATALOG_MODULE);
      const { collection, cards: checklistCards } = await catalog.getCollectionCards(collectionId);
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
    } catch {
      // Keep cards available in number order if the checklist service is down.
    }
  }
  const cards = variants
    .map((variant: any) => {
      const metadata = variant.metadata ?? {};
      const locationId = String(product.metadata?.location_id ?? "");
      const availableQuantity = (variant.inventory_items ?? [])
        .flatMap((item: any) => item.inventory?.location_levels ?? [])
        .filter((level: any) => level.location_id === locationId)
        // Match cart checks: reserved units (pending orders) are not sellable.
        .reduce((sum: number, level: any) => sum + Number(level.stocked_quantity ?? 0) - Number(level.reserved_quantity ?? 0), 0);
      const number = String(metadata.card_number ?? "");
      const name = String(metadata.card_name ?? "");
      // Cart charges the variant's real EGP price, not the metadata copy.
      const price = Number(variant.calculated_price?.calculated_amount);
      const original = Number(variant.calculated_price?.original_amount);
      return {
        variantId: variant.id,
        catalogCardId: metadata.catalog_card_id ? String(metadata.catalog_card_id) : null,
        // Same image the cart line takes (Medusa: variant thumbnail, then product thumbnail).
        variantImage: safeImageUrl(variant.thumbnail),
        number,
        name,
        price: Number.isFinite(price) && price > 0 ? price : null,
        originalPrice: Number.isFinite(price) && price > 0 && original > price ? original : null,
        promotion: badges.get(variant.id) ?? null,
        currencyCode: "egp",
        availableQuantity: metadata.active === true ? Math.max(0, availableQuantity) : 0,
      };
    })
    .filter((card: any) =>
      (!inStock || (card.availableQuantity > 0 && card.price !== null)) &&
      (!search || card.number.toLocaleLowerCase().includes(search) || card.name.toLocaleLowerCase().includes(search)),
    )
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
  const visibleCards = album ? cards : cards.slice(offset, offset + limit);
  const catalogIds = album ? [] : [...new Set(visibleCards.flatMap((card: any) => card.catalogCardId && !card.variantImage ? [card.catalogCardId] : []))];
  let catalogImages = new Map<string, string | null>();
  if (catalogIds.length && !catalog) {
    try {
      catalog = req.scope.resolve<CardCatalogService>(CARD_CATALOG_MODULE);
    } catch {
      // Card imagery is optional; keep the selection usable during catalog outages.
    }
  }
  if (catalogIds.length && catalog) {
    try {
      const externalCards = await catalog.retrieveCards(catalogIds);
      catalogImages = new Map(externalCards.map((card) => [card.id, safeImageUrl(card.image_url)]));
    } catch {
      // Card imagery is optional; keep the selection usable during catalog outages.
    }
  }

  return res.json({
    cards: visibleCards.map((card: any) => ({
      variantId: card.variantId,
      number: card.number,
      name: card.name,
      image: card.variantImage ?? (card.catalogCardId ? catalogImages.get(card.catalogCardId) ?? null : null),
      section: card.catalogCardId ? checklistSection.get(card.catalogCardId) ?? null : null,
      type: card.catalogCardId ? checklistType.get(card.catalogCardId) ?? null : null,
      price: card.price,
      originalPrice: card.originalPrice,
      promotion: card.promotion,
      currencyCode: card.currencyCode,
      availableQuantity: card.availableQuantity,
    })),
    kind,
    total: cards.length,
    page: album ? 1 : page,
    limit: album ? Math.max(1, cards.length) : limit,
  });
}
