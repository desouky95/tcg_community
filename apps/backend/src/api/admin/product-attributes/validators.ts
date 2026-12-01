import { z } from "@medusajs/framework/zod";

const attributeValue = z.object({ attribute_id: z.string().min(1), value: z.string().trim().min(1).max(200) });

export const PostProductAttributeValuesSchema = z.object({ values: z.array(attributeValue).min(1).max(5000) });
export type PostProductAttributeValuesBody = z.infer<typeof PostProductAttributeValuesSchema>;

export const PostProductAttributeValueSchema = attributeValue.pick({ value: true });
export type PostProductAttributeValueBody = z.infer<typeof PostProductAttributeValueSchema>;
