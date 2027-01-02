# SHOP-007: Fulfill order


## Outcome and scope

An operator fulfills a paid NextPull order.

## Requirements

- Medusa records fulfillment and tracking when available; communicate the status to the customer.
- Send an email once per whole-order milestone when the order is fulfilled, shipped, and delivered. Skip events marked `no_notification` and wait for all shipments in split orders. Include an HTTPS tracking link when there is a single active shipment with tracking.
- Use the signed-in shopper's saved language captured at checkout, or English for guests. Persist a notification idempotency key for each order and milestone.
- Staff mark a pending order as completed from its Medusa Admin page, after a confirmation that shows its payment and fulfillment statuses. Delivery and payment do not complete an order automatically. A completed order can't be canceled or set back to pending.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.

## Acceptance and verification

- In dev Compose, inspect each whole-order milestone message in Mailpit at `http://localhost:8025`. Verify the order date, shipping method when present, `[DEV]` subject and localhost storefront links. Carrier tracking links come from fulfillment labels.
- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- Verify integration with the owning service and its persisted state.
- Exercise a split fulfillment, repeated events, and an event with notifications disabled. Verify the recipient, language, milestone and tracking link in the resulting emails.
- Mark a pending order as completed: the widget shows Completed without a page reload. Cancel the confirmation and verify nothing changes. Verify canceled orders do not show the widget.

## UI Page Used
- Medusa Admin order details and its built-in fulfillment, shipment, and delivery actions.
- Medusa Admin order details: the "Order status" widget with "Mark as completed".

## Backend API Route Used
- Medusa Admin `POST /admin/orders/:id/fulfillments`.
- Medusa Admin `POST /admin/orders/:id/fulfillments/:fulfillment_id/shipments`.
- Medusa Admin `POST /admin/orders/:id/fulfillments/:fulfillment_id/mark-as-delivered`.
- Medusa Admin `POST /admin/orders/:id/complete`.

## Related Files
- `packages/emails/src/orders.tsx` supplies localized fulfilled, shipped, and delivered notifications.
- `apps/backend/src/subscribers/order-email.ts` maps Medusa events to order milestones.
- `apps/backend/src/workflows/order-email.ts` and `apps/backend/src/modules/resend/` send through the Medusa Notification Module and Resend.
- `apps/backend/src/admin/widgets/order-complete.tsx` completes an order from its Medusa Admin page.
- apps/backend/src/modules/card-catalog/service.ts
- apps/backend/src/modules/collection-sale/service.ts
- apps/public-web/app/(shared-layout)/checklists/page.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
