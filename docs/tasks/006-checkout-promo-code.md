# 006 — Promotion code at checkout

| Field | Value |
|---|---|
| Status | done |
| Owner | Atlas |
| Worktree | — |
| Branch | — |
| Complexity | standard (storefront UI + server actions; affects order total) |
| Workflow | Atlas spec -> implement -> Atlas review |

> 2026-12-07 decisions: codes match case-insensitively, one code per cart, attempts rate-limited. Implemented through a storefront-only Medusa route (`/store/carts/:id/promo-code`) instead of the core promotions endpoint. The core endpoint and `promo_codes` on cart create/update are now blocked. See `docs/prds/storefront/shop-005-checkout.md`; the original spec below is partly superseded (single code, no chips).

## Objective

A shopper can enter a promotion code at `/checkout`, see the discount in the
order summary, and remove the code again. Codes that are unknown or do not
apply get a clear message.

## Context

Verified against the repo and Medusa 2.22.1:

- The storefront has no promo input anywhere. The checkout summary only shows
  `cart.discount_total` when a discount already exists
  (`apps/public-web/app/(shared-layout)/checkout/checkout.tsx:113`). Automatic
  promotions already work.
- Cart server actions live in `apps/public-web/src/lib/commerce/checkout-actions.ts`
  (`"use server"`, cart ID from the `next_pull_cart` cookie, `sdk.store.cart.*`,
  results returned as `{ kind: "ready", cart } | { kind: "error", message }`).
  Client state lives in `checkout/use-checkout.ts` (`setCart`).
- The summary UI is `CheckoutSummary` / `SummaryContents` in
  `packages/ui-web/src/components/patterns/checkout/index.tsx:314`. Per
  `apps/public-web/AGENTS.md`, new UI goes into `@tcg/ui-web` and is styled
  with Tailwind utilities only.
- Medusa behaviour (`core-flows/dist/cart/steps/get-promotion-codes-to-apply.js:50-66`):
  - **Unknown code** → `400 "The promotion code X is invalid"`.
  - **Code that exists but does not apply** (draft, expired, campaign budget
    used, rules unmet such as no qualifying cards or Buy X min qty) → no
    error; the cart comes back with no adjustment for it.
  - Applied codes appear in `cart.promotions` and in line item / shipping
    method `adjustments[].code`.
- `checkoutReview` already includes `discount_total`, so placing an order
  after a promo change re-reviews correctly.
- The InstaPay handoff already reacts to a total change (`instapayTotalChange`).

## Requirements

1. **Server actions** in `checkout-actions.ts`:
   - `applyPromoCode(code: string)`: trim it, reject an empty code or one
     over 50 characters, call `sdk.store.cart.addPromotions(id, { promo_codes: [code] })`,
     then return one of:
     - `{ kind: "ready", cart }` when the code is in `cart.promotions`;
     - `{ kind: "not_applied", cart, message }` when the code is accepted but
       not applied ("This code doesn't apply to your cart.");
     - `{ kind: "error", message }` when Medusa returns 400 ("This code isn't
       valid.") or anything else fails ("Codes are unavailable right now. Try
       again.").
   - `removePromoCode(code: string)`: call
     `sdk.store.cart.removePromotions(id, { promo_codes: [code] })` and return
     `{ kind: "ready", cart } | { kind: "error", message }`.
   - Don't pass Medusa's raw error text to the client.
2. **UI component** `CheckoutPromoCode` in `@tcg/ui-web` checkout patterns,
   presentational only. Props: `applied: { code: string; amount?: string }[]`,
   `onApply(code)`, `onRemove(code)`, `busy`, `message`, `messageTone`, `disabled`.
   - A collapsed "Have a promo code?" toggle opens an input and an Apply button.
     Enter submits.
   - Applied codes show as chips with a remove button (`aria-label="Remove code X"`).
   - Messages use `role="status"` (applied/removed) or `role="alert"` (error).
     The input gets `aria-invalid` and `aria-describedby` on error.
3. **Summary**: add an optional `promo?: ReactNode` slot to `SummaryContents`,
   rendered between the lines and the totals, in both the mobile `<details>`
   and the desktop panel. Label the discount row with the codes, e.g.
   "Discount (SUMMER)". If only automatic promotions apply, it stays "Discount".
4. **Checkout wiring** (`use-checkout.ts` / `checkout.tsx`):
   - Apply and remove call the actions, then `setCart(result.cart)`. For
     `not_applied`, also remove the code so it doesn't stay attached to the cart.
   - The field is disabled while `busy` and hidden once the order is placed
     (`order !== null`).
   - The field is available at every step. Any total change is picked up by
     the existing review comparison.
5. Applied codes come from `cart.promotions` where `code` is set and
   `is_automatic` is false. Automatic promotions are never shown as removable chips.

## Out of scope

- A cart drawer or tray promo field (checkout only).
- Rate limiting code attempts (the storefront has no limiter yet; see risks).
- Gift cards and store credit.
- Translations: checkout copy is English-only today.

## Acceptance criteria

- [ ] A valid code (e.g. a percentage promotion) lowers the total, shows
      "Discount (CODE)", and shows a removable chip.
- [ ] Removing the chip restores the original total.
- [ ] An unknown code shows "This code isn't valid." and leaves the cart unchanged.
- [ ] A draft or expired code, or a Buy X Get Y code whose buy rule isn't met,
      shows "This code doesn't apply to your cart." and leaves no code on the cart.
- [ ] A missing-list card promotion (CAT-018) applies only when the chosen
      cards are in the cart.
- [ ] Applying a code at Review, then placing the order, succeeds with the
      discounted total and the order shows the discount.
- [ ] Changing cart contents so the code no longer qualifies drops the
      discount after a reload, with no stale chip.
- [ ] Keyboard and screen-reader use works: label, Enter to submit,
      announced messages, focus moves back to the input after removing a code.

## Edge cases and risks

- **Case**: Medusa matches codes exactly. Trim only. If admins always create
  uppercase codes, uppercasing input is a small follow-up (decision needed).
- **Enumeration**: the endpoint is public and has no throttle, so codes can be
  guessed. Accepted for now and noted in the PRD; add a limiter if codes become valuable.
- **Stacking**: Medusa allows several codes. The UI supports several chips;
  whether to restrict this to one code is a business decision.
- **Prices**: `money()` already formats amounts. Don't divide by 100.
- Applying a code after picking a shipping method can change totals. The
  existing review check covers this.

## Testing

Per `AGENTS.md`: no automated tests unless asked. Manual checks against local
Medusa with: a percentage code, a fixed code, an unknown code, a draft code,
a Buy X Get Y code, and the missing-list card promotion. Run `fallow audit`
before committing.

## Deliverables

- `packages/ui-web/src/components/patterns/checkout/index.tsx` (promo
  component plus summary slot) and its export.
- `apps/public-web/src/lib/commerce/checkout-actions.ts` (two actions).
- `apps/public-web/app/(shared-layout)/checkout/use-checkout.ts`, `checkout.tsx`.
- Updated `docs/prds/storefront/shop-005-checkout.md` (requirements,
  acceptance, API route `POST /store/carts/:id/promotions` + `DELETE`, related files).

## Progress

- Done: backend route + guards, storefront actions, `CheckoutPromoCode`, checkout wiring, PRD shop-005.
- Not verified: placing an order after changing the code at Payment/Review (payment re-preparation path).
- Checks run: ui-web `tsc` clean; public-web `tsc` clean except stale `.next` validator entries; backend `tsc` clean; fallow audit -> warn (no errors). curl against local backend: lowercase code applies, second code replaces first, unknown 400, draft 422 keeps previous, DELETE clears, no credential 401, core `/promotions` and `promo_codes` 400, 11th attempt 429. Storefront: apply lowercase, Remove, unknown-code alert.

## Review findings

## QA findings

## Log

- 2026-12-07 — Atlas — spec drafted
- 2026-12-07 — Claude — implemented with user decisions (case-insensitive, one code, rate limit)
