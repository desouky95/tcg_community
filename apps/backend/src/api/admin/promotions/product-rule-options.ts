import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

type ProductOption = {
  id: string
  title: string
  status: string
  collection?: { title: string } | null
  categories?: { name: string }[] | null
}

const list = (v: unknown) => (v == null ? undefined : Array.isArray(v) ? v.map(String) : [String(v)])

const productRuleLabel = (p: ProductOption) =>
  [p.title, p.collection?.title, p.categories?.map((c) => c.name).join(", "), p.status]
    .filter(Boolean)
    .join(" · ")

/**
 * Medusa's promotion Product picker labels options with the title only. Answer the
 * product attribute here with collection, categories and status so similar titles
 * can be told apart. Other attributes fall through to the core route.
 */
export async function productRuleValueOptions(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  if (req.params.rule_attribute_id !== "product") return next()

  const { q, value, limit, offset } = req.query as Record<string, unknown>
  const take = Math.min(Math.max(Number(limit) || 100, 1), 100)
  const skip = Math.max(Number(offset) || 0, 0)
  const filters: Record<string, unknown> = {}
  if (typeof q === "string" && q) filters.q = q
  const ids = list(value)
  if (ids) filters.id = ids

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "product",
    fields: ["id", "title", "status", "collection.title", "categories.name"],
    filters,
    pagination: { skip, take, order: { title: "ASC" } },
  })

  res.json({
    values: (data as ProductOption[]).map((p) => ({ label: productRuleLabel(p), value: p.id })),
    count: metadata?.count ?? data.length,
    offset: skip,
    limit: take,
  })
}
