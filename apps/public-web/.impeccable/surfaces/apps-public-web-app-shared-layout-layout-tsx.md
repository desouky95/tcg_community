---
version: 1
slug: "apps-public-web-app-shared-layout-layout-tsx"
primary_target: "apps/public-web/app/(shared-layout)/layout.tsx"
related_targets: ["packages/ui-web/src/components/next/public-header/index.tsx"]
---

# Storefront header search

Mode: Operate.

Collectors can search for products from any page using the shared storefront shell.

## Direction contract

The selected mockup places a compact search field immediately before the cart in the desktop utility group. The field is 17 rem wide and uses the 44 px compact control height. It uses the shared input, a magnifier submit control, and the existing navigation palette. Below the desktop breakpoint the input fills its own row under the logo and utilities. English and Arabic copy follow the header direction. Submitting opens Shop results with a shareable URL and a removable search term.

Typing reveals an anchored panel with up to five product links and a fixed View all results footer. Small thumbnails help identify products. A short transition connects the panel to the input, and reduced motion uses an immediate reveal. On short screens the results scroll independently so the footer remains reachable.
