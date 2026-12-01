import type { RemoteQueryFunction } from "@medusajs/framework/types";
import type { Link } from "@medusajs/framework/modules-sdk";
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils";
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk";
import { emitEventStep } from "@medusajs/medusa/core-flows";

import { PRODUCT_ATTRIBUTE_MODULE } from "../modules/product-attribute";
import type ProductAttributeModuleService from "../modules/product-attribute/service";

export type AttributeValueInput = { attribute_id: string; value: string };
/** Re-indexes the products in `data` (`{ id }` or a list of them) without triggering product subscribers. */
export const PRODUCT_ATTRIBUTES_UPDATED = "product-attributes.updated";
export type SetProductAttributesInput = { product_id: string; values: AttributeValueInput[] };

export const key = (attributeId: string, value: string) => `${attributeId}\u0000${value.trim().toLowerCase()}`;

// Finds each value case-insensitively and creates the missing ones, so "panini" reuses "Panini".
export const resolveAttributeValuesStep = createStep(
  "resolve-attribute-values",
  async (values: AttributeValueInput[], { container }) => {
    const service = container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE);
    const wanted = new Map(
      values
        .filter((entry) => entry.value.trim())
        .map((entry) => [key(entry.attribute_id, entry.value), { attribute_id: entry.attribute_id, value: entry.value.trim() }]),
    );
    const attributeIds = [...new Set([...wanted.values()].map((entry) => entry.attribute_id))];
    if (!attributeIds.length) return new StepResponse({ ids: [] as string[], created: 0 }, [] as string[]);

    const attributes = await service.listProductAttributes({ id: attributeIds });
    if (attributes.length !== attributeIds.length) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Unknown product attribute");
    }

    const existing = new Map(
      (await service.listProductAttributeValues({ attribute_id: attributeIds })).map((row) => [
        key(row.attribute_id, row.value),
        row.id,
      ]),
    );
    const missing = [...wanted].filter(([entryKey]) => !existing.has(entryKey)).map(([, entry]) => entry);
    const created = missing.length ? await service.createProductAttributeValues(missing) : [];
    created.forEach((row) => existing.set(key(row.attribute_id, row.value), row.id));

    return new StepResponse(
      { ids: [...wanted.keys()].map((entryKey) => existing.get(entryKey)!), created: created.length },
      created.map((row) => row.id),
    );
  },
  async (createdIds, { container }) => {
    if (!createdIds?.length) return;
    await container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE).deleteProductAttributeValues(createdIds);
  },
);

type LinkChange = { product_id: string; added: string[]; removed: string[] };

const linkRows = (productId: string, valueIds: string[]) =>
  valueIds.map((id) => ({
    [Modules.PRODUCT]: { product_id: productId },
    [PRODUCT_ATTRIBUTE_MODULE]: { product_attribute_value_id: id },
  }));

const replaceProductAttributeLinksStep = createStep(
  "replace-product-attribute-links",
  async (input: { product_id: string; value_ids: string[] }, { container }) => {
    const query = container.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY);
    const link = container.resolve<Link>(ContainerRegistrationKeys.LINK);
    const { data } = await query.graph({
      entity: "product",
      fields: ["id", "product_attribute_values.id"],
      filters: { id: input.product_id },
    });
    const product = data[0] as { product_attribute_values?: ({ id: string } | null)[] | null } | undefined;
    if (!product) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Product not found");

    const previous = (product.product_attribute_values ?? []).flatMap((row) => (row ? [row.id] : []));
    const change: LinkChange = {
      product_id: input.product_id,
      added: input.value_ids.filter((id) => !previous.includes(id)),
      removed: previous.filter((id) => !input.value_ids.includes(id)),
    };
    if (change.removed.length) await link.dismiss(linkRows(change.product_id, change.removed));
    if (change.added.length) await link.create(linkRows(change.product_id, change.added));
    return new StepResponse(input.value_ids, change);
  },
  async (change, { container }) => {
    if (!change) return;
    const link = container.resolve<Link>(ContainerRegistrationKeys.LINK);
    if (change.added.length) await link.dismiss(linkRows(change.product_id, change.added));
    if (change.removed.length) await link.create(linkRows(change.product_id, change.removed));
  },
);

/** Replaces a product's attribute values with `values`; an empty list clears them. */
export const setProductAttributesWorkflow = createWorkflow(
  "set-product-attributes",
  function (input: SetProductAttributesInput) {
    const resolved = resolveAttributeValuesStep(input.values);
    const linked = replaceProductAttributeLinksStep(
      transform({ input, resolved }, ({ input, resolved }) => ({ product_id: input.product_id, value_ids: resolved.ids })),
    );
    // Link changes emit no product event; this one re-indexes the product for search.
    emitEventStep({
      eventName: PRODUCT_ATTRIBUTES_UPDATED,
      data: transform({ input }, ({ input }) => ({ id: input.product_id })),
    });
    return new WorkflowResponse(linked);
  },
);
