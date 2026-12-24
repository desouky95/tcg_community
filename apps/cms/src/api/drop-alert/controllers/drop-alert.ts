import { factories } from "@strapi/strapi";

type Input = { email?: unknown; listKey?: unknown; scopeKind?: unknown; scopeId?: unknown };

export default factories.createCoreController("api::drop-alert.drop-alert", ({ strapi }) => ({
  // Signing up twice is a no-op, and the answer never reveals whether an email was already on the list.
  async create(ctx) {
    const data = ((ctx.request.body as { data?: Input })?.data ?? {}) as Input;
    const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    // Strapi's own validation (email, regex, enum) still runs in super.create; these only normalise for the duplicate check.
    const email = text(data.email).toLowerCase();
    const listKey = text(data.listKey);
    const scopeKind = (text(data.scopeKind) || "none") as "none" | "collection" | "product";
    const scopeId = text(data.scopeId);
    const existing = await strapi.documents("api::drop-alert.drop-alert").findFirst({
      filters: { email, listKey, scopeKind, scopeId: scopeId ? scopeId : { $null: true } },
      fields: ["id"],
    });
    if (existing) {
      ctx.status = 201;
      ctx.body = { data: null };
      return;
    }
    ctx.request.body = { data: { ...data, email, listKey, scopeKind, scopeId: scopeId || undefined } };
    await super.create(ctx);
    ctx.body = { data: null };
  },
}));
