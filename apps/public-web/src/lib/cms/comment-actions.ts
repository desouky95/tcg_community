"use server";
import { cookies } from "next/headers";
import { z } from "zod";
import { getStorefrontUser } from "../clients/adonis.server";
import { commentsHeaders, commentsUrl, documentIdPattern } from "./comments.server";

export type CommentFormState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "error"; code: "signin" | "blocked" | "invalid" | "rate" | "failed" };

const input = z.object({
  blogDocumentId: z.string().regex(documentIdPattern),
  content: z.string().trim().min(2).max(1000),
});

// shortcut: per-process memory, resets on deploy and is not shared across instances; move to Redis/Adonis when scaled out.
const lastPostAt = new Map<string | number, number>();
const MIN_INTERVAL_MS = 30_000;

export async function postBlogComment(_: CommentFormState, form: FormData): Promise<CommentFormState> {
  const parsed = input.safeParse({ blogDocumentId: form.get("blogDocumentId"), content: form.get("content") });
  if (!parsed.success) return { status: "error", code: "invalid" };

  let user;
  try {
    user = await getStorefrontUser((await cookies()).toString());
  } catch {
    return { status: "error", code: "failed" };
  }
  if (!user) return { status: "error", code: "signin" };
  if (user.blocked) return { status: "error", code: "blocked" };

  const now = Date.now();
  if (now - (lastPostAt.get(user.id) ?? 0) < MIN_INTERVAL_MS) return { status: "error", code: "rate" };
  if (lastPostAt.size > 10_000) lastPostAt.clear();
  lastPostAt.set(user.id, now);

  try {
    const response = await fetch(commentsUrl(parsed.data.blogDocumentId), {
      method: "POST",
      cache: "no-store",
      headers: commentsHeaders(),
      // Only id + public username leave the API; the plugin requires author.email, so send a non-routable placeholder instead of the real one.
      body: JSON.stringify({
        content: parsed.data.content,
        author: { id: `user-${user.id}`, name: user.username, email: `user-${user.id}@comments.invalid` },
      }),
    });
    if (response.status === 400) return { status: "error", code: "invalid" };
    if (!response.ok) throw new Error(`Strapi comment post failed (${response.status})`);
    return { status: "pending" };
  } catch (error) {
    lastPostAt.delete(user.id);
    console.error(error);
    return { status: "error", code: "failed" };
  }
}
