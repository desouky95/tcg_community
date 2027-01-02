import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { Modules } from "@medusajs/framework/utils";
import { z } from "@medusajs/framework/zod";
import { transferCartCustomerWorkflowId } from "@medusajs/medusa/core-flows";
import { timingSafeEqual } from "node:crypto";
import { guestCheckoutProof, guestCheckoutProofKey } from "../../../../lib/guest-checkout-proof";

const inputSchema = z
  .object({
    guest: z.boolean().optional(),
    external_id: z.string().trim().min(1).max(255),
    email: z.string().trim().email().max(254).optional(),
    first_name: z.string().trim().max(255).optional(),
    last_name: z.string().trim().max(255).optional(),
    locale: z.enum(["en", "ar"]).optional(),
    country_code: z.string().trim().length(2).optional(),
    marketing_email: z.boolean().optional(),
    cart_id: z.string().trim().min(1).max(255).optional(),
  })
  .strict();

function hasValidServiceKey(value: string | undefined) {
  const expected = process.env.BACKEND_NEXT_PULL_SERVICE_KEY;
  if (!expected || !value) return false;
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(value);
  return (
    expectedBuffer.length === providedBuffer.length &&
    timingSafeEqual(expectedBuffer, providedBuffer)
  );
}

/** Private, idempotent bridge used only by the Adonis identity service. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (
    !hasValidServiceKey(
      req.headers["x-next-pull-service-key"] as string | undefined,
    )
  ) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const parsed = inputSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: "Invalid request" });
  const input = parsed.data;

  if (!input.cart_id) return linkCustomer(req, res, input);

  const keys = [`next-pull-customer-cart:${input.cart_id}`];
  if (input.guest && input.email) keys.push(`next-pull-guest-email:${input.email}`);
  return req.scope.resolve(Modules.LOCKING).execute(keys, () => linkCustomer(req, res, input));
}

// Left out when the caller sent no choice, so an existing one is kept.
const marketingChoice = (marketing_email?: boolean) => (marketing_email === undefined ? {} : { marketing_email });

async function linkCustomer(
  req: MedusaRequest,
  res: MedusaResponse,
  input: z.infer<typeof inputSchema>,
) {
  const customerService = req.scope.resolve(Modules.CUSTOMER);
  const cartService = req.scope.resolve(Modules.CART);
  const cart = input.cart_id ? await cartService.retrieveCart(input.cart_id) : null;
  const current = cart?.customer_id
    ? await customerService.retrieveCustomer(cart.customer_id)
    : null;
  if (cart?.completed_at || (current?.has_account && (
    input.guest || current.metadata?.next_pull_user_id !== input.external_id
  ))) {
    return res.status(409).json({ message: "This cart belongs to another checkout or account." });
  }

  if (input.guest) {
    const { cart_id: cartId, email } = input;
    if (!cartId || !cart || !email) return res.status(400).json({ message: "Missing guest cart or email" });

    const [existing] = await customerService.listCustomers({ email, has_account: false });
    const metadata = { next_pull_guest_id: input.external_id };
    const customer = existing
      ? await customerService.updateCustomers(existing.id, { metadata: { ...existing.metadata, ...metadata } })
      : await customerService.createCustomers({ email, has_account: false, metadata });

    const workflowEngine = req.scope.resolve(Modules.WORKFLOW_ENGINE);
    if (cart.customer_id !== customer.id) {
      await workflowEngine.run(transferCartCustomerWorkflowId, {
        input: { id: cartId, customer_id: customer.id },
      });
    }
    await cartService.updateCarts(cartId, {
      email,
      metadata: {
        ...cart.metadata,
        next_pull_order_locale: "en",
        [guestCheckoutProofKey]: guestCheckoutProof(cartId, customer.id, email),
      },
    });
    return res.status(existing ? 200 : 201).json({ customer: { id: customer.id } });
  }

  const existing = current?.has_account ? current : (await customerService.listCustomers({
    has_account: true,
    metadata: {
      next_pull_user_id: input.external_id,
    },
  } as any))[0];

  const metadata = {
    ...existing?.metadata,
    next_pull_user_id: input.external_id,
    ...(input.locale ? { next_pull_order_locale: input.locale } : {}),
    ...(input.country_code ? { country_code: input.country_code } : {}),
    ...marketingChoice(input.marketing_email),
  };
  const customer = existing
    ? await customerService.updateCustomers(existing.id, {
        email: input.email,
        first_name: input.first_name,
        last_name: input.last_name,
        metadata,
      })
    : await customerService.createCustomers({
        email: input.email,
        first_name: input.first_name,
        last_name: input.last_name,
        metadata,
        has_account: true,
      });

  if (input.cart_id) {
    const workflowEngine = req.scope.resolve(Modules.WORKFLOW_ENGINE);
    await workflowEngine.run(transferCartCustomerWorkflowId, {
      input: { id: input.cart_id, customer_id: customer.id },
    });
    if (input.locale) await cartService.updateCarts(input.cart_id, {
      metadata: { ...cart?.metadata, next_pull_order_locale: input.locale },
    });
  }

  return res
    .status(existing ? 200 : 201)
    .json({ customer: { id: customer.id } });
}
