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
    items: Schema.Attribute.Component<'editorial.faq-item', true> &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 1;
        },
        number
      >;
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
    displayName: 'BannerStrip';
  };
  attributes: {
    image: Schema.Attribute.Media<'images'> & Schema.Attribute.Required;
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

export interface HomepageLatestProducts extends Struct.ComponentSchema {
  collectionName: 'components_homepage_latest_products';
  info: {
    displayName: 'Latest products';
  };
  attributes: {
    collection: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.CustomField<'global::medusa-collection'>;
    description: Schema.Attribute.Text;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    limit: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          max: 48;
          min: 1;
        },
        number
      > &
      Schema.Attribute.DefaultTo<8>;
    shop_link: Schema.Attribute.String;
  };
}

export interface HomepageProductSection extends Struct.ComponentSchema {
  collectionName: 'components_homepage_product_sections';
  info: {
    displayName: 'Product section';
  };
  attributes: {
    description: Schema.Attribute.Text;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    products: Schema.Attribute.Relation<'oneToMany', 'api::product.product'>;
    shop_link: Schema.Attribute.String;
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
    filters: Schema.Attribute.JSON &
      Schema.Attribute.CustomField<'global::medusa-attribute-filters'>;
    image: Schema.Attribute.Media<'images'>;
    kind: Schema.Attribute.Enumeration<
      ['path', 'category', 'collection', 'page', 'blog']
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
      'homepage.latest-products': HomepageLatestProducts;
      'homepage.product-section': HomepageProductSection;
      'missing-list.missing-list': MissingListMissingList;
      'navigation.group': NavigationGroup;
      'navigation.link': NavigationLink;
      'navigation.section': NavigationSection;
      'slider.hero-slider': SliderHeroSlider;
    }
  }
}
