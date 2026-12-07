# 005 — Promotion targeting by missing-list cards

| Field | Value |
|---|---|
| Status | done |
| Owner | Atlas |
| Worktree | — |
| Branch | — |
| Complexity | standard (admin UI only; touches pricing behaviour) |
| Workflow | Atlas spec -> Forge -> Atlas review |

## Objective

From a promotion's admin page, an admin picks a missing list and some or all
of its cards. The promotion then applies only to those card variants. This
works for every item-level promotion type: fixed, percentage and Buy X Get Y.

## Context

Verified against installed Medusa 2.22.1:

- A missing list is one product (`metadata.type = "missing_list"`), and each
  card is one of its variants (`apps/backend/src/workflows/missing-list.ts:38`).
  Variant metadata holds `card_number`, `card_name`, `card_section`,
  `card_type`, `active`. Discounting a whole list already works with the
  built-in **Product** rule. This task adds **a subset of cards**.
- Promotion rules are checked against the cart line item by attribute path
  (`@medusajs/promotion/dist/utils/validations/promotion-rule.js:30`; the
  `items.` prefix is stripped). Cart promotion context loads `items.*`
  (`core-flows/dist/cart/steps/get-actions-to-compute-from-promotions.js:28`),
  so `items.variant_id` is available. No backend change is needed for rules
  to apply.
- The built-in rule dropdown has no variant attribute
  (`medusa/dist/api/admin/promotions/utils/rule-attributes-map.js`), and the
  built-in rule list **skips attributes it does not know**
  (`medusa/dist/api/admin/promotions/[id]/[rule_type]/route.js:66`). A variant
  rule is therefore invisible on the native page, and the widget must show it.
- Endpoints that exist: `POST /admin/promotions/:id/target-rules/batch`,
  `POST /admin/promotions/:id/buy-rules/batch` (`create` / `update` / `delete`).
- Widget zones that exist: `promotion.details.after`, `promotion.details.side.after`.
- Existing admin pieces to reuse: `GET /admin/missing-lists` (list, `q` search),
  `GET /admin/missing-lists/:id`, `admin/routes/missing-list/components/card-table.tsx`,
  the widget pattern in `admin/widgets/product-cms-sync.tsx` (`sdk.client.fetch` + react-query).
- Follow `apps/backend` Medusa admin conventions (skill:
  `building-admin-dashboard-customizations`).

## Requirements

1. New widget `apps/backend/src/admin/widgets/promotion-missing-list.tsx`, zone
   `promotion.details.after`.
2. Shown only when `application_method.target_type === "items"`. For order and
   shipping promotions, show a single line saying card targeting does not apply.
3. Sections:
   - **Discounted cards** (target rules): always shown.
   - **Cards to buy** (buy rules): only when `promotion.type === "buyget"`.
4. Each section:
   - Shows the current `items.variant_id` rule as a count plus a list of cards
     (list title, number, name), with variants loaded by ID.
   - **Edit** opens a focus modal: missing-list search/select, then a card table
     with checkboxes, select all, and filters for section and type. Inactive cards
     are hidden by default.
   - Selections may span several lists. Save writes **one** rule
     `{ attribute: "items.variant_id", operator: "in", values: [...] }`.
     Rules are ANDed, so one rule per list would match nothing.
   - Save creates the rule, or updates it if one exists, through the batch
     endpoint. Clearing every card deletes the rule.
   - **Remove** deletes the rule (with confirmation).
5. Warn in the widget when the promotion is `active` and the target section has
   no rules, because an items promotion with no target rules applies to every item.
6. No new backend route, model or migration unless an existing endpoint cannot
   fetch variants by ID. If that happens, add the smallest admin route and note why.

## Out of scope

- Patching or overriding Medusa core rule maps (options 2 and 3).
- Auto-syncing rules when a missing list changes (new cards are not added
  automatically; the admin re-opens Edit).
- Storefront "on sale" badges.
- Creating promotions from the missing-list page.

## Acceptance criteria

- [ ] Percentage promotion scoped to 3 cards of a list discounts only those
      3 variants in a cart; other cards of the same list stay full price.
- [ ] Fixed amount-off promotion, same scoping, same result.
- [ ] Buy X Get Y with buy cards A,B (min qty 2) and target card C applies
      only when the cart meets the buy rule.
- [ ] Cards from two lists in one rule both get the discount.
- [ ] Reloading the promotion page shows the saved cards in the widget.
- [ ] Editing other rules in the native form does not delete the variant rule
      (verify; see risks).
- [ ] Widget hidden or explained for order and shipping targets.
- [ ] PRD added and coverage matrix updated.

## Edge cases and risks

- **Native edit form**: if the native "Edit rules" form sends the full rule
  set, it may delete the invisible variant rule. Verify first. If it does,
  document it in the widget ("re-apply cards after editing rules") or keep
  the rule edit inside the widget only.
- **Buy X Get Y create**: the native form may require a buy rule up front. The
  admin can use the list's Product rule, then narrow it in the widget.
  Product AND variant rules both apply, so a buy rule on the list product plus
  a variant rule still works.
- **Live before scoped**: create promotions as draft, scope them, then activate
  (requirement 5 warns about this).
- **Large lists**: thousands of IDs in one rule is fine for evaluation. Load
  variants by ID in pages to keep query strings short.
- **Deleted variants**: their stale IDs never match. Show them as "removed card"
  and drop them on the next save.
- Prices are in EGP only; the promotion currency must match for fixed amounts.

## Testing

Per `AGENTS.md`: no automated tests unless the user asks. Manual checks:
admin in `apps/backend` dev, create each promotion type, scope it through the
widget, add cards to a storefront/API cart, and check line-item adjustments.
Run `fallow audit` before committing.

## Deliverables

- `apps/backend/src/admin/widgets/promotion-missing-list.tsx`
- New PRD `docs/prds/catalogue/cat-018-promotion-missing-list-targeting.md`
  with the required sections, plus a row in `docs/prds/coverage-matrix.md`.

## Progress

- Done: widget, PRD CAT-018, index + coverage rows. Native edit form only removes rules the admin deletes there, and it never loads `items.variant_id`, so the variant rule survives (dashboard `edit-rules-wrapper.tsx`).
- In flight: —
- Next: —
- Checks run: admin `tsc --noEmit` -> clean; local admin: picked 3 cards, saved, reload shows them; store cart Buy X Get Y -> chosen card free, unchosen card not discounted.

## Review findings

## QA findings

## Log

- 2026-12-07 — Atlas — spec drafted (option 1: promotion details widget)
- 2026-12-07 — Claude — implemented here at user request (not handed to Forge)
