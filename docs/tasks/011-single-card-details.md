# 011 — Card details on singles

| Field | Value |
|---|---|
| Status | phase 1 and the condition scale implemented, in review; phases 2 and 3 planned |
| Owner | Claude (fallback for Forge) |
| Worktree | — |
| Branch | feat/single-card-details |
| Complexity | medium (medusa backend + public-web; api optional in phase 2) |
| Workflow | Atlas spec -> Forge -> Atlas review |
| Source | [Kollectx comparison](../audits/kollectx-comparison-2026-12-24.md), P2-8 |

## Objective

A single card's product page shows its facts the way a collector reads them:
- player, team, set or collection, season, card number and card type
- autograph, numbered (`/99`) and memorabilia
- condition, or the grading company, grade and cert number for graded cards
- front and back photos

Each fact links to the shop, filtered by that value.

## Context

- Singles are ordinary Medusa products in the `football-cards-singles` category (nav: "Card Characteristics").
- Facts are stored by the `product-attribute` module:
  - Tables `product_attribute` and `product_attribute_value`, linked many-to-many to products in `apps/backend/src/links/product-attribute-value.ts`.
  - Admin sets them in the `product-attributes.tsx` widget and on the route `admin/routes/product-attributes`.
  - The seeded handles in `migration-scripts/seed-product-attributes.ts` are `manufacturer`, `competition`, `season`, `format`, `player`, `team` and `condition`. Production also has `trait`, with values `Autograph`, `Numbered` and `Limited Edition`, used by the nav links.
- The search index (`apps/backend/src/search/product.ts`) stores the facts as `attributes: ["team:Liverpool", ...]`, and the shop filters use them. **The product page never loads or shows them.** `apps/public-web/src/lib/catalog/product-detail.server.ts` loads `metadata`, `categories`, `type`, `variants` and `images` only. `shop/[handle]/page.tsx` renders the title, the purchase panel and the description.
- `card_sale_item.condition` (missing lists) uses the enum `mint | near_mint | excellent | good | played`. Singles store condition as free text. These two should share one scale.
- `ProductGallery` (`shop/[handle]/_components/product-gallery.tsx`) already zooms. It has no front or back labels.
- `productJsonLd` (`src/lib/catalog/product-json-ld.ts`) builds the structured data for search engines.

## Requirements

Phase 1: show what already exists (no schema change):
- Load the attribute values with the product.
  - Option 1: a store route `GET /store/products/:id/attributes` that reads the link through `query.graph`.
  - Option 2: add `+product_attribute_values.value,+product_attribute_values.attribute.*` to the store product fields, if Medusa exposes the link on store products.
  - Choose whichever works with the store API. Do not query the search index for one product.
- Add a "Card details" spec list (`<dl>`) under the purchase panel on `shop/[handle]/page.tsx`.
  - Order rows by `attribute.rank` and label them with `attribute.label`.
  - Each value links to `/shop?attr=<handle>:<value>` (the existing filter URL).
  - Hide the section when there are no values.
- Show `trait` values as badges next to the title (Autograph, Numbered, Limited Edition).
- Add the facts to the JSON-LD as `additionalProperty` (`PropertyValue`). Add `itemCondition` when condition is set.

Phase 2: add the missing facts:
- New attributes, seeded in `seed-product-attributes.ts` and the sample values on the admin page: `card_number`, `card_type` (e.g. "Lethal Combo"), `serial` (e.g. `/99`), `grading_company` (PSA, BGS, SGC, CGC), and `grade` (e.g. `10`, `9.5`).
- Store the grading cert number in `product.metadata.cert_number`, not as an attribute. It is unique per product, so it would make a useless filter value and bloat the index.
  - Show it with a link to the grader's own cert lookup page. Keep a fixed allow-list of graders and their URLs.
- Condition scale: one list (`Mint`, `Near mint`, `Excellent`, `Very good`, `Good`, `Poor`) for singles and `card_sale_item`. Map `played` to `Poor`. Also link a static "Condition guide" page. Kollectx P2-9 has one.
- Gallery: the first two images are captioned "Front" and "Back" when the product is in the singles category. Keep the order the admin sets. No new field is needed.

## Window for a better option than Kollectx

Kollectx types every fact by hand on each product. Next Pull already holds the checklist for every card in Adonis (`Card`: `number`, `name`, `type`, `section`, `variant`, and an image since task 009).

**Phase 3 (recommended after phase 1):**
- Link a single to its Adonis card. Store `metadata.catalog_card_id` and read it through the existing `card-catalog` module (`/internal/card-catalog/cards/batch`).
- The product page can then show, with no typing:
  - the card number, the set and the official checklist image
  - "Part of <checklist> — see the full set", linking to Collector Disk
  - "N collectors are looking for this card", from `cards.need_count`, the wanted count kept for col-007. This number is a strong signal to buy.
- Later, the same link lets Next Pull tell collectors who want the card that it is now in stock (ntf-*). Kollectx cannot do this.

## Progress (2026-12-24)

- Design: [mockup](../mockups/single-card-details.html), approved by the user.
- Done: phase 1, the shared condition scale (moved up from phase 2, without the condition guide page), and a floating price and add-to-cart bar below desktop width, shown after scrolling past the main button and stacked above the phone tab bar (user request).
- Option 2 for loading attributes does not work: Medusa 2.22 strips fields outside the store product allow-list. Built option 1, `GET /store/products/:id/attributes`.
- `trait` was already in `seed-navigation-attributes.ts`.
- Before release: run the backend migrations (`played` becomes `poor`), and re-tag live singles whose condition is "New".
- Phase 2 correction: live singles are photographed front, front in holder, back, so captioning the first two "Front" and "Back" would mislabel photo 2.

## Out of scope

- Price history and market value.
- Population reports from the graders.
- A bulk editor for attributes. The existing CSV import of values covers setup.

## Acceptance criteria

- A single with player, team, season and condition set shows those four rows, and each links to the shop filtered by that value.
- A product with no values shows no empty section.
- A graded single shows the company, grade and cert link, and no condition row.
- The JSON-LD validates in the Rich Results Test.
- Update the PRDs `shop-003-view-product.md` and `cat-006-view-card-detail.md` (if you link Adonis cards) with the new routes and files.

## Edge cases and risks

- A value that contains `:` may break the `handle:value` filter key. Check `toAttributeValues` and the URL parsing before you add free-text attributes such as `card_type`.
- Several players on one card: allow more than one `player` value. The link is already many-to-many.
- The `trait` attribute exists in production but not in the seed. Add it to the seed so local and staging match.

## Testing

Do not add tests unless the user asks for them. Manual check: open one graded single, one raw single and one sealed box, and confirm the box shows only the rows that apply to it.
