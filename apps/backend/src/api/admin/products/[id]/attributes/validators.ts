import { z } from "@medusajs/framework/zod";

export const PostProductAttributesSchema = z.object({
  values: z
    .array(z.object({ attribute_id: z.string().min(1), value: z.string().trim().min(1).max(200) }))
    .max(500),
});

export type PostProductAttributesBody = z.infer<typeof PostProductAttributesSchema>;
