import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import sharp from "sharp";
import { getProductDetail } from "#lib/catalog/product-detail.server";
import { money } from "../../../../../src/components/sale-price";

// One 1200×630 card per product so Facebook, WhatsApp and X show the whole product instead of a centre crop.
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";
export const alt = "Product on Next Pull";

const INK = "#101b2d";
const PAPER = "#fcfbf9";
const PANEL = "#f6f4ef";
const GOLD = "#c7f33b";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 600; style: "normal" };
let soraFonts: Promise<Font[] | undefined> | undefined;

/** Sora, the display face. next/og cannot read the WOFF2 files next/font self-hosts, so the TTFs come from Google Fonts. */
// shortcut: fetched once per server process and kept in memory; bundle the TTFs if production cannot reach Google.
function sora() {
  soraFonts ??= Promise.all(([400, 600] as const).map(async (weight) => {
    // Without a browser user agent, Google Fonts serves TrueType.
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Sora:wght@${weight}`, { signal: AbortSignal.timeout(5000) })).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) throw new Error(`No Sora ${weight} TrueType in the Google Fonts response`);
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`Sora ${weight} returned ${response.status}`);
    return { name: "Sora", data: await response.arrayBuffer(), weight, style: "normal" as const };
  })).catch((error) => {
    // Retry on the next card instead of caching the failure; this card uses next/og's default font.
    console.error("Unable to load Sora for the product share card", error);
    soraFonts = undefined;
    return undefined;
  });
  return soraFonts;
}

/** Product photo as a PNG data URL: next/og cannot draw the AVIF and WebP uploads. */
async function productPhoto(src: string | null | undefined) {
  if (!src) return undefined;
  // Medusa's public URL is unreachable from inside the dev containers; read it through the internal URL.
  const publicUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL;
  const internalUrl = process.env.PUBLIC_WEB_MEDUSA_INTERNAL_URL;
  const url = publicUrl && internalUrl && src.startsWith(publicUrl) ? internalUrl + src.slice(publicUrl.length) : src;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return undefined;
    const png = await sharp(Buffer.from(await response.arrayBuffer()))
      .resize(540, 540, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    // A missing photo still leaves a branded card with the title and price.
    return undefined;
  }
}

type Product = Extract<Awaited<ReturnType<typeof getProductDetail>>, { kind: "ready" }>["product"];

/** Lowest displayed price, "From" when variants differ; "Coming soon" for Coming Soon products. */
function cardPrice(product: Product | undefined) {
  if (product?.type?.value === "Coming Soon") return "Coming soon";
  const prices = (product?.variants ?? []).flatMap(({ calculated_price: price }) =>
    price?.calculated_amount != null && price.currency_code ? [{ amount: price.calculated_amount, currency: price.currency_code }] : [],
  );
  const lowest = prices.sort((a, b) => a.amount - b.amount)[0];
  return lowest && `${prices.length > 1 && prices.at(-1)!.amount > lowest.amount ? "From " : ""}${money(lowest.amount, lowest.currency)}`;
}

export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const result = await getProductDetail((await params).handle);
  if (result.kind === "not-found") notFound();
  const product = result.kind === "ready" ? result.product : undefined;
  const title = product?.title ?? "Next Pull";
  const [photo, fonts] = await Promise.all([productPhoto(product?.thumbnail ?? product?.images?.[0]?.url), sora()]);
  const price = cardPrice(product);
  const category = product?.categories?.[0]?.name;
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  const host = origin ? new URL(origin).host : "";

  const card = new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: PAPER, color: INK, fontFamily: fonts ? "Sora" : undefined }}>
        <div style={{ display: "flex", width: 630, height: 630, alignItems: "center", justifyContent: "center", background: PANEL }}>
          {photo && <img src={photo} alt="" style={{ maxWidth: 540, maxHeight: 540, objectFit: "contain" }} />}
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: "56px 56px 52px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, fontWeight: 600, letterSpacing: 1 }}>
            <div style={{ width: 18, height: 18, borderRadius: 4, background: GOLD }} />
            NEXT PULL
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {category && <div style={{ fontSize: 24, color: "#5b6472", textTransform: "uppercase", letterSpacing: 1.5 }}>{category}</div>}
            <div style={{ display: "flex", fontSize: title.length > 48 ? 44 : 54, fontWeight: 600, lineHeight: 1.1, maxHeight: 240, overflow: "hidden" }}>
              {title}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
            {price ? (
              <div style={{ display: "flex", flexShrink: 0, whiteSpace: "nowrap", fontSize: 34, fontWeight: 600, background: GOLD, padding: "10px 22px", borderRadius: 999 }}>{price}</div>
            ) : <div />}
            <div style={{ fontSize: 20, color: "#5b6472", whiteSpace: "nowrap" }}>{host}</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
  // next/og only renders PNG (300–500 KB here); JPEG keeps it under WhatsApp's ~300 KB preview limit.
  const jpeg = await sharp(Buffer.from(await card.arrayBuffer())).flatten({ background: PAPER }).jpeg({ quality: 85, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    // One day, not next/og's year-long immutable default, because the card shows the current price.
    headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=86400" },
  });
}
