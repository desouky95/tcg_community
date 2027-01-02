import multer from "multer";
import { authorizeCheckout } from "./checkout-authorization";
import { validateCartPaymentSession } from "./cart-payment-session";
import { limitPromoAttempts, rejectPromoCodes, requireStorefront } from "./promo-code-guard";
import { productRuleValueOptions } from "./admin/promotions/product-rule-options";
import { PostProductReviewSchema } from "./store/product-reviews/validators";
import { PostPromoCodeSchema } from "./store/carts/[id]/promo-code/validators";
import {
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
  authenticate,
  type MedusaNextFunction,
  type MedusaRequest,
  type MedusaResponse,
} from "@medusajs/framework/http";

import { PostAdminCardSaleSchema } from "./admin/collection-sale/validators";
import { PushDeviceSchema } from "./admin/push-devices/validators";

import {
  CreateMissingListSchema,
  UpdateMissingListSchema,
} from "./admin/missing-lists/validators";
import {
  GetPaymentInstructionsSchema,
  UpdatePaymentSettingsSchema,
  UpdatePaymentBlocklistSchema,
} from "./admin/payment-settings/validators";
import { PostProductAttributesSchema } from "./admin/products/[id]/attributes/validators";
import {
  BroadcastContentSchema,
  BroadcastListSchema,
  SaveBroadcastSchema,
  SendBroadcastSchema,
  TestBroadcastSchema,
} from "./admin/broadcasts/validators";
import { ProductCreateExtras } from "./admin/products/validators";
import {
  PostProductAttributeValueSchema,
  PostProductAttributeValuesSchema,
} from "./admin/product-attributes/validators";
const notFound = (_req: MedusaRequest, res: MedusaResponse, _next: MedusaNextFunction) =>
  res.status(404).json({ type: "not_found", message: "Not found" });

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/carts/:id/complete",
      method: "POST",
      middlewares: [authorizeCheckout],
    },
    {
      matcher: "/store/payment-collections/:id/payment-sessions",
      method: "POST",
      middlewares: [validateCartPaymentSession],
    },
    {
      matcher: "/store/carts/:id/promo-code",
      method: "POST",
      middlewares: [requireStorefront, limitPromoAttempts, validateAndTransformBody(PostPromoCodeSchema)],
    },
    {
      matcher: "/store/carts/:id/promo-code",
      method: "DELETE",
      middlewares: [requireStorefront],
    },
    ...["/store/carts", "/store/carts/:id", "/store/carts/:id/promotions"].map((matcher) => ({
      matcher,
      method: "POST" as const,
      middlewares: [rejectPromoCodes],
    })),
    // The reviews plugin's own store routes list unapproved reviews and accept guest uploads;
    // the storefront uses /store/product-reviews/:id instead.
    ...["/store/reviews*", "/store/products/reviews"].map((matcher) => ({
      matcher,
      middlewares: [notFound],
    })),
    {
      matcher: "/store/product-reviews/:id",
      method: "GET",
      middlewares: [authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true })],
    },
    {
      matcher: "/store/product-reviews/:id",
      method: "POST",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
        validateAndTransformBody(PostProductReviewSchema),
      ],
    },
    ...(["POST", "DELETE"] as const).map((method) => ({
      matcher: "/admin/push-devices",
      method,
      // Devices belong to a person: no API keys. Alerts carry customer data, so order:read is required.
      policies: [{ resource: "order", operation: "read" }],
      middlewares: [
        authenticate("user", ["session", "bearer"]),
        validateAndTransformBody(PushDeviceSchema),
      ],
    })),
    // Broadcasts email customers, so they need a signed-in person: no API keys.
    ...(["/admin/broadcasts", "/admin/broadcast-recipients"]).map((matcher) => ({
      matcher,
      method: "GET" as const,
      policies: [{ resource: "customer", operation: "read" }],
      middlewares: [authenticate("user", ["session", "bearer"]), validateAndTransformQuery(BroadcastListSchema, {})],
    })),
    {
      matcher: "/admin/broadcasts/:id",
      method: "GET",
      policies: [{ resource: "customer", operation: "read" }],
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
    {
      matcher: "/admin/broadcasts/:id",
      method: "DELETE",
      policies: [{ resource: "customer", operation: "update" }],
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
    ...([
      ["/admin/broadcasts", SaveBroadcastSchema],
      ["/admin/broadcasts/:id", SaveBroadcastSchema],
      ["/admin/broadcasts/:id/test", TestBroadcastSchema],
      ["/admin/broadcasts/:id/send", SendBroadcastSchema],
      ["/admin/broadcast-preview", BroadcastContentSchema],
    ] as const).map(([matcher, schema]) => ({
      matcher,
      method: "POST" as const,
      policies: [{ resource: "customer", operation: "update" }],
      middlewares: [authenticate("user", ["session", "bearer"]), validateAndTransformBody(schema)],
    })),
    {
      matcher: "/admin/payment-settings",
      method: "GET",
      middlewares: [authenticate("user", ["session", "bearer", "api-key"])],
    },
    {
      matcher: "/admin/payment-settings",
      method: "POST",
      middlewares: [
        authenticate("user", ["session", "bearer", "api-key"]),
        validateAndTransformBody(UpdatePaymentSettingsSchema),
      ],
    },
    {
      matcher: "/admin/payment-settings/blocklist",
      method: "POST",
      middlewares: [
        authenticate("user", ["session", "bearer", "api-key"]),
        validateAndTransformBody(UpdatePaymentBlocklistSchema),
      ],
    },
    {
      matcher: "/store/payment-instructions",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(GetPaymentInstructionsSchema, {}),
      ],
    },
    {
      matcher: "/admin/product-attributes",
      method: "GET",
      middlewares: [authenticate("user", ["session", "bearer", "api-key"])],
    },
    {
      matcher: "/admin/product-attributes/:id",
      method: "GET",
      middlewares: [authenticate("user", ["session", "bearer", "api-key"])],
    },
    {
      matcher: "/admin/product-attributes/values",
      method: "POST",
      policies: [{ resource: "product", operation: "update" }],
      middlewares: [
        authenticate("user", ["session", "bearer", "api-key"]),
        validateAndTransformBody(PostProductAttributeValuesSchema),
      ],
    },
    {
      matcher: "/admin/product-attribute-values/:id",
      method: "POST",
      policies: [{ resource: "product", operation: "update" }],
      middlewares: [
        authenticate("user", ["session", "bearer", "api-key"]),
        validateAndTransformBody(PostProductAttributeValueSchema),
      ],
    },
    {
      matcher: "/admin/product-attribute-values/:id",
      method: "DELETE",
      policies: [{ resource: "product", operation: "update" }],
      middlewares: [authenticate("user", ["session", "bearer", "api-key"])],
    },
    {
      matcher: "/admin/products",
      method: "POST",
      additionalDataValidator: ProductCreateExtras,
    },
    {
      matcher: "/admin/products/:id/attributes",
      method: "GET",
      middlewares: [authenticate("user", ["session", "bearer", "api-key"])],
    },
    {
      matcher: "/admin/products/:id/attributes",
      method: "POST",
      policies: [{ resource: "product", operation: "update" }],
      middlewares: [
        authenticate("user", ["session", "bearer", "api-key"]),
        validateAndTransformBody(PostProductAttributesSchema),
      ],
    },
    {
      matcher: "/admin/products/:id/sync-cms",
      method: "POST",
      policies: [{ resource: "product", operation: "update" }],
      middlewares: [authenticate("user", ["session", "bearer", "api-key"])],
    },
    {
      matcher: "/admin/products/:id/avif",
      method: "POST",
      policies: [
        { resource: "file", operation: "create" },
        { resource: "product", operation: "update" },
      ],
      middlewares: [
        authenticate("user", ["session", "bearer", "api-key"]),
        multer({
          storage: multer.memoryStorage(),
          limits: { fileSize: 10 * 1024 * 1024, files: 1 },
        }).single("file") as any,
      ],
    },
    {
      matcher: "/admin/missing-lists",
      method: "POST",
      bodyParser: { sizeLimit: "2mb" },
      middlewares: [
        authenticate("user", ["session", "bearer", "api-key"]),
        validateAndTransformBody(CreateMissingListSchema),
      ],
    },
    {
      matcher: "/admin/missing-lists/:id",
      method: "POST",
      bodyParser: { sizeLimit: "2mb" },
      middlewares: [
        authenticate("user", ["session", "bearer", "api-key"]),
        validateAndTransformBody(UpdateMissingListSchema),
      ],
    },
    {
      method: ["POST"],
      matcher: "/store/search",
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    {
      matcher: "/admin/promotions/rule-value-options/:rule_type/:rule_attribute_id",
      method: "GET",
      middlewares: [authenticate("user", ["session", "bearer", "api-key"]), productRuleValueOptions],
    },
    {
      matcher: "/admin/collection-sale",

      method: "POST",

      middlewares: [
        authenticate("user", ["session", "bearer", "api-key"]),

        validateAndTransformBody(PostAdminCardSaleSchema),
      ],
    },
  ],
});
