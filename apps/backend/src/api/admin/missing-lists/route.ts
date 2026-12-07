import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createMissingListWorkflow } from "../../../workflows/missing-list"
import { ListMissingListsSchema, type CreateMissingList } from "./validators"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const parsed = ListMissingListsSchema.safeParse(req.query)
  if (!parsed.success) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid missing-list query")
  const { q, limit, offset } = parsed.data
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "product",
    fields: ["id", "title", "status", "created_at", "metadata"],
    filters: { metadata: { type: "missing_list" }, ...(q ? { title: { $ilike: `%${q}%` } } : {}) } as any,
    pagination: { skip: offset, take: limit, order: { created_at: "DESC" } },
  })
  res.json({ products: data, count: metadata?.count ?? data.length, limit, offset })
}

export async function POST(req: AuthenticatedMedusaRequest<CreateMissingList>, res: MedusaResponse) {
  const { result } = await createMissingListWorkflow(req.scope).run({ input: req.validatedBody })
  res.status(201).json({ product: result })
}
