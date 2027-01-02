/* eslint-disable */
// Auto-generated TypeScript types from Strapi schema
// Do not edit manually
// Base types

/**
 * Scalar identifier accepted by the Strapi v5 REST API for relations and media.
 * Strings are treated as documentId; numbers fall back to the legacy numeric id.
 */
export type StrapiID = string | number

/**
 * Where a connected relation lands in an ordered relation list.
 */
export interface RelationPosition {
  before?: StrapiID | undefined
  after?: StrapiID | undefined
  start?: true | undefined
  end?: true | undefined
}

/**
 * Object form of a relation target. Strapi v5 accepts it wherever a plain id is accepted;
 * `locale` / `status` pick the localized or draft version of the target document.
 */
export interface RelationRef {
  documentId?: string | undefined
  id?: number | undefined
  locale?: string | null | undefined
  status?: 'draft' | 'published' | undefined
  position?: RelationPosition | undefined
}

/**
 * Explicit relation operations supported by Strapi v5.
 * See: https://docs.strapi.io/cms/api/rest/relations
 */
export interface RelationOperations {
  connect?: (StrapiID | RelationRef)[] | undefined
  disconnect?: (StrapiID | RelationRef)[] | undefined
  set?: (StrapiID | RelationRef)[] | undefined
}

/**
 * A single relation target: an id, a documentId or a reference object.
 */
export type RelationTarget = StrapiID | RelationRef

/**
 * Relation operations on a to-one field. Strapi keeps one entry in a to-one
 * relation, so `connect` and `set` take at most one target.
 */
export interface ToOneRelationOperations {
  connect?: [] | [RelationTarget] | undefined
  disconnect?: RelationTarget[] | undefined
  set?: [] | [RelationTarget] | undefined
}

/**
 * Cardinality of a relation field, as seen from the field being written.
 * `oneToMany` and `manyToOne` are opposite sides of the same relationship, so the
 * input type follows the kind of the field itself, not of the relationship.
 */
export type RelationKind = 'oneToOne' | 'oneToMany' | 'manyToOne' | 'manyToMany'

/**
 * Input value for a relation field in create/update payloads, shaped by its cardinality:
 * - to-one (`oneToOne`, `manyToOne`): one id or reference, at most one in a list or in connect/set, or null to clear.
 *   Strapi silently keeps only the last entry when a to-one gets more than one, so the types reject that.
 * - to-many (`oneToMany`, `manyToMany`): an id or reference (shorthand for a one-element set), an array of them, the explicit { connect | disconnect | set } form, or null to clear.
 * Passing a plain id or array is equivalent to 'set' — it overwrites existing relations.
 * Without a type argument it accepts every shape, for hand-written helpers that handle any relation.
 */
export type RelationInput<K extends RelationKind = RelationKind> = K extends
  'oneToOne' | 'manyToOne'
  ? RelationTarget | [] | [RelationTarget] | ToOneRelationOperations | null
  : RelationTarget | RelationTarget[] | RelationOperations | null

/**
 * Input value for a single media file field. Accepts a documentId (string) or
 * legacy numeric id.
 */
export type MediaInput = StrapiID | null

/**
 * Input value for a multi-media field. Accepts an array of ids.
 */
export type MultiMediaInput = StrapiID[] | null

export interface MediaFormat {
  ext: string
  url: string
  hash: string
  mime: string
  name: string
  path: string | null
  size: number
  width: number
  height: number
  sizeInBytes: number
}

export interface BaseMediaFormats {
  thumbnail?: MediaFormat
  small?: MediaFormat
  medium?: MediaFormat
  large?: MediaFormat
  [key: string]: MediaFormat | undefined
}

export interface MediaFile {
  id: number
  name: string
  alternativeText: string | null
  caption: string | null
  focalPoint: { x: number; y: number } | null
  width: number | null
  height: number | null
  formats: BaseMediaFormats | null
  hash: string
  ext: string
  mime: string
  size: number
  url: string
  previewUrl: string | null
  provider: string
  createdAt: string
  updatedAt: string
}

/**
 * A locale as returned by the i18n plugin's content API.
 * Shape follows the response validator @strapi/i18n applies to GET /i18n/locales.
 */
export interface I18nLocale {
  id: number
  documentId: string
  name: string
  code: string
  isDefault: boolean
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}

/**
 * The admin user behind `createdBy` / `updatedBy`, as the content API returns it.
 * Only the four attributes admin::user leaves non-private survive sanitization —
 * email, roles and the token fields are private and never sent. The document
 * base fields come with it: Strapi's own guide lists neither documentId nor
 * publishedAt, but a live 5.44 backend returns both.
 */
export interface AdminUser {
  id: number
  documentId: string
  firstname: string | null
  lastname: string | null
  username: string | null
  preferedLanguage: string | null
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}

// Strapi Blocks Editor API Types
// Based on: https://docs.strapi.io/dev-docs/api/document/blocks

/**
 * Main type for Strapi Blocks content
 */
export type BlocksContent = Block[]

/**
 * All possible block types
 */
export type Block = ParagraphBlock | HeadingBlock | QuoteBlock | CodeBlock | ListBlock | ImageBlock

/**
 * Paragraph block - default text block
 */
export interface ParagraphBlock {
  type: 'paragraph'
  children: InlineNode[]
}

/**
 * Heading block - h1 to h6
 */
export interface HeadingBlock {
  type: 'heading'
  level: 1 | 2 | 3 | 4 | 5 | 6
  children: InlineNode[]
}

/**
 * Quote block - blockquote
 */
export interface QuoteBlock {
  type: 'quote'
  children: InlineNode[]
}

/**
 * Code block - preformatted code with optional language
 */
export interface CodeBlock {
  type: 'code'
  language?: string
  children: InlineNode[]
}

/**
 * List block - ordered or unordered (supports nesting)
 */
export interface ListBlock {
  type: 'list'
  format: 'ordered' | 'unordered'
  children: (ListItemBlock | ListBlock)[]
}

/**
 * List item - individual item in a list
 */
export interface ListItemBlock {
  type: 'list-item'
  children: InlineNode[]
}

/**
 * Image block - embedded image
 */
export interface ImageBlock {
  type: 'image'
  image: {
    name: string
    alternativeText?: string | null
    url: string
    caption?: string | null
    width: number
    height: number
    formats?: BaseMediaFormats
    hash: string
    ext: string
    mime: string
    size: number
    previewUrl?: string | null
    provider: string
    provider_metadata?: unknown | null
    createdAt: string
    updatedAt: string
  }
  children: [{ type: 'text'; text: '' }]
}

/**
 * Inline nodes - text formatting and inline elements
 */
export type InlineNode = TextNode | LinkInline

/**
 * Plain text node with optional formatting
 */
export interface TextNode {
  type: 'text'
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikethrough?: boolean
  code?: boolean
}

/**
 * Inline link
 */
export interface LinkInline {
  type: 'link'
  url: string
  children: TextNode[]
}
// Helper types for field and sort options in populate
type _EntityField<T> = Exclude<keyof T & string, '__typename'>
type _SortValue<T> = _EntityField<T> | `${_EntityField<T>}:${'asc' | 'desc'}`

// Apply fields narrowing from populate entry (e.g. populate: { item: { fields: ["title"] } })
type _ApplyFields<TFull, TBase, TEntry> = TEntry extends true
  ? TFull
  : TEntry extends { fields: readonly (infer F extends string)[] }
    ? Pick<TBase, Extract<F | 'id' | 'documentId', keyof TBase>> & Omit<TFull, keyof TBase>
    : TFull

export interface EditorialCallout {
  id: number
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
  /** @minLength 1 */
  bodyEn: string
  /** @minLength 1 */
  bodyAr: string
}

export interface EditorialCard {
  id: number
  /** @minLength 1 */
  titleEn: string
  /** @minLength 1 */
  titleAr: string
  /** @minLength 1 */
  bodyEn: string
  /** @minLength 1 */
  bodyAr: string
  subtitleEn: string | null
  subtitleAr: string | null
  highlightsEn: string | null
  highlightsAr: string | null
  addressEn: string | null
  addressAr: string | null
  mapQuery: string | null
}

export interface EditorialCards {
  id: number
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
}

export interface EditorialCta {
  id: number
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
  /** @minLength 1 */
  bodyEn: string
  /** @minLength 1 */
  bodyAr: string
}

export interface EditorialFaq {
  id: number
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
  introEn: string | null
  introAr: string | null
}

export interface EditorialFaqItem {
  id: number
  /** @minLength 1 */
  questionEn: string
  /** @minLength 1 */
  questionAr: string
  /** @minLength 1 */
  answerEn: string
  /** @minLength 1 */
  answerAr: string
}

export interface EditorialGallery {
  id: number
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
}

export interface EditorialGalleryImage {
  id: number
  /** @minLength 1 */
  altEn: string
  /** @minLength 1 */
  altAr: string
  captionEn: string | null
  captionAr: string | null
}

export interface EditorialLink {
  id: number
  /** @minLength 1 */
  labelEn: string
  /** @minLength 1 */
  labelAr: string
  href: string
}

export interface EditorialMarkdown {
  id: number
  headingEn: string | null
  headingAr: string | null
  bodyEn: string | null
  bodyAr: string | null
}

export interface EditorialProducts {
  id: number
  headingEn: string | null
  headingAr: string | null
}

export interface GeneralPageTransition {
  id: number
}

export interface HomepageBannerStrip {
  id: number
}

export interface HomepageCollectionSection {
  id: number
  collection: string | null
  /** @default 4 */
  limit: number
  heading: string
  description: string | null
  shop_link: string | null
  variant: 'dark' | 'default' | null
}

export interface MissingListMissingList {
  id: number
}

export interface NavigationCategoryChip {
  id: number
  categoryId: string
  label: string | null
}

export interface NavigationGroup {
  id: number
  labelEn: string
  labelAr: string
  /** @default false */
  showLinksOnlyDesktop: boolean | null
  /** @default false */
  showLinksOnlyMobile: boolean | null
}

export interface NavigationLink {
  id: number
  labelEn: string | null
  labelAr: string | null
  kind: 'path' | 'category' | 'collection' | 'page' | 'blog' | 'contact'
  path: string | null
  categoryId: string | null
  collection: string | null
  filters: unknown | null
  contact: string | null
}

export interface NavigationSection {
  id: number
  /** @pattern ^[a-z0-9-]+$ */
  key: string
  labelEn: string
  labelAr: string
  promoDescriptionEn: string | null
  promoDescriptionAr: string | null
}

export interface SectionBand {
  id: number
  /** @maxLength 80 */
  name: string | null
  titleEn: string
  titleAr: string | null
  bodyEn: string | null
  bodyAr: string | null
  code: string | null
  startsAt: string | null
  endsAt: string | null
  /** @default "blue" */
  tone: 'blue' | 'navy' | 'lime' | null
}

export interface SectionCardGrid {
  id: number
  /** @maxLength 80 */
  name: string | null
  /** @default "grid" */
  layout: 'rail' | 'grid' | 'shelf' | 'columns' | 'full'
  /** @default "portrait" */
  aspect: 'portrait' | 'square' | 'landscape'
  /** @default false */
  textOverlay: boolean | null
}

export interface SectionCustomerReviews {
  id: number
  /** @maxLength 80 */
  name: string | null
}

export interface SectionFeatureStrip {
  id: number
  /** @maxLength 80 */
  name: string | null
  /** @default "inline" */
  layout: 'inline' | 'tiles'
}

export interface SectionForm {
  id: number
  /** @maxLength 80 */
  name: string | null
  bodyEn: string | null
  bodyAr: string | null
  listKey: string
  buttonEn: string | null
  buttonAr: string | null
}

export interface SectionLinkIndex {
  id: number
  /** @maxLength 80 */
  name: string | null
  /** @default false */
  navigation: boolean | null
}

export interface SectionProductShowcase {
  id: number
  /** @maxLength 80 */
  name: string | null
  /** @default "rail" */
  layout: 'rail' | 'grid' | 'feature_list' | 'ranked'
  /** @default "standard" */
  cardStyle: 'standard' | 'collectible' | 'muted' | null
  /** @default "none" */
  controls: 'none' | 'budget' | 'chips' | null
  budgetPresets: unknown | null
  /** @default "default" */
  action: 'default' | 'notify_restock' | null
}

export interface SectionSpotlight {
  id: number
  /** @maxLength 80 */
  name: string | null
  badgeEn: string | null
  badgeAr: string | null
  bodyEn: string | null
  bodyAr: string | null
  /** @default "single" */
  mediaLayout: 'single' | 'tilted' | 'fan' | 'shelf' | null
  /** @default "end" */
  mediaSide: 'start' | 'end' | null
  quoteEn: string | null
  quoteAr: string | null
  attributionEn: string | null
  attributionAr: string | null
}

export interface SectionVariantBoard {
  id: number
  /** @maxLength 80 */
  name: string | null
}

export interface SharedItemSource {
  id: number
  /** @default "products" */
  kind: 'products' | 'collections' | 'categories' | 'blogs' | 'manual'
  /** @default "manual" */
  mode:
    'manual' | 'all' | 'collection' | 'category' | 'context' | 'recently_viewed' | 'related' | null
  collection: string | null
  categoryId: string | null
  filters: unknown | null
  /** @default "any" */
  productKind: 'any' | 'normal' | 'missing_list' | null
  /** @default "any" */
  stock: 'any' | 'in_stock' | 'sold_out' | null
  /** @default "any" */
  productType: 'any' | 'pre_order' | 'coming_soon' | 'upcoming' | null
  /** @default "any" */
  offer: 'any' | 'offers' | 'promotion' | 'promo_code' | null
  /** @minimum 0 */
  maxPrice: number | null
  parentCategoryId: string | null
  /** @default false */
  fromPage: boolean | null
  /** @default "manual" */
  sort: 'manual' | 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'most_wanted' | null
  /**
   * @minimum 1
   * @maximum 48
   * @default 8
   */
  limit: number | null
}

export interface SharedMediaItem {
  id: number
  altEn: string | null
  altAr: string | null
  titleEn: string | null
  titleAr: string | null
  subtitleEn: string | null
  subtitleAr: string | null
  badgeEn: string | null
  badgeAr: string | null
  videoUrl: string | null
}

export interface SharedSectionHeader {
  id: number
  headingEn: string
  headingAr: string | null
  introEn: string | null
  introAr: string | null
  /** @default "light" */
  theme: 'light' | 'dark' | 'accent' | null
}

export interface SharedTextItem {
  id: number
  icon:
    | 'truck'
    | 'shield'
    | 'card'
    | 'box'
    | 'phone'
    | 'mail'
    | 'return'
    | 'star'
    | 'chat'
    | 'clock'
    | null
  titleEn: string
  titleAr: string | null
  bodyEn: string | null
  bodyAr: string | null
}

export interface SliderHeroSlider {
  id: number
}

export type EditorialCalloutDz = EditorialCallout & { __component: 'editorial.callout' }
export type EditorialCardsDz = EditorialCards & { __component: 'editorial.cards' }
export type EditorialCtaDz = EditorialCta & { __component: 'editorial.cta' }
export type EditorialFaqDz = EditorialFaq & { __component: 'editorial.faq' }
export type EditorialGalleryDz = EditorialGallery & { __component: 'editorial.gallery' }
export type EditorialMarkdownDz = EditorialMarkdown & { __component: 'editorial.markdown' }
export type EditorialProductsDz = EditorialProducts & { __component: 'editorial.products' }
export type HomepageBannerStripDz = HomepageBannerStrip & { __component: 'homepage.banner-strip' }
export type HomepageCollectionSectionDz = HomepageCollectionSection & {
  __component: 'homepage.collection-section'
}
export type SectionBandDz = SectionBand & { __component: 'section.band' }
export type SectionCardGridDz = SectionCardGrid & { __component: 'section.card-grid' }
export type SectionCustomerReviewsDz = SectionCustomerReviews & {
  __component: 'section.customer-reviews'
}
export type SectionFeatureStripDz = SectionFeatureStrip & { __component: 'section.feature-strip' }
export type SectionFormDz = SectionForm & { __component: 'section.form' }
export type SectionLinkIndexDz = SectionLinkIndex & { __component: 'section.link-index' }
export type SectionProductShowcaseDz = SectionProductShowcase & {
  __component: 'section.product-showcase'
}
export type SectionSpotlightDz = SectionSpotlight & { __component: 'section.spotlight' }
export type SectionVariantBoardDz = SectionVariantBoard & { __component: 'section.variant-board' }
export type SliderHeroSliderDz = SliderHeroSlider & { __component: 'slider.hero-slider' }

/** Create input for EditorialCallout */
export interface EditorialCalloutCreateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
  /** @minLength 1 */
  bodyEn: string
  /** @minLength 1 */
  bodyAr: string
}

/** Update input for EditorialCallout */
export interface EditorialCalloutUpdateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn?: string | undefined
  /** @minLength 1 */
  headingAr?: string | undefined
  /** @minLength 1 */
  bodyEn?: string | undefined
  /** @minLength 1 */
  bodyAr?: string | undefined
}

/** Create input for EditorialCard */
export interface EditorialCardCreateInput {
  id?: number | undefined
  /** @minLength 1 */
  titleEn: string
  /** @minLength 1 */
  titleAr: string
  /** @minLength 1 */
  bodyEn: string
  /** @minLength 1 */
  bodyAr: string
  subtitleEn?: string | null | undefined
  subtitleAr?: string | null | undefined
  highlightsEn?: string | null | undefined
  highlightsAr?: string | null | undefined
  addressEn?: string | null | undefined
  addressAr?: string | null | undefined
  mapQuery?: string | null | undefined
  image?: MediaInput | undefined
  links?: EditorialLinkCreateInput[] | undefined
}

/** Update input for EditorialCard */
export interface EditorialCardUpdateInput {
  id?: number | undefined
  /** @minLength 1 */
  titleEn?: string | undefined
  /** @minLength 1 */
  titleAr?: string | undefined
  /** @minLength 1 */
  bodyEn?: string | undefined
  /** @minLength 1 */
  bodyAr?: string | undefined
  subtitleEn?: string | null | undefined
  subtitleAr?: string | null | undefined
  highlightsEn?: string | null | undefined
  highlightsAr?: string | null | undefined
  addressEn?: string | null | undefined
  addressAr?: string | null | undefined
  mapQuery?: string | null | undefined
  image?: MediaInput | undefined
  links?: EditorialLinkUpdateInput[] | undefined
}

/** Create input for EditorialCards */
export interface EditorialCardsCreateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
  items?: EditorialCardCreateInput[] | undefined
}

/** Update input for EditorialCards */
export interface EditorialCardsUpdateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn?: string | undefined
  /** @minLength 1 */
  headingAr?: string | undefined
  items?: EditorialCardUpdateInput[] | undefined
}

/** Create input for EditorialCta */
export interface EditorialCtaCreateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
  /** @minLength 1 */
  bodyEn: string
  /** @minLength 1 */
  bodyAr: string
  link: EditorialLinkCreateInput
}

/** Update input for EditorialCta */
export interface EditorialCtaUpdateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn?: string | undefined
  /** @minLength 1 */
  headingAr?: string | undefined
  /** @minLength 1 */
  bodyEn?: string | undefined
  /** @minLength 1 */
  bodyAr?: string | undefined
  link?: EditorialLinkUpdateInput | undefined
}

/** Create input for EditorialFaq */
export interface EditorialFaqCreateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
  introEn?: string | null | undefined
  introAr?: string | null | undefined
  entries?: RelationInput<'oneToMany'> | undefined
  items?: EditorialFaqItemCreateInput[] | undefined
}

/** Update input for EditorialFaq */
export interface EditorialFaqUpdateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn?: string | undefined
  /** @minLength 1 */
  headingAr?: string | undefined
  introEn?: string | null | undefined
  introAr?: string | null | undefined
  entries?: RelationInput<'oneToMany'> | undefined
  items?: EditorialFaqItemUpdateInput[] | undefined
}

/** Create input for EditorialFaqItem */
export interface EditorialFaqItemCreateInput {
  id?: number | undefined
  /** @minLength 1 */
  questionEn: string
  /** @minLength 1 */
  questionAr: string
  /** @minLength 1 */
  answerEn: string
  /** @minLength 1 */
  answerAr: string
}

/** Update input for EditorialFaqItem */
export interface EditorialFaqItemUpdateInput {
  id?: number | undefined
  /** @minLength 1 */
  questionEn?: string | undefined
  /** @minLength 1 */
  questionAr?: string | undefined
  /** @minLength 1 */
  answerEn?: string | undefined
  /** @minLength 1 */
  answerAr?: string | undefined
}

/** Create input for EditorialGallery */
export interface EditorialGalleryCreateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn: string
  /** @minLength 1 */
  headingAr: string
  items?: EditorialGalleryImageCreateInput[] | undefined
}

/** Update input for EditorialGallery */
export interface EditorialGalleryUpdateInput {
  id?: number | undefined
  /** @minLength 1 */
  headingEn?: string | undefined
  /** @minLength 1 */
  headingAr?: string | undefined
  items?: EditorialGalleryImageUpdateInput[] | undefined
}

/** Create input for EditorialGalleryImage */
export interface EditorialGalleryImageCreateInput {
  id?: number | undefined
  /** @minLength 1 */
  altEn: string
  /** @minLength 1 */
  altAr: string
  captionEn?: string | null | undefined
  captionAr?: string | null | undefined
  image?: MediaInput | undefined
}

/** Update input for EditorialGalleryImage */
export interface EditorialGalleryImageUpdateInput {
  id?: number | undefined
  /** @minLength 1 */
  altEn?: string | undefined
  /** @minLength 1 */
  altAr?: string | undefined
  captionEn?: string | null | undefined
  captionAr?: string | null | undefined
  image?: MediaInput | undefined
}

/** Create input for EditorialLink */
export interface EditorialLinkCreateInput {
  id?: number | undefined
  /** @minLength 1 */
  labelEn: string
  /** @minLength 1 */
  labelAr: string
  href: string
}

/** Update input for EditorialLink */
export interface EditorialLinkUpdateInput {
  id?: number | undefined
  /** @minLength 1 */
  labelEn?: string | undefined
  /** @minLength 1 */
  labelAr?: string | undefined
  href?: string | undefined
}

/** Create input for EditorialMarkdown */
export interface EditorialMarkdownCreateInput {
  id?: number | undefined
  headingEn?: string | null | undefined
  headingAr?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
}

/** Update input for EditorialMarkdown */
export interface EditorialMarkdownUpdateInput {
  id?: number | undefined
  headingEn?: string | null | undefined
  headingAr?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
}

/** Create input for EditorialProducts */
export interface EditorialProductsCreateInput {
  id?: number | undefined
  headingEn?: string | null | undefined
  headingAr?: string | null | undefined
  products?: RelationInput<'oneToMany'> | undefined
}

/** Update input for EditorialProducts */
export interface EditorialProductsUpdateInput {
  id?: number | undefined
  headingEn?: string | null | undefined
  headingAr?: string | null | undefined
  products?: RelationInput<'oneToMany'> | undefined
}

/** Create input for GeneralPageTransition */
export interface GeneralPageTransitionCreateInput {
  id?: number | undefined
}

/** Update input for GeneralPageTransition */
export interface GeneralPageTransitionUpdateInput {
  id?: number | undefined
}

/** Create input for HomepageBannerStrip */
export interface HomepageBannerStripCreateInput {
  id?: number | undefined
  image?: MediaInput | undefined
  mobileImage?: MediaInput | undefined
  link?: NavigationLinkCreateInput | null | undefined
}

/** Update input for HomepageBannerStrip */
export interface HomepageBannerStripUpdateInput {
  id?: number | undefined
  image?: MediaInput | undefined
  mobileImage?: MediaInput | undefined
  link?: NavigationLinkUpdateInput | null | undefined
}

/** Create input for HomepageCollectionSection */
export interface HomepageCollectionSectionCreateInput {
  id?: number | undefined
  collection?: string | null | undefined
  /** @default 4 */
  limit?: number | undefined
  heading: string
  description?: string | null | undefined
  shop_link?: string | null | undefined
  variant?: 'dark' | 'default' | null | undefined
  banner?: MediaInput | undefined
}

/** Update input for HomepageCollectionSection */
export interface HomepageCollectionSectionUpdateInput {
  id?: number | undefined
  collection?: string | null | undefined
  /** @default 4 */
  limit?: number | undefined
  heading?: string | undefined
  description?: string | null | undefined
  shop_link?: string | null | undefined
  variant?: 'dark' | 'default' | null | undefined
  banner?: MediaInput | undefined
}

/** Create input for MissingListMissingList */
export interface MissingListMissingListCreateInput {
  id?: number | undefined
  pack_images?: MediaInput | undefined
  stickers?: MultiMediaInput | undefined
  product?: RelationInput<'oneToOne'> | undefined
}

/** Update input for MissingListMissingList */
export interface MissingListMissingListUpdateInput {
  id?: number | undefined
  pack_images?: MediaInput | undefined
  stickers?: MultiMediaInput | undefined
  product?: RelationInput<'oneToOne'> | undefined
}

/** Create input for NavigationCategoryChip */
export interface NavigationCategoryChipCreateInput {
  id?: number | undefined
  categoryId: string
  label?: string | null | undefined
}

/** Update input for NavigationCategoryChip */
export interface NavigationCategoryChipUpdateInput {
  id?: number | undefined
  categoryId?: string | undefined
  label?: string | null | undefined
}

/** Create input for NavigationGroup */
export interface NavigationGroupCreateInput {
  id?: number | undefined
  labelEn: string
  labelAr: string
  /** @default false */
  showLinksOnlyDesktop?: boolean | null | undefined
  /** @default false */
  showLinksOnlyMobile?: boolean | null | undefined
  links?: NavigationLinkCreateInput[] | undefined
  viewAll?: NavigationLinkCreateInput | null | undefined
}

/** Update input for NavigationGroup */
export interface NavigationGroupUpdateInput {
  id?: number | undefined
  labelEn?: string | undefined
  labelAr?: string | undefined
  /** @default false */
  showLinksOnlyDesktop?: boolean | null | undefined
  /** @default false */
  showLinksOnlyMobile?: boolean | null | undefined
  links?: NavigationLinkUpdateInput[] | undefined
  viewAll?: NavigationLinkUpdateInput | null | undefined
}

/** Create input for NavigationLink */
export interface NavigationLinkCreateInput {
  id?: number | undefined
  labelEn?: string | null | undefined
  labelAr?: string | null | undefined
  kind: 'path' | 'category' | 'collection' | 'page' | 'blog' | 'contact'
  path?: string | null | undefined
  categoryId?: string | null | undefined
  collection?: string | null | undefined
  filters?: unknown | null | undefined
  contact?: string | null | undefined
  image?: MediaInput | undefined
  page?: RelationInput<'manyToOne'> | undefined
  blog?: RelationInput<'manyToOne'> | undefined
}

/** Update input for NavigationLink */
export interface NavigationLinkUpdateInput {
  id?: number | undefined
  labelEn?: string | null | undefined
  labelAr?: string | null | undefined
  kind?: 'path' | 'category' | 'collection' | 'page' | 'blog' | 'contact' | undefined
  path?: string | null | undefined
  categoryId?: string | null | undefined
  collection?: string | null | undefined
  filters?: unknown | null | undefined
  contact?: string | null | undefined
  image?: MediaInput | undefined
  page?: RelationInput<'manyToOne'> | undefined
  blog?: RelationInput<'manyToOne'> | undefined
}

/** Create input for NavigationSection */
export interface NavigationSectionCreateInput {
  id?: number | undefined
  /** @pattern ^[a-z0-9-]+$ */
  key: string
  labelEn: string
  labelAr: string
  promoDescriptionEn?: string | null | undefined
  promoDescriptionAr?: string | null | undefined
  destination?: NavigationLinkCreateInput | null | undefined
  groups?: NavigationGroupCreateInput[] | undefined
  promo?: NavigationLinkCreateInput | null | undefined
}

/** Update input for NavigationSection */
export interface NavigationSectionUpdateInput {
  id?: number | undefined
  /** @pattern ^[a-z0-9-]+$ */
  key?: string | undefined
  labelEn?: string | undefined
  labelAr?: string | undefined
  promoDescriptionEn?: string | null | undefined
  promoDescriptionAr?: string | null | undefined
  destination?: NavigationLinkUpdateInput | null | undefined
  groups?: NavigationGroupUpdateInput[] | undefined
  promo?: NavigationLinkUpdateInput | null | undefined
}

/** Create input for SectionBand */
export interface SectionBandCreateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  titleEn: string
  titleAr?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
  code?: string | null | undefined
  startsAt?: string | null | undefined
  endsAt?: string | null | undefined
  /** @default "blue" */
  tone?: 'blue' | 'navy' | 'lime' | null | undefined
  link?: NavigationLinkCreateInput | null | undefined
}

/** Update input for SectionBand */
export interface SectionBandUpdateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  titleEn?: string | undefined
  titleAr?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
  code?: string | null | undefined
  startsAt?: string | null | undefined
  endsAt?: string | null | undefined
  /** @default "blue" */
  tone?: 'blue' | 'navy' | 'lime' | null | undefined
  link?: NavigationLinkUpdateInput | null | undefined
}

/** Create input for SectionCardGrid */
export interface SectionCardGridCreateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  /** @default "grid" */
  layout?: 'rail' | 'grid' | 'shelf' | 'columns' | 'full' | undefined
  /** @default "portrait" */
  aspect?: 'portrait' | 'square' | 'landscape' | undefined
  /** @default false */
  textOverlay?: boolean | null | undefined
  header: SharedSectionHeaderCreateInput
  source: SharedItemSourceCreateInput
  items?: SharedMediaItemCreateInput[] | undefined
}

/** Update input for SectionCardGrid */
export interface SectionCardGridUpdateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  /** @default "grid" */
  layout?: 'rail' | 'grid' | 'shelf' | 'columns' | 'full' | undefined
  /** @default "portrait" */
  aspect?: 'portrait' | 'square' | 'landscape' | undefined
  /** @default false */
  textOverlay?: boolean | null | undefined
  header?: SharedSectionHeaderUpdateInput | undefined
  source?: SharedItemSourceUpdateInput | undefined
  items?: SharedMediaItemUpdateInput[] | undefined
}

/** Create input for SectionCustomerReviews */
export interface SectionCustomerReviewsCreateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  header: SharedSectionHeaderCreateInput
}

/** Update input for SectionCustomerReviews */
export interface SectionCustomerReviewsUpdateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  header?: SharedSectionHeaderUpdateInput | undefined
}

/** Create input for SectionFeatureStrip */
export interface SectionFeatureStripCreateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  /** @default "inline" */
  layout?: 'inline' | 'tiles' | undefined
  header?: SharedSectionHeaderCreateInput | null | undefined
  items?: SharedTextItemCreateInput[] | undefined
}

/** Update input for SectionFeatureStrip */
export interface SectionFeatureStripUpdateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  /** @default "inline" */
  layout?: 'inline' | 'tiles' | undefined
  header?: SharedSectionHeaderUpdateInput | null | undefined
  items?: SharedTextItemUpdateInput[] | undefined
}

/** Create input for SectionForm */
export interface SectionFormCreateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
  listKey: string
  buttonEn?: string | null | undefined
  buttonAr?: string | null | undefined
  header: SharedSectionHeaderCreateInput
}

/** Update input for SectionForm */
export interface SectionFormUpdateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
  listKey?: string | undefined
  buttonEn?: string | null | undefined
  buttonAr?: string | null | undefined
  header?: SharedSectionHeaderUpdateInput | undefined
}

/** Create input for SectionLinkIndex */
export interface SectionLinkIndexCreateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  /** @default false */
  navigation?: boolean | null | undefined
  header: SharedSectionHeaderCreateInput
  source?: SharedItemSourceCreateInput | null | undefined
  groups?: NavigationGroupCreateInput[] | undefined
}

/** Update input for SectionLinkIndex */
export interface SectionLinkIndexUpdateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  /** @default false */
  navigation?: boolean | null | undefined
  header?: SharedSectionHeaderUpdateInput | undefined
  source?: SharedItemSourceUpdateInput | null | undefined
  groups?: NavigationGroupUpdateInput[] | undefined
}

/** Create input for SectionProductShowcase */
export interface SectionProductShowcaseCreateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  /** @default "rail" */
  layout?: 'rail' | 'grid' | 'feature_list' | 'ranked' | undefined
  /** @default "standard" */
  cardStyle?: 'standard' | 'collectible' | 'muted' | null | undefined
  /** @default "none" */
  controls?: 'none' | 'budget' | 'chips' | null | undefined
  budgetPresets?: unknown | null | undefined
  /** @default "default" */
  action?: 'default' | 'notify_restock' | null | undefined
  featureImage?: MediaInput | undefined
  header: SharedSectionHeaderCreateInput
  source: SharedItemSourceCreateInput
  chips?: NavigationLinkCreateInput[] | undefined
}

/** Update input for SectionProductShowcase */
export interface SectionProductShowcaseUpdateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  /** @default "rail" */
  layout?: 'rail' | 'grid' | 'feature_list' | 'ranked' | undefined
  /** @default "standard" */
  cardStyle?: 'standard' | 'collectible' | 'muted' | null | undefined
  /** @default "none" */
  controls?: 'none' | 'budget' | 'chips' | null | undefined
  budgetPresets?: unknown | null | undefined
  /** @default "default" */
  action?: 'default' | 'notify_restock' | null | undefined
  featureImage?: MediaInput | undefined
  header?: SharedSectionHeaderUpdateInput | undefined
  source?: SharedItemSourceUpdateInput | undefined
  chips?: NavigationLinkUpdateInput[] | undefined
}

/** Create input for SectionSpotlight */
export interface SectionSpotlightCreateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  badgeEn?: string | null | undefined
  badgeAr?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
  /** @default "single" */
  mediaLayout?: 'single' | 'tilted' | 'fan' | 'shelf' | null | undefined
  /** @default "end" */
  mediaSide?: 'start' | 'end' | null | undefined
  quoteEn?: string | null | undefined
  quoteAr?: string | null | undefined
  attributionEn?: string | null | undefined
  attributionAr?: string | null | undefined
  header: SharedSectionHeaderCreateInput
  points?: SharedTextItemCreateInput[] | undefined
  media?: SharedMediaItemCreateInput[] | undefined
  source?: SharedItemSourceCreateInput | null | undefined
  ctas?: NavigationLinkCreateInput[] | undefined
}

/** Update input for SectionSpotlight */
export interface SectionSpotlightUpdateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  badgeEn?: string | null | undefined
  badgeAr?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
  /** @default "single" */
  mediaLayout?: 'single' | 'tilted' | 'fan' | 'shelf' | null | undefined
  /** @default "end" */
  mediaSide?: 'start' | 'end' | null | undefined
  quoteEn?: string | null | undefined
  quoteAr?: string | null | undefined
  attributionEn?: string | null | undefined
  attributionAr?: string | null | undefined
  header?: SharedSectionHeaderUpdateInput | undefined
  points?: SharedTextItemUpdateInput[] | undefined
  media?: SharedMediaItemUpdateInput[] | undefined
  source?: SharedItemSourceUpdateInput | null | undefined
  ctas?: NavigationLinkUpdateInput[] | undefined
}

/** Create input for SectionVariantBoard */
export interface SectionVariantBoardCreateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  header: SharedSectionHeaderCreateInput
  source: SharedItemSourceCreateInput
  steps?: SharedTextItemCreateInput[] | undefined
  cta?: NavigationLinkCreateInput | null | undefined
}

/** Update input for SectionVariantBoard */
export interface SectionVariantBoardUpdateInput {
  id?: number | undefined
  /** @maxLength 80 */
  name?: string | null | undefined
  header?: SharedSectionHeaderUpdateInput | undefined
  source?: SharedItemSourceUpdateInput | undefined
  steps?: SharedTextItemUpdateInput[] | undefined
  cta?: NavigationLinkUpdateInput | null | undefined
}

/** Create input for SharedItemSource */
export interface SharedItemSourceCreateInput {
  id?: number | undefined
  /** @default "products" */
  kind?: 'products' | 'collections' | 'categories' | 'blogs' | 'manual' | undefined
  /** @default "manual" */
  mode?:
    | 'manual'
    | 'all'
    | 'collection'
    | 'category'
    | 'context'
    | 'recently_viewed'
    | 'related'
    | null
    | undefined
  collection?: string | null | undefined
  categoryId?: string | null | undefined
  filters?: unknown | null | undefined
  /** @default "any" */
  productKind?: 'any' | 'normal' | 'missing_list' | null | undefined
  /** @default "any" */
  stock?: 'any' | 'in_stock' | 'sold_out' | null | undefined
  /** @default "any" */
  productType?: 'any' | 'pre_order' | 'coming_soon' | 'upcoming' | null | undefined
  /** @default "any" */
  offer?: 'any' | 'offers' | 'promotion' | 'promo_code' | null | undefined
  /** @minimum 0 */
  maxPrice?: number | null | undefined
  parentCategoryId?: string | null | undefined
  /** @default false */
  fromPage?: boolean | null | undefined
  /** @default "manual" */
  sort?:
    | 'manual'
    | 'newest'
    | 'price_asc'
    | 'price_desc'
    | 'best_selling'
    | 'most_wanted'
    | null
    | undefined
  /**
   * @minimum 1
   * @maximum 48
   * @default 8
   */
  limit?: number | null | undefined
  products?: RelationInput<'oneToMany'> | undefined
  blogs?: RelationInput<'oneToMany'> | undefined
}

/** Update input for SharedItemSource */
export interface SharedItemSourceUpdateInput {
  id?: number | undefined
  /** @default "products" */
  kind?: 'products' | 'collections' | 'categories' | 'blogs' | 'manual' | undefined
  /** @default "manual" */
  mode?:
    | 'manual'
    | 'all'
    | 'collection'
    | 'category'
    | 'context'
    | 'recently_viewed'
    | 'related'
    | null
    | undefined
  collection?: string | null | undefined
  categoryId?: string | null | undefined
  filters?: unknown | null | undefined
  /** @default "any" */
  productKind?: 'any' | 'normal' | 'missing_list' | null | undefined
  /** @default "any" */
  stock?: 'any' | 'in_stock' | 'sold_out' | null | undefined
  /** @default "any" */
  productType?: 'any' | 'pre_order' | 'coming_soon' | 'upcoming' | null | undefined
  /** @default "any" */
  offer?: 'any' | 'offers' | 'promotion' | 'promo_code' | null | undefined
  /** @minimum 0 */
  maxPrice?: number | null | undefined
  parentCategoryId?: string | null | undefined
  /** @default false */
  fromPage?: boolean | null | undefined
  /** @default "manual" */
  sort?:
    | 'manual'
    | 'newest'
    | 'price_asc'
    | 'price_desc'
    | 'best_selling'
    | 'most_wanted'
    | null
    | undefined
  /**
   * @minimum 1
   * @maximum 48
   * @default 8
   */
  limit?: number | null | undefined
  products?: RelationInput<'oneToMany'> | undefined
  blogs?: RelationInput<'oneToMany'> | undefined
}

/** Create input for SharedMediaItem */
export interface SharedMediaItemCreateInput {
  id?: number | undefined
  altEn?: string | null | undefined
  altAr?: string | null | undefined
  titleEn?: string | null | undefined
  titleAr?: string | null | undefined
  subtitleEn?: string | null | undefined
  subtitleAr?: string | null | undefined
  badgeEn?: string | null | undefined
  badgeAr?: string | null | undefined
  videoUrl?: string | null | undefined
  image?: MediaInput | undefined
  product?: RelationInput<'oneToOne'> | undefined
  link?: NavigationLinkCreateInput | null | undefined
}

/** Update input for SharedMediaItem */
export interface SharedMediaItemUpdateInput {
  id?: number | undefined
  altEn?: string | null | undefined
  altAr?: string | null | undefined
  titleEn?: string | null | undefined
  titleAr?: string | null | undefined
  subtitleEn?: string | null | undefined
  subtitleAr?: string | null | undefined
  badgeEn?: string | null | undefined
  badgeAr?: string | null | undefined
  videoUrl?: string | null | undefined
  image?: MediaInput | undefined
  product?: RelationInput<'oneToOne'> | undefined
  link?: NavigationLinkUpdateInput | null | undefined
}

/** Create input for SharedSectionHeader */
export interface SharedSectionHeaderCreateInput {
  id?: number | undefined
  headingEn: string
  headingAr?: string | null | undefined
  introEn?: string | null | undefined
  introAr?: string | null | undefined
  /** @default "light" */
  theme?: 'light' | 'dark' | 'accent' | null | undefined
  link?: NavigationLinkCreateInput | null | undefined
}

/** Update input for SharedSectionHeader */
export interface SharedSectionHeaderUpdateInput {
  id?: number | undefined
  headingEn?: string | undefined
  headingAr?: string | null | undefined
  introEn?: string | null | undefined
  introAr?: string | null | undefined
  /** @default "light" */
  theme?: 'light' | 'dark' | 'accent' | null | undefined
  link?: NavigationLinkUpdateInput | null | undefined
}

/** Create input for SharedTextItem */
export interface SharedTextItemCreateInput {
  id?: number | undefined
  icon?:
    | 'truck'
    | 'shield'
    | 'card'
    | 'box'
    | 'phone'
    | 'mail'
    | 'return'
    | 'star'
    | 'chat'
    | 'clock'
    | null
    | undefined
  titleEn: string
  titleAr?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
  iconImage?: MediaInput | undefined
  link?: NavigationLinkCreateInput | null | undefined
}

/** Update input for SharedTextItem */
export interface SharedTextItemUpdateInput {
  id?: number | undefined
  icon?:
    | 'truck'
    | 'shield'
    | 'card'
    | 'box'
    | 'phone'
    | 'mail'
    | 'return'
    | 'star'
    | 'chat'
    | 'clock'
    | null
    | undefined
  titleEn?: string | undefined
  titleAr?: string | null | undefined
  bodyEn?: string | null | undefined
  bodyAr?: string | null | undefined
  iconImage?: MediaInput | undefined
  link?: NavigationLinkUpdateInput | null | undefined
}

/** Create input for SliderHeroSlider */
export interface SliderHeroSliderCreateInput {
  id?: number | undefined
  banners?: RelationInput<'oneToMany'> | undefined
  interactive_banners?: RelationInput<'oneToMany'> | undefined
}

/** Update input for SliderHeroSlider */
export interface SliderHeroSliderUpdateInput {
  id?: number | undefined
  banners?: RelationInput<'oneToMany'> | undefined
  interactive_banners?: RelationInput<'oneToMany'> | undefined
}

export type EditorialCalloutDzCreateInput = EditorialCalloutCreateInput & {
  __component: 'editorial.callout'
}
export type EditorialCalloutDzUpdateInput = EditorialCalloutUpdateInput & {
  __component: 'editorial.callout'
}
export type EditorialCardsDzCreateInput = EditorialCardsCreateInput & {
  __component: 'editorial.cards'
}
export type EditorialCardsDzUpdateInput = EditorialCardsUpdateInput & {
  __component: 'editorial.cards'
}
export type EditorialCtaDzCreateInput = EditorialCtaCreateInput & { __component: 'editorial.cta' }
export type EditorialCtaDzUpdateInput = EditorialCtaUpdateInput & { __component: 'editorial.cta' }
export type EditorialFaqDzCreateInput = EditorialFaqCreateInput & { __component: 'editorial.faq' }
export type EditorialFaqDzUpdateInput = EditorialFaqUpdateInput & { __component: 'editorial.faq' }
export type EditorialGalleryDzCreateInput = EditorialGalleryCreateInput & {
  __component: 'editorial.gallery'
}
export type EditorialGalleryDzUpdateInput = EditorialGalleryUpdateInput & {
  __component: 'editorial.gallery'
}
export type EditorialMarkdownDzCreateInput = EditorialMarkdownCreateInput & {
  __component: 'editorial.markdown'
}
export type EditorialMarkdownDzUpdateInput = EditorialMarkdownUpdateInput & {
  __component: 'editorial.markdown'
}
export type EditorialProductsDzCreateInput = EditorialProductsCreateInput & {
  __component: 'editorial.products'
}
export type EditorialProductsDzUpdateInput = EditorialProductsUpdateInput & {
  __component: 'editorial.products'
}
export type HomepageBannerStripDzCreateInput = HomepageBannerStripCreateInput & {
  __component: 'homepage.banner-strip'
}
export type HomepageBannerStripDzUpdateInput = HomepageBannerStripUpdateInput & {
  __component: 'homepage.banner-strip'
}
export type HomepageCollectionSectionDzCreateInput = HomepageCollectionSectionCreateInput & {
  __component: 'homepage.collection-section'
}
export type HomepageCollectionSectionDzUpdateInput = HomepageCollectionSectionUpdateInput & {
  __component: 'homepage.collection-section'
}
export type SectionBandDzCreateInput = SectionBandCreateInput & { __component: 'section.band' }
export type SectionBandDzUpdateInput = SectionBandUpdateInput & { __component: 'section.band' }
export type SectionCardGridDzCreateInput = SectionCardGridCreateInput & {
  __component: 'section.card-grid'
}
export type SectionCardGridDzUpdateInput = SectionCardGridUpdateInput & {
  __component: 'section.card-grid'
}
export type SectionCustomerReviewsDzCreateInput = SectionCustomerReviewsCreateInput & {
  __component: 'section.customer-reviews'
}
export type SectionCustomerReviewsDzUpdateInput = SectionCustomerReviewsUpdateInput & {
  __component: 'section.customer-reviews'
}
export type SectionFeatureStripDzCreateInput = SectionFeatureStripCreateInput & {
  __component: 'section.feature-strip'
}
export type SectionFeatureStripDzUpdateInput = SectionFeatureStripUpdateInput & {
  __component: 'section.feature-strip'
}
export type SectionFormDzCreateInput = SectionFormCreateInput & { __component: 'section.form' }
export type SectionFormDzUpdateInput = SectionFormUpdateInput & { __component: 'section.form' }
export type SectionLinkIndexDzCreateInput = SectionLinkIndexCreateInput & {
  __component: 'section.link-index'
}
export type SectionLinkIndexDzUpdateInput = SectionLinkIndexUpdateInput & {
  __component: 'section.link-index'
}
export type SectionProductShowcaseDzCreateInput = SectionProductShowcaseCreateInput & {
  __component: 'section.product-showcase'
}
export type SectionProductShowcaseDzUpdateInput = SectionProductShowcaseUpdateInput & {
  __component: 'section.product-showcase'
}
export type SectionSpotlightDzCreateInput = SectionSpotlightCreateInput & {
  __component: 'section.spotlight'
}
export type SectionSpotlightDzUpdateInput = SectionSpotlightUpdateInput & {
  __component: 'section.spotlight'
}
export type SectionVariantBoardDzCreateInput = SectionVariantBoardCreateInput & {
  __component: 'section.variant-board'
}
export type SectionVariantBoardDzUpdateInput = SectionVariantBoardUpdateInput & {
  __component: 'section.variant-board'
}
export type SliderHeroSliderDzCreateInput = SliderHeroSliderCreateInput & {
  __component: 'slider.hero-slider'
}
export type SliderHeroSliderDzUpdateInput = SliderHeroSliderUpdateInput & {
  __component: 'slider.hero-slider'
}

export interface Banner {
  readonly __typename?: 'Banner'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  Title: string | null
  subtitle: string | null
  /** @default false */
  active: boolean | null
  /** @default "eg" */
  country: string
  url: string | null
  locale: string | null
}

export interface Blog {
  readonly __typename?: 'Blog'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  titleEn: string
  titleAr: string
  slug: string
  /** @maxLength 280 */
  excerptEn: string | null
  /** @maxLength 280 */
  excerptAr: string | null
  /** @default false */
  showTableOfContents: boolean | null
  markdownEn: string | null
  markdownAr: string | null
  contentEn: BlocksContent | null
  contentAr: BlocksContent | null
}

export interface CategoryChipRow {
  readonly __typename?: 'CategoryChipRow'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  /** @default "shop" */
  page: 'shop' | 'category'
  categoryId: string | null
  hideForFilters: unknown | null
}

export interface CustomerReview {
  readonly __typename?: 'CustomerReview'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  /** @maxLength 60 */
  name: string
  /**
   * @minimum 1
   * @maximum 5
   */
  rating: number
  /**
   * @minLength 2
   * @maxLength 600
   */
  text: string
  /** @default false */
  verifiedBuyer: boolean | null
}

export interface DropAlert {
  readonly __typename?: 'DropAlert'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  /** @maxLength 254 */
  email: string
  /**
   * @maxLength 40
   * @pattern ^[a-z0-9-]+$
   */
  listKey: string
  /** @default "none" */
  scopeKind: 'none' | 'collection' | 'product'
  /** @maxLength 64 */
  scopeId: string | null
}

export interface FaqEntry {
  readonly __typename?: 'FaqEntry'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  questionEn: string
  questionAr: string
  answerEn: string
  answerAr: string
}

export interface Homepage {
  readonly __typename?: 'Homepage'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}

export interface InteractiveBanner {
  readonly __typename?: 'InteractiveBanner'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  /** @default "url" */
  url: string
  type: 'open_pack' | 'card_3d' | null
}

export interface ListingBanner {
  readonly __typename?: 'ListingBanner'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  kind: 'category' | 'collection'
  categoryId: string | null
  collection: string | null
}

export interface PageTransition {
  readonly __typename?: 'PageTransition'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}

export interface Page {
  readonly __typename?: 'Page'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  titleEn: string
  titleAr: string
  slug: string
  contentEn: BlocksContent | null
  contentAr: BlocksContent | null
}

export interface ProductOptionValue {
  readonly __typename?: 'ProductOptionValue'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  medusaId: string
  value: string
}

export interface ProductOption {
  readonly __typename?: 'ProductOption'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  medusaId: string
  title: string
}

export interface ProductVariant {
  readonly __typename?: 'ProductVariant'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  medusaId: string
  title: string
  sku: string | null
  imageUrls: unknown | null
  thumbnailUrl: string | null
  /** @default false */
  managedByMedusa: boolean | null
}

export interface Product {
  readonly __typename?: 'Product'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  title: string
  medusaId: string
  /** @default "normal" */
  type: 'normal' | 'missing_list' | null
  subtitle: string | null
  description: string | null
  handle: string
  imageUrls: unknown | null
  thumbnailUrl: string | null
}

export interface SeasonalTheme {
  readonly __typename?: 'SeasonalTheme'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  /** @maxLength 120 */
  message: string | null
  /** @maxLength 120 */
  message_ar: string | null
  /** @default true */
  snow: boolean
}

export interface StorefrontNavigation {
  readonly __typename?: 'StorefrontNavigation'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}

export interface Permission {
  readonly __typename?: 'Permission'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  action: string
}

export interface Role {
  readonly __typename?: 'Role'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  /** @minLength 3 */
  name: string
  description: string | null
  type: string | null
}

export interface User {
  readonly __typename?: 'User'
  id: number
  documentId: string
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  /** @minLength 3 */
  username: string
  /** @minLength 6 */
  email: string
  provider: string | null
  /** @default false */
  confirmed: boolean | null
  /** @default false */
  blocked: boolean | null
}

/** Create input for Banner */
export interface BannerCreateInput {
  Title?: string | null | undefined
  subtitle?: string | null | undefined
  /** @default false */
  active?: boolean | null | undefined
  /** @default "eg" */
  country?: string | undefined
  url?: string | null | undefined
  web_image?: MediaInput | undefined
  mobile_image?: MediaInput | undefined
}

/** Update input for Banner */
export interface BannerUpdateInput {
  Title?: string | null | undefined
  subtitle?: string | null | undefined
  /** @default false */
  active?: boolean | null | undefined
  /** @default "eg" */
  country?: string | undefined
  url?: string | null | undefined
  web_image?: MediaInput | undefined
  mobile_image?: MediaInput | undefined
}

/** Create input for Blog */
export interface BlogCreateInput {
  titleEn: string
  titleAr: string
  slug: string
  /** @maxLength 280 */
  excerptEn?: string | null | undefined
  /** @maxLength 280 */
  excerptAr?: string | null | undefined
  /** @default false */
  showTableOfContents?: boolean | null | undefined
  markdownEn?: string | null | undefined
  markdownAr?: string | null | undefined
  contentEn?: BlocksContent | null | undefined
  contentAr?: BlocksContent | null | undefined
  cover?: MediaInput | undefined
  sections?:
    | (
        | EditorialMarkdownDzCreateInput
        | EditorialProductsDzCreateInput
        | EditorialCardsDzCreateInput
        | EditorialCalloutDzCreateInput
        | EditorialCtaDzCreateInput
        | EditorialFaqDzCreateInput
        | EditorialGalleryDzCreateInput
      )[]
    | undefined
}

/** Update input for Blog */
export interface BlogUpdateInput {
  titleEn?: string | undefined
  titleAr?: string | undefined
  slug?: string | undefined
  /** @maxLength 280 */
  excerptEn?: string | null | undefined
  /** @maxLength 280 */
  excerptAr?: string | null | undefined
  /** @default false */
  showTableOfContents?: boolean | null | undefined
  markdownEn?: string | null | undefined
  markdownAr?: string | null | undefined
  contentEn?: BlocksContent | null | undefined
  contentAr?: BlocksContent | null | undefined
  cover?: MediaInput | undefined
  sections?:
    | (
        | EditorialMarkdownDzUpdateInput
        | EditorialProductsDzUpdateInput
        | EditorialCardsDzUpdateInput
        | EditorialCalloutDzUpdateInput
        | EditorialCtaDzUpdateInput
        | EditorialFaqDzUpdateInput
        | EditorialGalleryDzUpdateInput
      )[]
    | undefined
}

/** Create input for CategoryChipRow */
export interface CategoryChipRowCreateInput {
  /** @default "shop" */
  page?: 'shop' | 'category' | undefined
  categoryId?: string | null | undefined
  hideForFilters?: unknown | null | undefined
  chips?: NavigationCategoryChipCreateInput[] | undefined
}

/** Update input for CategoryChipRow */
export interface CategoryChipRowUpdateInput {
  /** @default "shop" */
  page?: 'shop' | 'category' | undefined
  categoryId?: string | null | undefined
  hideForFilters?: unknown | null | undefined
  chips?: NavigationCategoryChipUpdateInput[] | undefined
}

/** Create input for CustomerReview */
export interface CustomerReviewCreateInput {
  /** @maxLength 60 */
  name: string
  /**
   * @minimum 1
   * @maximum 5
   */
  rating: number
  /**
   * @minLength 2
   * @maxLength 600
   */
  text: string
  /** @default false */
  verifiedBuyer?: boolean | null | undefined
  /** @maxLength 64 */
  orderId?: string | null | undefined
  /** @maxLength 64 */
  customerId?: string | null | undefined
  image?: MediaInput | undefined
}

/** Update input for CustomerReview */
export interface CustomerReviewUpdateInput {
  /** @maxLength 60 */
  name?: string | undefined
  /**
   * @minimum 1
   * @maximum 5
   */
  rating?: number | undefined
  /**
   * @minLength 2
   * @maxLength 600
   */
  text?: string | undefined
  /** @default false */
  verifiedBuyer?: boolean | null | undefined
  /** @maxLength 64 */
  orderId?: string | null | undefined
  /** @maxLength 64 */
  customerId?: string | null | undefined
  image?: MediaInput | undefined
}

/** Create input for DropAlert */
export interface DropAlertCreateInput {
  /** @maxLength 254 */
  email: string
  /**
   * @maxLength 40
   * @pattern ^[a-z0-9-]+$
   */
  listKey: string
  /** @default "none" */
  scopeKind?: 'none' | 'collection' | 'product' | undefined
  /** @maxLength 64 */
  scopeId?: string | null | undefined
}

/** Update input for DropAlert */
export interface DropAlertUpdateInput {
  /** @maxLength 254 */
  email?: string | undefined
  /**
   * @maxLength 40
   * @pattern ^[a-z0-9-]+$
   */
  listKey?: string | undefined
  /** @default "none" */
  scopeKind?: 'none' | 'collection' | 'product' | undefined
  /** @maxLength 64 */
  scopeId?: string | null | undefined
}

/** Create input for FaqEntry */
export interface FaqEntryCreateInput {
  questionEn: string
  questionAr: string
  answerEn: string
  answerAr: string
}

/** Update input for FaqEntry */
export interface FaqEntryUpdateInput {
  questionEn?: string | undefined
  questionAr?: string | undefined
  answerEn?: string | undefined
  answerAr?: string | undefined
}

/** Create input for Homepage */
export interface HomepageCreateInput {
  missing_list?: MissingListMissingListCreateInput[] | undefined
  sections?:
    | (
        | SliderHeroSliderDzCreateInput
        | HomepageBannerStripDzCreateInput
        | HomepageCollectionSectionDzCreateInput
        | SectionProductShowcaseDzCreateInput
        | SectionCardGridDzCreateInput
        | SectionSpotlightDzCreateInput
        | SectionFeatureStripDzCreateInput
        | SectionLinkIndexDzCreateInput
        | SectionBandDzCreateInput
        | SectionVariantBoardDzCreateInput
        | SectionFormDzCreateInput
        | SectionCustomerReviewsDzCreateInput
        | EditorialFaqDzCreateInput
      )[]
    | undefined
}

/** Update input for Homepage */
export interface HomepageUpdateInput {
  missing_list?: MissingListMissingListUpdateInput[] | undefined
  sections?:
    | (
        | SliderHeroSliderDzUpdateInput
        | HomepageBannerStripDzUpdateInput
        | HomepageCollectionSectionDzUpdateInput
        | SectionProductShowcaseDzUpdateInput
        | SectionCardGridDzUpdateInput
        | SectionSpotlightDzUpdateInput
        | SectionFeatureStripDzUpdateInput
        | SectionLinkIndexDzUpdateInput
        | SectionBandDzUpdateInput
        | SectionVariantBoardDzUpdateInput
        | SectionFormDzUpdateInput
        | SectionCustomerReviewsDzUpdateInput
        | EditorialFaqDzUpdateInput
      )[]
    | undefined
}

/** Create input for InteractiveBanner */
export interface InteractiveBannerCreateInput {
  /** @default "url" */
  url?: string | undefined
  type?: 'open_pack' | 'card_3d' | null | undefined
}

/** Update input for InteractiveBanner */
export interface InteractiveBannerUpdateInput {
  /** @default "url" */
  url?: string | undefined
  type?: 'open_pack' | 'card_3d' | null | undefined
}

/** Create input for ListingBanner */
export interface ListingBannerCreateInput {
  kind: 'category' | 'collection'
  categoryId?: string | null | undefined
  collection?: string | null | undefined
  image?: MediaInput | undefined
}

/** Update input for ListingBanner */
export interface ListingBannerUpdateInput {
  kind?: 'category' | 'collection' | undefined
  categoryId?: string | null | undefined
  collection?: string | null | undefined
  image?: MediaInput | undefined
}

/** Create input for PageTransition */
export interface PageTransitionCreateInput {
  packs?: MultiMediaInput | undefined
}

/** Update input for PageTransition */
export interface PageTransitionUpdateInput {
  packs?: MultiMediaInput | undefined
}

/** Create input for Page */
export interface PageCreateInput {
  titleEn: string
  titleAr: string
  slug: string
  contentEn?: BlocksContent | null | undefined
  contentAr?: BlocksContent | null | undefined
  sections?: (EditorialMarkdownDzCreateInput | EditorialProductsDzCreateInput)[] | undefined
}

/** Update input for Page */
export interface PageUpdateInput {
  titleEn?: string | undefined
  titleAr?: string | undefined
  slug?: string | undefined
  contentEn?: BlocksContent | null | undefined
  contentAr?: BlocksContent | null | undefined
  sections?: (EditorialMarkdownDzUpdateInput | EditorialProductsDzUpdateInput)[] | undefined
}

/** Create input for ProductOptionValue */
export interface ProductOptionValueCreateInput {
  medusaId: string
  value: string
  option?: RelationInput<'manyToOne'> | undefined
  variants?: RelationInput<'manyToMany'> | undefined
}

/** Update input for ProductOptionValue */
export interface ProductOptionValueUpdateInput {
  medusaId?: string | undefined
  value?: string | undefined
  option?: RelationInput<'manyToOne'> | undefined
  variants?: RelationInput<'manyToMany'> | undefined
}

/** Create input for ProductOption */
export interface ProductOptionCreateInput {
  medusaId: string
  title: string
  products?: RelationInput<'manyToMany'> | undefined
  values?: RelationInput<'oneToMany'> | undefined
}

/** Update input for ProductOption */
export interface ProductOptionUpdateInput {
  medusaId?: string | undefined
  title?: string | undefined
  products?: RelationInput<'manyToMany'> | undefined
  values?: RelationInput<'oneToMany'> | undefined
}

/** Create input for ProductVariant */
export interface ProductVariantCreateInput {
  medusaId: string
  title: string
  sku?: string | null | undefined
  imageUrls?: unknown | null | undefined
  thumbnailUrl?: string | null | undefined
  /** @default false */
  managedByMedusa?: boolean | null | undefined
  images?: MultiMediaInput | undefined
  thumbnail?: MediaInput | undefined
  product?: RelationInput<'manyToOne'> | undefined
  option_values?: RelationInput<'manyToMany'> | undefined
}

/** Update input for ProductVariant */
export interface ProductVariantUpdateInput {
  medusaId?: string | undefined
  title?: string | undefined
  sku?: string | null | undefined
  imageUrls?: unknown | null | undefined
  thumbnailUrl?: string | null | undefined
  /** @default false */
  managedByMedusa?: boolean | null | undefined
  images?: MultiMediaInput | undefined
  thumbnail?: MediaInput | undefined
  product?: RelationInput<'manyToOne'> | undefined
  option_values?: RelationInput<'manyToMany'> | undefined
}

/** Create input for Product */
export interface ProductCreateInput {
  title: string
  medusaId: string
  /** @default "normal" */
  type?: 'normal' | 'missing_list' | null | undefined
  subtitle?: string | null | undefined
  description?: string | null | undefined
  handle: string
  imageUrls?: unknown | null | undefined
  thumbnailUrl?: string | null | undefined
  images?: MultiMediaInput | undefined
  thumbnail?: MediaInput | undefined
  variants?: RelationInput<'oneToMany'> | undefined
  options?: RelationInput<'manyToMany'> | undefined
}

/** Update input for Product */
export interface ProductUpdateInput {
  title?: string | undefined
  medusaId?: string | undefined
  /** @default "normal" */
  type?: 'normal' | 'missing_list' | null | undefined
  subtitle?: string | null | undefined
  description?: string | null | undefined
  handle?: string | undefined
  imageUrls?: unknown | null | undefined
  thumbnailUrl?: string | null | undefined
  images?: MultiMediaInput | undefined
  thumbnail?: MediaInput | undefined
  variants?: RelationInput<'oneToMany'> | undefined
  options?: RelationInput<'manyToMany'> | undefined
}

/** Create input for SeasonalTheme */
export interface SeasonalThemeCreateInput {
  /** @maxLength 120 */
  message?: string | null | undefined
  /** @maxLength 120 */
  message_ar?: string | null | undefined
  /** @default true */
  snow?: boolean | undefined
  logo?: MediaInput | undefined
  logo_dark?: MediaInput | undefined
}

/** Update input for SeasonalTheme */
export interface SeasonalThemeUpdateInput {
  /** @maxLength 120 */
  message?: string | null | undefined
  /** @maxLength 120 */
  message_ar?: string | null | undefined
  /** @default true */
  snow?: boolean | undefined
  logo?: MediaInput | undefined
  logo_dark?: MediaInput | undefined
}

/** Create input for StorefrontNavigation */
export interface StorefrontNavigationCreateInput {
  links?: NavigationLinkCreateInput[] | undefined
  sections?: NavigationSectionCreateInput[] | undefined
}

/** Update input for StorefrontNavigation */
export interface StorefrontNavigationUpdateInput {
  links?: NavigationLinkUpdateInput[] | undefined
  sections?: NavigationSectionUpdateInput[] | undefined
}

/** Create input for Permission */
export interface PermissionCreateInput {
  action: string
  role?: RelationInput<'manyToOne'> | undefined
}

/** Update input for Permission */
export interface PermissionUpdateInput {
  action?: string | undefined
  role?: RelationInput<'manyToOne'> | undefined
}

/** Create input for Role */
export interface RoleCreateInput {
  /** @minLength 3 */
  name: string
  description?: string | null | undefined
  type?: string | null | undefined
  permissions?: RelationInput<'oneToMany'> | undefined
  users?: RelationInput<'oneToMany'> | undefined
}

/** Update input for Role */
export interface RoleUpdateInput {
  /** @minLength 3 */
  name?: string | undefined
  description?: string | null | undefined
  type?: string | null | undefined
  permissions?: RelationInput<'oneToMany'> | undefined
  users?: RelationInput<'oneToMany'> | undefined
}

/** Create input for User */
export interface UserCreateInput {
  /** @minLength 3 */
  username: string
  /** @minLength 6 */
  email: string
  provider?: string | null | undefined
  /** @default false */
  confirmed?: boolean | null | undefined
  /** @default false */
  blocked?: boolean | null | undefined
  /** @minLength 6 */
  password?: string | null | undefined
  resetPasswordToken?: string | null | undefined
  confirmationToken?: string | null | undefined
  role?: RelationInput<'manyToOne'> | undefined
}

/** Update input for User */
export interface UserUpdateInput {
  /** @minLength 3 */
  username?: string | undefined
  /** @minLength 6 */
  email?: string | undefined
  provider?: string | null | undefined
  /** @default false */
  confirmed?: boolean | null | undefined
  /** @default false */
  blocked?: boolean | null | undefined
  /** @minLength 6 */
  password?: string | null | undefined
  resetPasswordToken?: string | null | undefined
  confirmationToken?: string | null | undefined
  role?: RelationInput<'manyToOne'> | undefined
}
export const BannerDefaults = {
  active: false,
  country: 'eg',
} as const satisfies Partial<BannerCreateInput>
export const BlogDefaults = {
  showTableOfContents: false,
} as const satisfies Partial<BlogCreateInput>
export const CategoryChipRowDefaults = {
  page: 'shop',
} as const satisfies Partial<CategoryChipRowCreateInput>
export const CustomerReviewDefaults = {
  verifiedBuyer: false,
} as const satisfies Partial<CustomerReviewCreateInput>
export const DropAlertDefaults = {
  scopeKind: 'none',
} as const satisfies Partial<DropAlertCreateInput>
export const InteractiveBannerDefaults = {
  url: 'url',
} as const satisfies Partial<InteractiveBannerCreateInput>
export const ProductVariantDefaults = {
  managedByMedusa: false,
} as const satisfies Partial<ProductVariantCreateInput>
export const ProductDefaults = { type: 'normal' } as const satisfies Partial<ProductCreateInput>
export const SeasonalThemeDefaults = {
  snow: true,
} as const satisfies Partial<SeasonalThemeCreateInput>
export const UserDefaults = {
  confirmed: false,
  blocked: false,
} as const satisfies Partial<UserCreateInput>
export const HomepageCollectionSectionDefaults = {
  limit: 4,
} as const satisfies Partial<HomepageCollectionSectionCreateInput>
export const NavigationGroupDefaults = {
  showLinksOnlyDesktop: false,
  showLinksOnlyMobile: false,
} as const satisfies Partial<NavigationGroupCreateInput>
export const SectionBandDefaults = {
  tone: 'blue',
} as const satisfies Partial<SectionBandCreateInput>
export const SectionCardGridDefaults = {
  layout: 'grid',
  aspect: 'portrait',
  textOverlay: false,
} as const satisfies Partial<SectionCardGridCreateInput>
export const SectionFeatureStripDefaults = {
  layout: 'inline',
} as const satisfies Partial<SectionFeatureStripCreateInput>
export const SectionLinkIndexDefaults = {
  navigation: false,
} as const satisfies Partial<SectionLinkIndexCreateInput>
export const SectionProductShowcaseDefaults = {
  layout: 'rail',
  cardStyle: 'standard',
  controls: 'none',
  action: 'default',
} as const satisfies Partial<SectionProductShowcaseCreateInput>
export const SectionSpotlightDefaults = {
  mediaLayout: 'single',
  mediaSide: 'end',
} as const satisfies Partial<SectionSpotlightCreateInput>
export const SharedItemSourceDefaults = {
  kind: 'products',
  mode: 'manual',
  productKind: 'any',
  stock: 'any',
  productType: 'any',
  offer: 'any',
  fromPage: false,
  sort: 'manual',
  limit: 8,
} as const satisfies Partial<SharedItemSourceCreateInput>
export const SharedSectionHeaderDefaults = {
  theme: 'light',
} as const satisfies Partial<SharedSectionHeaderCreateInput>
export const EditorialCalloutDzDefaults = {
  __component: 'editorial.callout',
} as const satisfies Partial<EditorialCalloutDzCreateInput>
export const EditorialCardsDzDefaults = {
  __component: 'editorial.cards',
} as const satisfies Partial<EditorialCardsDzCreateInput>
export const EditorialCtaDzDefaults = {
  __component: 'editorial.cta',
} as const satisfies Partial<EditorialCtaDzCreateInput>
export const EditorialFaqDzDefaults = {
  __component: 'editorial.faq',
} as const satisfies Partial<EditorialFaqDzCreateInput>
export const EditorialGalleryDzDefaults = {
  __component: 'editorial.gallery',
} as const satisfies Partial<EditorialGalleryDzCreateInput>
export const EditorialMarkdownDzDefaults = {
  __component: 'editorial.markdown',
} as const satisfies Partial<EditorialMarkdownDzCreateInput>
export const EditorialProductsDzDefaults = {
  __component: 'editorial.products',
} as const satisfies Partial<EditorialProductsDzCreateInput>
export const HomepageBannerStripDzDefaults = {
  __component: 'homepage.banner-strip',
} as const satisfies Partial<HomepageBannerStripDzCreateInput>
export const HomepageCollectionSectionDzDefaults = {
  __component: 'homepage.collection-section',
  limit: 4,
} as const satisfies Partial<HomepageCollectionSectionDzCreateInput>
export const SectionBandDzDefaults = {
  __component: 'section.band',
  tone: 'blue',
} as const satisfies Partial<SectionBandDzCreateInput>
export const SectionCardGridDzDefaults = {
  __component: 'section.card-grid',
  layout: 'grid',
  aspect: 'portrait',
  textOverlay: false,
} as const satisfies Partial<SectionCardGridDzCreateInput>
export const SectionCustomerReviewsDzDefaults = {
  __component: 'section.customer-reviews',
} as const satisfies Partial<SectionCustomerReviewsDzCreateInput>
export const SectionFeatureStripDzDefaults = {
  __component: 'section.feature-strip',
  layout: 'inline',
} as const satisfies Partial<SectionFeatureStripDzCreateInput>
export const SectionFormDzDefaults = {
  __component: 'section.form',
} as const satisfies Partial<SectionFormDzCreateInput>
export const SectionLinkIndexDzDefaults = {
  __component: 'section.link-index',
  navigation: false,
} as const satisfies Partial<SectionLinkIndexDzCreateInput>
export const SectionProductShowcaseDzDefaults = {
  __component: 'section.product-showcase',
  layout: 'rail',
  cardStyle: 'standard',
  controls: 'none',
  action: 'default',
} as const satisfies Partial<SectionProductShowcaseDzCreateInput>
export const SectionSpotlightDzDefaults = {
  __component: 'section.spotlight',
  mediaLayout: 'single',
  mediaSide: 'end',
} as const satisfies Partial<SectionSpotlightDzCreateInput>
export const SectionVariantBoardDzDefaults = {
  __component: 'section.variant-board',
} as const satisfies Partial<SectionVariantBoardDzCreateInput>
export const SliderHeroSliderDzDefaults = {
  __component: 'slider.hero-slider',
} as const satisfies Partial<SliderHeroSliderDzCreateInput>
// ============================================
// PopulateParam types for type-safe populate
// ============================================
export type EditorialCardPopulateParam = {
  image?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  links?: true | { fields?: (keyof EditorialLink & string)[]; count?: never }
}
export type EditorialCardsPopulateParam = {
  items?:
    | true
    | {
        fields?: (keyof EditorialCard & string)[]
        populate?: EditorialCardPopulateParam | (keyof EditorialCardPopulateParam & string)[] | '*'
        count?: never
      }
}
export type EditorialCtaPopulateParam = {
  link?: true | { fields?: (keyof EditorialLink & string)[]; count?: never }
}
export type EditorialFaqPopulateParam = {
  entries?:
    | true
    | {
        count: true
        filters?: FaqEntryFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<FaqEntry>[]
        filters?: FaqEntryFilters
        sort?: _SortValue<FaqEntry> | _SortValue<FaqEntry>[]
        limit?: number
        start?: number
      }
  items?: true | { fields?: (keyof EditorialFaqItem & string)[]; count?: never }
}
export type EditorialGalleryPopulateParam = {
  items?:
    | true
    | {
        fields?: (keyof EditorialGalleryImage & string)[]
        populate?:
          | EditorialGalleryImagePopulateParam
          | (keyof EditorialGalleryImagePopulateParam & string)[]
          | '*'
        count?: never
      }
}
export type EditorialGalleryImagePopulateParam = {
  image?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type EditorialProductsPopulateParam = {
  products?:
    | true
    | {
        count: true
        filters?: ProductFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Product>[]
        populate?: ProductPopulateParam | (keyof ProductPopulateParam & string)[] | '*'
        filters?: ProductFilters
        sort?: _SortValue<Product> | _SortValue<Product>[]
        limit?: number
        start?: number
      }
}
export type HomepageBannerStripPopulateParam = {
  image?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  mobileImage?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  link?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type HomepageCollectionSectionPopulateParam = {
  banner?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type MissingListMissingListPopulateParam = {
  product?:
    | true
    | {
        count: true
        filters?: ProductFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Product>[]
        populate?: ProductPopulateParam | (keyof ProductPopulateParam & string)[] | '*'
        filters?: ProductFilters
        sort?: _SortValue<Product> | _SortValue<Product>[]
        limit?: number
        start?: number
      }
  pack_images?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  stickers?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type NavigationGroupPopulateParam = {
  links?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
  viewAll?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type NavigationLinkPopulateParam = {
  page?:
    | true
    | {
        count: true
        filters?: PageFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Page>[]
        populate?: PagePopulateParam | (keyof PagePopulateParam & string)[] | '*'
        filters?: PageFilters
        sort?: _SortValue<Page> | _SortValue<Page>[]
        limit?: number
        start?: number
      }
  blog?:
    | true
    | {
        count: true
        filters?: BlogFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Blog>[]
        populate?: BlogPopulateParam | (keyof BlogPopulateParam & string)[] | '*'
        filters?: BlogFilters
        sort?: _SortValue<Blog> | _SortValue<Blog>[]
        limit?: number
        start?: number
      }
  image?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type NavigationSectionPopulateParam = {
  destination?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
  groups?:
    | true
    | {
        fields?: (keyof NavigationGroup & string)[]
        populate?:
          NavigationGroupPopulateParam | (keyof NavigationGroupPopulateParam & string)[] | '*'
        count?: never
      }
  promo?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SectionBandPopulateParam = {
  link?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SectionCardGridPopulateParam = {
  header?:
    | true
    | {
        fields?: (keyof SharedSectionHeader & string)[]
        populate?:
          | SharedSectionHeaderPopulateParam
          | (keyof SharedSectionHeaderPopulateParam & string)[]
          | '*'
        count?: never
      }
  source?:
    | true
    | {
        fields?: (keyof SharedItemSource & string)[]
        populate?:
          SharedItemSourcePopulateParam | (keyof SharedItemSourcePopulateParam & string)[] | '*'
        count?: never
      }
  items?:
    | true
    | {
        fields?: (keyof SharedMediaItem & string)[]
        populate?:
          SharedMediaItemPopulateParam | (keyof SharedMediaItemPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SectionCustomerReviewsPopulateParam = {
  header?:
    | true
    | {
        fields?: (keyof SharedSectionHeader & string)[]
        populate?:
          | SharedSectionHeaderPopulateParam
          | (keyof SharedSectionHeaderPopulateParam & string)[]
          | '*'
        count?: never
      }
}
export type SectionFeatureStripPopulateParam = {
  header?:
    | true
    | {
        fields?: (keyof SharedSectionHeader & string)[]
        populate?:
          | SharedSectionHeaderPopulateParam
          | (keyof SharedSectionHeaderPopulateParam & string)[]
          | '*'
        count?: never
      }
  items?:
    | true
    | {
        fields?: (keyof SharedTextItem & string)[]
        populate?:
          SharedTextItemPopulateParam | (keyof SharedTextItemPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SectionFormPopulateParam = {
  header?:
    | true
    | {
        fields?: (keyof SharedSectionHeader & string)[]
        populate?:
          | SharedSectionHeaderPopulateParam
          | (keyof SharedSectionHeaderPopulateParam & string)[]
          | '*'
        count?: never
      }
}
export type SectionLinkIndexPopulateParam = {
  header?:
    | true
    | {
        fields?: (keyof SharedSectionHeader & string)[]
        populate?:
          | SharedSectionHeaderPopulateParam
          | (keyof SharedSectionHeaderPopulateParam & string)[]
          | '*'
        count?: never
      }
  source?:
    | true
    | {
        fields?: (keyof SharedItemSource & string)[]
        populate?:
          SharedItemSourcePopulateParam | (keyof SharedItemSourcePopulateParam & string)[] | '*'
        count?: never
      }
  groups?:
    | true
    | {
        fields?: (keyof NavigationGroup & string)[]
        populate?:
          NavigationGroupPopulateParam | (keyof NavigationGroupPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SectionProductShowcasePopulateParam = {
  featureImage?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  header?:
    | true
    | {
        fields?: (keyof SharedSectionHeader & string)[]
        populate?:
          | SharedSectionHeaderPopulateParam
          | (keyof SharedSectionHeaderPopulateParam & string)[]
          | '*'
        count?: never
      }
  source?:
    | true
    | {
        fields?: (keyof SharedItemSource & string)[]
        populate?:
          SharedItemSourcePopulateParam | (keyof SharedItemSourcePopulateParam & string)[] | '*'
        count?: never
      }
  chips?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SectionSpotlightPopulateParam = {
  header?:
    | true
    | {
        fields?: (keyof SharedSectionHeader & string)[]
        populate?:
          | SharedSectionHeaderPopulateParam
          | (keyof SharedSectionHeaderPopulateParam & string)[]
          | '*'
        count?: never
      }
  points?:
    | true
    | {
        fields?: (keyof SharedTextItem & string)[]
        populate?:
          SharedTextItemPopulateParam | (keyof SharedTextItemPopulateParam & string)[] | '*'
        count?: never
      }
  media?:
    | true
    | {
        fields?: (keyof SharedMediaItem & string)[]
        populate?:
          SharedMediaItemPopulateParam | (keyof SharedMediaItemPopulateParam & string)[] | '*'
        count?: never
      }
  source?:
    | true
    | {
        fields?: (keyof SharedItemSource & string)[]
        populate?:
          SharedItemSourcePopulateParam | (keyof SharedItemSourcePopulateParam & string)[] | '*'
        count?: never
      }
  ctas?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SectionVariantBoardPopulateParam = {
  header?:
    | true
    | {
        fields?: (keyof SharedSectionHeader & string)[]
        populate?:
          | SharedSectionHeaderPopulateParam
          | (keyof SharedSectionHeaderPopulateParam & string)[]
          | '*'
        count?: never
      }
  source?:
    | true
    | {
        fields?: (keyof SharedItemSource & string)[]
        populate?:
          SharedItemSourcePopulateParam | (keyof SharedItemSourcePopulateParam & string)[] | '*'
        count?: never
      }
  steps?:
    | true
    | {
        fields?: (keyof SharedTextItem & string)[]
        populate?:
          SharedTextItemPopulateParam | (keyof SharedTextItemPopulateParam & string)[] | '*'
        count?: never
      }
  cta?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SharedItemSourcePopulateParam = {
  products?:
    | true
    | {
        count: true
        filters?: ProductFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Product>[]
        populate?: ProductPopulateParam | (keyof ProductPopulateParam & string)[] | '*'
        filters?: ProductFilters
        sort?: _SortValue<Product> | _SortValue<Product>[]
        limit?: number
        start?: number
      }
  blogs?:
    | true
    | {
        count: true
        filters?: BlogFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Blog>[]
        populate?: BlogPopulateParam | (keyof BlogPopulateParam & string)[] | '*'
        filters?: BlogFilters
        sort?: _SortValue<Blog> | _SortValue<Blog>[]
        limit?: number
        start?: number
      }
}
export type SharedMediaItemPopulateParam = {
  product?:
    | true
    | {
        count: true
        filters?: ProductFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Product>[]
        populate?: ProductPopulateParam | (keyof ProductPopulateParam & string)[] | '*'
        filters?: ProductFilters
        sort?: _SortValue<Product> | _SortValue<Product>[]
        limit?: number
        start?: number
      }
  image?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  link?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SharedSectionHeaderPopulateParam = {
  link?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SharedTextItemPopulateParam = {
  iconImage?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  link?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
}
export type SliderHeroSliderPopulateParam = {
  banners?:
    | true
    | {
        count: true
        filters?: BannerFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Banner>[]
        populate?: BannerPopulateParam | (keyof BannerPopulateParam & string)[] | '*'
        filters?: BannerFilters
        sort?: _SortValue<Banner> | _SortValue<Banner>[]
        limit?: number
        start?: number
      }
  interactive_banners?:
    | true
    | {
        count: true
        filters?: InteractiveBannerFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<InteractiveBanner>[]
        filters?: InteractiveBannerFilters
        sort?: _SortValue<InteractiveBanner> | _SortValue<InteractiveBanner>[]
        limit?: number
        start?: number
      }
}
export type BannerPopulateParam = {
  localizations?:
    | true
    | {
        count: true
        filters?: BannerFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Banner>[]
        populate?: BannerPopulateParam | (keyof BannerPopulateParam & string)[] | '*'
        filters?: BannerFilters
        sort?: _SortValue<Banner> | _SortValue<Banner>[]
        limit?: number
        start?: number
      }
  web_image?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  mobile_image?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type BlogPopulateParam = {
  cover?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  sections?:
    | true
    | {
        on?: {
          'editorial.markdown'?:
            true | { fields?: (keyof EditorialMarkdown & string)[]; count?: never }
          'editorial.products'?:
            | true
            | {
                fields?: (keyof EditorialProducts & string)[]
                populate?:
                  | EditorialProductsPopulateParam
                  | (keyof EditorialProductsPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'editorial.cards'?:
            | true
            | {
                fields?: (keyof EditorialCards & string)[]
                populate?:
                  EditorialCardsPopulateParam | (keyof EditorialCardsPopulateParam & string)[] | '*'
                count?: never
              }
          'editorial.callout'?:
            true | { fields?: (keyof EditorialCallout & string)[]; count?: never }
          'editorial.cta'?:
            | true
            | {
                fields?: (keyof EditorialCta & string)[]
                populate?:
                  EditorialCtaPopulateParam | (keyof EditorialCtaPopulateParam & string)[] | '*'
                count?: never
              }
          'editorial.faq'?:
            | true
            | {
                fields?: (keyof EditorialFaq & string)[]
                populate?:
                  EditorialFaqPopulateParam | (keyof EditorialFaqPopulateParam & string)[] | '*'
                count?: never
              }
          'editorial.gallery'?:
            | true
            | {
                fields?: (keyof EditorialGallery & string)[]
                populate?:
                  | EditorialGalleryPopulateParam
                  | (keyof EditorialGalleryPopulateParam & string)[]
                  | '*'
                count?: never
              }
        }
        count?: never
      }
}
export type CategoryChipRowPopulateParam = {
  chips?: true | { fields?: (keyof NavigationCategoryChip & string)[]; count?: never }
}
export type CustomerReviewPopulateParam = {
  image?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type HomepagePopulateParam = {
  missing_list?:
    | true
    | {
        fields?: (keyof MissingListMissingList & string)[]
        populate?:
          | MissingListMissingListPopulateParam
          | (keyof MissingListMissingListPopulateParam & string)[]
          | '*'
        count?: never
      }
  sections?:
    | true
    | {
        on?: {
          'slider.hero-slider'?:
            | true
            | {
                fields?: (keyof SliderHeroSlider & string)[]
                populate?:
                  | SliderHeroSliderPopulateParam
                  | (keyof SliderHeroSliderPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'homepage.banner-strip'?:
            | true
            | {
                fields?: (keyof HomepageBannerStrip & string)[]
                populate?:
                  | HomepageBannerStripPopulateParam
                  | (keyof HomepageBannerStripPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'homepage.collection-section'?:
            | true
            | {
                fields?: (keyof HomepageCollectionSection & string)[]
                populate?:
                  | HomepageCollectionSectionPopulateParam
                  | (keyof HomepageCollectionSectionPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'section.product-showcase'?:
            | true
            | {
                fields?: (keyof SectionProductShowcase & string)[]
                populate?:
                  | SectionProductShowcasePopulateParam
                  | (keyof SectionProductShowcasePopulateParam & string)[]
                  | '*'
                count?: never
              }
          'section.card-grid'?:
            | true
            | {
                fields?: (keyof SectionCardGrid & string)[]
                populate?:
                  | SectionCardGridPopulateParam
                  | (keyof SectionCardGridPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'section.spotlight'?:
            | true
            | {
                fields?: (keyof SectionSpotlight & string)[]
                populate?:
                  | SectionSpotlightPopulateParam
                  | (keyof SectionSpotlightPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'section.feature-strip'?:
            | true
            | {
                fields?: (keyof SectionFeatureStrip & string)[]
                populate?:
                  | SectionFeatureStripPopulateParam
                  | (keyof SectionFeatureStripPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'section.link-index'?:
            | true
            | {
                fields?: (keyof SectionLinkIndex & string)[]
                populate?:
                  | SectionLinkIndexPopulateParam
                  | (keyof SectionLinkIndexPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'section.band'?:
            | true
            | {
                fields?: (keyof SectionBand & string)[]
                populate?:
                  SectionBandPopulateParam | (keyof SectionBandPopulateParam & string)[] | '*'
                count?: never
              }
          'section.variant-board'?:
            | true
            | {
                fields?: (keyof SectionVariantBoard & string)[]
                populate?:
                  | SectionVariantBoardPopulateParam
                  | (keyof SectionVariantBoardPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'section.form'?:
            | true
            | {
                fields?: (keyof SectionForm & string)[]
                populate?:
                  SectionFormPopulateParam | (keyof SectionFormPopulateParam & string)[] | '*'
                count?: never
              }
          'section.customer-reviews'?:
            | true
            | {
                fields?: (keyof SectionCustomerReviews & string)[]
                populate?:
                  | SectionCustomerReviewsPopulateParam
                  | (keyof SectionCustomerReviewsPopulateParam & string)[]
                  | '*'
                count?: never
              }
          'editorial.faq'?:
            | true
            | {
                fields?: (keyof EditorialFaq & string)[]
                populate?:
                  EditorialFaqPopulateParam | (keyof EditorialFaqPopulateParam & string)[] | '*'
                count?: never
              }
        }
        count?: never
      }
}
export type ListingBannerPopulateParam = {
  image?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type PageTransitionPopulateParam = {
  packs?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type PagePopulateParam = {
  sections?:
    | true
    | {
        on?: {
          'editorial.markdown'?:
            true | { fields?: (keyof EditorialMarkdown & string)[]; count?: never }
          'editorial.products'?:
            | true
            | {
                fields?: (keyof EditorialProducts & string)[]
                populate?:
                  | EditorialProductsPopulateParam
                  | (keyof EditorialProductsPopulateParam & string)[]
                  | '*'
                count?: never
              }
        }
        count?: never
      }
}
export type ProductOptionValuePopulateParam = {
  option?:
    | true
    | {
        count: true
        filters?: ProductOptionFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<ProductOption>[]
        populate?: ProductOptionPopulateParam | (keyof ProductOptionPopulateParam & string)[] | '*'
        filters?: ProductOptionFilters
        sort?: _SortValue<ProductOption> | _SortValue<ProductOption>[]
        limit?: number
        start?: number
      }
  variants?:
    | true
    | {
        count: true
        filters?: ProductVariantFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<ProductVariant>[]
        populate?:
          ProductVariantPopulateParam | (keyof ProductVariantPopulateParam & string)[] | '*'
        filters?: ProductVariantFilters
        sort?: _SortValue<ProductVariant> | _SortValue<ProductVariant>[]
        limit?: number
        start?: number
      }
}
export type ProductOptionPopulateParam = {
  products?:
    | true
    | {
        count: true
        filters?: ProductFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Product>[]
        populate?: ProductPopulateParam | (keyof ProductPopulateParam & string)[] | '*'
        filters?: ProductFilters
        sort?: _SortValue<Product> | _SortValue<Product>[]
        limit?: number
        start?: number
      }
  values?:
    | true
    | {
        count: true
        filters?: ProductOptionValueFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<ProductOptionValue>[]
        populate?:
          ProductOptionValuePopulateParam | (keyof ProductOptionValuePopulateParam & string)[] | '*'
        filters?: ProductOptionValueFilters
        sort?: _SortValue<ProductOptionValue> | _SortValue<ProductOptionValue>[]
        limit?: number
        start?: number
      }
}
export type ProductVariantPopulateParam = {
  product?:
    | true
    | {
        count: true
        filters?: ProductFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Product>[]
        populate?: ProductPopulateParam | (keyof ProductPopulateParam & string)[] | '*'
        filters?: ProductFilters
        sort?: _SortValue<Product> | _SortValue<Product>[]
        limit?: number
        start?: number
      }
  option_values?:
    | true
    | {
        count: true
        filters?: ProductOptionValueFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<ProductOptionValue>[]
        populate?:
          ProductOptionValuePopulateParam | (keyof ProductOptionValuePopulateParam & string)[] | '*'
        filters?: ProductOptionValueFilters
        sort?: _SortValue<ProductOptionValue> | _SortValue<ProductOptionValue>[]
        limit?: number
        start?: number
      }
  images?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  thumbnail?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type ProductPopulateParam = {
  variants?:
    | true
    | {
        count: true
        filters?: ProductVariantFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<ProductVariant>[]
        populate?:
          ProductVariantPopulateParam | (keyof ProductVariantPopulateParam & string)[] | '*'
        filters?: ProductVariantFilters
        sort?: _SortValue<ProductVariant> | _SortValue<ProductVariant>[]
        limit?: number
        start?: number
      }
  options?:
    | true
    | {
        count: true
        filters?: ProductOptionFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<ProductOption>[]
        populate?: ProductOptionPopulateParam | (keyof ProductOptionPopulateParam & string)[] | '*'
        filters?: ProductOptionFilters
        sort?: _SortValue<ProductOption> | _SortValue<ProductOption>[]
        limit?: number
        start?: number
      }
  images?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  thumbnail?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type SeasonalThemePopulateParam = {
  logo?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
  logo_dark?: true | { fields?: (keyof MediaFile & string)[]; count?: never }
}
export type StorefrontNavigationPopulateParam = {
  links?:
    | true
    | {
        fields?: (keyof NavigationLink & string)[]
        populate?:
          NavigationLinkPopulateParam | (keyof NavigationLinkPopulateParam & string)[] | '*'
        count?: never
      }
  sections?:
    | true
    | {
        fields?: (keyof NavigationSection & string)[]
        populate?:
          NavigationSectionPopulateParam | (keyof NavigationSectionPopulateParam & string)[] | '*'
        count?: never
      }
}
export type PermissionPopulateParam = {
  role?:
    | true
    | {
        count: true
        filters?: RoleFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Role>[]
        populate?: RolePopulateParam | (keyof RolePopulateParam & string)[] | '*'
        filters?: RoleFilters
        sort?: _SortValue<Role> | _SortValue<Role>[]
        limit?: number
        start?: number
      }
}
export type RolePopulateParam = {
  permissions?:
    | true
    | {
        count: true
        filters?: PermissionFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Permission>[]
        populate?: PermissionPopulateParam | (keyof PermissionPopulateParam & string)[] | '*'
        filters?: PermissionFilters
        sort?: _SortValue<Permission> | _SortValue<Permission>[]
        limit?: number
        start?: number
      }
  users?:
    | true
    | {
        count: true
        filters?: UserFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<User>[]
        populate?: UserPopulateParam | (keyof UserPopulateParam & string)[] | '*'
        filters?: UserFilters
        sort?: _SortValue<User> | _SortValue<User>[]
        limit?: number
        start?: number
      }
}
export type UserPopulateParam = {
  role?:
    | true
    | {
        count: true
        filters?: RoleFilters
        fields?: never
        populate?: never
        sort?: never
        limit?: never
        start?: never
      }
    | {
        count?: false
        fields?: _EntityField<Role>[]
        populate?: RolePopulateParam | (keyof RolePopulateParam & string)[] | '*'
        filters?: RoleFilters
        sort?: _SortValue<Role> | _SortValue<Role>[]
        limit?: number
        start?: number
      }
}
// Prisma-like Payload types for populate support
// These types allow type-safe population of relations
//
// Usage example:
// type ItemWithCategory = ItemGetPayload<{ populate: { category: true } }>
// const items = await strapi.items.find({ populate: { category: true } }) as ItemWithCategory[]
//
// This ensures that relations are only included in the type when populate is used
// Payload type for EditorialCard with populate support
export type EditorialCardGetPayload<P extends { populate?: unknown } = {}> = EditorialCard &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          image?: MediaFile | null
          links?: EditorialLink[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            image?: 'image' extends Pop[number] ? MediaFile | null : never
            links?: 'links' extends Pop[number] ? EditorialLink[] : never
          }
        : {
            image?: 'image' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['image']> | null
              : never
            links?: 'links' extends keyof Pop
              ? _ApplyFields<EditorialLink, EditorialLink, Pop['links']>[]
              : never
          }
    : {})
// Payload type for EditorialCards with populate support
export type EditorialCardsGetPayload<P extends { populate?: unknown } = {}> = EditorialCards &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          items?: EditorialCard[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            items?: 'items' extends Pop[number] ? EditorialCard[] : never
          }
        : {
            items?: 'items' extends keyof Pop
              ? _ApplyFields<
                  Pop['items'] extends { populate: infer NestedPop }
                    ? EditorialCardGetPayload<{ populate: NestedPop }>
                    : EditorialCard,
                  EditorialCard,
                  Pop['items']
                >[]
              : never
          }
    : {})
// Payload type for EditorialCta with populate support
export type EditorialCtaGetPayload<P extends { populate?: unknown } = {}> = EditorialCta &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          link?: EditorialLink | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            link?: 'link' extends Pop[number] ? EditorialLink | null : never
          }
        : {
            link?: 'link' extends keyof Pop
              ? _ApplyFields<EditorialLink, EditorialLink, Pop['link']> | null
              : never
          }
    : {})
// Payload type for EditorialFaq with populate support
export type EditorialFaqGetPayload<P extends { populate?: unknown } = {}> = EditorialFaq &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          entries?: FaqEntry[]
          items?: EditorialFaqItem[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            entries?: 'entries' extends Pop[number] ? FaqEntry[] : never
            items?: 'items' extends Pop[number] ? EditorialFaqItem[] : never
          }
        : {
            entries?: 'entries' extends keyof Pop
              ? Pop['entries'] extends { count: true }
                ? { count: number }
                : _ApplyFields<FaqEntry, FaqEntry, Pop['entries']>[]
              : never
            items?: 'items' extends keyof Pop
              ? _ApplyFields<EditorialFaqItem, EditorialFaqItem, Pop['items']>[]
              : never
          }
    : {})
// Payload type for EditorialGallery with populate support
export type EditorialGalleryGetPayload<P extends { populate?: unknown } = {}> = EditorialGallery &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          items?: EditorialGalleryImage[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            items?: 'items' extends Pop[number] ? EditorialGalleryImage[] : never
          }
        : {
            items?: 'items' extends keyof Pop
              ? _ApplyFields<
                  Pop['items'] extends { populate: infer NestedPop }
                    ? EditorialGalleryImageGetPayload<{ populate: NestedPop }>
                    : EditorialGalleryImage,
                  EditorialGalleryImage,
                  Pop['items']
                >[]
              : never
          }
    : {})
// Payload type for EditorialGalleryImage with populate support
export type EditorialGalleryImageGetPayload<P extends { populate?: unknown } = {}> =
  EditorialGalleryImage &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            image?: MediaFile | null
          }
        : Pop extends readonly (infer _)[]
          ? {
              image?: 'image' extends Pop[number] ? MediaFile | null : never
            }
          : {
              image?: 'image' extends keyof Pop
                ? _ApplyFields<MediaFile, MediaFile, Pop['image']> | null
                : never
            }
      : {})
// Payload type for EditorialProducts with populate support
export type EditorialProductsGetPayload<P extends { populate?: unknown } = {}> = EditorialProducts &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          products?: Product[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            products?: 'products' extends Pop[number] ? Product[] : never
          }
        : {
            products?: 'products' extends keyof Pop
              ? Pop['products'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['products'] extends { populate: infer NestedPop }
                      ? ProductGetPayload<{ populate: NestedPop }>
                      : Product,
                    Product,
                    Pop['products']
                  >[]
              : never
          }
    : {})
// Payload type for HomepageBannerStrip with populate support
export type HomepageBannerStripGetPayload<P extends { populate?: unknown } = {}> =
  HomepageBannerStrip &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            image?: MediaFile | null
            mobileImage?: MediaFile | null
            link?: NavigationLink | null
          }
        : Pop extends readonly (infer _)[]
          ? {
              image?: 'image' extends Pop[number] ? MediaFile | null : never
              mobileImage?: 'mobileImage' extends Pop[number] ? MediaFile | null : never
              link?: 'link' extends Pop[number] ? NavigationLink | null : never
            }
          : {
              image?: 'image' extends keyof Pop
                ? _ApplyFields<MediaFile, MediaFile, Pop['image']> | null
                : never
              mobileImage?: 'mobileImage' extends keyof Pop
                ? _ApplyFields<MediaFile, MediaFile, Pop['mobileImage']> | null
                : never
              link?: 'link' extends keyof Pop
                ? _ApplyFields<
                    Pop['link'] extends { populate: infer NestedPop }
                      ? NavigationLinkGetPayload<{ populate: NestedPop }>
                      : NavigationLink,
                    NavigationLink,
                    Pop['link']
                  > | null
                : never
            }
      : {})
// Payload type for HomepageCollectionSection with populate support
export type HomepageCollectionSectionGetPayload<P extends { populate?: unknown } = {}> =
  HomepageCollectionSection &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            banner?: MediaFile | null
          }
        : Pop extends readonly (infer _)[]
          ? {
              banner?: 'banner' extends Pop[number] ? MediaFile | null : never
            }
          : {
              banner?: 'banner' extends keyof Pop
                ? _ApplyFields<MediaFile, MediaFile, Pop['banner']> | null
                : never
            }
      : {})
// Payload type for MissingListMissingList with populate support
export type MissingListMissingListGetPayload<P extends { populate?: unknown } = {}> =
  MissingListMissingList &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            product?: Product | null
            pack_images?: MediaFile | null
            stickers?: MediaFile[]
          }
        : Pop extends readonly (infer _)[]
          ? {
              product?: 'product' extends Pop[number] ? Product | null : never
              pack_images?: 'pack_images' extends Pop[number] ? MediaFile | null : never
              stickers?: 'stickers' extends Pop[number] ? MediaFile[] : never
            }
          : {
              product?: 'product' extends keyof Pop
                ? Pop['product'] extends { count: true }
                  ? { count: number }
                  : _ApplyFields<
                      Pop['product'] extends { populate: infer NestedPop }
                        ? ProductGetPayload<{ populate: NestedPop }>
                        : Product,
                      Product,
                      Pop['product']
                    > | null
                : never
              pack_images?: 'pack_images' extends keyof Pop
                ? _ApplyFields<MediaFile, MediaFile, Pop['pack_images']> | null
                : never
              stickers?: 'stickers' extends keyof Pop
                ? _ApplyFields<MediaFile, MediaFile, Pop['stickers']>[]
                : never
            }
      : {})
// Payload type for NavigationGroup with populate support
export type NavigationGroupGetPayload<P extends { populate?: unknown } = {}> = NavigationGroup &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          links?: NavigationLink[]
          viewAll?: NavigationLink | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            links?: 'links' extends Pop[number] ? NavigationLink[] : never
            viewAll?: 'viewAll' extends Pop[number] ? NavigationLink | null : never
          }
        : {
            links?: 'links' extends keyof Pop
              ? _ApplyFields<
                  Pop['links'] extends { populate: infer NestedPop }
                    ? NavigationLinkGetPayload<{ populate: NestedPop }>
                    : NavigationLink,
                  NavigationLink,
                  Pop['links']
                >[]
              : never
            viewAll?: 'viewAll' extends keyof Pop
              ? _ApplyFields<
                  Pop['viewAll'] extends { populate: infer NestedPop }
                    ? NavigationLinkGetPayload<{ populate: NestedPop }>
                    : NavigationLink,
                  NavigationLink,
                  Pop['viewAll']
                > | null
              : never
          }
    : {})
// Payload type for NavigationLink with populate support
export type NavigationLinkGetPayload<P extends { populate?: unknown } = {}> = NavigationLink &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          page?: Page | null
          blog?: Blog | null
          image?: MediaFile | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            page?: 'page' extends Pop[number] ? Page | null : never
            blog?: 'blog' extends Pop[number] ? Blog | null : never
            image?: 'image' extends Pop[number] ? MediaFile | null : never
          }
        : {
            page?: 'page' extends keyof Pop
              ? Pop['page'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['page'] extends { populate: infer NestedPop }
                      ? PageGetPayload<{ populate: NestedPop }>
                      : Page,
                    Page,
                    Pop['page']
                  > | null
              : never
            blog?: 'blog' extends keyof Pop
              ? Pop['blog'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['blog'] extends { populate: infer NestedPop }
                      ? BlogGetPayload<{ populate: NestedPop }>
                      : Blog,
                    Blog,
                    Pop['blog']
                  > | null
              : never
            image?: 'image' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['image']> | null
              : never
          }
    : {})
// Payload type for NavigationSection with populate support
export type NavigationSectionGetPayload<P extends { populate?: unknown } = {}> = NavigationSection &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          destination?: NavigationLink | null
          groups?: NavigationGroup[]
          promo?: NavigationLink | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            destination?: 'destination' extends Pop[number] ? NavigationLink | null : never
            groups?: 'groups' extends Pop[number] ? NavigationGroup[] : never
            promo?: 'promo' extends Pop[number] ? NavigationLink | null : never
          }
        : {
            destination?: 'destination' extends keyof Pop
              ? _ApplyFields<
                  Pop['destination'] extends { populate: infer NestedPop }
                    ? NavigationLinkGetPayload<{ populate: NestedPop }>
                    : NavigationLink,
                  NavigationLink,
                  Pop['destination']
                > | null
              : never
            groups?: 'groups' extends keyof Pop
              ? _ApplyFields<
                  Pop['groups'] extends { populate: infer NestedPop }
                    ? NavigationGroupGetPayload<{ populate: NestedPop }>
                    : NavigationGroup,
                  NavigationGroup,
                  Pop['groups']
                >[]
              : never
            promo?: 'promo' extends keyof Pop
              ? _ApplyFields<
                  Pop['promo'] extends { populate: infer NestedPop }
                    ? NavigationLinkGetPayload<{ populate: NestedPop }>
                    : NavigationLink,
                  NavigationLink,
                  Pop['promo']
                > | null
              : never
          }
    : {})
// Payload type for SectionBand with populate support
export type SectionBandGetPayload<P extends { populate?: unknown } = {}> = SectionBand &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          link?: NavigationLink | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            link?: 'link' extends Pop[number] ? NavigationLink | null : never
          }
        : {
            link?: 'link' extends keyof Pop
              ? _ApplyFields<
                  Pop['link'] extends { populate: infer NestedPop }
                    ? NavigationLinkGetPayload<{ populate: NestedPop }>
                    : NavigationLink,
                  NavigationLink,
                  Pop['link']
                > | null
              : never
          }
    : {})
// Payload type for SectionCardGrid with populate support
export type SectionCardGridGetPayload<P extends { populate?: unknown } = {}> = SectionCardGrid &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          header?: SharedSectionHeader | null
          source?: SharedItemSource | null
          items?: SharedMediaItem[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            header?: 'header' extends Pop[number] ? SharedSectionHeader | null : never
            source?: 'source' extends Pop[number] ? SharedItemSource | null : never
            items?: 'items' extends Pop[number] ? SharedMediaItem[] : never
          }
        : {
            header?: 'header' extends keyof Pop
              ? _ApplyFields<
                  Pop['header'] extends { populate: infer NestedPop }
                    ? SharedSectionHeaderGetPayload<{ populate: NestedPop }>
                    : SharedSectionHeader,
                  SharedSectionHeader,
                  Pop['header']
                > | null
              : never
            source?: 'source' extends keyof Pop
              ? _ApplyFields<
                  Pop['source'] extends { populate: infer NestedPop }
                    ? SharedItemSourceGetPayload<{ populate: NestedPop }>
                    : SharedItemSource,
                  SharedItemSource,
                  Pop['source']
                > | null
              : never
            items?: 'items' extends keyof Pop
              ? _ApplyFields<
                  Pop['items'] extends { populate: infer NestedPop }
                    ? SharedMediaItemGetPayload<{ populate: NestedPop }>
                    : SharedMediaItem,
                  SharedMediaItem,
                  Pop['items']
                >[]
              : never
          }
    : {})
// Payload type for SectionCustomerReviews with populate support
export type SectionCustomerReviewsGetPayload<P extends { populate?: unknown } = {}> =
  SectionCustomerReviews &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            header?: SharedSectionHeader | null
          }
        : Pop extends readonly (infer _)[]
          ? {
              header?: 'header' extends Pop[number] ? SharedSectionHeader | null : never
            }
          : {
              header?: 'header' extends keyof Pop
                ? _ApplyFields<
                    Pop['header'] extends { populate: infer NestedPop }
                      ? SharedSectionHeaderGetPayload<{ populate: NestedPop }>
                      : SharedSectionHeader,
                    SharedSectionHeader,
                    Pop['header']
                  > | null
                : never
            }
      : {})
// Payload type for SectionFeatureStrip with populate support
export type SectionFeatureStripGetPayload<P extends { populate?: unknown } = {}> =
  SectionFeatureStrip &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            header?: SharedSectionHeader | null
            items?: SharedTextItem[]
          }
        : Pop extends readonly (infer _)[]
          ? {
              header?: 'header' extends Pop[number] ? SharedSectionHeader | null : never
              items?: 'items' extends Pop[number] ? SharedTextItem[] : never
            }
          : {
              header?: 'header' extends keyof Pop
                ? _ApplyFields<
                    Pop['header'] extends { populate: infer NestedPop }
                      ? SharedSectionHeaderGetPayload<{ populate: NestedPop }>
                      : SharedSectionHeader,
                    SharedSectionHeader,
                    Pop['header']
                  > | null
                : never
              items?: 'items' extends keyof Pop
                ? _ApplyFields<
                    Pop['items'] extends { populate: infer NestedPop }
                      ? SharedTextItemGetPayload<{ populate: NestedPop }>
                      : SharedTextItem,
                    SharedTextItem,
                    Pop['items']
                  >[]
                : never
            }
      : {})
// Payload type for SectionForm with populate support
export type SectionFormGetPayload<P extends { populate?: unknown } = {}> = SectionForm &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          header?: SharedSectionHeader | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            header?: 'header' extends Pop[number] ? SharedSectionHeader | null : never
          }
        : {
            header?: 'header' extends keyof Pop
              ? _ApplyFields<
                  Pop['header'] extends { populate: infer NestedPop }
                    ? SharedSectionHeaderGetPayload<{ populate: NestedPop }>
                    : SharedSectionHeader,
                  SharedSectionHeader,
                  Pop['header']
                > | null
              : never
          }
    : {})
// Payload type for SectionLinkIndex with populate support
export type SectionLinkIndexGetPayload<P extends { populate?: unknown } = {}> = SectionLinkIndex &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          header?: SharedSectionHeader | null
          source?: SharedItemSource | null
          groups?: NavigationGroup[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            header?: 'header' extends Pop[number] ? SharedSectionHeader | null : never
            source?: 'source' extends Pop[number] ? SharedItemSource | null : never
            groups?: 'groups' extends Pop[number] ? NavigationGroup[] : never
          }
        : {
            header?: 'header' extends keyof Pop
              ? _ApplyFields<
                  Pop['header'] extends { populate: infer NestedPop }
                    ? SharedSectionHeaderGetPayload<{ populate: NestedPop }>
                    : SharedSectionHeader,
                  SharedSectionHeader,
                  Pop['header']
                > | null
              : never
            source?: 'source' extends keyof Pop
              ? _ApplyFields<
                  Pop['source'] extends { populate: infer NestedPop }
                    ? SharedItemSourceGetPayload<{ populate: NestedPop }>
                    : SharedItemSource,
                  SharedItemSource,
                  Pop['source']
                > | null
              : never
            groups?: 'groups' extends keyof Pop
              ? _ApplyFields<
                  Pop['groups'] extends { populate: infer NestedPop }
                    ? NavigationGroupGetPayload<{ populate: NestedPop }>
                    : NavigationGroup,
                  NavigationGroup,
                  Pop['groups']
                >[]
              : never
          }
    : {})
// Payload type for SectionProductShowcase with populate support
export type SectionProductShowcaseGetPayload<P extends { populate?: unknown } = {}> =
  SectionProductShowcase &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            featureImage?: MediaFile | null
            header?: SharedSectionHeader | null
            source?: SharedItemSource | null
            chips?: NavigationLink[]
          }
        : Pop extends readonly (infer _)[]
          ? {
              featureImage?: 'featureImage' extends Pop[number] ? MediaFile | null : never
              header?: 'header' extends Pop[number] ? SharedSectionHeader | null : never
              source?: 'source' extends Pop[number] ? SharedItemSource | null : never
              chips?: 'chips' extends Pop[number] ? NavigationLink[] : never
            }
          : {
              featureImage?: 'featureImage' extends keyof Pop
                ? _ApplyFields<MediaFile, MediaFile, Pop['featureImage']> | null
                : never
              header?: 'header' extends keyof Pop
                ? _ApplyFields<
                    Pop['header'] extends { populate: infer NestedPop }
                      ? SharedSectionHeaderGetPayload<{ populate: NestedPop }>
                      : SharedSectionHeader,
                    SharedSectionHeader,
                    Pop['header']
                  > | null
                : never
              source?: 'source' extends keyof Pop
                ? _ApplyFields<
                    Pop['source'] extends { populate: infer NestedPop }
                      ? SharedItemSourceGetPayload<{ populate: NestedPop }>
                      : SharedItemSource,
                    SharedItemSource,
                    Pop['source']
                  > | null
                : never
              chips?: 'chips' extends keyof Pop
                ? _ApplyFields<
                    Pop['chips'] extends { populate: infer NestedPop }
                      ? NavigationLinkGetPayload<{ populate: NestedPop }>
                      : NavigationLink,
                    NavigationLink,
                    Pop['chips']
                  >[]
                : never
            }
      : {})
// Payload type for SectionSpotlight with populate support
export type SectionSpotlightGetPayload<P extends { populate?: unknown } = {}> = SectionSpotlight &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          header?: SharedSectionHeader | null
          points?: SharedTextItem[]
          media?: SharedMediaItem[]
          source?: SharedItemSource | null
          ctas?: NavigationLink[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            header?: 'header' extends Pop[number] ? SharedSectionHeader | null : never
            points?: 'points' extends Pop[number] ? SharedTextItem[] : never
            media?: 'media' extends Pop[number] ? SharedMediaItem[] : never
            source?: 'source' extends Pop[number] ? SharedItemSource | null : never
            ctas?: 'ctas' extends Pop[number] ? NavigationLink[] : never
          }
        : {
            header?: 'header' extends keyof Pop
              ? _ApplyFields<
                  Pop['header'] extends { populate: infer NestedPop }
                    ? SharedSectionHeaderGetPayload<{ populate: NestedPop }>
                    : SharedSectionHeader,
                  SharedSectionHeader,
                  Pop['header']
                > | null
              : never
            points?: 'points' extends keyof Pop
              ? _ApplyFields<
                  Pop['points'] extends { populate: infer NestedPop }
                    ? SharedTextItemGetPayload<{ populate: NestedPop }>
                    : SharedTextItem,
                  SharedTextItem,
                  Pop['points']
                >[]
              : never
            media?: 'media' extends keyof Pop
              ? _ApplyFields<
                  Pop['media'] extends { populate: infer NestedPop }
                    ? SharedMediaItemGetPayload<{ populate: NestedPop }>
                    : SharedMediaItem,
                  SharedMediaItem,
                  Pop['media']
                >[]
              : never
            source?: 'source' extends keyof Pop
              ? _ApplyFields<
                  Pop['source'] extends { populate: infer NestedPop }
                    ? SharedItemSourceGetPayload<{ populate: NestedPop }>
                    : SharedItemSource,
                  SharedItemSource,
                  Pop['source']
                > | null
              : never
            ctas?: 'ctas' extends keyof Pop
              ? _ApplyFields<
                  Pop['ctas'] extends { populate: infer NestedPop }
                    ? NavigationLinkGetPayload<{ populate: NestedPop }>
                    : NavigationLink,
                  NavigationLink,
                  Pop['ctas']
                >[]
              : never
          }
    : {})
// Payload type for SectionVariantBoard with populate support
export type SectionVariantBoardGetPayload<P extends { populate?: unknown } = {}> =
  SectionVariantBoard &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            header?: SharedSectionHeader | null
            source?: SharedItemSource | null
            steps?: SharedTextItem[]
            cta?: NavigationLink | null
          }
        : Pop extends readonly (infer _)[]
          ? {
              header?: 'header' extends Pop[number] ? SharedSectionHeader | null : never
              source?: 'source' extends Pop[number] ? SharedItemSource | null : never
              steps?: 'steps' extends Pop[number] ? SharedTextItem[] : never
              cta?: 'cta' extends Pop[number] ? NavigationLink | null : never
            }
          : {
              header?: 'header' extends keyof Pop
                ? _ApplyFields<
                    Pop['header'] extends { populate: infer NestedPop }
                      ? SharedSectionHeaderGetPayload<{ populate: NestedPop }>
                      : SharedSectionHeader,
                    SharedSectionHeader,
                    Pop['header']
                  > | null
                : never
              source?: 'source' extends keyof Pop
                ? _ApplyFields<
                    Pop['source'] extends { populate: infer NestedPop }
                      ? SharedItemSourceGetPayload<{ populate: NestedPop }>
                      : SharedItemSource,
                    SharedItemSource,
                    Pop['source']
                  > | null
                : never
              steps?: 'steps' extends keyof Pop
                ? _ApplyFields<
                    Pop['steps'] extends { populate: infer NestedPop }
                      ? SharedTextItemGetPayload<{ populate: NestedPop }>
                      : SharedTextItem,
                    SharedTextItem,
                    Pop['steps']
                  >[]
                : never
              cta?: 'cta' extends keyof Pop
                ? _ApplyFields<
                    Pop['cta'] extends { populate: infer NestedPop }
                      ? NavigationLinkGetPayload<{ populate: NestedPop }>
                      : NavigationLink,
                    NavigationLink,
                    Pop['cta']
                  > | null
                : never
            }
      : {})
// Payload type for SharedItemSource with populate support
export type SharedItemSourceGetPayload<P extends { populate?: unknown } = {}> = SharedItemSource &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          products?: Product[]
          blogs?: Blog[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            products?: 'products' extends Pop[number] ? Product[] : never
            blogs?: 'blogs' extends Pop[number] ? Blog[] : never
          }
        : {
            products?: 'products' extends keyof Pop
              ? Pop['products'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['products'] extends { populate: infer NestedPop }
                      ? ProductGetPayload<{ populate: NestedPop }>
                      : Product,
                    Product,
                    Pop['products']
                  >[]
              : never
            blogs?: 'blogs' extends keyof Pop
              ? Pop['blogs'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['blogs'] extends { populate: infer NestedPop }
                      ? BlogGetPayload<{ populate: NestedPop }>
                      : Blog,
                    Blog,
                    Pop['blogs']
                  >[]
              : never
          }
    : {})
// Payload type for SharedMediaItem with populate support
export type SharedMediaItemGetPayload<P extends { populate?: unknown } = {}> = SharedMediaItem &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          product?: Product | null
          image?: MediaFile | null
          link?: NavigationLink | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            product?: 'product' extends Pop[number] ? Product | null : never
            image?: 'image' extends Pop[number] ? MediaFile | null : never
            link?: 'link' extends Pop[number] ? NavigationLink | null : never
          }
        : {
            product?: 'product' extends keyof Pop
              ? Pop['product'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['product'] extends { populate: infer NestedPop }
                      ? ProductGetPayload<{ populate: NestedPop }>
                      : Product,
                    Product,
                    Pop['product']
                  > | null
              : never
            image?: 'image' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['image']> | null
              : never
            link?: 'link' extends keyof Pop
              ? _ApplyFields<
                  Pop['link'] extends { populate: infer NestedPop }
                    ? NavigationLinkGetPayload<{ populate: NestedPop }>
                    : NavigationLink,
                  NavigationLink,
                  Pop['link']
                > | null
              : never
          }
    : {})
// Payload type for SharedSectionHeader with populate support
export type SharedSectionHeaderGetPayload<P extends { populate?: unknown } = {}> =
  SharedSectionHeader &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            link?: NavigationLink | null
          }
        : Pop extends readonly (infer _)[]
          ? {
              link?: 'link' extends Pop[number] ? NavigationLink | null : never
            }
          : {
              link?: 'link' extends keyof Pop
                ? _ApplyFields<
                    Pop['link'] extends { populate: infer NestedPop }
                      ? NavigationLinkGetPayload<{ populate: NestedPop }>
                      : NavigationLink,
                    NavigationLink,
                    Pop['link']
                  > | null
                : never
            }
      : {})
// Payload type for SharedTextItem with populate support
export type SharedTextItemGetPayload<P extends { populate?: unknown } = {}> = SharedTextItem &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          iconImage?: MediaFile | null
          link?: NavigationLink | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            iconImage?: 'iconImage' extends Pop[number] ? MediaFile | null : never
            link?: 'link' extends Pop[number] ? NavigationLink | null : never
          }
        : {
            iconImage?: 'iconImage' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['iconImage']> | null
              : never
            link?: 'link' extends keyof Pop
              ? _ApplyFields<
                  Pop['link'] extends { populate: infer NestedPop }
                    ? NavigationLinkGetPayload<{ populate: NestedPop }>
                    : NavigationLink,
                  NavigationLink,
                  Pop['link']
                > | null
              : never
          }
    : {})
// Payload type for SliderHeroSlider with populate support
export type SliderHeroSliderGetPayload<P extends { populate?: unknown } = {}> = SliderHeroSlider &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          banners?: Banner[]
          interactive_banners?: InteractiveBanner[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            banners?: 'banners' extends Pop[number] ? Banner[] : never
            interactive_banners?: 'interactive_banners' extends Pop[number]
              ? InteractiveBanner[]
              : never
          }
        : {
            banners?: 'banners' extends keyof Pop
              ? Pop['banners'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['banners'] extends { populate: infer NestedPop }
                      ? BannerGetPayload<{ populate: NestedPop }>
                      : Banner,
                    Banner,
                    Pop['banners']
                  >[]
              : never
            interactive_banners?: 'interactive_banners' extends keyof Pop
              ? Pop['interactive_banners'] extends { count: true }
                ? { count: number }
                : _ApplyFields<InteractiveBanner, InteractiveBanner, Pop['interactive_banners']>[]
              : never
          }
    : {})
// Payload type for Banner with populate support
export type BannerGetPayload<P extends { populate?: unknown } = {}> = Banner &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          localizations?: Banner[]
          web_image?: MediaFile | null
          mobile_image?: MediaFile | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            localizations?: 'localizations' extends Pop[number] ? Banner[] : never
            web_image?: 'web_image' extends Pop[number] ? MediaFile | null : never
            mobile_image?: 'mobile_image' extends Pop[number] ? MediaFile | null : never
          }
        : {
            localizations?: 'localizations' extends keyof Pop
              ? Pop['localizations'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['localizations'] extends { populate: infer NestedPop }
                      ? BannerGetPayload<{ populate: NestedPop }>
                      : Banner,
                    Banner,
                    Pop['localizations']
                  >[]
              : never
            web_image?: 'web_image' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['web_image']> | null
              : never
            mobile_image?: 'mobile_image' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['mobile_image']> | null
              : never
          }
    : {})
// Payload type for Blog with populate support
export type BlogGetPayload<P extends { populate?: unknown } = {}> = Blog &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          cover?: MediaFile | null
          sections?: (
            | EditorialMarkdownDz
            | EditorialProductsDz
            | EditorialCardsDz
            | EditorialCalloutDz
            | EditorialCtaDz
            | EditorialFaqDz
            | EditorialGalleryDz
          )[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            cover?: 'cover' extends Pop[number] ? MediaFile | null : never
            sections?: 'sections' extends Pop[number]
              ? (
                  | EditorialMarkdownDz
                  | EditorialProductsDz
                  | EditorialCardsDz
                  | EditorialCalloutDz
                  | EditorialCtaDz
                  | EditorialFaqDz
                  | EditorialGalleryDz
                )[]
              : never
          }
        : {
            cover?: 'cover' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['cover']> | null
              : never
            sections?: 'sections' extends keyof Pop
              ? (
                  | EditorialMarkdownDz
                  | (Pop['sections'] extends { on: infer On }
                      ? 'editorial.products' extends keyof On
                        ? On['editorial.products'] extends { populate: infer NestedPop }
                          ? EditorialProductsGetPayload<{ populate: NestedPop }> & {
                              __component: 'editorial.products'
                            }
                          : EditorialProductsDz
                        : EditorialProductsDz
                      : EditorialProductsDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'editorial.cards' extends keyof On
                        ? On['editorial.cards'] extends { populate: infer NestedPop }
                          ? EditorialCardsGetPayload<{ populate: NestedPop }> & {
                              __component: 'editorial.cards'
                            }
                          : EditorialCardsDz
                        : EditorialCardsDz
                      : EditorialCardsDz)
                  | EditorialCalloutDz
                  | (Pop['sections'] extends { on: infer On }
                      ? 'editorial.cta' extends keyof On
                        ? On['editorial.cta'] extends { populate: infer NestedPop }
                          ? EditorialCtaGetPayload<{ populate: NestedPop }> & {
                              __component: 'editorial.cta'
                            }
                          : EditorialCtaDz
                        : EditorialCtaDz
                      : EditorialCtaDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'editorial.faq' extends keyof On
                        ? On['editorial.faq'] extends { populate: infer NestedPop }
                          ? EditorialFaqGetPayload<{ populate: NestedPop }> & {
                              __component: 'editorial.faq'
                            }
                          : EditorialFaqDz
                        : EditorialFaqDz
                      : EditorialFaqDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'editorial.gallery' extends keyof On
                        ? On['editorial.gallery'] extends { populate: infer NestedPop }
                          ? EditorialGalleryGetPayload<{ populate: NestedPop }> & {
                              __component: 'editorial.gallery'
                            }
                          : EditorialGalleryDz
                        : EditorialGalleryDz
                      : EditorialGalleryDz)
                )[]
              : never
          }
    : {})
// Payload type for CategoryChipRow with populate support
export type CategoryChipRowGetPayload<P extends { populate?: unknown } = {}> = CategoryChipRow &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          chips?: NavigationCategoryChip[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            chips?: 'chips' extends Pop[number] ? NavigationCategoryChip[] : never
          }
        : {
            chips?: 'chips' extends keyof Pop
              ? _ApplyFields<NavigationCategoryChip, NavigationCategoryChip, Pop['chips']>[]
              : never
          }
    : {})
// Payload type for CustomerReview with populate support
export type CustomerReviewGetPayload<P extends { populate?: unknown } = {}> = CustomerReview &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          image?: MediaFile | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            image?: 'image' extends Pop[number] ? MediaFile | null : never
          }
        : {
            image?: 'image' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['image']> | null
              : never
          }
    : {})
// Payload type for Homepage with populate support
export type HomepageGetPayload<P extends { populate?: unknown } = {}> = Homepage &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          missing_list?: MissingListMissingList[]
          sections?: (
            | SliderHeroSliderDz
            | HomepageBannerStripDz
            | HomepageCollectionSectionDz
            | SectionProductShowcaseDz
            | SectionCardGridDz
            | SectionSpotlightDz
            | SectionFeatureStripDz
            | SectionLinkIndexDz
            | SectionBandDz
            | SectionVariantBoardDz
            | SectionFormDz
            | SectionCustomerReviewsDz
            | EditorialFaqDz
          )[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            missing_list?: 'missing_list' extends Pop[number] ? MissingListMissingList[] : never
            sections?: 'sections' extends Pop[number]
              ? (
                  | SliderHeroSliderDz
                  | HomepageBannerStripDz
                  | HomepageCollectionSectionDz
                  | SectionProductShowcaseDz
                  | SectionCardGridDz
                  | SectionSpotlightDz
                  | SectionFeatureStripDz
                  | SectionLinkIndexDz
                  | SectionBandDz
                  | SectionVariantBoardDz
                  | SectionFormDz
                  | SectionCustomerReviewsDz
                  | EditorialFaqDz
                )[]
              : never
          }
        : {
            missing_list?: 'missing_list' extends keyof Pop
              ? _ApplyFields<
                  Pop['missing_list'] extends { populate: infer NestedPop }
                    ? MissingListMissingListGetPayload<{ populate: NestedPop }>
                    : MissingListMissingList,
                  MissingListMissingList,
                  Pop['missing_list']
                >[]
              : never
            sections?: 'sections' extends keyof Pop
              ? (
                  | (Pop['sections'] extends { on: infer On }
                      ? 'slider.hero-slider' extends keyof On
                        ? On['slider.hero-slider'] extends { populate: infer NestedPop }
                          ? SliderHeroSliderGetPayload<{ populate: NestedPop }> & {
                              __component: 'slider.hero-slider'
                            }
                          : SliderHeroSliderDz
                        : SliderHeroSliderDz
                      : SliderHeroSliderDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'homepage.banner-strip' extends keyof On
                        ? On['homepage.banner-strip'] extends { populate: infer NestedPop }
                          ? HomepageBannerStripGetPayload<{ populate: NestedPop }> & {
                              __component: 'homepage.banner-strip'
                            }
                          : HomepageBannerStripDz
                        : HomepageBannerStripDz
                      : HomepageBannerStripDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'homepage.collection-section' extends keyof On
                        ? On['homepage.collection-section'] extends { populate: infer NestedPop }
                          ? HomepageCollectionSectionGetPayload<{ populate: NestedPop }> & {
                              __component: 'homepage.collection-section'
                            }
                          : HomepageCollectionSectionDz
                        : HomepageCollectionSectionDz
                      : HomepageCollectionSectionDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'section.product-showcase' extends keyof On
                        ? On['section.product-showcase'] extends { populate: infer NestedPop }
                          ? SectionProductShowcaseGetPayload<{ populate: NestedPop }> & {
                              __component: 'section.product-showcase'
                            }
                          : SectionProductShowcaseDz
                        : SectionProductShowcaseDz
                      : SectionProductShowcaseDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'section.card-grid' extends keyof On
                        ? On['section.card-grid'] extends { populate: infer NestedPop }
                          ? SectionCardGridGetPayload<{ populate: NestedPop }> & {
                              __component: 'section.card-grid'
                            }
                          : SectionCardGridDz
                        : SectionCardGridDz
                      : SectionCardGridDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'section.spotlight' extends keyof On
                        ? On['section.spotlight'] extends { populate: infer NestedPop }
                          ? SectionSpotlightGetPayload<{ populate: NestedPop }> & {
                              __component: 'section.spotlight'
                            }
                          : SectionSpotlightDz
                        : SectionSpotlightDz
                      : SectionSpotlightDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'section.feature-strip' extends keyof On
                        ? On['section.feature-strip'] extends { populate: infer NestedPop }
                          ? SectionFeatureStripGetPayload<{ populate: NestedPop }> & {
                              __component: 'section.feature-strip'
                            }
                          : SectionFeatureStripDz
                        : SectionFeatureStripDz
                      : SectionFeatureStripDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'section.link-index' extends keyof On
                        ? On['section.link-index'] extends { populate: infer NestedPop }
                          ? SectionLinkIndexGetPayload<{ populate: NestedPop }> & {
                              __component: 'section.link-index'
                            }
                          : SectionLinkIndexDz
                        : SectionLinkIndexDz
                      : SectionLinkIndexDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'section.band' extends keyof On
                        ? On['section.band'] extends { populate: infer NestedPop }
                          ? SectionBandGetPayload<{ populate: NestedPop }> & {
                              __component: 'section.band'
                            }
                          : SectionBandDz
                        : SectionBandDz
                      : SectionBandDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'section.variant-board' extends keyof On
                        ? On['section.variant-board'] extends { populate: infer NestedPop }
                          ? SectionVariantBoardGetPayload<{ populate: NestedPop }> & {
                              __component: 'section.variant-board'
                            }
                          : SectionVariantBoardDz
                        : SectionVariantBoardDz
                      : SectionVariantBoardDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'section.form' extends keyof On
                        ? On['section.form'] extends { populate: infer NestedPop }
                          ? SectionFormGetPayload<{ populate: NestedPop }> & {
                              __component: 'section.form'
                            }
                          : SectionFormDz
                        : SectionFormDz
                      : SectionFormDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'section.customer-reviews' extends keyof On
                        ? On['section.customer-reviews'] extends { populate: infer NestedPop }
                          ? SectionCustomerReviewsGetPayload<{ populate: NestedPop }> & {
                              __component: 'section.customer-reviews'
                            }
                          : SectionCustomerReviewsDz
                        : SectionCustomerReviewsDz
                      : SectionCustomerReviewsDz)
                  | (Pop['sections'] extends { on: infer On }
                      ? 'editorial.faq' extends keyof On
                        ? On['editorial.faq'] extends { populate: infer NestedPop }
                          ? EditorialFaqGetPayload<{ populate: NestedPop }> & {
                              __component: 'editorial.faq'
                            }
                          : EditorialFaqDz
                        : EditorialFaqDz
                      : EditorialFaqDz)
                )[]
              : never
          }
    : {})
// Payload type for ListingBanner with populate support
export type ListingBannerGetPayload<P extends { populate?: unknown } = {}> = ListingBanner &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          image?: MediaFile | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            image?: 'image' extends Pop[number] ? MediaFile | null : never
          }
        : {
            image?: 'image' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['image']> | null
              : never
          }
    : {})
// Payload type for PageTransition with populate support
export type PageTransitionGetPayload<P extends { populate?: unknown } = {}> = PageTransition &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          packs?: MediaFile[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            packs?: 'packs' extends Pop[number] ? MediaFile[] : never
          }
        : {
            packs?: 'packs' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['packs']>[]
              : never
          }
    : {})
// Payload type for Page with populate support
export type PageGetPayload<P extends { populate?: unknown } = {}> = Page &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          sections?: (EditorialMarkdownDz | EditorialProductsDz)[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            sections?: 'sections' extends Pop[number]
              ? (EditorialMarkdownDz | EditorialProductsDz)[]
              : never
          }
        : {
            sections?: 'sections' extends keyof Pop
              ? (
                  | EditorialMarkdownDz
                  | (Pop['sections'] extends { on: infer On }
                      ? 'editorial.products' extends keyof On
                        ? On['editorial.products'] extends { populate: infer NestedPop }
                          ? EditorialProductsGetPayload<{ populate: NestedPop }> & {
                              __component: 'editorial.products'
                            }
                          : EditorialProductsDz
                        : EditorialProductsDz
                      : EditorialProductsDz)
                )[]
              : never
          }
    : {})
// Payload type for ProductOptionValue with populate support
export type ProductOptionValueGetPayload<P extends { populate?: unknown } = {}> =
  ProductOptionValue &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            option?: ProductOption | null
            variants?: ProductVariant[]
          }
        : Pop extends readonly (infer _)[]
          ? {
              option?: 'option' extends Pop[number] ? ProductOption | null : never
              variants?: 'variants' extends Pop[number] ? ProductVariant[] : never
            }
          : {
              option?: 'option' extends keyof Pop
                ? Pop['option'] extends { count: true }
                  ? { count: number }
                  : _ApplyFields<
                      Pop['option'] extends { populate: infer NestedPop }
                        ? ProductOptionGetPayload<{ populate: NestedPop }>
                        : ProductOption,
                      ProductOption,
                      Pop['option']
                    > | null
                : never
              variants?: 'variants' extends keyof Pop
                ? Pop['variants'] extends { count: true }
                  ? { count: number }
                  : _ApplyFields<
                      Pop['variants'] extends { populate: infer NestedPop }
                        ? ProductVariantGetPayload<{ populate: NestedPop }>
                        : ProductVariant,
                      ProductVariant,
                      Pop['variants']
                    >[]
                : never
            }
      : {})
// Payload type for ProductOption with populate support
export type ProductOptionGetPayload<P extends { populate?: unknown } = {}> = ProductOption &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          products?: Product[]
          values?: ProductOptionValue[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            products?: 'products' extends Pop[number] ? Product[] : never
            values?: 'values' extends Pop[number] ? ProductOptionValue[] : never
          }
        : {
            products?: 'products' extends keyof Pop
              ? Pop['products'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['products'] extends { populate: infer NestedPop }
                      ? ProductGetPayload<{ populate: NestedPop }>
                      : Product,
                    Product,
                    Pop['products']
                  >[]
              : never
            values?: 'values' extends keyof Pop
              ? Pop['values'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['values'] extends { populate: infer NestedPop }
                      ? ProductOptionValueGetPayload<{ populate: NestedPop }>
                      : ProductOptionValue,
                    ProductOptionValue,
                    Pop['values']
                  >[]
              : never
          }
    : {})
// Payload type for ProductVariant with populate support
export type ProductVariantGetPayload<P extends { populate?: unknown } = {}> = ProductVariant &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          product?: Product | null
          option_values?: ProductOptionValue[]
          images?: MediaFile[]
          thumbnail?: MediaFile | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            product?: 'product' extends Pop[number] ? Product | null : never
            option_values?: 'option_values' extends Pop[number] ? ProductOptionValue[] : never
            images?: 'images' extends Pop[number] ? MediaFile[] : never
            thumbnail?: 'thumbnail' extends Pop[number] ? MediaFile | null : never
          }
        : {
            product?: 'product' extends keyof Pop
              ? Pop['product'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['product'] extends { populate: infer NestedPop }
                      ? ProductGetPayload<{ populate: NestedPop }>
                      : Product,
                    Product,
                    Pop['product']
                  > | null
              : never
            option_values?: 'option_values' extends keyof Pop
              ? Pop['option_values'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['option_values'] extends { populate: infer NestedPop }
                      ? ProductOptionValueGetPayload<{ populate: NestedPop }>
                      : ProductOptionValue,
                    ProductOptionValue,
                    Pop['option_values']
                  >[]
              : never
            images?: 'images' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['images']>[]
              : never
            thumbnail?: 'thumbnail' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['thumbnail']> | null
              : never
          }
    : {})
// Payload type for Product with populate support
export type ProductGetPayload<P extends { populate?: unknown } = {}> = Product &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          variants?: ProductVariant[]
          options?: ProductOption[]
          images?: MediaFile[]
          thumbnail?: MediaFile | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            variants?: 'variants' extends Pop[number] ? ProductVariant[] : never
            options?: 'options' extends Pop[number] ? ProductOption[] : never
            images?: 'images' extends Pop[number] ? MediaFile[] : never
            thumbnail?: 'thumbnail' extends Pop[number] ? MediaFile | null : never
          }
        : {
            variants?: 'variants' extends keyof Pop
              ? Pop['variants'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['variants'] extends { populate: infer NestedPop }
                      ? ProductVariantGetPayload<{ populate: NestedPop }>
                      : ProductVariant,
                    ProductVariant,
                    Pop['variants']
                  >[]
              : never
            options?: 'options' extends keyof Pop
              ? Pop['options'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['options'] extends { populate: infer NestedPop }
                      ? ProductOptionGetPayload<{ populate: NestedPop }>
                      : ProductOption,
                    ProductOption,
                    Pop['options']
                  >[]
              : never
            images?: 'images' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['images']>[]
              : never
            thumbnail?: 'thumbnail' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['thumbnail']> | null
              : never
          }
    : {})
// Payload type for SeasonalTheme with populate support
export type SeasonalThemeGetPayload<P extends { populate?: unknown } = {}> = SeasonalTheme &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          logo?: MediaFile | null
          logo_dark?: MediaFile | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            logo?: 'logo' extends Pop[number] ? MediaFile | null : never
            logo_dark?: 'logo_dark' extends Pop[number] ? MediaFile | null : never
          }
        : {
            logo?: 'logo' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['logo']> | null
              : never
            logo_dark?: 'logo_dark' extends keyof Pop
              ? _ApplyFields<MediaFile, MediaFile, Pop['logo_dark']> | null
              : never
          }
    : {})
// Payload type for StorefrontNavigation with populate support
export type StorefrontNavigationGetPayload<P extends { populate?: unknown } = {}> =
  StorefrontNavigation &
    (P extends { populate: infer Pop }
      ? Pop extends '*' | true
        ? {
            links?: NavigationLink[]
            sections?: NavigationSection[]
          }
        : Pop extends readonly (infer _)[]
          ? {
              links?: 'links' extends Pop[number] ? NavigationLink[] : never
              sections?: 'sections' extends Pop[number] ? NavigationSection[] : never
            }
          : {
              links?: 'links' extends keyof Pop
                ? _ApplyFields<
                    Pop['links'] extends { populate: infer NestedPop }
                      ? NavigationLinkGetPayload<{ populate: NestedPop }>
                      : NavigationLink,
                    NavigationLink,
                    Pop['links']
                  >[]
                : never
              sections?: 'sections' extends keyof Pop
                ? _ApplyFields<
                    Pop['sections'] extends { populate: infer NestedPop }
                      ? NavigationSectionGetPayload<{ populate: NestedPop }>
                      : NavigationSection,
                    NavigationSection,
                    Pop['sections']
                  >[]
                : never
            }
      : {})
// Payload type for Permission with populate support
export type PermissionGetPayload<P extends { populate?: unknown } = {}> = Permission &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          role?: Role | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            role?: 'role' extends Pop[number] ? Role | null : never
          }
        : {
            role?: 'role' extends keyof Pop
              ? Pop['role'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['role'] extends { populate: infer NestedPop }
                      ? RoleGetPayload<{ populate: NestedPop }>
                      : Role,
                    Role,
                    Pop['role']
                  > | null
              : never
          }
    : {})
// Payload type for Role with populate support
export type RoleGetPayload<P extends { populate?: unknown } = {}> = Role &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          permissions?: Permission[]
          users?: User[]
        }
      : Pop extends readonly (infer _)[]
        ? {
            permissions?: 'permissions' extends Pop[number] ? Permission[] : never
            users?: 'users' extends Pop[number] ? User[] : never
          }
        : {
            permissions?: 'permissions' extends keyof Pop
              ? Pop['permissions'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['permissions'] extends { populate: infer NestedPop }
                      ? PermissionGetPayload<{ populate: NestedPop }>
                      : Permission,
                    Permission,
                    Pop['permissions']
                  >[]
              : never
            users?: 'users' extends keyof Pop
              ? Pop['users'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['users'] extends { populate: infer NestedPop }
                      ? UserGetPayload<{ populate: NestedPop }>
                      : User,
                    User,
                    Pop['users']
                  >[]
              : never
          }
    : {})
// Payload type for User with populate support
export type UserGetPayload<P extends { populate?: unknown } = {}> = User &
  (P extends { populate: infer Pop }
    ? Pop extends '*' | true
      ? {
          role?: Role | null
        }
      : Pop extends readonly (infer _)[]
        ? {
            role?: 'role' extends Pop[number] ? Role | null : never
          }
        : {
            role?: 'role' extends keyof Pop
              ? Pop['role'] extends { count: true }
                ? { count: number }
                : _ApplyFields<
                    Pop['role'] extends { populate: infer NestedPop }
                      ? RoleGetPayload<{ populate: NestedPop }>
                      : Role,
                    Role,
                    Pop['role']
                  > | null
              : never
          }
    : {})
// ============================================
// Filter Utility Types
// ============================================

/** String filter operators */
export interface StringFilterOperators {
  $eq?: string
  $eqi?: string
  $ne?: string
  $nei?: string
  $in?: string[]
  $notIn?: string[]
  $contains?: string
  $notContains?: string
  $containsi?: string
  $notContainsi?: string
  $startsWith?: string
  $startsWithi?: string
  $endsWith?: string
  $endsWithi?: string
  $null?: boolean
  $notNull?: boolean
}

/** Number filter operators */
export interface NumberFilterOperators {
  $eq?: number
  $ne?: number
  $lt?: number
  $lte?: number
  $gt?: number
  $gte?: number
  $in?: number[]
  $notIn?: number[]
  $between?: [number, number]
  $null?: boolean
  $notNull?: boolean
}

/** biginteger filter operators — Strapi reads bigintegers as strings, accepts either */
export interface BigIntFilterOperators {
  $eq?: string | number
  $ne?: string | number
  $lt?: string | number
  $lte?: string | number
  $gt?: string | number
  $gte?: string | number
  $in?: (string | number)[]
  $notIn?: (string | number)[]
  $between?: [string | number, string | number]
  $null?: boolean
  $notNull?: boolean
}

/** Boolean filter operators */
export interface BooleanFilterOperators {
  $eq?: boolean
  $ne?: boolean
  $null?: boolean
  $notNull?: boolean
}

/** Date filter operators (dates are strings in Strapi) */
export interface DateFilterOperators {
  $eq?: string
  $ne?: string
  $lt?: string
  $lte?: string
  $gt?: string
  $gte?: string
  $in?: string[]
  $notIn?: string[]
  $between?: [string, string]
  $null?: boolean
  $notNull?: boolean
}

/** ID filter operators (for relations) */
export interface IdFilterOperators {
  $eq?: number | string
  $ne?: number | string
  $in?: (number | string)[]
  $notIn?: (number | string)[]
  $null?: boolean
  $notNull?: boolean
}

/** Relation filter - filter by nested fields */
export type RelationFilter<T> = {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
} & {
  // A related biginteger reads as string, but its filters take numbers too
  [K in keyof T]?: T[K] extends string
    ? string | number | StringFilterOperators | BigIntFilterOperators
    : T[K] extends number
      ? number | NumberFilterOperators
      : T[K] extends boolean
        ? boolean | BooleanFilterOperators
        : any
}

/** Logical operators for combining filters */
export interface LogicalOperators<T> {
  $and?: T[]
  $or?: T[]
  $not?: T
}

/** Filters for the admin user behind createdBy / updatedBy */
export interface AdminUserFilters {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  firstname?: string | StringFilterOperators
  lastname?: string | StringFilterOperators
  username?: string | StringFilterOperators
  preferedLanguage?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  $and?: AdminUserFilters[]
  $or?: AdminUserFilters[]
  $not?: AdminUserFilters
}
// ============================================
// Typed Query Parameters
// ============================================

/** Sort direction */
export type SortDirection = 'asc' | 'desc'

/** Sort option - can be a field name or field:direction */
export type SortOption<T> = (keyof T & string) | `${keyof T & string}:${SortDirection}`

/** Typed query parameters */
export interface TypedQueryParams<TEntity, TFilters = Record<string, any>, TPopulate = any> {
  /** Type-safe filters */
  filters?: TFilters
  /** Sort by field(s) */
  sort?: SortOption<TEntity> | SortOption<TEntity>[]
  /** Pagination options */
  pagination?: {
    page?: number
    pageSize?: number
    limit?: number
    start?: number
  }
  /** Populate relations */
  populate?: TPopulate
  /** Select specific fields */
  fields?: (keyof TEntity)[]
}
/** Type-safe filters for the EditorialCallout component */
export interface EditorialCalloutFilters extends LogicalOperators<EditorialCalloutFilters> {
  id?: number | IdFilterOperators
  headingEn?: string | StringFilterOperators
  headingAr?: string | StringFilterOperators
  bodyEn?: string | StringFilterOperators
  bodyAr?: string | StringFilterOperators
}
/** Type-safe filters for the EditorialCard component */
export interface EditorialCardFilters extends LogicalOperators<EditorialCardFilters> {
  id?: number | IdFilterOperators
  titleEn?: string | StringFilterOperators
  titleAr?: string | StringFilterOperators
  bodyEn?: string | StringFilterOperators
  bodyAr?: string | StringFilterOperators
  subtitleEn?: string | StringFilterOperators
  subtitleAr?: string | StringFilterOperators
  highlightsEn?: string | StringFilterOperators
  highlightsAr?: string | StringFilterOperators
  addressEn?: string | StringFilterOperators
  addressAr?: string | StringFilterOperators
  mapQuery?: string | StringFilterOperators
  image?: { id?: number | IdFilterOperators; [key: string]: any }
  links?: EditorialLinkFilters
}
/** Type-safe filters for the EditorialCards component */
export interface EditorialCardsFilters extends LogicalOperators<EditorialCardsFilters> {
  id?: number | IdFilterOperators
  headingEn?: string | StringFilterOperators
  headingAr?: string | StringFilterOperators
  items?: EditorialCardFilters
}
/** Type-safe filters for the EditorialCta component */
export interface EditorialCtaFilters extends LogicalOperators<EditorialCtaFilters> {
  id?: number | IdFilterOperators
  headingEn?: string | StringFilterOperators
  headingAr?: string | StringFilterOperators
  bodyEn?: string | StringFilterOperators
  bodyAr?: string | StringFilterOperators
  link?: EditorialLinkFilters
}
/** Type-safe filters for the EditorialFaq component */
export interface EditorialFaqFilters extends LogicalOperators<EditorialFaqFilters> {
  id?: number | IdFilterOperators
  headingEn?: string | StringFilterOperators
  headingAr?: string | StringFilterOperators
  introEn?: string | StringFilterOperators
  introAr?: string | StringFilterOperators
  entries?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  items?: EditorialFaqItemFilters
}
/** Type-safe filters for the EditorialFaqItem component */
export interface EditorialFaqItemFilters extends LogicalOperators<EditorialFaqItemFilters> {
  id?: number | IdFilterOperators
  questionEn?: string | StringFilterOperators
  questionAr?: string | StringFilterOperators
  answerEn?: string | StringFilterOperators
  answerAr?: string | StringFilterOperators
}
/** Type-safe filters for the EditorialGallery component */
export interface EditorialGalleryFilters extends LogicalOperators<EditorialGalleryFilters> {
  id?: number | IdFilterOperators
  headingEn?: string | StringFilterOperators
  headingAr?: string | StringFilterOperators
  items?: EditorialGalleryImageFilters
}
/** Type-safe filters for the EditorialGalleryImage component */
export interface EditorialGalleryImageFilters extends LogicalOperators<EditorialGalleryImageFilters> {
  id?: number | IdFilterOperators
  altEn?: string | StringFilterOperators
  altAr?: string | StringFilterOperators
  captionEn?: string | StringFilterOperators
  captionAr?: string | StringFilterOperators
  image?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for the EditorialLink component */
export interface EditorialLinkFilters extends LogicalOperators<EditorialLinkFilters> {
  id?: number | IdFilterOperators
  labelEn?: string | StringFilterOperators
  labelAr?: string | StringFilterOperators
  href?: string | StringFilterOperators
}
/** Type-safe filters for the EditorialMarkdown component */
export interface EditorialMarkdownFilters extends LogicalOperators<EditorialMarkdownFilters> {
  id?: number | IdFilterOperators
  headingEn?: string | StringFilterOperators
  headingAr?: string | StringFilterOperators
  bodyEn?: string | StringFilterOperators
  bodyAr?: string | StringFilterOperators
}
/** Type-safe filters for the EditorialProducts component */
export interface EditorialProductsFilters extends LogicalOperators<EditorialProductsFilters> {
  id?: number | IdFilterOperators
  headingEn?: string | StringFilterOperators
  headingAr?: string | StringFilterOperators
  products?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
}
/** Type-safe filters for the GeneralPageTransition component */
export interface GeneralPageTransitionFilters extends LogicalOperators<GeneralPageTransitionFilters> {
  id?: number | IdFilterOperators
}
/** Type-safe filters for the HomepageBannerStrip component */
export interface HomepageBannerStripFilters extends LogicalOperators<HomepageBannerStripFilters> {
  id?: number | IdFilterOperators
  image?: { id?: number | IdFilterOperators; [key: string]: any }
  mobileImage?: { id?: number | IdFilterOperators; [key: string]: any }
  link?: NavigationLinkFilters
}
/** Type-safe filters for the HomepageCollectionSection component */
export interface HomepageCollectionSectionFilters extends LogicalOperators<HomepageCollectionSectionFilters> {
  id?: number | IdFilterOperators
  collection?: string | StringFilterOperators
  limit?: number | NumberFilterOperators
  heading?: string | StringFilterOperators
  description?: string | StringFilterOperators
  shop_link?: string | StringFilterOperators
  variant?: ('dark' | 'default') | StringFilterOperators
  banner?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for the MissingListMissingList component */
export interface MissingListMissingListFilters extends LogicalOperators<MissingListMissingListFilters> {
  id?: number | IdFilterOperators
  product?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  pack_images?: { id?: number | IdFilterOperators; [key: string]: any }
  stickers?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for the NavigationCategoryChip component */
export interface NavigationCategoryChipFilters extends LogicalOperators<NavigationCategoryChipFilters> {
  id?: number | IdFilterOperators
  categoryId?: string | StringFilterOperators
  label?: string | StringFilterOperators
}
/** Type-safe filters for the NavigationGroup component */
export interface NavigationGroupFilters extends LogicalOperators<NavigationGroupFilters> {
  id?: number | IdFilterOperators
  labelEn?: string | StringFilterOperators
  labelAr?: string | StringFilterOperators
  showLinksOnlyDesktop?: boolean | BooleanFilterOperators
  showLinksOnlyMobile?: boolean | BooleanFilterOperators
  links?: NavigationLinkFilters
  viewAll?: NavigationLinkFilters
}
/** Type-safe filters for the NavigationLink component */
export interface NavigationLinkFilters extends LogicalOperators<NavigationLinkFilters> {
  id?: number | IdFilterOperators
  labelEn?: string | StringFilterOperators
  labelAr?: string | StringFilterOperators
  kind?: ('path' | 'category' | 'collection' | 'page' | 'blog' | 'contact') | StringFilterOperators
  path?: string | StringFilterOperators
  categoryId?: string | StringFilterOperators
  collection?: string | StringFilterOperators
  filters?: any
  contact?: string | StringFilterOperators
  page?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  blog?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  image?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for the NavigationSection component */
export interface NavigationSectionFilters extends LogicalOperators<NavigationSectionFilters> {
  id?: number | IdFilterOperators
  key?: string | StringFilterOperators
  labelEn?: string | StringFilterOperators
  labelAr?: string | StringFilterOperators
  promoDescriptionEn?: string | StringFilterOperators
  promoDescriptionAr?: string | StringFilterOperators
  destination?: NavigationLinkFilters
  groups?: NavigationGroupFilters
  promo?: NavigationLinkFilters
}
/** Type-safe filters for the SectionBand component */
export interface SectionBandFilters extends LogicalOperators<SectionBandFilters> {
  id?: number | IdFilterOperators
  name?: string | StringFilterOperators
  titleEn?: string | StringFilterOperators
  titleAr?: string | StringFilterOperators
  bodyEn?: string | StringFilterOperators
  bodyAr?: string | StringFilterOperators
  code?: string | StringFilterOperators
  startsAt?: string | DateFilterOperators
  endsAt?: string | DateFilterOperators
  tone?: ('blue' | 'navy' | 'lime') | StringFilterOperators
  link?: NavigationLinkFilters
}
/** Type-safe filters for the SectionCardGrid component */
export interface SectionCardGridFilters extends LogicalOperators<SectionCardGridFilters> {
  id?: number | IdFilterOperators
  name?: string | StringFilterOperators
  layout?: ('rail' | 'grid' | 'shelf' | 'columns' | 'full') | StringFilterOperators
  aspect?: ('portrait' | 'square' | 'landscape') | StringFilterOperators
  textOverlay?: boolean | BooleanFilterOperators
  header?: SharedSectionHeaderFilters
  source?: SharedItemSourceFilters
  items?: SharedMediaItemFilters
}
/** Type-safe filters for the SectionCustomerReviews component */
export interface SectionCustomerReviewsFilters extends LogicalOperators<SectionCustomerReviewsFilters> {
  id?: number | IdFilterOperators
  name?: string | StringFilterOperators
  header?: SharedSectionHeaderFilters
}
/** Type-safe filters for the SectionFeatureStrip component */
export interface SectionFeatureStripFilters extends LogicalOperators<SectionFeatureStripFilters> {
  id?: number | IdFilterOperators
  name?: string | StringFilterOperators
  layout?: ('inline' | 'tiles') | StringFilterOperators
  header?: SharedSectionHeaderFilters
  items?: SharedTextItemFilters
}
/** Type-safe filters for the SectionForm component */
export interface SectionFormFilters extends LogicalOperators<SectionFormFilters> {
  id?: number | IdFilterOperators
  name?: string | StringFilterOperators
  bodyEn?: string | StringFilterOperators
  bodyAr?: string | StringFilterOperators
  listKey?: string | StringFilterOperators
  buttonEn?: string | StringFilterOperators
  buttonAr?: string | StringFilterOperators
  header?: SharedSectionHeaderFilters
}
/** Type-safe filters for the SectionLinkIndex component */
export interface SectionLinkIndexFilters extends LogicalOperators<SectionLinkIndexFilters> {
  id?: number | IdFilterOperators
  name?: string | StringFilterOperators
  navigation?: boolean | BooleanFilterOperators
  header?: SharedSectionHeaderFilters
  source?: SharedItemSourceFilters
  groups?: NavigationGroupFilters
}
/** Type-safe filters for the SectionProductShowcase component */
export interface SectionProductShowcaseFilters extends LogicalOperators<SectionProductShowcaseFilters> {
  id?: number | IdFilterOperators
  name?: string | StringFilterOperators
  layout?: ('rail' | 'grid' | 'feature_list' | 'ranked') | StringFilterOperators
  cardStyle?: ('standard' | 'collectible' | 'muted') | StringFilterOperators
  controls?: ('none' | 'budget' | 'chips') | StringFilterOperators
  budgetPresets?: any
  action?: ('default' | 'notify_restock') | StringFilterOperators
  featureImage?: { id?: number | IdFilterOperators; [key: string]: any }
  header?: SharedSectionHeaderFilters
  source?: SharedItemSourceFilters
  chips?: NavigationLinkFilters
}
/** Type-safe filters for the SectionSpotlight component */
export interface SectionSpotlightFilters extends LogicalOperators<SectionSpotlightFilters> {
  id?: number | IdFilterOperators
  name?: string | StringFilterOperators
  badgeEn?: string | StringFilterOperators
  badgeAr?: string | StringFilterOperators
  bodyEn?: string | StringFilterOperators
  bodyAr?: string | StringFilterOperators
  mediaLayout?: ('single' | 'tilted' | 'fan' | 'shelf') | StringFilterOperators
  mediaSide?: ('start' | 'end') | StringFilterOperators
  quoteEn?: string | StringFilterOperators
  quoteAr?: string | StringFilterOperators
  attributionEn?: string | StringFilterOperators
  attributionAr?: string | StringFilterOperators
  header?: SharedSectionHeaderFilters
  points?: SharedTextItemFilters
  media?: SharedMediaItemFilters
  source?: SharedItemSourceFilters
  ctas?: NavigationLinkFilters
}
/** Type-safe filters for the SectionVariantBoard component */
export interface SectionVariantBoardFilters extends LogicalOperators<SectionVariantBoardFilters> {
  id?: number | IdFilterOperators
  name?: string | StringFilterOperators
  header?: SharedSectionHeaderFilters
  source?: SharedItemSourceFilters
  steps?: SharedTextItemFilters
  cta?: NavigationLinkFilters
}
/** Type-safe filters for the SharedItemSource component */
export interface SharedItemSourceFilters extends LogicalOperators<SharedItemSourceFilters> {
  id?: number | IdFilterOperators
  kind?: ('products' | 'collections' | 'categories' | 'blogs' | 'manual') | StringFilterOperators
  mode?:
    | ('manual' | 'all' | 'collection' | 'category' | 'context' | 'recently_viewed' | 'related')
    | StringFilterOperators
  collection?: string | StringFilterOperators
  categoryId?: string | StringFilterOperators
  filters?: any
  productKind?: ('any' | 'normal' | 'missing_list') | StringFilterOperators
  stock?: ('any' | 'in_stock' | 'sold_out') | StringFilterOperators
  productType?: ('any' | 'pre_order' | 'coming_soon' | 'upcoming') | StringFilterOperators
  offer?: ('any' | 'offers' | 'promotion' | 'promo_code') | StringFilterOperators
  maxPrice?: number | NumberFilterOperators
  parentCategoryId?: string | StringFilterOperators
  fromPage?: boolean | BooleanFilterOperators
  sort?:
    | ('manual' | 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'most_wanted')
    | StringFilterOperators
  limit?: number | NumberFilterOperators
  products?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  blogs?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
}
/** Type-safe filters for the SharedMediaItem component */
export interface SharedMediaItemFilters extends LogicalOperators<SharedMediaItemFilters> {
  id?: number | IdFilterOperators
  altEn?: string | StringFilterOperators
  altAr?: string | StringFilterOperators
  titleEn?: string | StringFilterOperators
  titleAr?: string | StringFilterOperators
  subtitleEn?: string | StringFilterOperators
  subtitleAr?: string | StringFilterOperators
  badgeEn?: string | StringFilterOperators
  badgeAr?: string | StringFilterOperators
  videoUrl?: string | StringFilterOperators
  product?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  image?: { id?: number | IdFilterOperators; [key: string]: any }
  link?: NavigationLinkFilters
}
/** Type-safe filters for the SharedSectionHeader component */
export interface SharedSectionHeaderFilters extends LogicalOperators<SharedSectionHeaderFilters> {
  id?: number | IdFilterOperators
  headingEn?: string | StringFilterOperators
  headingAr?: string | StringFilterOperators
  introEn?: string | StringFilterOperators
  introAr?: string | StringFilterOperators
  theme?: ('light' | 'dark' | 'accent') | StringFilterOperators
  link?: NavigationLinkFilters
}
/** Type-safe filters for the SharedTextItem component */
export interface SharedTextItemFilters extends LogicalOperators<SharedTextItemFilters> {
  id?: number | IdFilterOperators
  icon?:
    | (
        | 'truck'
        | 'shield'
        | 'card'
        | 'box'
        | 'phone'
        | 'mail'
        | 'return'
        | 'star'
        | 'chat'
        | 'clock'
      )
    | StringFilterOperators
  titleEn?: string | StringFilterOperators
  titleAr?: string | StringFilterOperators
  bodyEn?: string | StringFilterOperators
  bodyAr?: string | StringFilterOperators
  iconImage?: { id?: number | IdFilterOperators; [key: string]: any }
  link?: NavigationLinkFilters
}
/** Type-safe filters for the SliderHeroSlider component */
export interface SliderHeroSliderFilters extends LogicalOperators<SliderHeroSliderFilters> {
  id?: number | IdFilterOperators
  banners?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  interactive_banners?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
}
/** Type-safe filters for Banner */
export interface BannerFilters extends LogicalOperators<BannerFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  Title?: string | StringFilterOperators
  subtitle?: string | StringFilterOperators
  active?: boolean | BooleanFilterOperators
  country?: string | StringFilterOperators
  url?: string | StringFilterOperators
  locale?: string | StringFilterOperators
  localizations?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  web_image?: { id?: number | IdFilterOperators; [key: string]: any }
  mobile_image?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for Blog */
export interface BlogFilters extends LogicalOperators<BlogFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  titleEn?: string | StringFilterOperators
  titleAr?: string | StringFilterOperators
  slug?: string | StringFilterOperators
  excerptEn?: string | StringFilterOperators
  excerptAr?: string | StringFilterOperators
  showTableOfContents?: boolean | BooleanFilterOperators
  markdownEn?: string | StringFilterOperators
  markdownAr?: string | StringFilterOperators
  contentEn?: any
  contentAr?: any
  cover?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for CategoryChipRow */
export interface CategoryChipRowFilters extends LogicalOperators<CategoryChipRowFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  page?: ('shop' | 'category') | StringFilterOperators
  categoryId?: string | StringFilterOperators
  hideForFilters?: any
  chips?: NavigationCategoryChipFilters
}
/** Type-safe filters for CustomerReview */
export interface CustomerReviewFilters extends LogicalOperators<CustomerReviewFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  name?: string | StringFilterOperators
  rating?: number | NumberFilterOperators
  text?: string | StringFilterOperators
  verifiedBuyer?: boolean | BooleanFilterOperators
  image?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for DropAlert */
export interface DropAlertFilters extends LogicalOperators<DropAlertFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  email?: string | StringFilterOperators
  listKey?: string | StringFilterOperators
  scopeKind?: ('none' | 'collection' | 'product') | StringFilterOperators
  scopeId?: string | StringFilterOperators
}
/** Type-safe filters for FaqEntry */
export interface FaqEntryFilters extends LogicalOperators<FaqEntryFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  questionEn?: string | StringFilterOperators
  questionAr?: string | StringFilterOperators
  answerEn?: string | StringFilterOperators
  answerAr?: string | StringFilterOperators
}
/** Type-safe filters for Homepage */
export interface HomepageFilters extends LogicalOperators<HomepageFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  missing_list?: MissingListMissingListFilters
}
/** Type-safe filters for InteractiveBanner */
export interface InteractiveBannerFilters extends LogicalOperators<InteractiveBannerFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  url?: string | StringFilterOperators
  type?: ('open_pack' | 'card_3d') | StringFilterOperators
}
/** Type-safe filters for ListingBanner */
export interface ListingBannerFilters extends LogicalOperators<ListingBannerFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  kind?: ('category' | 'collection') | StringFilterOperators
  categoryId?: string | StringFilterOperators
  collection?: string | StringFilterOperators
  image?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for PageTransition */
export interface PageTransitionFilters extends LogicalOperators<PageTransitionFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  packs?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for Page */
export interface PageFilters extends LogicalOperators<PageFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  titleEn?: string | StringFilterOperators
  titleAr?: string | StringFilterOperators
  slug?: string | StringFilterOperators
  contentEn?: any
  contentAr?: any
}
/** Type-safe filters for ProductOptionValue */
export interface ProductOptionValueFilters extends LogicalOperators<ProductOptionValueFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  medusaId?: string | StringFilterOperators
  value?: string | StringFilterOperators
  option?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  variants?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
}
/** Type-safe filters for ProductOption */
export interface ProductOptionFilters extends LogicalOperators<ProductOptionFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  medusaId?: string | StringFilterOperators
  title?: string | StringFilterOperators
  products?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  values?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
}
/** Type-safe filters for ProductVariant */
export interface ProductVariantFilters extends LogicalOperators<ProductVariantFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  medusaId?: string | StringFilterOperators
  title?: string | StringFilterOperators
  sku?: string | StringFilterOperators
  imageUrls?: any
  thumbnailUrl?: string | StringFilterOperators
  managedByMedusa?: boolean | BooleanFilterOperators
  product?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  option_values?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  images?: { id?: number | IdFilterOperators; [key: string]: any }
  thumbnail?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for Product */
export interface ProductFilters extends LogicalOperators<ProductFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  title?: string | StringFilterOperators
  medusaId?: string | StringFilterOperators
  type?: ('normal' | 'missing_list') | StringFilterOperators
  subtitle?: string | StringFilterOperators
  description?: string | StringFilterOperators
  handle?: string | StringFilterOperators
  imageUrls?: any
  thumbnailUrl?: string | StringFilterOperators
  variants?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  options?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  images?: { id?: number | IdFilterOperators; [key: string]: any }
  thumbnail?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for SeasonalTheme */
export interface SeasonalThemeFilters extends LogicalOperators<SeasonalThemeFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  message?: string | StringFilterOperators
  message_ar?: string | StringFilterOperators
  snow?: boolean | BooleanFilterOperators
  logo?: { id?: number | IdFilterOperators; [key: string]: any }
  logo_dark?: { id?: number | IdFilterOperators; [key: string]: any }
}
/** Type-safe filters for StorefrontNavigation */
export interface StorefrontNavigationFilters extends LogicalOperators<StorefrontNavigationFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  links?: NavigationLinkFilters
  sections?: NavigationSectionFilters
}
/** Type-safe filters for Permission */
export interface PermissionFilters extends LogicalOperators<PermissionFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  action?: string | StringFilterOperators
  role?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
}
/** Type-safe filters for Role */
export interface RoleFilters extends LogicalOperators<RoleFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  name?: string | StringFilterOperators
  description?: string | StringFilterOperators
  type?: string | StringFilterOperators
  permissions?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
  users?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
}
/** Type-safe filters for User */
export interface UserFilters extends LogicalOperators<UserFilters> {
  id?: number | IdFilterOperators
  documentId?: string | StringFilterOperators
  createdAt?: string | DateFilterOperators
  updatedAt?: string | DateFilterOperators
  publishedAt?: string | DateFilterOperators
  username?: string | StringFilterOperators
  email?: string | StringFilterOperators
  provider?: string | StringFilterOperators
  confirmed?: boolean | BooleanFilterOperators
  blocked?: boolean | BooleanFilterOperators
  role?: {
    id?: number | IdFilterOperators
    documentId?: string | StringFilterOperators
    [key: string]: any
  }
}
