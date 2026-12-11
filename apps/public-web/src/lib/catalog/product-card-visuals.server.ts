import "server-only";
import { cacheLife } from "next/cache";
import { strapiClient, strapiPublicOrigin } from "../clients/strapi.server";

export type MissingListVisual = {
  thumbnail?: string;
  stickers: string[];
};

function mediaURL(url: string | null | undefined) {
  if (!url) return undefined;
  try {
    const resolved = new URL(url, strapiPublicOrigin);
    return ["https:", "http:"].includes(resolved.protocol)
      ? resolved.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

async function fetchMissingListVisuals(ids: string[]) {
  "use cache";
  cacheLife("minutes");
  const products = await strapiClient.products.find(
    {
      fields: ["medusaId"],
      filters: { medusaId: { $in: ids } },
      populate: ["thumbnail", "images"],
    },
    { cache: "no-store" },
  );
  return Object.fromEntries(
    products.map((product) => [
      product.medusaId,
      {
        thumbnail: mediaURL(product.thumbnail?.url),
        stickers: (product.images ?? [])
          .map((image) => mediaURL(image.url))
          .filter((image): image is string => !!image),
      },
    ]),
  ) satisfies Record<string, MissingListVisual>;
}

type CardProduct = { id: string; metadata?: Record<string, unknown> | null; thumbnail?: string | null; images?: { url: string }[] | null };

/** Pack visuals for the missing-list products in a list. CMS media wins; without CMS stickers the
 * product's own Medusa images (minus the cover) become the stickers, so every list with images can open. */
export async function getMissingListVisuals(products: CardProduct[]) {
  const lists = products.filter((product) => product.metadata?.type === "missing_list");
  const ids = [...new Set(lists.map((product) => product.id))].sort();
  let cms: Record<string, MissingListVisual> = {};
  if (ids.length) {
    try {
      cms = await fetchMissingListVisuals(ids);
    } catch {}
  }
  return Object.fromEntries(
    lists.map((product) => {
      const visual = cms[product.id];
      const stickers = visual?.stickers.length
        ? visual.stickers
        : (product.images ?? []).map((image) => image.url).filter((url) => url && url !== product.thumbnail);
      return [product.id, { thumbnail: visual?.thumbnail, stickers }];
    }),
  ) satisfies Record<string, MissingListVisual>;
}
