import { open } from "node:fs/promises";
import { factories } from "@strapi/strapi";
import { errors, validateYupSchema, yup } from "@strapi/utils";

const uid = "api::customer-review.customer-review";
const MAX_IMAGE_BYTES = 1024 * 1024;

// Strapi skips most field rules on drafts, so they are checked here. Keep in step with the content type.
const validateReview = validateYupSchema(
  yup.object({
    name: yup.string().trim().min(1).max(60).required(),
    rating: yup.number().integer().min(1).max(5).required(),
    text: yup.string().trim().min(2).max(600).required(),
    orderId: yup.string().trim().min(1).max(64),
    // Guests who review an order have no account.
    customerId: yup.string().trim().min(1).max(64).when("orderId", {
      is: (orderId?: string) => !orderId,
      then: (schema) => schema.required(),
    }),
  }).required().noUnknown(),
  { strict: false },
);

type UploadedFile = { filepath: string; size: number; mimetype?: string | null; originalFilename?: string | null };

/** Strapi only checks file types on its own upload routes. The storefront always sends a JPEG. */
async function checkImage(file: UploadedFile) {
  const handle = await open(file.filepath, "r");
  const { buffer } = await handle.read(Buffer.alloc(3), 0, 3, 0).finally(() => handle.close());
  if (file.size > MAX_IMAGE_BYTES || buffer.toString("hex") !== "ffd8ff")
    throw new errors.ValidationError("The image must be a JPEG of up to 1 MB");
  return { ...file, mimetype: "image/jpeg", originalFilename: "customer-review.jpg" };
}

export default factories.createCoreController(uid, ({ strapi }) => ({
  // Always a draft, so nothing a customer sends shows before an editor publishes it.
  async create(ctx) {
    const { orderId, customerId, ...review } = await validateReview(JSON.parse(ctx.request.body?.data ?? "null"));
    const upload = ctx.request.files?.image as unknown as UploadedFile | undefined;
    const file = upload && (await checkImage(upload));
    // One review per order, plus one of Next Pull itself per customer.
    const existing = await strapi.documents(uid).findFirst({
      status: "draft",
      filters: orderId ? { orderId } : { customerId, orderId: { $null: true } },
      fields: ["id"],
    });
    if (existing) return ctx.conflict("This review was already sent");
    const [image] = file ? await strapi.plugin("upload").service("upload").upload({ data: {}, files: file }) : [];
    await strapi.documents(uid).create({
      data: { ...review, orderId, customerId, verifiedBuyer: Boolean(orderId), image: image?.id },
      status: "draft",
    });
    ctx.status = 201;
    ctx.body = { data: null };
  },
}));
