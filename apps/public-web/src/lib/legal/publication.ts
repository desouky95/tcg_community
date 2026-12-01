export const legalFiles = {
  "privacy-policy": "privacy-policy",
  "terms-and-conditions": "terms-and-conditions",
  "cookie-policy": "cookie-policy",
  "refund-and-return-policy": "refund-return-policy",
  "shipping-and-delivery-policy": "shipping-delivery-policy",
  "pre-order-policy": "pre-order-policy",
  "account-deletion-policy": "account-deletion-data-rights",
  "acceptable-use-policy": "acceptable-use-policy",
  "community-guidelines": "community-guidelines",
} as const;
export type LegalSlug = keyof typeof legalFiles;
export type LegalLocale = "en" | "ar";
export type ApprovedLegalVersion = { version: string; effectiveDate: string; lastUpdated: string };

// Add a version only after both language files receive business and counsel approval.
// Version 0.1 publishes on the owner's 2026-12-01 business approval; counsel review is still pending.
const businessApprovedDraft: ApprovedLegalVersion = {
  version: "0.1",
  effectiveDate: "2026-12-01",
  lastUpdated: "2026-12-01",
};

export const approvedLegalVersions: Partial<Record<LegalSlug, ApprovedLegalVersion>> = {
  "privacy-policy": businessApprovedDraft,
  "terms-and-conditions": businessApprovedDraft,
  "cookie-policy": businessApprovedDraft,
  "refund-and-return-policy": businessApprovedDraft,
  "shipping-and-delivery-policy": businessApprovedDraft,
  "pre-order-policy": businessApprovedDraft,
  "account-deletion-policy": businessApprovedDraft,
  "acceptable-use-policy": businessApprovedDraft,
  "community-guidelines": businessApprovedDraft,
};

export function publishedLegalSlugs(): LegalSlug[] {
  return (Object.keys(legalFiles) as LegalSlug[]).filter((slug) => !!approvedLegalVersions[slug]);
}
