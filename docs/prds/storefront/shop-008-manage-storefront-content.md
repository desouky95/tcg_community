# SHOP-008: Manage storefront content


## Outcome and scope

An authorized editor publishes storefront content.

## Requirements

- The shared storefront footer has a curated list of links to Shop, Blog and Collector Disk. Strapi continues to manage the full header menu.
- A Support column beside the footer navigation shows the support phone (`tel:`) and email (`mailto:`) from Medusa store metadata `support_phone` and `support_email`, edited in the Customer support widget on Medusa Admin > Settings > Store, which validates both values. Saving an empty field removes that key. A missing value hides its row; when both are missing the column is hidden. Contact values render left-to-right in Arabic. The storefront caches them for hours.
- The footer's bottom row ends with icon links to the Facebook, Instagram, TikTok, YouTube and X profiles stored in store metadata `social_facebook`, `social_instagram`, `social_tiktok`, `social_youtube` and `social_x`. Admins edit them in the same widget, which accepts only full `https://` links; the Store API drops any other value. Each icon is a 44px target labelled with the network name in English or Arabic and opens in a new tab. Unset networks are hidden, and the row is hidden when none are set. Icons come from `simple-icons`.
- A light order-help strip links to published shipping, returns and pre-order documents. It shows only on the home page and commerce routes (`/`, `/shop`, `/categories`, `/collections`, `/checkout`, `/wishlist`, `/account/orders` and their subpaths). On every other route those three policies move into the compact legal row instead. The strip uses three columns on wider screens and stacked rows on mobile. Below it, a navy section shows the official reversed logo, the signature-green tagline and navigation. Footer links change color on hover and keyboard focus. The layout supports Arabic RTL and minimum 44px link targets. Remaining policies appear once in a wrapping row. Signup, checkout and account links retain their full document names.
- A first-visit cookie notice, shown in the visitor's language, explains that only necessary cookies are used and links to the cookie policy. Accept stores a `cookie_notice=accepted` cookie for one year and hides the notice. There is no preference center because the cookie policy lists no optional cookies. The root layout reads the cookie on the server and renders the notice in the first HTML response, so it paints with the page instead of after hydration.
- Storefront fonts (Manrope, Sora, Noto Sans Arabic) are self-hosted through `next/font` in the root layout and fill the `--font-brand`, `--font-display` and `--font-mono` tokens, so no external font stylesheet blocks rendering. Noto Sans Arabic is not preloaded.
- The footer includes localized links to all nine business-approved legal documents. Version 0.1 in both languages incorporates the owner's 2026-12-01 approved business answers from `docs/legal/review/commercial-decisions.md` and contains no `TODO(confirm)` placeholders or draft banners. Business approval does not establish counsel approval. Unapproved versions, version mismatches and any text containing a placeholder or draft banner stay unavailable.

- Referenced application configuration reads root `.env` names directly: `BACKEND_*`, `CMS_*`, `PUBLIC_WEB_* / NEXT_PUBLIC_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Native Medusa product types `Coming Soon` and `Pre-order` are created idempotently by `seed-product-availability-types.ts` during `medusa db:migrate`; the same file can be run with `medusa exec ./src/migration-scripts/seed-product-availability-types.ts`. Assign these exact type values in Medusa Admin product organization. Product publication remains separate: publish and assign the sales channel to make a product visible. Pre-order variants require available stock or enabled backorders. CMS missing-list metadata and media remain independent of these availability types.

- Medusa search and workflow integrations retain typed query and logger dependencies during production builds.

- The storefront caches published homepage and transition content with the Next.js hours profile. Strapi publish, unpublish, and delete webhooks expire both reads on demand.
- Homepage collection products use a two-minute revalidation interval. Missing-list visuals retain the minutes profile, with outage fallback outside the cache.
- Strapi uploads to DigitalOcean Spaces carry `Cache-Control: public, max-age=31536000, immutable`; file names are hashed, so a replaced image gets a new URL. Files uploaded before this setting need their metadata updated once in Spaces.

- Strapi owns editorial content and publication; Next.js displays published content only.
- Storefront Navigation sections accept an optional destination (path, category, or collection). A valid destination makes the section label a direct link instead of a dropdown, using the section's English and Arabic labels. Leave destination unset for the existing groups and promotion menu.
- Each Navigation Group has two independent switches, both off by default. `showLinksOnlyDesktop` hides the group title above its links in the desktop dropdown. `showLinksOnlyMobile` lists the links directly under the open section in the slide-out menu (below 64rem), without the group's own accordion. The View all link stays, and the group label remains required because it names the links for screen readers. They suit sections with one group; several groups without titles read as one list. The switches do nothing on groups inside a Link Index page section.
- Editors create a Listing Banner per category or collection: `kind`, a Medusa category or collection from its picker, and an image. Only published entries show; the most recently published one wins.
- Editors can create a Category Chips entry for the shop page or for one category page: `page`, the Medusa category when `page` is `category`, and an ordered list of chips, each with a Medusa category and an optional custom label. On the shop entry, `hideForFilters` picks product attribute filters, such as release Pre-order or deal Sale; the shop hides the chips while any of them is active. Entries are optional; see SHOP-002 for the Medusa fallback. The most recently published entry for a page wins.
- Navigation Link destinations pick Medusa data instead of typed values: `category` uses a searchable Medusa category picker and `collection` the collection picker. `path`, `category` and `collection` links take optional product attribute filters chosen from Medusa attributes and their values; the storefront appends each as an `attr=<handle>:<value>` parameter, such as `/categories/football-cards?attr=competition:Premier%20League`. An attribute can hold several values, ticked together in one searchable list. Values no longer in Medusa are flagged in the editor. All Medusa pickers use Strapi's own field components: a label, hint and validation message, one searchable dropdown that loads more results as it scrolls, and a clear button. The saved value stays until the editor picks another or clears it, and a deleted category or collection shows a message. A Navigation Link shows only the field for its `kind`: `path`, category or collection; saving clears the hidden ones. Malformed filters are dropped without hiding the menu.
- The Navigation Link image field remains in Strapi, but the storefront does not display it.
- Editors create Pages and Blogs with English and Arabic titles and bodies, then select one from a matching Navigation Link type. Pages appear at `/pages/{slug}`. Blogs have English and Arabic routes at `/blog/{slug}/en` and `/blog/{slug}/ar`. Existing `/blog/{slug}` links redirect to the visitor’s saved language, defaulting to English. Both have an ordered `sections` dynamic zone of `editorial.markdown` (English and Arabic Markdown) and `editorial.products` (optional English and Arabic heading plus Strapi Product relations). When sections exist they replace the legacy body fields; otherwise each language displays legacy Markdown, then Blocks, then the other language, keeping that language's text direction. Blocks made only of plain-text paragraphs that contain Markdown syntax (pasted Markdown) render as Markdown. A Blog must have visible English and Arabic body content to publish. The publish check uses sections when present and otherwise uses the legacy fields.
- Blog sections also support Cards with embedded profiles, bilingual specialties and highlights, optional images, addresses and labeled links. Populated highlights appear under a visible localized “What to look for” label. An optional map search opens an in-page Google map on request. Cards without new fields remain readable. Callout, CTA, FAQ and Gallery provide additional sections. Gallery images use localized alt text, captions and available Strapi image sizes. Editors can add bilingual headings to Markdown sections and enable a collapsible table of contents. A leading untitled Markdown intro appears before the contents. Manual Products picks use Medusa pricing and availability.
- Markdown renders GitHub-flavoured syntax (tables, strikethrough, task lists, autolinks, footnotes). Raw HTML is never rendered. Text stays at a 68ch reading measure; product sections break out to the page width as a horizontal, scroll-snapping rail of standard storefront product cards with Medusa prices. Missing products are skipped, an all-missing section is hidden, and a Medusa outage shows a localized unavailable message.
- Blog posts show the publication date and an estimated read time (200 words per minute, minimum one minute) under the title.
- From the desktop breakpoint, the blog post header can span up to 64rem, with a 3rem headline. Arabic headlines use more line spacing and default letter spacing.
- Blogs have optional `excerptEn`/`excerptAr` (max 280 characters) and an optional cover image.
- Blog posts end with a localized "Share this post" row: Facebook, X and WhatsApp share links (new tab), a copy-link button that announces success or failure, and the device share sheet where the browser supports it. Controls are 44px and labelled in English or Arabic. The shared link is the post's canonical URL, using `NEXT_PUBLIC_STOREFRONT_URL` when set and the browser's origin otherwise.
- Blog posts publish Open Graph and X card metadata: title, excerpt as description, cover image, publication time, locale and, when `NEXT_PUBLIC_STOREFRONT_URL` is set, the canonical URL. Metadata follows the URL language. Each article URL has a self-canonical and reciprocal English and Arabic hreflang, and both URLs appear in the sitemap when the storefront origin is configured. The article language link and share controls use localized URLs. Both URLs share one Strapi comment thread.
- The sitemap also lists the home page, `/shop`, `/blog`, every published product, and the enabled categories and collections that contain a product. If Medusa is unavailable, only the catalogue entries are left out.
- The sitemap also lists `/collector-disk`. `/robots.txt` allows crawling, points to the sitemap and blocks `/api/` and product URLs with a query string (listing context for breadcrumbs only).
- The `/blog` index has its own title, description and canonical. Blog posts include schema.org `BlogPosting` JSON-LD: headline, excerpt, cover, publication date, language, canonical URL, and Next Pull as author and publisher.
- The root layout sets `metadataBase` from `NEXT_PUBLIC_STOREFRONT_URL`, so relative canonical and Open Graph URLs resolve to the storefront origin.
- Signed-in storefront users (existing Adonis session) can comment on blog posts. Comments use `strapi-plugin-comments`, require moderator approval in the Strapi Comments panel, and pass the plugin's English profanity filter. Only approved, unblocked comments display, oldest first, capped at 100 per post. Visitors who are not signed in see sign-in and sign-up links returning to the comments. Blocked accounts cannot post. A user can post once every 30 seconds per storefront instance. Comments are 2–1,000 characters. Strapi stores only the Adonis user id and public username, never the email. The plugin requires `author.email`, so the storefront sends a non-routable placeholder `user-{id}@comments.invalid`.
- The shared storefront layout wraps the blog index, blog posts, and editorial pages. The `/blog` index lists all published posts from newest to oldest in the visitor's language. The newest post is featured with its cover, title, excerpt and date. Older posts appear as rows with an optional cover thumbnail, title, two-line excerpt and date. Excerpts fall back to the other language. If Strapi returns 404 for `/api/blogs` (CMS deployed without the Blog type), the index shows the empty state instead of failing the build. The index reads cookies before Strapi, so it renders at request time with the runtime Strapi token; the Docker build has no token and Strapi returns 403 there.
- The storefront renders only published page and blog content. Navigation references to missing or unpublished entries are omitted.
- Editors place, reorder, retitle or remove the homepage reviews with the Customer Reviews section (`section.customer-reviews`, SHOP-012) in the Homepage `sections`; without it, no reviews show. It lists approved reviews of customers' orders and of Next Pull itself, not of products. It shows the average (from the newest 100), the number of reviews and the newest 12 in a carousel with an optional photo, stars, text, name and, for reviews sent from an order, a "Verified buyer" badge («مشترٍ موثّق»). It has no form, and is hidden while there are no reviews or if Strapi fails. Cards share one height and order: stars, up to five lines of text, then the name, badge and a small photo. "Read more" («اقرأ المزيد») appears only on cut text; it and the photo open the full review with the uncropped photo. Each card follows the direction of its review's language.
- Editors manage these in Strapi under Customer Review. Customers' reviews arrive as drafts: publish to approve, delete to reject. Editors can also add reviews they received elsewhere. Strapi sets `verifiedBuyer` only for reviews sent from an order. The API never returns `customerId` or `orderId`.
- Customers review an order on its details page, signed in or as a guest with a tracking link; canceled orders cannot be reviewed. The server reads the order through the same ownership or token check as the page. Any signed-in customer who is not blocked can also review Next Pull itself once, from the Profile tab of `/account`, without the badge. A review has 1–5 stars, a public name (60 characters), 2–600 characters of text and an optional photo. Strapi always saves it as a draft and refuses a second one for the same order, or a second general one from the same customer, with HTTP 409. After sending, local storage hides the button in that browser. The form is in English, like the order and account pages around it. Closing it keeps the rating, name and text until the page is left; the photo must be chosen again.
- The browser redraws the photo as a JPEG of at most 1280 pixels, which also removes its location data. Strapi accepts only a JPEG of up to 1 MB and stores it in the media library before approval, at a public but unguessable address. Deleting a review leaves its photo in the media library; delete it there too.
- The forms show only when `PUBLIC_WEB_STRAPI_REVIEWS_TOKEN` is set: a custom Strapi API token with only Customer Review → create. `PUBLIC_WEB_STRAPI_API_TOKEN` needs Customer Review → find, which a read-only token includes. Keep the Public and Authenticated roles without Customer Review permissions.
- The footer's Explore group links to `/pages/about-us` ("About us", «من نحن») only while a CMS Page with the slug `about-us` is published.
- Editorial pages have their own title, canonical URL and Open Graph tags in the visitor's language. The description is the opening text of the first Markdown section, or of the older body when the page has no sections, cut at a word near 160 characters, and is omitted when there is none. The sitemap lists up to 100 published pages.
- A page that fails to load, such as when the API is down, shows a bilingual message with Try again and a homepage link (`apps/public-web/app/error.tsx`). It does not cover a failure in the root layout, which loads the Medusa regions.
- Missing or unpublished blog slugs return HTTP 404 for both language URLs and the legacy URL. The proxy checks the published slug before the article streams. The 404 uses the requested language and links back to the Blog index. A failed CMS availability check returns HTTP 503.
- In Dev Compose, the storefront fetches Strapi content over the Compose network and serves browser-facing media URLs using the public Strapi origin.
- If optional page-transition content is unavailable, the shared storefront layout still renders without transition images. Transition images download on the visitor's first interaction, not on page load, and any number of images can be published.
- Editors switch the seasonal theme with the Strapi "Seasonal Theme" single type: publish turns it on and unpublish turns it off, with no deploy. When published, the shared layout shows the `@tcg/ui-web` `SeasonalBanner`: a navy garland of bulbs twinkling on independent rhythms above the header on every shared-layout page with an optional message (`message_ar` for Arabic, falling back to `message`; blank messages show the garland alone) and, when `snow` is on, the homepage hero alone gets a canvas `Snowfall` (depth-sized flakes with sway and slow wind gusts, drawn at 1x density, no pointer input, paused offscreen); shop, account and checkout never show snow. Both are `aria-hidden`; under `prefers-reduced-motion` the snow shows one still frame and the lights stop animating. If `logo` is set, the header shows it in place of the animated brand logo, with `logo_dark` in the dark theme (falling back to `logo`); upload the designer's supplied holiday artwork, never a retyped or altered wordmark. If the entry is unpublished or Strapi fails, nothing renders and the standard logo returns.
- Editors arrange hero and selected-product sections in the homepage dynamic zone. Product details and prices remain owned by Medusa.
- Standard cards in homepage collection sections use a four-line scrollable title area at phone widths and wrap the full title at wider widths.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.

- Editors can add a latest-products section and choose its Medusa collection using authenticated collection search. Products are ordered newest first and limited by the editor.

- Medusa product creations and updates synchronize only the Medusa ID, handle and title to Strapi, with unique product handles and retryable failures, so editors can select products. Variants and other catalog fields are not synchronized; they remain owned by Medusa, as do prices, inventory and storefront product type.
- Storefront classification reads Medusa product metadata (`type: "missing_list"`); editors add pack thumbnails and sticker images to the corresponding CMS records.

- Authorized Medusa administrators can sync an individual product to Strapi from the product details page.
- Policy pages keep their top-level URLs (`/privacy-policy`) through a rewrite in `next.config.ts` to `/legal/<slug>`, so any other unknown top-level URL returns HTTP 404 with `app/not-found.tsx` inside the storefront header and footer.
- Sign-in and sign-up links under blog comments carry `rel="nofollow"`.

## Acceptance and verification

- Customer Reviews section: add it to the Homepage in Strapi and publish; verify it shows in the chosen place with its English and Arabic headings, in each `theme`. Remove it and publish; verify the reviews disappear.
- Customer reviews: publish a one-word review, a 600-character one, an Arabic one and one with a tall photo. Verify equal card heights on desktop and phone, and open the full review by mouse and keyboard.
- Customer reviews: send one with a photo from an order page and one from `/account`. Verify both stay hidden until published in Strapi, then appear on the homepage with the average updated, and that only the order review has the badge. Verify a second review of the same order is refused with the text kept, closing and reopening the form keeps the text, a guest can review through a tracking link, a changed token is refused, canceled orders show no form, and an entry added by an editor shows.
- Publish a Page with the slug `about-us`; verify the footer link appears in English and Arabic, `/pages/about-us` has the page title, description and canonical URL, and `/sitemap.xml` lists it. Unpublish it and verify the link disappears. Verified against a stubbed CMS, except unpublishing.
- Verify `/robots.txt` returns plain text with the sitemap URL, and a blog post passes Google's Rich Results Test as an Article.
- Verify `/sitemap.xml` lists every published product, and only categories and collections that contain one.
- Loading states for the root layout, shared layout and homepage product section use the shared `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck; not checked in a browser because local API hosts did not resolve.
- Set the phone and email in the Store settings Customer support widget, try invalid values, and verify the footer Support column in English and Arabic, then clear each and confirm its row, and finally the column, disappears. Add social links, confirm a non-https value is rejected, and verify the icons at the end of the footer in English and Arabic on desktop and mobile, including keyboard focus and new-tab opening.
- Verify the curated destinations, link hover and focus colors, and footer layout on desktop and mobile in English and Arabic. Publish a menu change and verify the header updates while the footer destinations stay fixed. Turn on `showLinksOnlyDesktop` and `showLinksOnlyMobile` one at a time on a group, publish, and verify only that device drops the group title, in English and Arabic; other groups keep theirs. Verify fallback header navigation when Strapi is unavailable.
- Verify the cookie notice appears on first visit in English and Arabic, links to the matching cookie policy, and stays hidden after Accept and a reload.
- Verify all nine footer legal links render once across the order-help strip and legal row on `/shop` and in the legal row alone on `/blog`, and open their requested language, including when `NEXT_PUBLIC_STOREFRONT_URL` is unset. That optional setting controls canonical metadata, not document availability. Confirm version mismatches and unapproved documents remain unavailable. Confirm no page shows `TODO(confirm)` or a draft banner; counsel review remains pending.

- Publish a section containing only a destination and verify its label navigates on desktop and mobile. Verify draft edits remain hidden, destination removal restores a populated dropdown, and invalid destinations retain normal empty-section filtering.
- Create and publish a bilingual Page with Blocks and a bilingual Blog with Markdown. Include headings, lists, links, and an image in the post. Verify each language renders, a Blog without content in one language cannot publish, and an existing Blocks-only Blog still renders. Select each in a matching Navigation Link and verify the generated route hides drafts and returns not-found for missing or unpublished slugs.
- Publish the buying guide with Cards, Callout, CTA, FAQ and Gallery. Check both routes on desktop and mobile, including RTL, links, images, heading anchors and keyboard navigation. Check legacy redirects, invalid locales, self-canonicals, reciprocal hreflang, localized Open Graph metadata, sitemap entries and the shared comment thread. Confirm legacy copy cannot satisfy publication for a post using sections.
- Send GET and HEAD requests for a missing or unpublished blog slug with and without a language suffix. Verify HTTP 404. Verify a published post returns HTTP 200 for both languages and its legacy URL redirects. Verify the proxy returns HTTP 503 if the CMS lookup fails.
- On a blog post, share to Facebook, X and WhatsApp, copy the link, and use the device share sheet on mobile, in English and Arabic. Check the link preview (title, excerpt, cover) with each network's debugger once deployed, including a post without a cover or excerpt.
- Verify seller cards in both languages, including profiles without optional fields. Open and close the Cairo shop maps in the article, confirm map links remain actionable, and verify the provider frame is requested after a map opens. Check the contents disclosure and confirm the floating WhatsApp trigger clears the mobile article.
- Open `/blog` on desktop and mobile in English and Arabic. Verify publication order, working post links, and the localized empty state. Publish and unpublish a post and verify the index updates after webhook revalidation.
- With more than 100 published posts, verify the index includes posts beyond the first Strapi response.
- Publish a Blog and a Page whose sections combine Markdown and Products. Include a table, strikethrough, a task list and a code block. Verify the order in both languages, the product rail on desktop and mobile, a missing product skipped, and a Medusa outage message. Verify a legacy-only post still renders. Verify a Blog whose Markdown sections lack one language cannot publish.
- Verify the index with and without covers and excerpts, and the post date and read-time line in English and Arabic.
- Signed out, verify the sign-in prompt returns to `#comments`. Signed in, post a comment and verify the review message, that it stays hidden until approved in Strapi, then appears. Verify rejected and blocked comments never display, a second post within 30 seconds is refused, and a blocked account is refused. Verify the Public role cannot create comments directly in Strapi.
- Manually run the availability-type seed twice and verify each type exists once, assign each to a published product, and confirm storefront labels and purchasing behavior. Confirm existing product types and assignments are preserved.

- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- Verify integration with the owning service and its persisted state.
- Warm the storefront cache, publish or unpublish a homepage or transition entry, and verify the next fresh server request reflects the change. Repeat with an invalid bearer secret and verify the webhook returns HTTP 401.
- Publish the Seasonal Theme entry and verify the lights strip, message and snow appear on the next request. Verify snow appears only over the homepage hero and not on `/shop` or `/checkout`. Switch `snow` off and verify the hero snow disappears. Upload a holiday `logo` and verify it replaces the header logo in light and dark themes. Unpublish it and verify the storefront looks as before, including the animated logo.
- Open the localhost storefront and verify that local hero, banner and transition images load through the published Strapi port. Verify absolute storage URLs still load from their original hosts.

## UI Page Used

- Shared storefront footer on every page using `apps/public-web/app/(shared-layout)/layout.tsx`.
- Floating WhatsApp button on every shared-layout page, shown only when Store metadata `support_phone` is set; links to `https://wa.me/<digits>`.
- `apps/public-web/app/(shared-layout)/legal/[legalSlug]/page.tsx` — bilingual business-approved policy documents. Policy files are read once and cached with the max profile, since they change only on deploy; the Clear cache button also expires them. Dev draft preview (`?preview=1`) reads the file fresh.

- Strapi Content Manager → Storefront Navigation. Edit the order, English and Arabic labels, destinations, and optional promotional copy. Save a draft, then publish when ready to update the storefront header.
- Medusa Admin product details — native product type selection under organization.
- `apps/public-web/app/(shared-layout)/page.tsx` — renders the published homepage.
- `apps/public-web/app/(shared-layout)/layout.tsx` — uses optional page-transition content.
- Strapi Content Manager — synced Product records and their thumbnail/sticker media.
- Strapi Content Manager → Listing Banner — set category and collection page banners.
- Strapi Content Manager → Category Chips — choose, order and rename the category chips on the shop page and category pages.
- Strapi Content Manager → Pages and Blogs — create and publish bilingual rich-text content.
- `apps/public-web/app/(shared-layout)/blog/page.tsx` — featured newest post plus older post rows. The Blog segment displays its own loading placeholder while localized content resolves.
- Strapi admin → Comments — approve, reject and block blog comments.
- `apps/public-web/app/(shared-layout)/pages/[slug]/page.tsx` and `apps/public-web/app/(shared-layout)/blog/[slug]/[locale]/page.tsx` — render published editorial content in the shared layout.

## Backend API Route Used

- `GET /api/customer-reviews` (published) and `POST /api/customer-reviews` (always a draft) — Strapi, called by the storefront server.
- `GET /api/v1/account/commerce/orders/:id` and `GET /api/v1/auth/commerce/track/:orderId?t=` — whether the shopper may review the order.
- Native Medusa Admin `GET /admin/stores/:id` and `POST /admin/stores/:id` — the store settings widget reads and writes the support metadata.
- Medusa Store API `GET /store/support-contact` — returns `{ phone, email, social: { facebook, instagram, tiktok, youtube, x } }` from store metadata, `null` when unset or, for social links, not `https://`.
- `GET /api/listing-banners` — returns published Listing Banners. Grant the storefront API token permission to find Listing Banner on each environment.
- `GET /api/category-chip-rows` — returns published Category Chips. Grant the storefront API token permission to find Category Chips on each environment.
- `GET /api/storefront-navigation` — returns the published Strapi navigation document. Grant the storefront API token permission to find Storefront Navigation.
- `GET /api/pages` and `GET /api/blogs` — return published editorial content. Grant the storefront API token permission to find Pages and Blogs.
- The blog index requests titles, slugs, publication dates, excerpts and covers from `GET /api/blogs` in counted pages ordered by publication date. Entry requests populate `sections` (products limited to `medusaId`), nested Blog section data, and the Blog cover.
- Before rendering or redirecting a blog article URL, the storefront proxy queries `GET /api/blogs` for the exact slug with published status, one result, and no populated relations or media.
- `GET /sitemap.xml` lists both localized routes for each published Blog.
- `GET /api/comments/api::blog.blog:{documentId}/flat` and `POST /api/comments/api::blog.blog:{documentId}` — list approved comments and post a comment server-side with `PUBLIC_WEB_STRAPI_COMMENTS_TOKEN`, a custom token limited to the Comments find and create actions. Do not grant the Public or Authenticated role these permissions.
- Adonis `GET /auth/me` — resolves the signed-in commenter.
- Medusa Store API `GET /store/products?id=…` — prices and thumbnails for editorial product rails.
- Native Medusa Admin product type and product update APIs — maintain and assign availability types.
- `POST /api/revalidate/strapi` — expires the published Strapi storefront content cache after an authenticated webhook. Configure the webhook URL in Strapi and subscribe to entry publish, unpublish, and delete. Set its Authorization header to `Bearer <secret>` and set the same value in the storefront runtime as `PUBLIC_WEB_STRAPI_WEBHOOK_SECRET`. It responds with `{ event, revalidated }` so the Strapi delivery log shows whether the cache was expired.
- `POST /api/revalidate` — expires every cached storefront page and `use cache` entry, including Medusa store data such as support contact. Use the same `Bearer <secret>` header; meant for manual operator use.
- Medusa `POST /admin/storefront-cache` — admin-only proxy behind the Clear cache button on Settings > Store. Calls the storefront `POST /api/revalidate` with `BACKEND_STOREFRONT_REVALIDATE_SECRET` (same value as `PUBLIC_WEB_STRAPI_WEBHOOK_SECRET`) against `BACKEND_STOREFRONT_INTERNAL_URL`, falling back to `BACKEND_STOREFRONT_URL`. Dev Compose sets the internal URL to `http://public-web:3000`, because `localhost` inside the backend container is not the storefront.
- `POST /api/revalidate/medusa` — called by the Medusa `revalidate-storefront` subscriber with `{ event }` on product, variant, option, type, tag, attribute, category, collection, price-list, inventory and region events. Maps the event to cache tags (`medusa:products`, `medusa:categories`, `medusa:regions`) and expires them with `revalidateTag(tag, { expire: 0 })`, so the next visitor gets fresh catalog data. Same `Bearer <secret>` and storefront origin as the admin proxy; without them the subscriber logs a warning and caches expire on their own lifetime. Promotions and store settings emit no Medusa events, so promotion badges and support contact still refresh on their lifetime or the Clear cache button. Responds with `{ event, tags }`.
- `GET /api/homepage` — retrieves published homepage sections.
- `GET /api/seasonal-theme` — returns the published seasonal theme, or 404 when unpublished (theme off). Grant the storefront API token permission to find Seasonal Theme.
- `POST /admin/products/:id/sync-cms` — synchronizes one product to Strapi.
- Medusa `product.created` and `product.updated` events — synchronize the Medusa ID, handle and title to Strapi.
- Strapi Content API: `GET /api/products` — provides product media to storefront cards.
- Medusa Store API: `GET /store/products` — provides product metadata for card classification.
- Medusa Store API: `GET /store/products`, `GET /store/product-categories` and `GET /store/collections` — catalogue entries in the sitemap.

## Related Files
- apps/cms/src/api/customer-review/
- apps/public-web/src/components/customer-reviews/
- apps/cms/src/components/section/customer-reviews.json
- apps/public-web/src/lib/cms/customer-reviews.server.ts
- apps/public-web/src/lib/cms/customer-review-actions.ts
- packages/ui-web/src/components/patterns/star-rating/index.tsx
- apps/public-web/app/not-found.tsx
- apps/public-web/src/components/editorial/blog-comments.tsx
- apps/public-web/app/robots.ts
- packages/ui-web/src/components/primitives/brand-logo/index.tsx

- packages/ui-web/src/components/patterns/public-footer/index.tsx
- packages/ui-web/src/components/patterns/whatsapp-button/index.tsx
- packages/ui-web/src/components/next/public-shell/index.tsx
- apps/public-web/app/(shared-layout)/layout.tsx
- packages/ui-web/src/components/patterns/seasonal-banner/index.tsx
- packages/ui-web/src/components/patterns/seasonal-banner/snowfall.tsx
- apps/public-web/app/(shared-layout)/page.tsx
- packages/ui-web/src/tokens.css
- packages/ui-web/src/components/next/public-header/index.tsx
- packages/ui-web/src/components/next/storefront-navigation/index.tsx
- apps/public-web/src/lib/cms/homepage.server.ts
- apps/cms/src/api/seasonal-theme/content-types/seasonal-theme/schema.json
- packages/strapi-client/src/generated/client.ts
- apps/public-web/src/components/footer-navigation.tsx
- apps/public-web/src/components/commerce-route.tsx
- apps/backend/src/api/store/support-contact/route.ts
- apps/backend/src/admin/widgets/store-support-contact.tsx
- packages/ui-web/src/components/next/public-shell/index.tsx
- apps/public-web/src/components/cookie-notice.tsx
- apps/public-web/app/layout.tsx
- apps/public-web/src/components/legal-links.tsx
- apps/public-web/src/lib/legal/publication.ts
- apps/public-web/src/lib/legal/documents.ts
- docs/legal/review/legal-approval-checklist.md
- docs/legal/policies/en/*.md
- docs/legal/policies/ar/*.md
- apps/public-web/tests/legal-documents.test.mjs

- apps/cms/scripts/import-storefront-navigation.mjs
- apps/cms/src/api/storefront-navigation/content-types/storefront-navigation/schema.json
- apps/cms/src/components/navigation/
- apps/cms/src/api/listing-banner/
- apps/cms/src/api/category-chip-row/
- apps/cms/src/components/navigation/category-chip.json
- apps/public-web/src/lib/catalog/category-chips.server.ts
- apps/public-web/src/lib/catalog/listing-banner.server.ts
- apps/cms/src/api/page/
- apps/cms/src/api/blog/
- apps/cms/src/components/editorial/
- apps/public-web/src/components/editorial/blog-sections.tsx
- apps/public-web/src/components/editorial/blog-map.tsx
- apps/public-web/app/sitemap.ts
- apps/public-web/next.config.ts
- apps/public-web/proxy.ts
- apps/cms/src/api/blog/content-types/blog/lifecycles.ts
- apps/public-web/src/lib/cms/editorial.server.ts
- apps/public-web/src/components/editorial-content.tsx
- apps/public-web/app/error.tsx
- apps/public-web/src/components/editorial/
- apps/public-web/app/(shared-layout)/blog/_components/blog-post-entries.tsx
- apps/public-web/src/lib/cms/comments.server.ts
- apps/public-web/src/lib/cms/comment-actions.ts
- apps/public-web/src/lib/clients/adonis.server.ts
- apps/public-web/.impeccable/surfaces/apps-public-web-app-shared-layout-blog-page-tsx.md
- apps/cms/src/components/editorial/
- apps/cms/config/plugins.ts
- apps/public-web/src/components/editorial-page.tsx
- apps/public-web/app/(shared-layout)/pages/[slug]/page.tsx
- apps/public-web/app/(shared-layout)/blog/[slug]/[locale]/page.tsx
- apps/public-web/app/(shared-layout)/blog/page.tsx
- apps/public-web/src/lib/catalog/storefront-navigation.server.ts
- apps/public-web/src/components/homepage-product-section.tsx
- apps/backend/src/migration-scripts/seed-product-availability-types.ts
- apps/backend/src/modules/card-catalog/service.ts
- apps/backend/src/modules/collection-sale/service.ts
- apps/public-web/app/(shared-layout)/checklists/page.tsx
- apps/public-web/app/api/revalidate/strapi/route.ts
- apps/public-web/app/api/revalidate/route.ts
- apps/public-web/src/lib/revalidate-auth.server.ts
- apps/backend/src/api/admin/storefront-cache/route.ts
- apps/backend/src/admin/widgets/store-storefront-cache.tsx
- apps/public-web/app/api/revalidate/medusa/route.ts
- apps/public-web/src/lib/catalog/medusa-cache-tags.ts
- apps/backend/src/subscribers/revalidate-storefront.ts
- infra/compose.dev.yaml
- apps/public-web/src/lib/catalog/product-card-visuals.server.ts
- .env.example
- apps/public-web/src/lib/cms/homepage.server.ts
- apps/public-web/src/lib/catalog/homepage-product-queries.ts
- apps/public-web/src/lib/catalog/homepage-product-data.ts
- apps/public-web/src/lib/clients/strapi.server.ts
- apps/public-web/src/lib/clients/medusa.ts
- apps/public-web/tests/homepage-product-queries.test.mjs
- apps/cms/tests/medusa-collections.test.cjs
- apps/cms/src/api/homepage/content-types/homepage/schema.json
- apps/cms/src/components/homepage/product-section.json
- apps/cms/src/components/homepage/latest-products.json
- apps/cms/src/plugins/medusa-collections/strapi-server.js
- apps/cms/src/admin/app.tsx
- apps/cms/src/index.ts
- apps/cms/src/admin/components/MedusaPickerInput.tsx
- apps/cms/src/admin/components/MedusaCollectionInput.tsx
- apps/cms/src/admin/components/MedusaCategoryInput.tsx
- apps/cms/src/admin/components/MedusaAttributeFiltersInput.tsx
- apps/backend/src/api/store/product-attributes/route.ts

- apps/backend/src/subscribers/sync-strapi-product.ts
- apps/backend/src/integrations/strapi/product-sync.ts
- apps/backend/src/admin/widgets/product-cms-sync.tsx
- apps/backend/src/api/admin/products/[id]/sync-cms/route.ts
- apps/backend/src/workflows/sync-product-cms.ts
- apps/cms/src/api/product/content-types/product/schema.json
- apps/cms/types/generated/contentTypes.d.ts
- packages/strapi-client/src/generated/types.ts
- apps/cms/src/api/product-variant/content-types/product-variant/schema.json

## After Implementation

- For a directly linked section, add its destination component, select `path` and enter an internal path such as `/shop?sort=newest` (or select a category/collection destination), then save and publish Storefront Navigation. Section labels supply the visible text; destination labels are optional. A valid destination takes precedence over any groups and promotion stored on that section.
- On each target environment, run `node scripts/import-storefront-navigation.mjs --preview` from `apps/cms` with that environment's Medusa settings. Run it with `--draft` to import the previous published menu once. The import preserves existing Strapi entries and leaves the Medusa document available for storefront rollback. Review and publish the draft in Content Manager before switching the storefront.
- Select `path` for a storefront path such as `/shop?sort=newest`, `category` to choose a Medusa category from the category picker, or `collection` to choose a collection from the collection picker. Fill the fields for the selected destination. Group-wide links and promotions are optional. A promotion uses the link labels as its titles and the section's promotion description fields for the body.
- For a filtered link, set the kind, pick the category or collection (or type a path such as `/shop`), then add an attribute under filters and tick its values. Values within one attribute widen results; different attributes narrow them. Existing typed category IDs keep working and show in the new picker.
- For a Pre-orders or Coming Soon menu item, set the kind to `path`, the path to `/shop`, and add the filter Release: `Pre-order` or `Coming Soon`. Use it as a section destination or as any link. Products join and leave the page by their Medusa product type; no category is needed.
- For an Offers menu item, set the kind to `path`, the path to `/shop`, and add the Deal filters to include: `Sale`, `Bundle`, `Clearance`. `Sale` also includes every product discounted by an active sale price list.
- Create and publish a Page or Blog with both languages, then choose it from a Navigation Link after setting the matching kind. For Blogs, add ordered sections with both languages. Keep using the existing Blog document when converting an existing post. Copy or convert the complete visible English and Arabic body before publishing the new sections.
- Deploy the CMS schema and compatible storefront reader before publishing new section types. Configure `NEXT_PUBLIC_STOREFRONT_URL` for production canonical URLs and hreflang. Development Blog metadata defaults to port 3000.
- To add the blog index to Storefront Navigation, publish a path destination pointing to `/blog`.
- Configure `CMS_MEDUSA_BACKEND_URL` and `CMS_MEDUSA_PUBLISHABLE_KEY` for the collection, category and attribute filter pickers. The CMS admin calls `GET /medusa-collections/collections`, `/categories` and `/attributes` (admin only), which read the Medusa Store API. Local development can reuse `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` when the CMS key is unset.
- Verify the existing publish, unpublish, and delete webhook reaches the storefront. Medusa handles revalidate on the normal cache interval.
- Deploy the CMS with `strapi-plugin-comments` and the new schema. In Strapi Settings → API Tokens create a custom token with only Comments `find` and `create`, then set it as `PUBLIC_WEB_STRAPI_COMMENTS_TOKEN` on the storefront. Keep the Public and Authenticated roles without Comments permissions. Grant moderators the Comments Read and Moderate admin permissions.
- Confirm the storefront API token can find Products, so section product relations populate.
- To migrate a post, add a Markdown section with the existing text in both languages. Retain the legacy fields during review so the previous body is recoverable.
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
