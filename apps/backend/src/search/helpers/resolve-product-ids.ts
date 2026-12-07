import type { graphSeed } from '@medusajs/framework/utils'

type SearchContext = Parameters<NonNullable<Parameters<typeof graphSeed>[0]['transform']>>[1];

const RESOLVE_BATCH_SIZE = 200;
// How long a reindex waits so that a burst of events for one product becomes a single read.
const COALESCE_MS = 2000;
const queued = new Set<string>();

/**
 * A bulk create (e.g. a missing list) emits one variant event per card; re-reading the whole product
 * for each of them at once runs the process out of memory. The first event for a product waits briefly
 * and reindexes it; events arriving meanwhile are dropped, because that reindex reads after they happened.
 */
async function coalesce(ids: string[]): Promise<string[]> {
  const fresh = [...new Set(ids)].filter((id) => !queued.has(id));
  if (!fresh.length) return [];
  fresh.forEach((id) => queued.add(id));
  await new Promise((resolve) => setTimeout(resolve, COALESCE_MS));
  fresh.forEach((id) => queued.delete(id));
  return fresh;
}

// Core emits either a single `{ id }` or a batch of them.
function payloadIds(data: unknown): string[] {
  return (Array.isArray(data) ? data : [data])
    .map((entry) => (entry as { id?: string } | undefined)?.id)
    .filter((id): id is string => Boolean(id));
}

/**
 * The products behind rows of another entity, read through `query.graph`.
 * Deleted rows are soft-deleted, so they're still readable with `withDeleted`,
 * which is how a deleted variant or category still leads back to its products.
 */
async function relatedProductIds(
  query: SearchContext['container']['query'],
  entity: string,
  fields: string[],
  ids: string[],
  pick: (row: Record<string, any>) => (string | null | undefined)[],
  withDeleted: boolean,
): Promise<string[]> {
  const { data } = await query.graph({
    entity,
    fields,
    filters: { id: ids },
    withDeleted,
  });

  return (data as Record<string, any>[])
    .flatMap(pick)
    .filter((id): id is string => Boolean(id));
}

/**
 * Deleting a sales channel removes its product links, so the products can no
 * longer be found through `query.graph`. The index still holds the channel on
 * each document, which is what's searched here.
 */
async function productIdsInSalesChannels(
  query: SearchContext['container']['query'],
  salesChannelIds: string[],
): Promise<string[]> {
  const ids: string[] = [];
  let skip = 0;

  while (true) {
    const { search_result: result } = await query.search({
      entity: "product",
      fields: ["id"],
      filters: { sales_channel_ids: salesChannelIds },
      pagination: { skip, take: RESOLVE_BATCH_SIZE },
    });

    ids.push(...result.hits.map((hit) => hit.id));

    if (result.hits.length < RESOLVE_BATCH_SIZE) {
      return ids;
    }

    skip += RESOLVE_BATCH_SIZE;
  }
}

/**
 * The products an event affects. A product event carries them directly; an
 * event about a variant, option, tag, category or sales channel is mapped to
 * the products behind it.
 */
export async function resolveProductIds(
  event: { name: string; data: unknown },
  context: SearchContext,
): Promise<string[]> {
  const ids = await eventProductIds(event, context);
  // A delete removes documents without reading, so it is never merged into a pending reindex.
  return event.name === "product.deleted" ? ids : coalesce(ids);
}

async function eventProductIds(
  event: { name: string; data: unknown },
  { container: { query } }: SearchContext,
): Promise<string[]> {
  const ids = payloadIds(event.data);

  if (!ids.length) {
    return [];
  }

  const [entity] = event.name.split(".");
  const deleted = event.name.endsWith(".deleted");

  switch (entity) {
    case "product":
    case "product-attributes":
      return ids;
    case "product-variant":
      return relatedProductIds(
        query,
        "product_variant",
        ["product_id"],
        ids,
        (row) => [row.product_id],
        deleted,
      );
    case "product-option":
      return relatedProductIds(
        query,
        "product_option",
        ["product_id"],
        ids,
        (row) => [row.product_id],
        deleted,
      );
    case "product-option-value":
      return relatedProductIds(
        query,
        "product_option_value",
        ["option.product_id"],
        ids,
        (row) => [row.option?.product_id],
        deleted,
      );
    case "product-tag":
      return relatedProductIds(
        query,
        "product_tag",
        ["products.id"],
        ids,
        (row) => (row.products ?? []).map((product: any) => product?.id),
        deleted,
      );
    case "product-collection":
      return relatedProductIds(
        query,
        "product_collection",
        ["products.id"],
        ids,
        (row) => (row.products ?? []).map((product: any) => product?.id),
        deleted,
      );
    case "product-type":
      return relatedProductIds(
        query,
        "product_type",
        ["products.id"],
        ids,
        (row) => (row.products ?? []).map((product: any) => product?.id),
        deleted,
      );
    case "product-category":
      return relatedProductIds(
        query,
        "product_category",
        ["products.id"],
        ids,
        (row) => (row.products ?? []).map((product: any) => product?.id),
        deleted,
      );
    case "sales-channel":
      return productIdsInSalesChannels(query, ids);
    default:
      return [];
  }
}
