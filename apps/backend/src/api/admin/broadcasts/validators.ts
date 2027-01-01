import { z } from "@medusajs/framework/zod";

const text = (max: number) => z.string().trim().min(1).max(max);
const httpsUrl = z.url({ protocol: /^https$/ }).max(2000);

export const BroadcastContentSchema = z.object({
  locale: z.enum(["en", "ar"]),
  subject: text(200),
  preview: text(200).optional(),
  heading: text(120),
  intro: text(500).optional(),
  action: z.object({ label: text(40), url: httpsUrl }).optional(),
  image: z.object({ url: httpsUrl, alt: z.string().trim().max(200) }).optional(),
  promo: z.object({ code: text(100), details: text(200).optional() }).optional(),
  message: text(5000).optional(),
  product_ids: z.array(z.string().min(1)).max(12).optional(),
});
export type BroadcastContent = z.infer<typeof BroadcastContentSchema>;

export const SaveBroadcastSchema = z.object({
  content: BroadcastContentSchema,
  customer_ids: z.array(z.string().min(1)).max(1000),
});
export type SaveBroadcast = z.infer<typeof SaveBroadcastSchema>;

export const TestBroadcastSchema = z.object({ email: z.email().max(254) });
export type TestBroadcast = z.infer<typeof TestBroadcastSchema>;

/** The count the admin confirmed, so a list that changed since is never sent unseen. */
export const SendBroadcastSchema = z.object({ recipient_count: z.number().int().min(1) });
export type SendBroadcast = z.infer<typeof SendBroadcastSchema>;

export const BroadcastListSchema = z.object({
  q: z.string().trim().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
export type BroadcastList = z.infer<typeof BroadcastListSchema>;
