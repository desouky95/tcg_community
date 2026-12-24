# Kollectx vs Next Pull: feature comparison

Date: 2026-12-24.

Sources:
- 20 public pages on kollectx.com, plus strings from its JS bundles. Its admin and account screens need a login, so they come from bundle strings only.
- The next-pull.com homepage and this repository (`apps/public-web`, `apps/backend`, `apps/api`, `docs/prds`).

Gap labels come from code search, not from logged-in use. Rows 3, 10 and 13 still need a check in the Medusa admin and Strapi.

Chosen first: P1-5 guest order tracking ([task 010](../tasks/010-guest-order-tracking.md)), P2-8 card details on singles ([task 011](../tasks/011-single-card-details.md)), P3-11 related products ([task 012](../tasks/012-related-products.md)).

## P1: worth taking

| # | Feature | Kollectx | Next Pull | Gap |
|---|---|---|---|---|
| 1 | Coins (loyalty) | Coins per EGP on paid orders. Products only: no delivery fee, promo discount taken off first. Added after payment is confirmed. A cancel or refund reverses them. Email must be verified. Admin sets the rate, a minimum order and a pause switch, and sees a coin history per customer. | None. `coin\|loyalty\|reward` matches only promotion badges. | Missing |
| 2 | Rewards Shop | `/rewards` catalog priced in coins. Stock, 1 per customer, expiry, "COIN EXCLUSIVE" items, sort by coin price. | None | Missing |
| 3 | Unpaid-order hold | `reservation_hours: 24` holds a 1-of-1 card. The order page shows the time left. An unpaid order expires. | Manual InstaPay with proof upload. No hold or expiry logic found. | Missing. Two buyers may order the same single (check Medusa reservations). |
| 4 | Order reviews | `/reviews`: verified purchases only, text and photos, up to 200 coins, admin approves. | `rev-*` covers collector reputation in swaps only. No reviews of shop orders. | Missing for the shop |
| 5 | Guest order tracking | `/track` takes the order number and the phone number. No login. | `account/orders/[id]` and `order-claim`. A login is needed. | Missing |

## P2: strong

| # | Feature | Kollectx | Next Pull | Gap |
|---|---|---|---|---|
| 6 | Referrals | Coins for the inviter and the new customer. First paid purchase only, with an optional time window. Shared phone numbers go to admin review. A refund reverses both rewards. | None | Missing |
| 7 | Vault | The buyer pays now, the store holds the items, and they ship together for one delivery fee. The cart warns when an item is no longer held. | None | Missing |
| 8 | Card details on singles | Player, team, card #, card type, autograph and memorabilia yes/no. Condition grade Mint to Poor. Grading company, grade and cert number. Real front and back photos, tap to zoom. | `product-attribute` module (player, team, condition and more) used for filters only, and gallery zoom. The product page shows no specs. | Partial |
| 9 | Trust pages | Authenticity guarantee, a condition guide, packaging (penny sleeve, top loader, team bag) and a 10-question FAQ. 4 trust cards on the homepage. | Shipping, returns, pre-order and legal pages. No FAQ, condition guide or authenticity page. | Partial |
| 10 | Delivery fee table | One fee per zone: Cairo/Giza 75, Alexandria 100, Delta 120, Upper Egypt 150, Sinai 175, pickup 0. Shown before checkout. | Governorate field at checkout. Published fee table not checked. | Unknown |

## P3: nice to have

| # | Feature | Kollectx | Next Pull | Gap |
|---|---|---|---|---|
| 11 | Related products | "You may also like" on the product page, by the same type or brand | Not found on the product page | Missing |
| 12 | Deals and Premium | `/shop?saleOnly=true` filter and a Premium section in the nav | `sale-price` component and collection sale exist. No Deals entry. | Partial |
| 13 | Homepage builder | No-code: draft then publish, banners, brand logos, phone bottom bar, "sold" stamp | Strapi CMS (shop-008) | Probably covered, not checked |
| 14 | Phone app feel | PWA meta tags and a bottom nav (Favorites / Deals / Rewards / Account) | Wishlist page exists. No bottom nav found. | Partial |

## Where Next Pull is already ahead

Missing lists, Collector Disk and the collection tracker, swaps with middleman custody, chat, blog, pre-orders, a deeper category menu, and two languages (Arabic and English).
