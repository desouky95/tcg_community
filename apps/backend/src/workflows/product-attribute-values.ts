import type { Link } from "@medusajs/framework/modules-sdk";
import type { RemoteQueryFunction } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk";
import { emitEventStep } from "@medusajs/medusa/core-flows";

import { PRODUCT_ATTRIBUTE_MODULE } from "../modules/product-attribute";
import type ProductAttributeModuleService from "../modules/product-attribute/service";
import { AttributeValueInput, key, PRODUCT_ATTRIBUTES_UPDATED, resolveAttributeValuesStep } from "./set-product-attributes";

/** Adds lookup values (manual or CSV). Values that already exist in any casing are skipped. */
export const createProductAttributeValuesWorkflow = createWorkflow(
  "create-product-attribute-values",
  function (input: { values: AttributeValueInput[] }) {
    const resolved = resolveAttributeValuesStep(input.values);
    return new WorkflowResponse(
      transform({ input, resolved }, ({ input, resolved }) => ({
        created: resolved.created,
        skipped: input.values.length - resolved.created,
      })),
    );
  },
);

const linkedProductIdsStep = createStep("linked-product-ids", async (id: string, { container }) => {
  const query = container.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product_attribute_value",
    fields: ["id", "products.id"],
    filters: { id },
  });
  const row = data[0] as { products?: ({ id: string } | null)[] | null } | undefined;
  if (!row) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Attribute value not found");
  return new StepResponse((row.products ?? []).flatMap((product) => (product ? [{ id: product.id }] : [])));
});

const renameAttributeValueStep = createStep(
  "rename-attribute-value",
  async (input: { id: string; value: string }, { container }) => {
    const service = container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE);
    const current = await service.retrieveProductAttributeValue(input.id);
    const value = input.value.trim();
    const siblings = await service.listProductAttributeValues({ attribute_id: current.attribute_id });
    if (siblings.some((row) => row.id !== current.id && key(row.attribute_id, row.value) === key(current.attribute_id, value))) {
      throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, `"${value}" already exists for this attribute`);
    }
    const updated = await service.updateProductAttributeValues({ id: current.id, value });
    return new StepResponse(updated, { id: current.id, value: current.value });
  },
  async (previous, { container }) => {
    if (!previous) return;
    await container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE).updateProductAttributeValues(previous);
  },
);

export const updateProductAttributeValueWorkflow = createWorkflow(
  "update-product-attribute-value",
  function (input: { id: string; value: string }) {
    const products = linkedProductIdsStep(input.id);
    const updated = renameAttributeValueStep(input);
    emitEventStep({ eventName: PRODUCT_ATTRIBUTES_UPDATED, data: products });
    return new WorkflowResponse(updated);
  },
);

const linkFilter = (id: string) => ({ [PRODUCT_ATTRIBUTE_MODULE]: { product_attribute_value_id: id } });

// Soft-deletes the value and its product links so a failed workflow can restore both.
const deleteAttributeValueStep = createStep(
  "delete-attribute-value",
  async (id: string, { container }) => {
    await container.resolve<Link>(ContainerRegistrationKeys.LINK).delete(linkFilter(id));
    await container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE).softDeleteProductAttributeValues([id]);
    return new StepResponse(id, id);
  },
  async (id, { container }) => {
    if (!id) return;
    await container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE).restoreProductAttributeValues([id]);
    await container.resolve<Link>(ContainerRegistrationKeys.LINK).restore(linkFilter(id));
  },
);

export const deleteProductAttributeValueWorkflow = createWorkflow(
  "delete-product-attribute-value",
  function (input: { id: string }) {
    const products = linkedProductIdsStep(input.id);
    const deleted = deleteAttributeValueStep(input.id);
    emitEventStep({ eventName: PRODUCT_ATTRIBUTES_UPDATED, data: products });
    return new WorkflowResponse(deleted);
  },
);
