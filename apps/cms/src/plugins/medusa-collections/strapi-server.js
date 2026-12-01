'use strict';
const Medusa = require('@medusajs/js-sdk').default;

const admin = { policies: ['admin::isAuthenticatedAdmin'] };

/** A store SDK client, or undefined when Medusa is not configured. */
function client() {
  const baseUrl = process.env.CMS_MEDUSA_BACKEND_URL;
  const publishableKey = process.env.CMS_MEDUSA_PUBLISHABLE_KEY ||
    (process.env.NODE_ENV === 'development' ? process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY : undefined);
  if (baseUrl && publishableKey) return new Medusa({ baseUrl, publishableKey });
}

/** Bounded search, lookup by id and pagination shared by the collection and category pickers. */
function pickerList(noun, load) {
  return async function list(ctx) {
    const sdk = client();
    if (!sdk) return ctx.serviceUnavailable('Medusa search is not configured.');
    const limit = 20;
    const offset = Math.max(0, Number.parseInt(String(ctx.query.offset || '0'), 10) || 0);
    const q = typeof ctx.query.q === 'string' ? ctx.query.q.slice(0, 100) : '';
    const id = typeof ctx.query.id === 'string' ? ctx.query.id.slice(0, 200) : '';
    try {
      const { items, count } = await load(sdk, { limit, offset, ...(id ? { id: [id] } : q ? { q } : {}) });
      ctx.body = { [noun]: items, count, limit, offset };
    } catch (error) {
      strapi.log.error(`Medusa ${noun} search failed`, error);
      ctx.serviceUnavailable(`Unable to load Medusa ${noun}.`);
    }
  };
}

module.exports = {
  routes: {
    admin: {
      type: 'admin',
      routes: [
        { method: 'GET', path: '/collections', handler: 'collections.list', config: admin },
        { method: 'GET', path: '/categories', handler: 'categories.list', config: admin },
        { method: 'GET', path: '/attributes', handler: 'attributes.list', config: admin },
      ],
    },
  },
  controllers: {
    collections: {
      list: pickerList('collections', async (sdk, query) => {
        const result = await sdk.store.collection.list(query);
        return { items: result.collections.map(({ id, title }) => ({ id, title })), count: result.count };
      }),
    },
    categories: {
      list: pickerList('categories', async (sdk, query) => {
        const result = await sdk.store.category.list({ ...query, fields: 'id,name,handle' });
        return {
          items: result.product_categories.map(({ id, name, handle }) => ({ id, title: `${name} (${handle})` })),
          count: result.count,
        };
      }),
    },
    attributes: {
      async list(ctx) {
        const sdk = client();
        if (!sdk) return ctx.serviceUnavailable('Medusa search is not configured.');
        try {
          const { product_attributes } = await sdk.client.fetch('/store/product-attributes', { query: { values: 'true' } });
          ctx.body = {
            attributes: product_attributes.map(({ handle, label, values = [] }) => ({
              handle,
              label,
              values: values.map(({ value }) => value),
            })),
          };
        } catch (error) {
          strapi.log.error('Medusa attribute lookup failed', error);
          ctx.serviceUnavailable('Unable to load Medusa product attributes.');
        }
      },
    },
  },
};
