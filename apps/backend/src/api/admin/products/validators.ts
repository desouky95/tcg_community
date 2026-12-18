import { z } from "@medusajs/framework/zod";

import { AttributeValueSchema } from "./[id]/attributes/validators";

/** `additional_data` the admin create-product form sends: attribute values and opening stock. */
export const ProductCreateExtras = {
  attributes: z.array(AttributeValueSchema).max(500).optional(),
  stock: z
    .object({ location_id: z.string().min(1), quantity: z.number().int().min(0).max(1_000_000) })
    .optional(),
};

export const ProductCreateExtrasSchema = z.object(ProductCreateExtras);
