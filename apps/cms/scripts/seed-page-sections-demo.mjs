import Medusa from "@medusajs/js-sdk";
import { createRequire } from "node:module";

// Demo content for every SHOP-012 section type, mapped to the 20 mockup sections.
// --preview prints it; --draft writes it into the Homepage *draft* (the live, published homepage is untouched).
const usage = "Usage: SEED_DEMO_DATABASE=<CMS_DATABASE_NAME> node scripts/seed-page-sections-demo.mjs [--preview | --draft] [--force]";
const args = process.argv.slice(2);
const mode = args.find((arg) => arg.startsWith("--") && arg !== "--force") ?? "--preview";
if (!["--preview", "--draft"].includes(mode)) throw new Error(usage);
const force = args.includes("--force");
// Real reels only: fake URLs would embed broken players. Comma-separated Instagram, TikTok or YouTube links.
const videoUrls = (process.env.DEMO_VIDEO_URLS ?? "").split(",").map((url) => url.trim()).filter(Boolean);

async function allPages(load, field) {
  const items = [];
  for (;;) {
    const page = await load({ limit: 100, offset: items.length });
    items.push(...page[field]);
    if (!page[field].length || items.length >= page.count) return items;
  }
}

async function loadStore() {
  const baseUrl = process.env.CMS_MEDUSA_BACKEND_URL;
  const publishableKey = process.env.CMS_MEDUSA_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY;
  if (!baseUrl || !publishableKey) throw new Error("Set the Medusa URL and publishable key for the target store.");
  const sdk = new Medusa({ baseUrl, publishableKey });
  const categories = (
    await allPages((page) => sdk.store.category.list({ ...page, fields: "id,name,handle,parent_category_id,+metadata" }), "product_categories")
  ).filter((category) => category.handle && !category.metadata?.disabled);
  const products = await allPages(
    (page) => sdk.store.product.list({ ...page, fields: "id,+metadata,*type,*categories,variants.inventory_quantity,variants.manage_inventory,variants.allow_backorder" }),
    "products",
  );
  const support = await sdk.client.fetch("/store/support-contact").catch(() => ({}));
  return { categories, products, support };
}

// What each section needs from a product; sources include sub-categories, so counts roll up to every ancestor.
const KINDS = {
  any: () => true,
  missingList: (p) => p.metadata?.type === "missing_list",
  upcoming: (p) => ["Pre-order", "Coming Soon"].includes(p.type?.value),
  soldOut: (p) => p.variants?.length > 0 && p.variants.every((v) => v.manage_inventory && !v.allow_backorder && (v.inventory_quantity ?? 0) <= 0),
};

function withAncestors(product, parent) {
  const seen = new Set();
  for (const { id } of product.categories ?? []) for (let at = id; at && !seen.has(at); at = parent.get(at)) seen.add(at);
  return seen;
}

function counter(store) {
  const parent = new Map(store.categories.map((c) => [c.id, c.parent_category_id ?? null]));
  const counts = new Map();
  for (const product of store.products)
    for (const [kind, test] of Object.entries(KINDS)) {
      if (!test(product)) continue;
      for (const id of withAncestors(product, parent)) counts.set(`${kind}:${id}`, (counts.get(`${kind}:${id}`) ?? 0) + 1);
    }
  return (kind, id) => counts.get(`${kind}:${id}`) ?? 0;
}

/**
 * The category for a section, chosen by what it holds: among categories with one of the given names
 * (stores repeat names, e.g. an empty "Football Cards" under "Missing Lists"), the one with the most matching
 * products; when none of them has any, the store's best category for that kind (with a warning).
 */
function category(store, count, warnings, label, kind, names, { fallback = true } = {}) {
  const wanted = names.map((name) => name.toLowerCase());
  const best = (list) => list.map((c) => [c, count(kind, c.id)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0]?.[0];
  const named = best(store.categories.filter((c) => wanted.includes(c.name.toLowerCase())));
  if (named) return named.id;
  const anywhere = fallback ? best(store.categories) : undefined;
  warnings.push(anywhere
    ? `"${label}": no ${names.join(" / ")} category has matching products; using "${anywhere.name}".`
    : `"${label}": no category has matching products; that section stays hidden until it does.`);
  return anywhere?.id ?? null;
}

/** Product ids under a category (with sub-categories): the manual cards take the first one synced into Strapi. */
function productIdsUnder(store, categoryId) {
  if (!categoryId) return [];
  const parent = new Map(store.categories.map((c) => [c.id, c.parent_category_id ?? null]));
  const under = (id) => { for (let at = id; at; at = parent.get(at)) if (at === categoryId) return true; return false; };
  return store.products.filter((p) => (p.categories ?? []).some((c) => under(c.id))).map((p) => p.id);
}

const header = (headingEn, headingAr, extra = {}) => ({ headingEn, headingAr, ...extra });
const products = (categoryId, extra = {}) => ({ kind: "products", mode: "category", categoryId, limit: 8, ...extra });
const categoryLink = (categoryId, labelEn, labelAr) => (categoryId ? { kind: "category", categoryId, labelEn, labelAr } : undefined);
const item = (icon, titleEn, titleAr, bodyEn, bodyAr, link) => ({ ...(icon && { icon }), titleEn, titleAr, bodyEn, bodyAr, ...(link && { link }) });

const faqEntries = [
  {
    questionEn: "How long does delivery take?",
    questionAr: "كم يستغرق التوصيل؟",
    answerEn: "Cairo and Giza usually arrive in 2–3 working days; other governorates in 3–5.",
    answerAr: "تصل طلبات القاهرة والجيزة عادةً خلال ٢–٣ أيام عمل، وباقي المحافظات خلال ٣–٥ أيام.",
  },
  {
    questionEn: "When do pre-orders ship?",
    questionAr: "متى تُشحن الطلبات المسبقة؟",
    answerEn: "As soon as the product lands with us. We message you before it ships.",
    answerAr: "فور وصول المنتج إلينا، ونراسلك قبل الشحن.",
  },
];

function supportContact(store) {
  const phone = typeof store.support?.phone === "string" ? store.support.phone.replace(/[^\d+]/g, "") : "";
  const email = typeof store.support?.email === "string" ? store.support.email.trim() : "";
  return { phone, email };
}

function sectionName(section) {
  const fallback = section.__component === "section.feature-strip" ? "Trust line" : section.__component.replace("section.", "");
  return (section.header?.headingEn || section.titleEn || fallback).slice(0, 80);
}

async function demo(store) {
  const warnings = [];
  const count = counter(store);
  const cat = (label, kind, names, options) => category(store, count, warnings, label, kind, names, options);
  const cards = cat("Football cards", "any", ["Football Cards", "Cards"]);
  const singles = cat("Chase cards", "any", ["Single Cards", "Singles"]);
  const missing = cat("Missing lists", "missingList", ["Missing Lists", "Missing List"]);
  const drops = cat("Next drops", "upcoming", ["Football Cards", "Cards"]);
  const soldOut = cat("Just sold out", "soldOut", ["Single Cards", "Singles"]);
  const stickers = cat("Stickers", "any", ["Football Stickers", "Stickers", "Albums"]);
  // Not just football must show non-football products, so it never falls back to another category.
  const entertainment = cat("Not just football", "any", ["Entertainment"], { fallback: false });
  const [album, pack, box] = [productIdsUnder(store, stickers), productIdsUnder(store, cards), productIdsUnder(store, singles ?? cards)];
  const { phone, email } = supportContact(store);

  const link = (path, labelEn, labelAr) => ({ kind: "path", path, labelEn, labelAr });
  const sections = [
    // #1 Pick your album
    { __component: "section.card-grid", header: header("Pick your album", "اختر ألبومك", { introEn: "Albums, packs and missing lists, grouped by collection.", introAr: "ألبومات وباكتات وقوائم ناقص، مجمّعة حسب المجموعة.", link: link("/shop", "All collections", "كل المجموعات") }), source: { kind: "collections", sort: "newest", limit: 10 }, layout: "rail", aspect: "portrait" },
    // #2 Missing-list finder
    { __component: "section.variant-board", header: header("Missing a few? Buy only those.", "ناقصك كام؟ اشتري اللي ناقصك بس.", { theme: "dark", introEn: "No more packs full of doubles. Pick your album, tap the numbers you still need, and we send just those stickers.", introAr: "خلاص مفيش باكتات مليانة مكرر. اختر ألبومك، اضغط على الأرقام الناقصة، ونبعتلك الاستيكرات دي بس." }), source: products(missing, { productKind: "missing_list", limit: 3 }), cta: categoryLink(missing, "Browse missing lists", "تصفّح قوائم الناقص"), steps: [item(null, "Pick your album", "اختر ألبومك", "Every current album has a missing list.", "كل ألبوم حالي له قائمة ناقص."), item(null, "Tap your gaps", "حدّد الناقص", "Select the sticker numbers you're missing.", "اختر أرقام الاستيكرات الناقصة."), item(null, "Check out", "ادفع", "Pay in EGP and we deliver.", "ادفع بالجنيه ونوصّلك.")] },
    // #3 Next drops
    { __component: "section.product-showcase", header: header("Next drops", "الإصدارات القادمة", { introEn: "Pre-order now or get alerted the moment it lands.", introAr: "احجز الآن أو اعرف أول ما ينزل." }), source: products(drops, { productType: "upcoming", limit: 5 }), layout: "feature_list" },
    // #4 Why Next Pull (no header)
    { __component: "section.feature-strip", layout: "inline", items: [
      item("card", "Priced in EGP", "بالجنيه المصري", "No conversion, no surprises at checkout.", "بدون تحويل ولا مفاجآت عند الدفع."),
      item("shield", "Official, sealed product", "منتجات أصلية ومغلّفة", "Topps and Panini, straight from the box.", "توبس وبانيني من العلبة مباشرة."),
      item("truck", "Delivery across Egypt", "توصيل لكل مصر", "Tracked from our door to yours.", "متابعة من بابنا لبابك."),
      item("return", "Easy returns", "استرجاع سهل", "Unopened items within 14 days.", "المنتجات غير المفتوحة خلال ١٤ يومًا."),
    ] },
    // #5 Collector Disk teaser (coming soon, no launch date)
    { __component: "section.spotlight", header: header("Your whole collection, in one place.", "مجموعتك كلها في مكان واحد."), badgeEn: "Coming soon", badgeAr: "قريبًا", bodyEn: "Collector Disk is where you'll track every album, swap your doubles and list cards for other collectors.", bodyAr: "كولكتور ديسك هو المكان اللي هتتابع فيه كل ألبوم، وتبدّل المكرر، وتعرض كروتك لجامعين تانيين.", points: [item(null, "Track", "تابع", "Tick off stickers as you stick them.", "علّم على الاستيكرات وأنت بتلزقها."), item(null, "Swap", "بدّل", "Trade doubles with collectors near you.", "بدّل المكرر مع جامعين قريبين منك."), item(null, "List", "اعرض", "Sell the cards you don't need.", "بيع الكروت اللي مش محتاجها.")], source: products(missing ?? stickers, { limit: 3 }), mediaLayout: "fan", ctas: [link("/collector-disk", "See what's coming", "شوف الجديد")] },
    // #6 From the blog
    { __component: "section.card-grid", header: header("From the blog", "من المدونة", { link: link("/blog", "All articles", "كل المقالات") }), source: { kind: "blogs", limit: 3 }, layout: "shelf", aspect: "landscape" },
    // #7 FAQ (shared entries are connected in --draft)
    { __component: "editorial.faq", headingEn: "Questions, answered", headingAr: "أسئلة وأجوبة", introEn: "New to collecting, or just new here? Start with these.", introAr: "جديد في الجمع أو جديد هنا؟ ابدأ من هنا.", items: [{ questionEn: "What is a missing list?", questionAr: "يعني إيه قائمة ناقص؟", answerEn: "A way to buy single stickers for an album. Pick the numbers you still need and we send exactly those.", answerAr: "طريقة لشراء استيكرات فردية لألبومك. اختر الأرقام الناقصة ونبعتلك هي بالظبط." }] },
    // #7b Drop alerts (renders nothing until the phase 3 backend exists)
    { __component: "section.form", header: header("Never miss a drop", "لا تفوّت أي إصدار"), bodyEn: "New releases and restocks, straight to your inbox. No spam.", bodyAr: "الإصدارات الجديدة والمخزون الراجع على بريدك. بدون إزعاج.", listKey: "drops", buttonEn: "Notify me", buttonAr: "نبّهني" },
    // #8 Everything we stock
    { __component: "section.link-index", header: header("Everything we stock", "كل ما نبيعه", { theme: "dark", link: link("/shop", "Shop all", "تسوّق الكل") }), navigation: true },
    // #9 Gifts by budget
    { __component: "section.product-showcase", header: header("Gifts by budget", "هدايا حسب الميزانية", { introEn: "Set a budget and see what fits. Every collector likes a pull.", introAr: "حدّد ميزانيتك وشوف المناسب. كل جامع بيحب السحبة." }), source: products(cards, { sort: "price_asc", limit: 12 }), layout: "grid", controls: "budget", budgetPresets: [500, 1000, 2000, 3000] },
    // #10 Chase cards
    { __component: "section.product-showcase", header: header("Chase cards", "كروت نادرة", { theme: "dark", introEn: "Hall of Famers, numbered parallels and rookies, one card at a time.", introAr: "أساطير وكروت مرقّمة ونجوم صاعدين، كارت كارت." }), source: products(singles ?? cards, { sort: "newest", stock: "in_stock", limit: 12 }), layout: "grid", cardStyle: "collectible", controls: "chips", chips: [categoryLink(singles, "Singles", "كروت فردية"), categoryLink(cards, "All cards", "كل الكروت")].filter(Boolean) },
    // #11 Promo band (placeholder code: replace with a real Medusa promotion before publishing)
    { __component: "section.band", titleEn: "10% off cards and stickers", titleAr: "خصم ١٠٪ على الكروت والاستيكرات", bodyEn: "Use the code at checkout. Applies to marked products.", bodyAr: "استخدم الكود عند الدفع. يسري على المنتجات المحددة.", code: "PULL10", tone: "blue" },
    // #12 Pull of the week (sample story)
    { __component: "section.spotlight", header: header("Pull of the week", "سحبة الأسبوع"), quoteEn: "Third pack of the box and there it was. I actually shouted.", quoteAr: "تالت باكت في البوكس ولقيته. صرخت بجد.", attributionEn: "Sample collector, Cairo · replace with a real pull, with permission", attributionAr: "جامع تجريبي، القاهرة · استبدلها بسحبة حقيقية بإذن صاحبها", source: products(singles ?? cards, { limit: 1 }), mediaLayout: "tilted", ctas: [categoryLink(singles ?? cards, "Shop this set", "تسوّق المجموعة")].filter(Boolean) },
    // #13 Recently viewed
    { __component: "section.product-showcase", header: header("Pick up where you left off", "كمّل من حيث توقفت"), source: { kind: "products", mode: "recently_viewed", limit: 8 }, layout: "rail" },
    // #14 Help strip
    { __component: "section.feature-strip", header: header("Can't find a card?", "مش لاقي كارت؟", { introEn: "Tell us what you're hunting for. We'll check stock and let you know.", introAr: "قولنا بتدوّر على إيه، ونشوف المخزون ونبلّغك." }), layout: "tiles", items: [
      item("phone", "Call us", "اتصل بنا", phone || "Add the support phone", "", phone ? { kind: "contact", contact: `tel:${phone}` } : undefined),
      item("mail", "Email us", "راسلنا", email || "Add the support email", "", email ? { kind: "contact", contact: `mailto:${email}` } : undefined),
      item("truck", "Shipping & delivery", "الشحن والتوصيل", "Where and how fast", "فين وإمتى", link("/shipping-and-delivery-policy", "Shipping")),
      item("return", "Returns & refunds", "الاسترجاع والاسترداد", "How returns work", "طريقة الاسترجاع", link("/refund-and-return-policy", "Returns")),
    ] },
    // #15 Pick your competition
    { __component: "section.card-grid", header: header("Shop by type", "تسوّق حسب النوع", { link: categoryLink(cards, "All football cards", "كل كروت الكورة") }), source: { kind: "categories", parentCategoryId: cards, limit: 8 }, layout: "grid", aspect: "portrait", textOverlay: true },
    // #16 New to collecting? Start here
    { __component: "section.card-grid", header: header("New to collecting? Start here.", "جديد في الجمع؟ ابدأ من هنا.", { introEn: "Three easy ways in, from a first album to a full box.", introAr: "ثلاث طرق سهلة للبداية، من أول ألبوم لبوكس كامل." }), source: { kind: "manual" }, layout: "columns", aspect: "square", items: [
      { titleEn: "Start an album", titleAr: "ابدأ ألبوم", subtitleEn: "Stick it yourself. The cheapest way in, and the classic.", subtitleAr: "لزّقه بنفسك. أرخص بداية والأكثر كلاسيكية.", medusaIds: album, link: categoryLink(stickers, "Shop albums", "تسوّق الألبومات") },
      { titleEn: "Try trading cards", titleAr: "جرّب الكروت", subtitleEn: "A few packs to see if you're hooked.", subtitleAr: "كام باكت تشوف هتحبها ولا لأ.", medusaIds: pack, link: categoryLink(cards, "Shop packs", "تسوّق الباكتات") },
      { titleEn: "Go all in", titleAr: "ادخل بقوة", subtitleEn: "A full box. The best odds of a big pull.", subtitleAr: "بوكس كامل. أحسن فرصة لسحبة كبيرة.", medusaIds: box, link: categoryLink(singles ?? cards, "Shop sealed boxes", "تسوّق البوكسات") },
    ] },
    // #17 Gone in a day
    { __component: "section.product-showcase", header: header("Gone in a day.", "خلص في يوم.", { theme: "dark", introEn: "Singles like these don't sit around. Here is what sold out most recently.", introAr: "الكروت دي مبتقعدش. ده اللي خلص مؤخرًا.", link: categoryLink(singles ?? cards, "See what's still in stock", "شوف المتوفر") }), source: products(soldOut, { stock: "sold_out", limit: 2 }), layout: "grid", cardStyle: "muted" },
    // #18 Not just football
    { __component: "section.spotlight", header: header("Not just football.", "مش كورة بس.", { theme: "accent" }), bodyEn: "Sticker albums and cards from the films and games younger collectors love.", bodyAr: "ألبومات وكروت من الأفلام والألعاب اللي بيحبها الجامعين الصغيرين.", source: products(entertainment, { limit: 4 }), mediaLayout: "shelf", ctas: [categoryLink(entertainment, "Shop Entertainment", "تسوّق الترفيه")].filter(Boolean) },
    // #19 Watch the openings (only with real reels)
    ...(videoUrls.length
      ? [{ __component: "section.card-grid", header: header("Watch the openings", "شاهد الفتح", { theme: "dark", introEn: "Box breaks, big pulls and what's inside every new release.", introAr: "فتح بوكسات وسحبات كبيرة وإيه جوه كل إصدار." }), source: { kind: "manual" }, layout: "rail", aspect: "portrait", items: videoUrls.slice(0, 12).map((videoUrl, index) => ({ titleEn: `Opening ${index + 1}`, titleAr: `فتح ${index + 1}`, videoUrl })) }]
      : []),
    // #20 Most wanted (demand ranking is phase 3; newest missing lists stand in, with an honest heading)
    { __component: "section.product-showcase", header: header("Newest missing lists", "أحدث قوائم الناقص", { theme: "dark", introEn: "Fresh albums with a missing list. Got one? Fill your gaps.", introAr: "ألبومات جديدة ليها قائمة ناقص. عندك واحد؟ كمّل الناقص.", link: categoryLink(missing, "Find my missing stickers", "دوّر على الناقص") }), source: products(missing, { productKind: "missing_list", sort: "newest", limit: 5 }), layout: "ranked" },
  ];
  if (!videoUrls.length) warnings.push('Skipped "Watch the openings": set DEMO_VIDEO_URLS to real reel links to include it.');
  if (!phone || !email) warnings.push("Support phone or email missing from /store/support-contact; the help strip shows a placeholder line.");
  // `name` titles each item in the Strapi dynamic-zone list.
  const named = sections.map((section) => ({ name: sectionName(section), ...section }));
  return { sections: named, faqEntries, warnings };
}

/** Manual cards point at products through the synced Strapi Product: take the first candidate Strapi has. */
async function attachProducts(app, sections, warnings) {
  for (const section of sections)
    for (const card of section.items ?? []) {
      const ids = card.medusaIds ?? [];
      delete card.medusaIds;
      if (!ids.length) continue;
      const synced = await app.documents("api::product.product").findMany({ filters: { medusaId: { $in: ids } }, fields: ["medusaId"] });
      const product = ids.map((id) => synced.find((p) => p.medusaId === id)).find(Boolean);
      if (product) card.product = product.documentId;
      else warnings.push(`No synced Strapi product for "${card.titleEn}"; the card shows text only until products sync.`);
    }
}

const store = await loadStore();
const data = await demo(store);
for (const warning of data.warnings) console.warn(`warning: ${warning}`);

if (mode === "--preview") {
  console.log(JSON.stringify(data, null, 2));
} else {
  const database = process.env.CMS_DATABASE_NAME ?? "";
  if (process.env.SEED_DEMO_DATABASE !== database)
    throw new Error(`Refusing to write: set SEED_DEMO_DATABASE=${database || "<name>"} to confirm the target database (host ${process.env.CMS_DATABASE_HOST ?? "?"}).`);
  const { compileStrapi, createStrapi } = createRequire(import.meta.url)("@strapi/strapi");
  const app = await createStrapi(await compileStrapi()).load();
  try {
    const homepages = app.documents("api::homepage.homepage");
    const draft = await homepages.findFirst({ status: "draft" });
    const published = await homepages.findFirst({ status: "published" });
    // A draft newer than the published version holds an editor's unpublished work.
    const unpublishedWork = draft && published && Date.parse(draft.updatedAt) - Date.parse(published.updatedAt) > 2000;
    if (unpublishedWork && !force)
      throw new Error("The homepage draft has unpublished changes; they were preserved. Publish or discard them, or rerun with --force.");

    const faq = app.documents("api::faq-entry.faq-entry");
    const entryIds = [];
    for (const entry of data.faqEntries) {
      const existing = await faq.findFirst({ filters: { questionEn: entry.questionEn } });
      entryIds.push((existing ?? (await faq.create({ data: entry, status: "published" }))).documentId);
    }
    const faqSection = data.sections.find((section) => section.__component === "editorial.faq");
    faqSection.entries = entryIds;
    const syncWarnings = [];
    await attachProducts(app, data.sections, syncWarnings);
    for (const warning of syncWarnings) console.warn(`warning: ${warning}`);

    const saved = draft
      ? await homepages.update({ documentId: draft.documentId, data: { sections: data.sections } })
      : await homepages.create({ data: { sections: data.sections } });
    console.log(`Wrote ${data.sections.length} demo sections to the homepage draft ${saved.documentId}. The published homepage is unchanged: preview it, then publish or discard the draft in Content Manager.`);
  } finally {
    await app.destroy();
  }
}
