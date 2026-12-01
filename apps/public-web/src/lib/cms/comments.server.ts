import "server-only";
import { z } from "zod";
import { strapiApiOrigin } from "../clients/strapi.server";

const comment = z.object({
  documentId: z.string(),
  content: z.string(),
  createdAt: z.iso.datetime(),
  blocked: z.boolean().nullish(),
  removed: z.boolean().nullish(),
  author: z.object({ name: z.string().nullish() }).nullish(),
});
export type BlogComment = z.infer<typeof comment>;

export const documentIdPattern = /^[a-z0-9]{10,64}$/;

export function commentsUrl(blogDocumentId: string, suffix = "") {
  if (!documentIdPattern.test(blogDocumentId)) throw new Error("Invalid blog document id");
  return new URL(`/api/comments/api::blog.blog:${blogDocumentId}${suffix}`, strapiApiOrigin);
}

export function commentsHeaders() {
  const token = process.env.PUBLIC_WEB_STRAPI_COMMENTS_TOKEN;
  if (!token) throw new Error("PUBLIC_WEB_STRAPI_COMMENTS_TOKEN is not configured");
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

/** Approved, visible comments, oldest first. shortcut: first 100 only, add pagination when a post exceeds that. */
export async function getApprovedComments(blogDocumentId: string): Promise<BlogComment[] | null> {
  try {
    const url = commentsUrl(blogDocumentId, "/flat");
    url.search = new URLSearchParams({
      "filters[approvalStatus][$eq]": "APPROVED",
      sort: "createdAt:asc",
      "pagination[pageSize]": "100",
    }).toString();
    const response = await fetch(url, { cache: "no-store", headers: commentsHeaders() });
    if (!response.ok) return null;
    const { data } = z.object({ data: z.array(comment) }).parse(await response.json());
    return data.filter((c) => !c.blocked && !c.removed);
  } catch {
    return null;
  }
}
