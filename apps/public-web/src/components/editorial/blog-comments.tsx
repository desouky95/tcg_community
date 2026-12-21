import { cookies } from "next/headers";
import Link from "next/link";
import { blogPath } from "../../lib/cms/blog-path";
import { getStorefrontUser } from "../../lib/clients/adonis.server";
import { authQuery } from "../../lib/auth/auth-destination";
import { getApprovedComments } from "../../lib/cms/comments.server";
import { CommentForm } from "./comment-form";

type Props = { blogDocumentId: string; slug: string; locale: "en" | "ar" };

export async function BlogComments({ blogDocumentId, slug, locale }: Props) {
  const ar = locale === "ar";
  const [comments, user] = await Promise.all([
    getApprovedComments(blogDocumentId),
    cookies().then((c) => getStorefrontUser(c.toString())).catch(() => null),
  ]);
  const date = new Intl.DateTimeFormat(ar ? "ar-EG" : "en-GB", { dateStyle: "medium", timeZone: "Africa/Cairo" });
  const query = authQuery("public", `${blogPath(slug, locale)}#comments`);
  const count = comments?.length ?? 0;

  return (
    <section id="comments" aria-labelledby="comments-heading" className="mx-auto mt-20 max-w-[68ch] scroll-mt-24 border-t-2 border-foreground pt-10 sm:mt-24">
      <h2 id="comments-heading" className="flex items-baseline gap-3 font-display text-3xl leading-tight font-semibold tracking-tight">
        {ar ? "التعليقات" : "Comments"}
        {count > 0 && <span className="text-lg text-muted-foreground tabular-nums">{new Intl.NumberFormat(ar ? "ar-EG" : "en").format(count)}</span>}
      </h2>

      {comments === null ? (
        <p className="mt-6 text-muted-foreground">
          {ar ? "التعليقات غير متاحة حاليًا." : "Comments are unavailable right now."}
        </p>
      ) : count === 0 ? (
        <p className="mt-6 text-muted-foreground">
          {ar ? "لا توجد تعليقات بعد. ابدأ النقاش." : "No comments yet. Start the conversation."}
        </p>
      ) : (
        <ol role="list" className="mt-8 divide-y divide-wax-line">
          {comments.map((c) => (
            <li key={c.documentId} className="py-6 first:pt-0">
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display font-semibold wrap-anywhere">{c.author?.name || (ar ? "مجهول" : "Collector")}</span>
                <time dateTime={c.createdAt} className="text-sm text-muted-foreground tabular-nums">{date.format(new Date(c.createdAt))}</time>
              </p>
              <p className="mt-2 leading-relaxed whitespace-pre-line wrap-anywhere">{c.content}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-10 rounded-xl bg-muted p-5 sm:p-6">
        {user ? (
          <CommentForm blogDocumentId={blogDocumentId} locale={locale} />
        ) : (
          <p className="leading-relaxed">
            <Link rel="nofollow" href={`/login?${query}`} className="focus-ring font-semibold underline decoration-secondary-500 decoration-2 underline-offset-4">
              {ar ? "سجّل الدخول" : "Sign in"}
            </Link>{" "}
            {ar ? "أو " : "or "}
            <Link rel="nofollow" href={`/signup?${query}`} className="focus-ring font-semibold underline decoration-secondary-500 decoration-2 underline-offset-4">
              {ar ? "أنشئ حسابًا" : "create an account"}
            </Link>{" "}
            {ar ? "لتشارك برأيك." : "to join the conversation."}
          </p>
        )}
      </div>
    </section>
  );
}

export function BlogCommentsFallback() {
  return <div aria-busy="true" className="mx-auto mt-20 h-64 max-w-[68ch] animate-pulse rounded-xl bg-muted motion-reduce:animate-none sm:mt-24" />;
}
