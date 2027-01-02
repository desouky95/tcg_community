import type { Schema, Struct } from '@strapi/strapi';

export interface EditorialCallout extends Struct.ComponentSchema {
  collectionName: 'components_editorial_callout';
  info: {
    displayName: 'Callout';
  };
  attributes: {
    bodyAr: Schema.Attribute.RichText &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    bodyEn: Schema.Attribute.RichText &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    headingAr: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    headingEn: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
  };
}

export interface EditorialCard extends Struct.ComponentSchema {
  collectionName: 'components_editorial_card';
  info: {
    displayName: 'Editorial Card';
  };
  attributes: {
    addressAr: Schema.Attribute.String;
    addressEn: Schema.Attribute.String;
    bodyAr: Schema.Attribute.RichText &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    bodyEn: Schema.Attribute.RichText &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    highlightsAr: Schema.Attribute.Text;
    highlightsEn: Schema.Attribute.Text;
    image: Schema.Attribute.Media<'images'>;
    links: Schema.Attribute.Component<'editorial.link', true>;
    mapQuery: Schema.Attribute.String;
    subtitleAr: Schema.Attribute.String;
    subtitleEn: Schema.Attribute.String;
    titleAr: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    titleEn: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
  };
}

export interface EditorialCards extends Struct.ComponentSchema {
  collectionName: 'components_editorial_cards';
  info: {
    displayName: 'Cards';
  };
  attributes: {
    headingAr: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    headingEn: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    items: Schema.Attribute.Component<'editorial.card', true> &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 1;
        },
        number
      >;
  };
}

export interface EditorialCta extends Struct.ComponentSchema {
  collectionName: 'components_editorial_cta';
  info: {
    displayName: 'Call to Action';
  };
  attributes: {
    bodyAr: Schema.Attribute.RichText &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    bodyEn: Schema.Attribute.RichText &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    headingAr: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    headingEn: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    link: Schema.Attribute.Component<'editorial.link', false> &
      Schema.Attribute.Required;
  };
}

export interface EditorialFaq extends Struct.ComponentSchema {
  collectionName: 'components_editorial_faq';
  info: {
    displayName: 'FAQ';
  };
  attributes: {
    entries: Schema.Attribute.Relation<'oneToMany', 'api::faq-entry.faq-entry'>;
    headingAr: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    headingEn: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    introAr: Schema.Attribute.Text;
    introEn: Schema.Attribute.Text;
    items: Schema.Attribute.Component<'editorial.faq-item', true>;
  };
}

export interface EditorialFaqItem extends Struct.ComponentSchema {
  collectionName: 'components_editorial_faq_item';
  info: {
    displayName: 'FAQ Item';
  };
  attributes: {
    answerAr: Schema.Attribute.RichText &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    answerEn: Schema.Attribute.RichText &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    questionAr: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    questionEn: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
  };
}

export interface EditorialGallery extends Struct.ComponentSchema {
  collectionName: 'components_editorial_gallery';
  info: {
    displayName: 'Gallery';
  };
  attributes: {
    headingAr: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    headingEn: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    items: Schema.Attribute.Component<'editorial.gallery-image', true> &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 1;
        },
        number
      >;
  };
}

export interface EditorialGalleryImage extends Struct.ComponentSchema {
  collectionName: 'components_editorial_gallery_image';
  info: {
    displayName: 'Gallery Image';
  };
  attributes: {
    altAr: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    altEn: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    captionAr: Schema.Attribute.String;
    captionEn: Schema.Attribute.String;
    image: Schema.Attribute.Media<'images'> & Schema.Attribute.Required;
  };
}

export interface EditorialLink extends Struct.ComponentSchema {
  collectionName: 'components_editorial_link';
  info: {
    displayName: 'Editorial Link';
  };
  attributes: {
    href: Schema.Attribute.String & Schema.Attribute.Required;
    labelAr: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    labelEn: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
  };
}

export interface EditorialMarkdown extends Struct.ComponentSchema {
  collectionName: 'components_editorial_markdowns';
  info: {
    displayName: 'Markdown';
    icon: 'feather';
  };
  attributes: {
    bodyAr: Schema.Attribute.RichText;
    bodyEn: Schema.Attribute.RichText;
    headingAr: Schema.Attribute.String;
    headingEn: Schema.Attribute.String;
  };
}

export interface EditorialProducts extends Struct.ComponentSchema {
  collectionName: 'components_editorial_products';
  info: {
    displayName: 'Products';
    icon: 'shoppingCart';
  };
  attributes: {
    headingAr: Schema.Attribute.String;
    headingEn: Schema.Attribute.String;
    products: Schema.Attribute.Relation<'oneToMany', 'api::product.product'>;
  };
}

export interface GeneralPageTransition extends Struct.ComponentSchema {
  collectionName: 'components_general_page_transitions';
  info: {
    displayName: 'Page Transition';
  };
  attributes: {};
}

export interface HomepageBannerStrip extends Struct.ComponentSchema {
  collectionName: 'components_homepage_banner_strips';
  info: {
    displayName: 'Image Strip';
  };
  attributes: {
    image: Schema.Attribute.Media<'images'> & Schema.Attribute.Required;
    link: Schema.Attribute.Component<'navigation.link', false>;
    mobileImage: Schema.Attribute.Media<'images'>;
  };
}

export interface HomepageCollectionSection extends Struct.ComponentSchema {
  collectionName: 'components_homepage_collection_sections';
  info: {
    displayName: 'Collection Section';
  };
  attributes: {
    banner: Schema.Attribute.Media<'images'>;
    collection: Schema.Attribute.String &
      Schema.Attribute.CustomField<'global::medusa-collection'>;
    description: Schema.Attribute.String;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    limit: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<4>;
    shop_link: Schema.Attribute.String;
    variant: Schema.Attribute.Enumeration<['dark', 'default']>;
  };
}

export interface MissingListMissingList extends Struct.ComponentSchema {
  collectionName: 'components_missing_list_missing_lists';
  info: {
    displayName: 'Missing List';
    icon: 'bulletList';
  };
  attributes: {
    pack_images: Schema.Attribute.Media<'images'> & Schema.Attribute.Required;
    product: Schema.Attribute.Relation<'oneToOne', 'api::product.product'> &
      Schema.Attribute.Required;
    stickers: Schema.Attribute.Media<'images', true> &
      Schema.Attribute.Required;
  };
}

export interface NavigationCategoryChip extends Struct.ComponentSchema {
  collectionName: 'components_navigation_category_chips';
  info: {
    displayName: 'Category Chip';
  };
  attributes: {
    categoryId: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.CustomField<'global::medusa-category'>;
    label: Schema.Attribute.String;
  };
}

export interface NavigationGroup extends Struct.ComponentSchema {
  collectionName: 'components_navigation_groups';
  info: {
    displayName: 'Navigation Group';
  };
  attributes: {
    labelAr: Schema.Attribute.String & Schema.Attribute.Required;
    labelEn: Schema.Attribute.String & Schema.Attribute.Required;
    links: Schema.Attribute.Component<'navigation.link', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 30;
        },
        number
      >;
    showLinksOnlyDesktop: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>;
    showLinksOnlyMobile: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>;
    viewAll: Schema.Attribute.Component<'navigation.link', false>;
  };
}

export interface NavigationLink extends Struct.ComponentSchema {
  collectionName: 'components_navigation_links';
  info: {
    displayName: 'Navigation Link';
  };
  attributes: {
    blog: Schema.Attribute.Relation<'manyToOne', 'api::blog.blog'>;
    categoryId: Schema.Attribute.String &
      Schema.Attribute.CustomField<'global::medusa-category'>;
    collection: Schema.Attribute.String &
      Schema.Attribute.CustomField<'global::medusa-collection'>;
    contact: Schema.Attribute.String;
    filters: Schema.Attribute.JSON &
      Schema.Attribute.CustomField<'global::medusa-attribute-filters'>;
    image: Schema.Attribute.Media<'images'>;
    kind: Schema.Attribute.Enumeration<
      ['path', 'category', 'collection', 'page', 'blog', 'contact']
    > &
      Schema.Attribute.Required;
    labelAr: Schema.Attribute.String;
    labelEn: Schema.Attribute.String;
    page: Schema.Attribute.Relation<'manyToOne', 'api::page.page'>;
    path: Schema.Attribute.String;
  };
}

export interface NavigationSection extends Struct.ComponentSchema {
  collectionName: 'components_navigation_sections';
  info: {
    displayName: 'Navigation Section';
  };
  attributes: {
    destination: Schema.Attribute.Component<'navigation.link', false>;
    groups: Schema.Attribute.Component<'navigation.group', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 6;
        },
        number
      >;
    key: Schema.Attribute.String & Schema.Attribute.Required;
    labelAr: Schema.Attribute.String & Schema.Attribute.Required;
    labelEn: Schema.Attribute.String & Schema.Attribute.Required;
    promo: Schema.Attribute.Component<'navigation.link', false>;
    promoDescriptionAr: Schema.Attribute.Text;
    promoDescriptionEn: Schema.Attribute.Text;
  };
}

export interface SectionBand extends Struct.ComponentSchema {
  collectionName: 'components_section_bands';
  info: {
    displayName: 'Band';
    icon: 'volumeUp';
  };
  attributes: {
    bodyAr: Schema.Attribute.Text;
    bodyEn: Schema.Attribute.Text;
    code: Schema.Attribute.String;
    endsAt: Schema.Attribute.DateTime;
    link: Schema.Attribute.Component<'navigation.link', false>;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    startsAt: Schema.Attribute.DateTime;
    titleAr: Schema.Attribute.String;
    titleEn: Schema.Attribute.String & Schema.Attribute.Required;
    tone: Schema.Attribute.Enumeration<['blue', 'navy', 'lime']> &
      Schema.Attribute.DefaultTo<'blue'>;
  };
}

export interface SectionCardGrid extends Struct.ComponentSchema {
  collectionName: 'components_section_card_grids';
  info: {
    displayName: 'Card Grid';
    icon: 'apps';
  };
  attributes: {
    aspect: Schema.Attribute.Enumeration<['portrait', 'square', 'landscape']> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'portrait'>;
    header: Schema.Attribute.Component<'shared.section-header', false> &
      Schema.Attribute.Required;
    items: Schema.Attribute.Component<'shared.media-item', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 24;
        },
        number
      >;
    layout: Schema.Attribute.Enumeration<
      ['rail', 'grid', 'shelf', 'columns', 'full']
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'grid'>;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    source: Schema.Attribute.Component<'shared.item-source', false> &
      Schema.Attribute.Required;
    textOverlay: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
  };
}

export interface SectionCustomerReviews extends Struct.ComponentSchema {
  collectionName: 'components_section_customer_reviews';
  info: {
    description: 'Shows the published Customer Review entries. Remove this section to hide them. It also stays hidden while no review is published.';
    displayName: 'Customer Reviews';
    icon: 'star';
  };
  attributes: {
    header: Schema.Attribute.Component<'shared.section-header', false> &
      Schema.Attribute.Required;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
  };
}

export interface SectionFeatureStrip extends Struct.ComponentSchema {
  collectionName: 'components_section_feature_strips';
  info: {
    displayName: 'Feature Strip';
    icon: 'bulletList';
  };
  attributes: {
    header: Schema.Attribute.Component<'shared.section-header', false>;
    items: Schema.Attribute.Component<'shared.text-item', true> &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          max: 6;
          min: 2;
        },
        number
      >;
    layout: Schema.Attribute.Enumeration<['inline', 'tiles']> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'inline'>;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
  };
}

export interface SectionForm extends Struct.ComponentSchema {
  collectionName: 'components_section_forms';
  info: {
    displayName: 'Form';
    icon: 'envelop';
  };
  attributes: {
    bodyAr: Schema.Attribute.Text;
    bodyEn: Schema.Attribute.Text;
    buttonAr: Schema.Attribute.String;
    buttonEn: Schema.Attribute.String;
    header: Schema.Attribute.Component<'shared.section-header', false> &
      Schema.Attribute.Required;
    listKey: Schema.Attribute.String & Schema.Attribute.Required;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
  };
}

export interface SectionLinkIndex extends Struct.ComponentSchema {
  collectionName: 'components_section_link_indexs';
  info: {
    displayName: 'Link Index';
    icon: 'layer';
  };
  attributes: {
    groups: Schema.Attribute.Component<'navigation.group', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 12;
        },
        number
      >;
    header: Schema.Attribute.Component<'shared.section-header', false> &
      Schema.Attribute.Required;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    navigation: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    source: Schema.Attribute.Component<'shared.item-source', false>;
  };
}

export interface SectionProductShowcase extends Struct.ComponentSchema {
  collectionName: 'components_section_product_showcases';
  info: {
    displayName: 'Product Showcase';
    icon: 'shoppingCart';
  };
  attributes: {
    action: Schema.Attribute.Enumeration<['default', 'notify_restock']> &
      Schema.Attribute.DefaultTo<'default'>;
    budgetPresets: Schema.Attribute.JSON;
    cardStyle: Schema.Attribute.Enumeration<
      ['standard', 'collectible', 'muted']
    > &
      Schema.Attribute.DefaultTo<'standard'>;
    chips: Schema.Attribute.Component<'navigation.link', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 8;
        },
        number
      >;
    controls: Schema.Attribute.Enumeration<['none', 'budget', 'chips']> &
      Schema.Attribute.DefaultTo<'none'>;
    featureImage: Schema.Attribute.Media<'images'>;
    header: Schema.Attribute.Component<'shared.section-header', false> &
      Schema.Attribute.Required;
    layout: Schema.Attribute.Enumeration<
      ['rail', 'grid', 'feature_list', 'ranked']
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'rail'>;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    source: Schema.Attribute.Component<'shared.item-source', false> &
      Schema.Attribute.Required;
  };
}

export interface SectionSpotlight extends Struct.ComponentSchema {
  collectionName: 'components_section_spotlights';
  info: {
    displayName: 'Spotlight';
    icon: 'star';
  };
  attributes: {
    attributionAr: Schema.Attribute.String;
    attributionEn: Schema.Attribute.String;
    badgeAr: Schema.Attribute.String;
    badgeEn: Schema.Attribute.String;
    bodyAr: Schema.Attribute.Text;
    bodyEn: Schema.Attribute.Text;
    ctas: Schema.Attribute.Component<'navigation.link', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 2;
        },
        number
      >;
    header: Schema.Attribute.Component<'shared.section-header', false> &
      Schema.Attribute.Required;
    media: Schema.Attribute.Component<'shared.media-item', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 4;
        },
        number
      >;
    mediaLayout: Schema.Attribute.Enumeration<
      ['single', 'tilted', 'fan', 'shelf']
    > &
      Schema.Attribute.DefaultTo<'single'>;
    mediaSide: Schema.Attribute.Enumeration<['start', 'end']> &
      Schema.Attribute.DefaultTo<'end'>;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    points: Schema.Attribute.Component<'shared.text-item', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 4;
        },
        number
      >;
    quoteAr: Schema.Attribute.Text;
    quoteEn: Schema.Attribute.Text;
    source: Schema.Attribute.Component<'shared.item-source', false>;
  };
}

export interface SectionVariantBoard extends Struct.ComponentSchema {
  collectionName: 'components_section_variant_boards';
  info: {
    displayName: 'Variant Board';
    icon: 'grid';
  };
  attributes: {
    cta: Schema.Attribute.Component<'navigation.link', false>;
    header: Schema.Attribute.Component<'shared.section-header', false> &
      Schema.Attribute.Required;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    source: Schema.Attribute.Component<'shared.item-source', false> &
      Schema.Attribute.Required;
    steps: Schema.Attribute.Component<'shared.text-item', true> &
      Schema.Attribute.SetMinMax<
        {
          max: 4;
        },
        number
      >;
  };
}

export interface SharedItemSource extends Struct.ComponentSchema {
  collectionName: 'components_shared_item_sources';
  info: {
    displayName: 'Item Source';
    icon: 'database';
  };
  attributes: {
    blogs: Schema.Attribute.Relation<'oneToMany', 'api::blog.blog'>;
    categoryId: Schema.Attribute.String &
      Schema.Attribute.CustomField<'global::medusa-category'>;
    collection: Schema.Attribute.String &
      Schema.Attribute.CustomField<'global::medusa-collection'>;
    filters: Schema.Attribute.JSON &
      Schema.Attribute.CustomField<'global::medusa-attribute-filters'>;
    fromPage: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    kind: Schema.Attribute.Enumeration<
      ['products', 'collections', 'categories', 'blogs', 'manual']
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'products'>;
    limit: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 48;
          min: 1;
        },
        number
      > &
      Schema.Attribute.DefaultTo<8>;
    maxPrice: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
    mode: Schema.Attribute.Enumeration<
      [
        'manual',
        'all',
        'collection',
        'category',
        'context',
        'recently_viewed',
        'related',
      ]
    > &
      Schema.Attribute.DefaultTo<'manual'>;
    offer: Schema.Attribute.Enumeration<
      ['any', 'offers', 'promotion', 'promo_code']
    > &
      Schema.Attribute.DefaultTo<'any'>;
    parentCategoryId: Schema.Attribute.String &
      Schema.Attribute.CustomField<'global::medusa-category'>;
    productKind: Schema.Attribute.Enumeration<
      ['any', 'normal', 'missing_list']
    > &
      Schema.Attribute.DefaultTo<'any'>;
    products: Schema.Attribute.Relation<'oneToMany', 'api::product.product'>;
    productType: Schema.Attribute.Enumeration<
      ['any', 'pre_order', 'coming_soon', 'upcoming']
    > &
      Schema.Attribute.DefaultTo<'any'>;
    sort: Schema.Attribute.Enumeration<
      [
        'manual',
        'newest',
        'price_asc',
        'price_desc',
        'best_selling',
        'most_wanted',
      ]
    > &
      Schema.Attribute.DefaultTo<'manual'>;
    stock: Schema.Attribute.Enumeration<['any', 'in_stock', 'sold_out']> &
      Schema.Attribute.DefaultTo<'any'>;
  };
}

export interface SharedMediaItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_media_items';
  info: {
    displayName: 'Media Item';
    icon: 'picture';
  };
  attributes: {
    altAr: Schema.Attribute.String;
    altEn: Schema.Attribute.String;
    badgeAr: Schema.Attribute.String;
    badgeEn: Schema.Attribute.String;
    image: Schema.Attribute.Media<'images'>;
    link: Schema.Attribute.Component<'navigation.link', false>;
    product: Schema.Attribute.Relation<'oneToOne', 'api::product.product'>;
    subtitleAr: Schema.Attribute.String;
    subtitleEn: Schema.Attribute.String;
    titleAr: Schema.Attribute.String;
    titleEn: Schema.Attribute.String;
    videoUrl: Schema.Attribute.String;
  };
}

export interface SharedSectionHeader extends Struct.ComponentSchema {
  collectionName: 'components_shared_section_headers';
  info: {
    displayName: 'Section Header';
    icon: 'heading';
  };
  attributes: {
    headingAr: Schema.Attribute.String;
    headingEn: Schema.Attribute.String & Schema.Attribute.Required;
    introAr: Schema.Attribute.Text;
    introEn: Schema.Attribute.Text;
    link: Schema.Attribute.Component<'navigation.link', false>;
    theme: Schema.Attribute.Enumeration<['light', 'dark', 'accent']> &
      Schema.Attribute.DefaultTo<'light'>;
  };
}

export interface SharedTextItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_text_items';
  info: {
    displayName: 'Text Item';
    icon: 'bulletList';
  };
  attributes: {
    bodyAr: Schema.Attribute.Text;
    bodyEn: Schema.Attribute.Text;
    icon: Schema.Attribute.Enumeration<
      [
        'truck',
        'shield',
        'card',
        'box',
        'phone',
        'mail',
        'return',
        'star',
        'chat',
        'clock',
      ]
    >;
    iconImage: Schema.Attribute.Media<'images'>;
    link: Schema.Attribute.Component<'navigation.link', false>;
    titleAr: Schema.Attribute.String;
    titleEn: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SliderHeroSlider extends Struct.ComponentSchema {
  collectionName: 'components_slider_hero_sliders';
  info: {
    displayName: 'HeroSlider';
  };
  attributes: {
    banners: Schema.Attribute.Relation<'oneToMany', 'api::banner.banner'> &
      Schema.Attribute.Required;
    interactive_banners: Schema.Attribute.Relation<
      'oneToMany',
      'api::interactive-banner.interactive-banner'
    >;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'editorial.callout': EditorialCallout;
      'editorial.card': EditorialCard;
      'editorial.cards': EditorialCards;
      'editorial.cta': EditorialCta;
      'editorial.faq': EditorialFaq;
      'editorial.faq-item': EditorialFaqItem;
      'editorial.gallery': EditorialGallery;
      'editorial.gallery-image': EditorialGalleryImage;
      'editorial.link': EditorialLink;
      'editorial.markdown': EditorialMarkdown;
      'editorial.products': EditorialProducts;
      'general.page-transition': GeneralPageTransition;
      'homepage.banner-strip': HomepageBannerStrip;
      'homepage.collection-section': HomepageCollectionSection;
      'missing-list.missing-list': MissingListMissingList;
      'navigation.category-chip': NavigationCategoryChip;
      'navigation.group': NavigationGroup;
      'navigation.link': NavigationLink;
      'navigation.section': NavigationSection;
      'section.band': SectionBand;
      'section.card-grid': SectionCardGrid;
      'section.customer-reviews': SectionCustomerReviews;
      'section.feature-strip': SectionFeatureStrip;
      'section.form': SectionForm;
      'section.link-index': SectionLinkIndex;
      'section.product-showcase': SectionProductShowcase;
      'section.spotlight': SectionSpotlight;
      'section.variant-board': SectionVariantBoard;
      'shared.item-source': SharedItemSource;
      'shared.media-item': SharedMediaItem;
      'shared.section-header': SharedSectionHeader;
      'shared.text-item': SharedTextItem;
      'slider.hero-slider': SliderHeroSlider;
    }
  }
}
