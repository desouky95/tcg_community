import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
import { approvedLegalVersions, publishedLegalSlugs } from "../src/lib/legal/publication.ts";
import { legalDocument, legalSlug } from "../src/lib/legal/documents.ts";

describe("legal publication", () => {
  it("publishes business-approved drafts and hides unapproved documents", async () => {
    expect(legalSlug("privacy-policy")).toBe(true);
    expect(legalSlug("unknown")).toBe(false);
    expect(publishedLegalSlugs()).toHaveLength(9);
    const oldOrigin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
    const approved = approvedLegalVersions["privacy-policy"];
    process.env.NEXT_PUBLIC_STOREFRONT_URL = "https://next-pull.com";
    try {
      expect((await legalDocument("privacy-policy", "en"))?.draft).toBe(false);
      expect((await legalDocument("privacy-policy", "ar"))?.draft).toBe(false);
      delete approvedLegalVersions["privacy-policy"];
      expect(publishedLegalSlugs()).not.toContain("privacy-policy");
      expect(await legalDocument("privacy-policy", "en")).toBeNull();
    } finally {
      approvedLegalVersions["privacy-policy"] = approved;
      if (oldOrigin === undefined) delete process.env.NEXT_PUBLIC_STOREFRONT_URL;
      else process.env.NEXT_PUBLIC_STOREFRONT_URL = oldOrigin;
    }
  });

  it("renders both language drafts only in development preview", async () => {
    const old = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";
    try {
      const en = await legalDocument("privacy-policy", "en", true);
      const ar = await legalDocument("privacy-policy", "ar", true);
      expect(en?.title).toBe("Privacy Policy");
      expect(ar?.title).toBe("سياسة الخصوصية");
      expect(en?.sections.length).toBeGreaterThan(2);
      expect(ar?.sections.length).toBeGreaterThan(2);
    } finally {
      process.env.NODE_ENV = old;
    }
  });

  it("rejects documents whose version does not match the approved version", async () => {
    const approved = approvedLegalVersions["privacy-policy"];
    approvedLegalVersions["privacy-policy"] = { version: "0.2", effectiveDate: "2026-12-01", lastUpdated: "2026-12-01" };
    try {
      expect(await legalDocument("privacy-policy", "en")).toBeNull();
      expect(await legalDocument("privacy-policy", "ar")).toBeNull();
      const old = process.env.NODE_ENV;
      process.env.NODE_ENV = "production";
      try { expect(await legalDocument("privacy-policy", "en", true)).toBeNull(); }
      finally { process.env.NODE_ENV = old; }
    } finally {
      approvedLegalVersions["privacy-policy"] = approved;
    }
  });
});
