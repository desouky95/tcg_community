import { z } from "@medusajs/framework/zod"

export const PostPromoCodeSchema = z.object({
  code: z.string().trim().min(1).max(50),
})

export type PostPromoCode = z.infer<typeof PostPromoCodeSchema>
