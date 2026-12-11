import { errors } from "@strapi/utils";

type MarkdownSection = { __component?: string; id?: number; bodyEn?: string | null; bodyAr?: string | null };
type BlogData = {
  publishedAt?: Date | string | null;
  markdownEn?: string | null;
  markdownAr?: string | null;
  contentEn?: unknown[] | null;
  contentAr?: unknown[] | null;
  sections?: MarkdownSection[] | null;
};

// The DB layer may pass dynamic-zone items as component references, so load bodies by id when absent.
async function markdownSections(sections: MarkdownSection[] = []) {
  const markdown = sections.filter((s) => s.__component === "editorial.markdown");
  const ids = markdown.filter((s) => s.bodyEn === undefined && s.bodyAr === undefined && s.id).map((s) => s.id!);
  const loaded: MarkdownSection[] = ids.length
    ? await strapi.db.query("editorial.markdown").findMany({ where: { id: { $in: ids } }, select: ["bodyEn", "bodyAr"] })
    : [];
  return [...markdown.filter((s) => !ids.includes(s.id!)), ...loaded];
}

// Strapi validates the required bilingual fields and nested items before inserting a published row.
const bilingualBodySections = new Set(["editorial.cards", "editorial.callout", "editorial.cta", "editorial.faq"]);

export default {
  // Strapi publishes a draft by inserting a new published row.
  async beforeCreate({ params: { data } }: { params: { data: BlogData } }) {
    if (!data.publishedAt) return;

    const sections = data.sections ?? [];
    if (sections.some((section) => bilingualBodySections.has(section.__component ?? ""))) return;

    const markdown = await markdownSections(sections);
    const hasEnglish = sections.length
      ? markdown.some((section) => section.bodyEn?.trim())
      : data.markdownEn?.trim() || data.contentEn?.length;
    const hasArabic = sections.length
      ? markdown.some((section) => section.bodyAr?.trim())
      : data.markdownAr?.trim() || data.contentAr?.length;
    if (!hasEnglish || !hasArabic) {
      throw new errors.ValidationError("Add English and Arabic blog content before publishing.");
    }
  },
};
