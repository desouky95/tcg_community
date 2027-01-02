import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { Modules } from "@medusajs/framework/utils";

import { MARKETING_FLAG } from "../../../lib/broadcast";
import type { BroadcastList } from "../broadcasts/validators";

/** Customers with an email who have not opted out of marketing. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { q, limit, offset } = req.validatedQuery as BroadcastList;
  const [customers, count] = await req.scope.resolve(Modules.CUSTOMER).listAndCountCustomers(
    {
      ...(q ? { q } : {}),
      email: { $ne: null },
      $and: [{ $or: [{ metadata: { [MARKETING_FLAG]: null } }, { metadata: { [MARKETING_FLAG]: true } }] }],
    } as any,
    { select: ["id", "email", "first_name", "last_name", "has_account"], take: limit, skip: offset, order: { email: "ASC" } },
  );
  res.json({ customers, count, limit, offset });
}
