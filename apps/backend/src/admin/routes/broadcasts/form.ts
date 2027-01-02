import type { Broadcast, Content } from "./status";

export const blank = {
  locale: "en" as Content["locale"], subject: "", preview: "", heading: "", intro: "", actionLabel: "", actionUrl: "",
  imageUrl: "", imageAlt: "", promoCode: "", promoDetails: "", message: "", productIds: [] as string[], customerIds: [] as string[],
};
export type Form = typeof blank;
export type TextField = { [K in keyof Form]: Form[K] extends string ? K : never }[keyof Form];
export type SetForm = (patch: Partial<Form>) => void;

const actionFields = ({ action }: Content) => (action ? { actionLabel: action.label, actionUrl: action.url } : {});
const imageFields = ({ image }: Content) => (image ? { imageUrl: image.url, imageAlt: image.alt } : {});
const promoFields = ({ promo }: Content) => (promo ? { promoCode: promo.code, promoDetails: promo.details ?? "" } : {});

export const toForm = ({ content, customer_ids }: Broadcast): Form => {
  const { action, image, promo, product_ids = [], ...text } = content;
  return {
    ...blank, ...text, ...actionFields(content), ...imageFields(content), ...promoFields(content),
    productIds: product_ids, customerIds: customer_ids,
  };
};

const filled = (value: string) => value.trim() || undefined;
const isHttps = (url: string) => URL.parse(url)?.protocol === "https:";

function actionOf({ actionLabel, actionUrl }: Form) {
  const action = { label: actionLabel.trim(), url: actionUrl.trim() };
  return action.label && isHttps(action.url) ? action : undefined;
}

/** Empty fields are left out, so their section disappears from the email. */
export const toContent = (form: Form): Content => ({
  locale: form.locale,
  subject: form.subject.trim(),
  heading: form.heading.trim(),
  preview: filled(form.preview),
  intro: filled(form.intro),
  action: actionOf(form),
  image: form.imageUrl ? { url: form.imageUrl, alt: form.imageAlt.trim() } : undefined,
  promo: form.promoCode ? { code: form.promoCode, details: filled(form.promoDetails) } : undefined,
  message: filled(form.message),
  product_ids: form.productIds,
});

const hasBrokenAction = (form: Form) => Boolean(filled(form.actionLabel + form.actionUrl)) && !actionOf(form);

export type Problem = { field: TextField; message: string };

/** The first thing that stops the draft from being saved, and the field it belongs to. */
export function problem(form: Form): Problem | undefined {
  if (!filled(form.subject)) return { field: "subject", message: "Add a subject line." };
  if (!filled(form.heading)) return { field: "heading", message: "Add a headline." };
  if (hasBrokenAction(form)) return {
    field: filled(form.actionLabel) ? "actionUrl" : "actionLabel", message: "The button needs both a label and a link that starts with https://.",
  };
}
