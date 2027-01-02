import { z } from "@medusajs/framework/zod";

export const PostProductReviewSchema = z.strictObject({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  content: z.string().trim().min(2).max(2000),
});
export type PostProductReviewType = z.infer<typeof PostProductReviewSchema>;
