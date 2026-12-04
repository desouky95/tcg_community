import { z } from "@medusajs/framework/zod";

export const PushDeviceSchema = z.object({ token: z.string().trim().min(1).max(4096) });

export type PushDevice = z.infer<typeof PushDeviceSchema>;
