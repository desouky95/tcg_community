# Next Pull transactional emails

`@tcg/emails` exports React Email components and server-side renderers. Each renderer returns `{ subject, html, text }` for the caller's mail provider.

Build the package with `pnpm --filter @tcg/emails build` before importing it from a Node service.

| Renderer | Inputs |
| --- | --- |
| `renderVerifyEmail` | `verification` with a `code` string or a `url`, plus optional `expiresInMinutes` |
| `renderResetPassword` | `resetUrl` |
| `renderOrderConfirmation` | Order reference, date, currency, line items and totals for the inline receipt. Optional `orderUrl`. |
| `renderOrderUpdate` | Order reference and `phase` of `fulfilled`, `shipped` or `delivered`. Optional `orderUrl`. For shipped orders, `trackingUrl` takes precedence when supplied. |
| `renderBroadcast` | Marketing message: `subject` and `heading`, plus any of `preview`, `intro`, `action`, hero `image`, `promo` code, `message` paragraphs and `products`. Sections left out take no space. Use JPG or PNG images. Resend Broadcasts fills in the unsubscribe link; pass `unsubscribeUrl` when sending any other way. |

Pass the customer's saved `locale` (`en` or `ar`). For guests, omit `locale` to use English. Use absolute HTTPS action URLs without embedded credentials. HTTP loopback URLs support local previews. The sending service owns link issuance, expiry, recipient selection and delivery.

The masthead follows the [Next Pull design system](../../DESIGN.md). The [official white lockup SVG](../../apps/public-web/public/brand/next-pull-logo-white.svg) was rasterized with Resvg to a [360 × 289 transparent PNG](../../apps/public-web/public/brand/next-pull-email-logo-white.png). Deploy the asset at `/brand/next-pull-email-logo-white.png` on the configured `storefrontUrl` or the [default storefront](https://next-pull.com).

Broadcasts also need `/brand/next-pull-email-torn-edge.png`, rasterized from the storefront's [torn pack shape](../../apps/public-web/public/images/packs/torn.svg).

```ts
import { renderOrderConfirmation } from "@tcg/emails";

const message = await renderOrderConfirmation({
  locale: "ar",
  orderNumber: "NP-1042",
  placedAt: new Date("2026-11-28T12:00:00Z"),
  currency: "EGP",
  items: [{ name: "Match Attax 2025/26", quantity: 2, total: 500 }],
  subtotal: 500,
  shipping: 65,
  total: 565,
});
```

Pass whole currency units including any decimal fractions, using amounts supplied by the order service. Each line’s `total` covers its full quantity. Supply `discount` as a positive amount. The template displays the supplied order total and does not calculate prices or indicate payment status.
