import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

type Section = { __component?: string; budgetPresets?: unknown };

// budgetPresets is a json field; Strapi can't type-check its contents, so check it on every write.
function assertBudgetPresets(sections: unknown) {
  if (!Array.isArray(sections)) return;
  for (const section of sections as Section[]) {
    if (section?.__component !== 'section.product-showcase') continue;
    const presets = section.budgetPresets;
    if (presets == null) continue;
    if (!Array.isArray(presets) || !presets.every((n) => Number.isInteger(n) && n > 0)) {
      throw new errors.ValidationError('Budget presets must be a list of whole EGP amounts, for example [500, 1000, 2000].');
    }
  }
}

type EditRow = { name: string; size: number }[];
type ComponentConfig = { settings: { mainField?: string }; metadatas: Record<string, { edit?: Record<string, unknown> }>; layouts: { edit: EditRow[] } };

// Dynamic-zone items are titled "<component> <main field>", so each section's `name` makes the homepage list readable.
// Runs once per section type (tracked in the core store), so later edits in "Configure the view" are kept.
async function labelSectionsByName(strapi: Core.Strapi) {
  const service = strapi.plugin('content-manager').service('components');
  const store = strapi.store({ type: 'core', name: 'tcg', key: 'sections-labelled-by-name' });
  const done = new Set(((await store.get()) as string[] | null) ?? []);
  for (const uid of Object.keys(strapi.components).filter((uid) => uid.startsWith('section.') && !done.has(uid))) {
    const component = service.findComponent(uid);
    if (!component?.attributes?.name) continue;
    const config = (await service.findConfiguration(component)) as ComponentConfig;
    const rows = config.layouts.edit.map((row) => row.filter((field) => field.name !== 'name')).filter((row) => row.length);
    const name = config.metadatas.name ?? {};
    await service.updateConfiguration(component, {
      settings: { ...config.settings, mainField: 'name' },
      metadatas: { ...config.metadatas, name: { ...name, edit: { ...name.edit, label: 'Name', description: 'Internal name shown in the section list. Not shown on the site.', placeholder: 'e.g. Pick your album' } } },
      layouts: { ...config.layouts, edit: [[{ name: 'name', size: 6 }], ...rows] },
    });
    done.add(uid);
  }
  await store.set({ value: [...done] });
}

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register({ strapi }: { strapi: Core.Strapi }) {
    strapi.customFields.register({ name: "medusa-collection", type: "string" });
    strapi.customFields.register({ name: "medusa-category", type: "string" });
    strapi.customFields.register({ name: "medusa-attribute-filters", type: "json" });
    strapi.documents.use(async (context, next) => {
      if (context.action === 'create' || context.action === 'update') {
        assertBudgetPresets((context.params as { data?: { sections?: unknown } })?.data?.sections);
      }
      return next();
    });
  },

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await labelSectionsByName(strapi);
  },
};
